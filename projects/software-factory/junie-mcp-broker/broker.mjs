import { randomUUID } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createInterface } from 'node:readline';
import { createInterface as createPrompt } from 'node:readline/promises';
import { DatabaseSync } from 'node:sqlite';

const PROTOCOL_VERSION = '2025-11-25';
const SUPPORTED_PROTOCOL_VERSIONS = new Set([
  '2025-11-25',
  '2025-06-18',
  '2025-03-26',
  '2024-11-05',
]);
const TASK_STATUSES = new Set([
  'proposed',
  'approved',
  'claimed',
  'in_progress',
  'submitted',
  'changes_requested',
  'accepted',
]);
const MAX_LINE_LENGTH = 1024 * 1024;
export const WORKER_HEARTBEAT_INTERVAL_MS = 15_000;
export const WORKER_ONLINE_TIMEOUT_MS = WORKER_HEARTBEAT_INTERVAL_MS * 3;
const MAX_MANAGER_PLAN_TASKS = 12;
const MAX_WAIT_MS = 25_000;
const WAIT_CELL = new Int32Array(new SharedArrayBuffer(Int32Array.BYTES_PER_ELEMENT));

const TOOLS = [
  {
    name: 'create_task',
    description: 'Create a task proposal. A human owner must approve it before a worker can claim it.',
    inputSchema: {
      type: 'object',
      properties: {
        title: { type: 'string', minLength: 1, maxLength: 160 },
        description: { type: 'string', minLength: 1, maxLength: 4000 },
        acceptance_criteria: {
          type: 'array',
          minItems: 1,
          items: { type: 'string', minLength: 1, maxLength: 500 },
        },
        created_by: { type: 'string', maxLength: 80 },
      },
      required: ['title', 'description', 'acceptance_criteria'],
    },
  },
  {
    name: 'manager_create_plan',
    description: 'Create a proposed orchestration and proposed child tasks. Present the full bounded plan to the user and wait for explicit approval before calling manager_approve_plan. Workers must not commit, merge, publish, or deploy.',
    inputSchema: {
      type: 'object',
      properties: {
        goal: { type: 'string', minLength: 1, maxLength: 4000 },
        created_by: { type: 'string', maxLength: 80 },
        tasks: {
          type: 'array',
          minItems: 1,
          maxItems: MAX_MANAGER_PLAN_TASKS,
          items: {
            type: 'object',
            properties: {
              title: { type: 'string', minLength: 1, maxLength: 160 },
              description: { type: 'string', minLength: 1, maxLength: 4000 },
              acceptance_criteria: {
                type: 'array',
                minItems: 1,
                items: { type: 'string', minLength: 1, maxLength: 500 },
              },
            },
            required: ['title', 'description', 'acceptance_criteria'],
          },
        },
      },
      required: ['goal', 'tasks'],
    },
  },
  {
    name: 'manager_approve_plan',
    description: 'Approve a proposed orchestration after the user explicitly approves that plan in chat. This makes its proposed child tasks available to workers; it is a workflow gate, not a security boundary.',
    inputSchema: {
      type: 'object',
      properties: { orchestration_id: { type: 'string', minLength: 1, maxLength: 80 } },
      required: ['orchestration_id'],
    },
  },
  {
    name: 'manager_get_orchestration',
    description: 'Read an orchestration goal, task statuses, worker results, questions, and the event cursor.',
    inputSchema: {
      type: 'object',
      properties: { orchestration_id: { type: 'string', minLength: 1, maxLength: 80 } },
      required: ['orchestration_id'],
    },
  },
  {
    name: 'manager_wait_for_updates',
    description: 'Wait up to 25 seconds for events newer than after_event_id, then return the current orchestration. Repeat with the returned event_cursor while coordinating workers.',
    inputSchema: {
      type: 'object',
      properties: {
        orchestration_id: { type: 'string', minLength: 1, maxLength: 80 },
        after_event_id: { type: 'integer', minimum: 0 },
        timeout_ms: { type: 'integer', minimum: 0, maximum: MAX_WAIT_MS },
      },
      required: ['orchestration_id', 'after_event_id'],
    },
  },
  {
    name: 'manager_list_questions',
    description: 'List worker questions that need manager attention, including questions explicitly routed to the user.',
    inputSchema: {
      type: 'object',
      properties: { orchestration_id: { type: 'string', minLength: 1, maxLength: 80 } },
    },
  },
  {
    name: 'manager_mark_question_for_user',
    description: 'Mark a worker question as waiting for the user and return the user-facing prompt. Ask the user in chat, then call manager_answer_question with their reply.',
    inputSchema: {
      type: 'object',
      properties: {
        question_id: { type: 'string', minLength: 1, maxLength: 80 },
        prompt_to_user: { type: 'string', minLength: 1, maxLength: 2000 },
      },
      required: ['question_id', 'prompt_to_user'],
    },
  },
  {
    name: 'manager_answer_question',
    description: 'Answer a worker question, including one previously routed to the user. The worker can then resume by polling worker_wait_for_answer.',
    inputSchema: {
      type: 'object',
      properties: {
        question_id: { type: 'string', minLength: 1, maxLength: 80 },
        answer: { type: 'string', minLength: 1, maxLength: 4000 },
      },
      required: ['question_id', 'answer'],
    },
  },
  {
    name: 'manager_complete_orchestration',
    description: 'Record the manager synthesis after every delegated task is submitted or accepted and no worker question is unanswered. This does not accept worker results or merge code.',
    inputSchema: {
      type: 'object',
      properties: {
        orchestration_id: { type: 'string', minLength: 1, maxLength: 80 },
        final_summary: { type: 'string', minLength: 1, maxLength: 8000 },
      },
      required: ['orchestration_id', 'final_summary'],
    },
  },
  {
    name: 'worker_ask_manager',
    description: 'Ask the manager for clarification on a task assigned to this worker. After asking, wait for the manager response before continuing or submitting.',
    inputSchema: {
      type: 'object',
      properties: {
        task_id: { type: 'string', minLength: 1, maxLength: 80 },
        worker_id: { type: 'string', minLength: 1, maxLength: 80 },
        question: { type: 'string', minLength: 1, maxLength: 2000 },
      },
      required: ['task_id', 'worker_id', 'question'],
    },
  },
  {
    name: 'worker_wait_for_answer',
    description: 'Wait up to 25 seconds for the manager to answer a question asked by this worker; repeat while status is pending.',
    inputSchema: {
      type: 'object',
      properties: {
        question_id: { type: 'string', minLength: 1, maxLength: 80 },
        worker_id: { type: 'string', minLength: 1, maxLength: 80 },
        timeout_ms: { type: 'integer', minimum: 0, maximum: MAX_WAIT_MS },
      },
      required: ['question_id', 'worker_id'],
    },
  },
  {
    name: 'list_tasks',
    description: 'List shared tasks, optionally filtered by status.',
    inputSchema: {
      type: 'object',
      properties: { status: { type: 'string', enum: [...TASK_STATUSES] } },
    },
  },
  {
    name: 'get_task',
    description: 'Read one task and its progress history.',
    inputSchema: {
      type: 'object',
      properties: { task_id: { type: 'string', minLength: 1, maxLength: 80 } },
      required: ['task_id'],
    },
  },
  {
    name: 'claim_task',
    description: 'Claim an owner-approved task or a child task of a user-approved manager plan. Only one worker can claim each task.',
    inputSchema: {
      type: 'object',
      properties: {
        task_id: { type: 'string', minLength: 1, maxLength: 80 },
        worker_id: { type: 'string', minLength: 1, maxLength: 80 },
      },
      required: ['task_id', 'worker_id'],
    },
  },
  {
    name: 'post_update',
    description: 'Post a progress update for a task claimed by this worker.',
    inputSchema: {
      type: 'object',
      properties: {
        task_id: { type: 'string', minLength: 1, maxLength: 80 },
        worker_id: { type: 'string', minLength: 1, maxLength: 80 },
        update: { type: 'string', minLength: 1, maxLength: 2000 },
      },
      required: ['task_id', 'worker_id', 'update'],
    },
  },
  {
    name: 'submit_result',
    description: 'Submit work for owner review. This does not merge or publish any code.',
    inputSchema: {
      type: 'object',
      properties: {
        task_id: { type: 'string', minLength: 1, maxLength: 80 },
        worker_id: { type: 'string', minLength: 1, maxLength: 80 },
        summary: { type: 'string', minLength: 1, maxLength: 8000 },
        files: {
          type: 'array',
          items: { type: 'string', minLength: 1, maxLength: 500 },
        },
      },
      required: ['task_id', 'worker_id', 'summary'],
    },
  },
  {
    name: 'worker_heartbeat',
    description: 'Refresh a worker presence heartbeat. Active workers should call this every 15 seconds.',
    inputSchema: {
      type: 'object',
      properties: {
        worker_id: { type: 'string', minLength: 1, maxLength: 80 },
        worker_name: { type: 'string', minLength: 1, maxLength: 80 },
      },
      required: ['worker_id'],
    },
  },
  {
    name: 'list_workers',
    description: 'List known workers with online status derived from their latest heartbeat.',
    inputSchema: { type: 'object', properties: {} },
  },
];

function defaultDatabasePath() {
  if (process.env.DEVFORGE_BROKER_DB) return path.resolve(process.env.DEVFORGE_BROKER_DB);

  let dataRoot;
  if (process.env.LOCALAPPDATA) {
    dataRoot = process.env.LOCALAPPDATA;
  } else if (process.env.XDG_DATA_HOME) {
    dataRoot = process.env.XDG_DATA_HOME;
  } else if (process.platform === 'darwin') {
    dataRoot = path.join(homedir(), 'Library', 'Application Support');
  } else {
    dataRoot = path.join(homedir(), '.local', 'share');
  }

  return path.join(dataRoot, 'DevForge', 'JunieMcpBroker', 'broker.sqlite');
}

function requiredText(value, field, maxLength) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new Error(`${field} must be a non-empty string.`);
  }
  const text = value.trim();
  if (text.length > maxLength) throw new Error(`${field} must be at most ${maxLength} characters.`);
  return text;
}

function optionalText(value, field, maxLength, fallback) {
  if (value === undefined || value === null || value === '') return fallback;
  return requiredText(value, field, maxLength);
}

function asTask(row) {
  if (!row) return null;
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    acceptance_criteria: JSON.parse(row.acceptance_criteria),
    created_by: row.created_by,
    orchestration_id: row.orchestration_id ?? null,
    status: row.status,
    assigned_to: row.assigned_to,
    latest_update: row.latest_update,
    result: row.result ? JSON.parse(row.result) : null,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function asQuestion(row) {
  return {
    id: row.id,
    orchestration_id: row.orchestration_id,
    task_id: row.task_id,
    task_title: row.task_title,
    worker_id: row.worker_id,
    question: row.question,
    status: row.status,
    prompt_to_user: row.prompt_to_user,
    answer: row.answer,
    created_at: row.created_at,
    answered_at: row.answered_at,
  };
}

function validateWaitTimeout(timeoutMs = 20_000) {
  if (!Number.isSafeInteger(timeoutMs) || timeoutMs < 0 || timeoutMs > MAX_WAIT_MS) {
    throw new Error(`timeout_ms must be an integer between 0 and ${MAX_WAIT_MS}.`);
  }
  return timeoutMs;
}

export class BrokerStore {
  constructor(databasePath = defaultDatabasePath()) {
    this.databasePath = path.resolve(databasePath);
    mkdirSync(path.dirname(this.databasePath), { recursive: true });
    this.db = new DatabaseSync(this.databasePath);
    this.db.exec('PRAGMA busy_timeout = 5000; PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;');
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS orchestrations (
        id TEXT PRIMARY KEY,
        goal TEXT NOT NULL,
        created_by TEXT NOT NULL,
        status TEXT NOT NULL,
        final_summary TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS tasks (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        description TEXT NOT NULL,
        acceptance_criteria TEXT NOT NULL,
        created_by TEXT NOT NULL,
        orchestration_id TEXT REFERENCES orchestrations(id) ON DELETE SET NULL,
        status TEXT NOT NULL,
        assigned_to TEXT,
        latest_update TEXT,
        result TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS task_events (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        task_id TEXT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
        actor TEXT NOT NULL,
        event_type TEXT NOT NULL,
        message TEXT NOT NULL,
        created_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS workers (
        worker_id TEXT PRIMARY KEY,
        worker_name TEXT NOT NULL,
        first_seen_at TEXT NOT NULL,
        last_heartbeat_at TEXT NOT NULL
      );
    `);
    const taskColumns = this.db.prepare('PRAGMA table_info(tasks)').all();
    if (!taskColumns.some((column) => column.name === 'orchestration_id')) {
      this.db.exec('ALTER TABLE tasks ADD COLUMN orchestration_id TEXT REFERENCES orchestrations(id) ON DELETE SET NULL;');
    }
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS manager_questions (
        id TEXT PRIMARY KEY,
        orchestration_id TEXT NOT NULL REFERENCES orchestrations(id) ON DELETE CASCADE,
        task_id TEXT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
        worker_id TEXT NOT NULL,
        question TEXT NOT NULL,
        status TEXT NOT NULL,
        prompt_to_user TEXT,
        answer TEXT,
        created_at TEXT NOT NULL,
        answered_at TEXT
      );
    `);
  }

  close() {
    this.db.close();
  }

  #transaction(action) {
    this.db.exec('BEGIN IMMEDIATE;');
    try {
      const result = action();
      this.db.exec('COMMIT;');
      return result;
    } catch (error) {
      this.db.exec('ROLLBACK;');
      throw error;
    }
  }

  #recordWorkerHeartbeat(workerId, workerName = null, now = Date.now()) {
    const timestamp = new Date(now);
    if (!Number.isFinite(timestamp.getTime())) throw new Error('Heartbeat timestamp must be valid.');
    const heartbeatAt = timestamp.toISOString();
    this.db.prepare(`
      INSERT INTO workers (worker_id, worker_name, first_seen_at, last_heartbeat_at)
      VALUES (?, ?, ?, ?)
      ON CONFLICT(worker_id) DO UPDATE SET
        worker_name = COALESCE(?, workers.worker_name),
        last_heartbeat_at = excluded.last_heartbeat_at
    `).run(workerId, workerName ?? workerId, heartbeatAt, heartbeatAt, workerName);
  }

  #findTask(taskId) {
    const id = requiredText(taskId, 'task_id', 80);
    const task = asTask(this.db.prepare('SELECT * FROM tasks WHERE id = ?').get(id));
    if (!task) throw new Error(`Task ${id} was not found.`);
    return task;
  }

  #findQuestion(questionId) {
    const id = requiredText(questionId, 'question_id', 80);
    const question = this.db.prepare(`
      SELECT q.*, t.title AS task_title
      FROM manager_questions q JOIN tasks t ON t.id = q.task_id
      WHERE q.id = ?
    `).get(id);
    if (!question) throw new Error(`Question ${id} was not found.`);
    return asQuestion(question);
  }

  #addEvent(taskId, actor, eventType, message) {
    this.db.prepare(`
      INSERT INTO task_events (task_id, actor, event_type, message, created_at)
      VALUES (?, ?, ?, ?, ?)
    `).run(taskId, actor, eventType, message, new Date().toISOString());
  }

  #taskWithEvents(task) {
    const events = this.db.prepare(`
      SELECT actor, event_type, message, created_at
      FROM task_events WHERE task_id = ? ORDER BY id
    `).all(task.id);
    return { ...task, events };
  }

  createTask({ title, description, acceptance_criteria: criteria, created_by: createdBy }) {
    const cleanTitle = requiredText(title, 'title', 160);
    const cleanDescription = requiredText(description, 'description', 4000);
    if (!Array.isArray(criteria) || criteria.length === 0 || criteria.length > 30) {
      throw new Error('acceptance_criteria must contain between 1 and 30 items.');
    }
    const cleanCriteria = criteria.map((item, index) => requiredText(item, `acceptance_criteria[${index}]`, 500));
    const author = optionalText(createdBy, 'created_by', 80, 'agent');
    const now = new Date().toISOString();
    const taskId = randomUUID();

    this.#transaction(() => {
      this.db.prepare(`
        INSERT INTO tasks (
          id, title, description, acceptance_criteria, created_by, status,
          assigned_to, latest_update, result, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, 'proposed', NULL, NULL, NULL, ?, ?)
      `).run(taskId, cleanTitle, cleanDescription, JSON.stringify(cleanCriteria), author, now, now);
      this.#addEvent(taskId, author, 'proposed', cleanTitle);
    });

    return this.getTask(taskId);
  }

  createManagerPlan({ goal, tasks, created_by: createdBy }) {
    const cleanGoal = requiredText(goal, 'goal', 4000);
    if (!Array.isArray(tasks) || tasks.length === 0 || tasks.length > MAX_MANAGER_PLAN_TASKS) {
      throw new Error(`tasks must contain between 1 and ${MAX_MANAGER_PLAN_TASKS} items.`);
    }
    const drafts = tasks.map((task, index) => {
      if (!task || typeof task !== 'object' || Array.isArray(task)) {
        throw new Error(`tasks[${index}] must be an object.`);
      }
      const title = requiredText(task.title, `tasks[${index}].title`, 160);
      const description = requiredText(task.description, `tasks[${index}].description`, 4000);
      if (!Array.isArray(task.acceptance_criteria) || task.acceptance_criteria.length === 0 || task.acceptance_criteria.length > 30) {
        throw new Error(`tasks[${index}].acceptance_criteria must contain between 1 and 30 items.`);
      }
      const criteria = task.acceptance_criteria.map((item, criterionIndex) => (
        requiredText(item, `tasks[${index}].acceptance_criteria[${criterionIndex}]`, 500)
      ));
      return { title, description, criteria };
    });
    const author = optionalText(createdBy, 'created_by', 80, 'manager');
    const now = new Date().toISOString();
    const orchestrationId = randomUUID();

    this.#transaction(() => {
      this.db.prepare(`
        INSERT INTO orchestrations (id, goal, created_by, status, final_summary, created_at, updated_at)
        VALUES (?, ?, ?, 'proposed', NULL, ?, ?)
      `).run(orchestrationId, cleanGoal, author, now, now);
      for (const draft of drafts) {
        const taskId = randomUUID();
        this.db.prepare(`
          INSERT INTO tasks (
            id, title, description, acceptance_criteria, created_by, orchestration_id,
            status, assigned_to, latest_update, result, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, 'proposed', NULL, NULL, NULL, ?, ?)
        `).run(
          taskId,
          draft.title,
          draft.description,
          JSON.stringify(draft.criteria),
          author,
          orchestrationId,
          now,
          now,
        );
        this.#addEvent(taskId, author, 'proposed', 'Included in a manager plan; waiting for user approval.');
      }
    });

    return this.getOrchestration(orchestrationId);
  }

  approveManagerPlan(orchestrationId) {
    const id = requiredText(orchestrationId, 'orchestration_id', 80);
    return this.#transaction(() => {
      const orchestration = this.db.prepare('SELECT * FROM orchestrations WHERE id = ?').get(id);
      if (!orchestration) throw new Error(`Orchestration ${id} was not found.`);
      if (orchestration.status !== 'proposed') {
        throw new Error(`Only proposed plans can be approved; current status is ${orchestration.status}.`);
      }
      const tasks = this.db.prepare(`
        SELECT id FROM tasks WHERE orchestration_id = ? AND status = 'proposed'
      `).all(id);
      if (tasks.length === 0) throw new Error('The proposed plan has no tasks waiting for approval.');
      const now = new Date().toISOString();
      this.db.prepare("UPDATE orchestrations SET status = 'active', updated_at = ? WHERE id = ? AND status = 'proposed'")
        .run(now, id);
      for (const task of tasks) {
        this.db.prepare("UPDATE tasks SET status = 'approved', updated_at = ? WHERE id = ? AND status = 'proposed'")
          .run(now, task.id);
        this.#addEvent(task.id, 'manager', 'manager_approved', 'User approved the manager plan; task is available for worker claim.');
      }
      return this.getOrchestration(id);
    });
  }

  listTasks(status) {
    if (status !== undefined && !TASK_STATUSES.has(status)) {
      throw new Error(`status must be one of: ${[...TASK_STATUSES].join(', ')}.`);
    }
    const rows = status
      ? this.db.prepare('SELECT * FROM tasks WHERE status = ? ORDER BY created_at DESC, id').all(status)
      : this.db.prepare('SELECT * FROM tasks ORDER BY created_at DESC, id').all();
    return rows.map(asTask);
  }

  heartbeatWorker(workerId, workerName) {
    const worker = requiredText(workerId, 'worker_id', 80);
    const name = workerName === undefined ? null : requiredText(workerName, 'worker_name', 80);
    this.#transaction(() => this.#recordWorkerHeartbeat(worker, name));
    return this.listWorkers().find((item) => item.worker_id === worker);
  }

  listWorkers({ now = Date.now(), onlineTimeoutMs = WORKER_ONLINE_TIMEOUT_MS } = {}) {
    if (!Number.isFinite(now)) throw new Error('now must be a finite timestamp.');
    if (!Number.isFinite(onlineTimeoutMs) || onlineTimeoutMs < 0) {
      throw new Error('onlineTimeoutMs must be a non-negative number.');
    }
    return this.db.prepare('SELECT * FROM workers ORDER BY last_heartbeat_at DESC, worker_id').all().map((row) => {
      const ageMs = Math.max(0, now - Date.parse(row.last_heartbeat_at));
      return {
        worker_id: row.worker_id,
        worker_name: row.worker_name,
        first_seen_at: row.first_seen_at,
        last_heartbeat_at: row.last_heartbeat_at,
        online: ageMs <= onlineTimeoutMs,
      };
    });
  }

  getTask(taskId) {
    return this.#taskWithEvents(this.#findTask(taskId));
  }

  getOrchestration(orchestrationId) {
    const id = requiredText(orchestrationId, 'orchestration_id', 80);
    const orchestration = this.db.prepare('SELECT * FROM orchestrations WHERE id = ?').get(id);
    if (!orchestration) throw new Error(`Orchestration ${id} was not found.`);
    const tasks = this.db.prepare(`
      SELECT * FROM tasks WHERE orchestration_id = ? ORDER BY created_at, id
    `).all(id).map((row) => this.#taskWithEvents(asTask(row)));
    const questions = this.db.prepare(`
      SELECT q.*, t.title AS task_title
      FROM manager_questions q JOIN tasks t ON t.id = q.task_id
      WHERE q.orchestration_id = ? ORDER BY q.created_at, q.id
    `).all(id).map(asQuestion);
    const cursor = this.db.prepare(`
      SELECT COALESCE(MAX(e.id), 0) AS event_cursor
      FROM task_events e JOIN tasks t ON t.id = e.task_id
      WHERE t.orchestration_id = ?
    `).get(id).event_cursor;
    return {
      id: orchestration.id,
      goal: orchestration.goal,
      created_by: orchestration.created_by,
      status: orchestration.status,
      final_summary: orchestration.final_summary,
      created_at: orchestration.created_at,
      updated_at: orchestration.updated_at,
      tasks,
      questions,
      event_cursor: cursor,
    };
  }

  listOrchestrations() {
    return this.db.prepare(`
      SELECT o.id, o.goal, o.status, o.created_at, o.updated_at,
        COUNT(t.id) AS task_count,
        SUM(CASE WHEN t.status IN ('submitted', 'accepted') THEN 1 ELSE 0 END) AS finished_task_count
      FROM orchestrations o
      LEFT JOIN tasks t ON t.orchestration_id = o.id
      GROUP BY o.id
      ORDER BY o.updated_at DESC, o.id
      LIMIT 100
    `).all().map((row) => ({
      id: row.id,
      goal: row.goal,
      status: row.status,
      created_at: row.created_at,
      updated_at: row.updated_at,
      task_count: row.task_count,
      finished_task_count: row.finished_task_count,
    }));
  }

  waitForOrchestrationUpdates(orchestrationId, afterEventId, timeoutMs = 20_000) {
    const cursor = afterEventId;
    if (!Number.isSafeInteger(cursor) || cursor < 0) {
      throw new Error('after_event_id must be a non-negative integer.');
    }
    const waitMs = validateWaitTimeout(timeoutMs);
    const deadline = Date.now() + waitMs;
    let orchestration = this.getOrchestration(orchestrationId);
    while (orchestration.event_cursor <= cursor && Date.now() < deadline) {
      Atomics.wait(WAIT_CELL, 0, 0, Math.min(250, deadline - Date.now()));
      orchestration = this.getOrchestration(orchestrationId);
    }
    return { ...orchestration, changed: orchestration.event_cursor > cursor };
  }

  listManagerInbox(orchestrationId) {
    if (orchestrationId !== undefined) this.getOrchestration(orchestrationId);
    const rows = orchestrationId
      ? this.db.prepare(`
          SELECT q.*, t.title AS task_title
          FROM manager_questions q JOIN tasks t ON t.id = q.task_id
          WHERE q.orchestration_id = ? AND q.status IN ('pending', 'waiting_user')
          ORDER BY q.created_at, q.id
        `).all(orchestrationId)
      : this.db.prepare(`
          SELECT q.*, t.title AS task_title
          FROM manager_questions q JOIN tasks t ON t.id = q.task_id
          WHERE q.status IN ('pending', 'waiting_user')
          ORDER BY q.created_at, q.id
        `).all();
    return rows.map(asQuestion);
  }

  askManager(taskId, workerId, questionText) {
    const task = this.#findTask(taskId);
    const worker = requiredText(workerId, 'worker_id', 80);
    const question = requiredText(questionText, 'question', 2000);
    if (!task.orchestration_id) throw new Error('This task is not part of a manager orchestration.');
    if (task.assigned_to !== worker || !['claimed', 'in_progress'].includes(task.status)) {
      throw new Error('Only the worker assigned to an active task can ask the manager.');
    }
    const orchestration = this.db.prepare('SELECT status FROM orchestrations WHERE id = ?').get(task.orchestration_id);
    if (!orchestration || orchestration.status === 'completed') throw new Error('This orchestration is no longer active.');
    const questionId = randomUUID();
    const now = new Date().toISOString();
    this.#transaction(() => {
      this.db.prepare(`
        INSERT INTO manager_questions (
          id, orchestration_id, task_id, worker_id, question, status,
          prompt_to_user, answer, created_at, answered_at
        ) VALUES (?, ?, ?, ?, ?, 'pending', NULL, NULL, ?, NULL)
      `).run(questionId, task.orchestration_id, task.id, worker, question, now);
      this.db.prepare('UPDATE tasks SET status = ?, latest_update = ?, updated_at = ? WHERE id = ?')
        .run('in_progress', `Worker asked manager: ${question}`, now, task.id);
      this.#addEvent(task.id, worker, 'worker_question', question);
      this.db.prepare('UPDATE orchestrations SET updated_at = ? WHERE id = ?').run(now, task.orchestration_id);
    });
    return this.#findQuestion(questionId);
  }

  markQuestionForUser(questionId, promptToUser) {
    const question = this.#findQuestion(questionId);
    const prompt = requiredText(promptToUser, 'prompt_to_user', 2000);
    if (question.status !== 'pending') throw new Error('Only a pending question can be routed to the user.');
    const now = new Date().toISOString();
    this.#transaction(() => {
      this.db.prepare(`
        UPDATE manager_questions SET status = 'waiting_user', prompt_to_user = ? WHERE id = ?
      `).run(prompt, question.id);
      this.db.prepare(`
        UPDATE orchestrations SET status = 'needs_user', updated_at = ? WHERE id = ? AND status != 'completed'
      `).run(now, question.orchestration_id);
      this.#addEvent(question.task_id, 'manager', 'manager_question_to_user', prompt);
    });
    return this.#findQuestion(question.id);
  }

  answerQuestion(questionId, answerText) {
    const question = this.#findQuestion(questionId);
    const answer = requiredText(answerText, 'answer', 4000);
    if (!['pending', 'waiting_user'].includes(question.status)) throw new Error('This question has already been answered.');
    const now = new Date().toISOString();
    this.#transaction(() => {
      this.db.prepare(`
        UPDATE manager_questions SET status = 'answered', answer = ?, answered_at = ? WHERE id = ?
      `).run(answer, now, question.id);
      const waitingUser = this.db.prepare(`
        SELECT 1 FROM manager_questions WHERE orchestration_id = ? AND status = 'waiting_user' LIMIT 1
      `).get(question.orchestration_id);
      this.db.prepare(`
        UPDATE orchestrations SET status = ?, updated_at = ? WHERE id = ? AND status != 'completed'
      `).run(waitingUser ? 'needs_user' : 'active', now, question.orchestration_id);
      this.#addEvent(question.task_id, 'manager', 'manager_answered', answer);
    });
    return this.#findQuestion(question.id);
  }

  waitForQuestionAnswer(questionId, workerId, timeoutMs = 20_000) {
    const id = requiredText(questionId, 'question_id', 80);
    const worker = requiredText(workerId, 'worker_id', 80);
    const waitMs = validateWaitTimeout(timeoutMs);
    const deadline = Date.now() + waitMs;
    let question = this.#findQuestion(id);
    if (question.worker_id !== worker) throw new Error('Only the worker that asked this question can read its answer.');
    while (question.status !== 'answered' && Date.now() < deadline) {
      Atomics.wait(WAIT_CELL, 0, 0, Math.min(250, deadline - Date.now()));
      question = this.#findQuestion(id);
    }
    return question;
  }

  completeOrchestration(orchestrationId, finalSummary) {
    const orchestration = this.getOrchestration(orchestrationId);
    const summary = requiredText(finalSummary, 'final_summary', 8000);
    if (orchestration.status === 'completed') throw new Error('This orchestration is already completed.');
    if (orchestration.tasks.some((task) => !['submitted', 'accepted'].includes(task.status))) {
      throw new Error('Every delegated task must be submitted or accepted before completing the orchestration.');
    }
    if (orchestration.questions.some((question) => ['pending', 'waiting_user'].includes(question.status))) {
      throw new Error('All worker questions must be answered before completing the orchestration.');
    }
    const now = new Date().toISOString();
    this.db.prepare(`
      UPDATE orchestrations SET status = 'completed', final_summary = ?, updated_at = ? WHERE id = ?
    `).run(summary, now, orchestration.id);
    return this.getOrchestration(orchestration.id);
  }

  approveTask(taskId) {
    return this.#transaction(() => {
      const task = this.#findTask(taskId);
      if (task.status !== 'proposed') throw new Error(`Only proposed tasks can be approved; current status is ${task.status}.`);
      const now = new Date().toISOString();
      this.db.prepare("UPDATE tasks SET status = 'approved', updated_at = ? WHERE id = ? AND status = 'proposed'")
        .run(now, task.id);
      this.#addEvent(task.id, 'owner', 'approved', 'Owner approved the task proposal.');
      return this.getTask(task.id);
    });
  }

  claimTask(taskId, workerId) {
    const worker = requiredText(workerId, 'worker_id', 80);
    return this.#transaction(() => {
      const task = this.#findTask(taskId);
      if (task.status !== 'approved') throw new Error(`Only approved tasks can be claimed; current status is ${task.status}.`);
      const now = new Date().toISOString();
      this.db.prepare("UPDATE tasks SET status = 'claimed', assigned_to = ?, updated_at = ? WHERE id = ? AND status = 'approved'")
        .run(worker, now, task.id);
      this.#addEvent(task.id, worker, 'claimed', `${worker} claimed the task.`);
      this.#recordWorkerHeartbeat(worker, null, Date.parse(now));
      return this.getTask(task.id);
    });
  }

  postUpdate(taskId, workerId, update) {
    const worker = requiredText(workerId, 'worker_id', 80);
    const message = requiredText(update, 'update', 2000);
    return this.#transaction(() => {
      const task = this.#findTask(taskId);
      if (task.assigned_to !== worker) throw new Error(`Task is not assigned to ${worker}.`);
      if (!['claimed', 'in_progress', 'changes_requested'].includes(task.status)) {
        throw new Error(`Progress updates are not allowed while task status is ${task.status}.`);
      }
      const now = new Date().toISOString();
      this.db.prepare("UPDATE tasks SET status = 'in_progress', latest_update = ?, updated_at = ? WHERE id = ?")
        .run(message, now, task.id);
      this.#addEvent(task.id, worker, 'progress', message);
      this.#recordWorkerHeartbeat(worker, null, Date.parse(now));
      return this.getTask(task.id);
    });
  }

  submitResult(taskId, workerId, summary, files = []) {
    const worker = requiredText(workerId, 'worker_id', 80);
    const cleanSummary = requiredText(summary, 'summary', 8000);
    if (!Array.isArray(files) || files.length > 100) throw new Error('files must be an array with at most 100 items.');
    const cleanFiles = files.map((item, index) => requiredText(item, `files[${index}]`, 500));
    const result = { summary: cleanSummary, files: cleanFiles };

    return this.#transaction(() => {
      const task = this.#findTask(taskId);
      if (task.assigned_to !== worker) throw new Error(`Task is not assigned to ${worker}.`);
      if (!['claimed', 'in_progress', 'changes_requested'].includes(task.status)) {
        throw new Error(`Results cannot be submitted while task status is ${task.status}.`);
      }
      const now = new Date().toISOString();
      this.db.prepare("UPDATE tasks SET status = 'submitted', result = ?, updated_at = ? WHERE id = ?")
        .run(JSON.stringify(result), now, task.id);
      this.#addEvent(task.id, worker, 'submitted', cleanSummary);
      this.#recordWorkerHeartbeat(worker, null, Date.parse(now));
      return this.getTask(task.id);
    });
  }

  requestChanges(taskId, reason) {
    const message = requiredText(reason, 'reason', 2000);
    return this.#transaction(() => {
      const task = this.#findTask(taskId);
      if (task.status !== 'submitted') throw new Error(`Only submitted tasks can be returned for changes; current status is ${task.status}.`);
      const now = new Date().toISOString();
      this.db.prepare("UPDATE tasks SET status = 'changes_requested', latest_update = ?, updated_at = ? WHERE id = ?")
        .run(message, now, task.id);
      this.#addEvent(task.id, 'owner', 'changes_requested', message);
      return this.getTask(task.id);
    });
  }

  acceptTask(taskId) {
    return this.#transaction(() => {
      const task = this.#findTask(taskId);
      if (task.status !== 'submitted') throw new Error(`Only submitted tasks can be accepted; current status is ${task.status}.`);
      const now = new Date().toISOString();
      this.db.prepare("UPDATE tasks SET status = 'accepted', updated_at = ? WHERE id = ? AND status = 'submitted'")
        .run(now, task.id);
      this.#addEvent(task.id, 'owner', 'accepted', 'Owner accepted the submitted result.');
      return this.getTask(task.id);
    });
  }
}

function toolResult(value) {
  return { content: [{ type: 'text', text: JSON.stringify(value, null, 2) }] };
}

function callTool(store, name, args = {}) {
  if (!args || typeof args !== 'object' || Array.isArray(args)) throw new Error('Tool arguments must be an object.');
  switch (name) {
    case 'create_task':
      return store.createTask(args);
    case 'manager_create_plan':
      return store.createManagerPlan(args);
    case 'manager_approve_plan':
      return store.approveManagerPlan(args.orchestration_id);
    case 'manager_get_orchestration':
      return store.getOrchestration(args.orchestration_id);
    case 'manager_wait_for_updates':
      return store.waitForOrchestrationUpdates(args.orchestration_id, args.after_event_id, args.timeout_ms);
    case 'manager_list_questions':
      return store.listManagerInbox(args.orchestration_id);
    case 'manager_mark_question_for_user':
      return store.markQuestionForUser(args.question_id, args.prompt_to_user);
    case 'manager_answer_question':
      return store.answerQuestion(args.question_id, args.answer);
    case 'manager_complete_orchestration':
      return store.completeOrchestration(args.orchestration_id, args.final_summary);
    case 'worker_ask_manager':
      return store.askManager(args.task_id, args.worker_id, args.question);
    case 'worker_wait_for_answer':
      return store.waitForQuestionAnswer(args.question_id, args.worker_id, args.timeout_ms);
    case 'list_tasks':
      return store.listTasks(args.status);
    case 'get_task':
      return store.getTask(args.task_id);
    case 'claim_task':
      return store.claimTask(args.task_id, args.worker_id);
    case 'post_update':
      return store.postUpdate(args.task_id, args.worker_id, args.update);
    case 'submit_result':
      return store.submitResult(args.task_id, args.worker_id, args.summary, args.files ?? []);
    case 'worker_heartbeat':
      return store.heartbeatWorker(args.worker_id, args.worker_name);
    case 'list_workers':
      return store.listWorkers();
    default:
      throw new Error(`Unknown tool: ${name}.`);
  }
}

export function createMcpMessageHandler(store) {
  let initialized = false;
  let initializationResponded = false;

  return (message) => {
    if (!message || typeof message !== 'object' || Array.isArray(message) || message.jsonrpc !== '2.0') {
      return { jsonrpc: '2.0', id: message?.id ?? null, error: { code: -32600, message: 'Invalid Request.' } };
    }

    const hasId = Object.hasOwn(message, 'id');
    const respond = (result) => hasId ? { jsonrpc: '2.0', id: message.id, result } : null;
    const fail = (code, errorMessage) => hasId
      ? { jsonrpc: '2.0', id: message.id, error: { code, message: errorMessage } }
      : null;

    if (message.method === 'initialize') {
      if (!hasId || initializationResponded) return fail(-32600, 'Invalid initialization request.');
      initializationResponded = true;
      const requestedVersion = message.params?.protocolVersion;
      return respond({
        protocolVersion: SUPPORTED_PROTOCOL_VERSIONS.has(requestedVersion) ? requestedVersion : PROTOCOL_VERSION,
        capabilities: { tools: {} },
        serverInfo: { name: 'devforge-junie-broker', version: '0.1.0' },
        instructions: 'Tasks and worker presence are shared through local SQLite. Manager: create a full proposed plan, present it to the user, and call manager_approve_plan only after explicit approval in chat; child tasks become claimable only then. Monitor with manager_wait_for_updates, answer worker questions, and call manager_complete_orchestration with a concise synthesis after all work is submitted. Workers should use worker_ask_manager for blockers and worker_wait_for_answer before resuming; call worker_heartbeat every 15 seconds while active. Worker terminal permissions are controlled by each Junie CLI/IDE, not by this broker.',
      });
    }

    if (message.method === 'notifications/initialized') {
      if (initializationResponded) initialized = true;
      return null;
    }
    if (message.method?.startsWith('notifications/')) return null;
    if (message.method === 'ping') return respond({});
    if (!initialized) return fail(-32002, 'Server not initialized.');

    if (message.method === 'tools/list') return respond({ tools: TOOLS });
    if (message.method === 'tools/call') {
      try {
        return respond(toolResult(callTool(store, message.params?.name, message.params?.arguments)));
      } catch (error) {
        return respond({
          content: [{ type: 'text', text: error instanceof Error ? error.message : 'Tool call failed.' }],
          isError: true,
        });
      }
    }
    return fail(-32601, `Method not found: ${message.method}.`);
  };
}

function startStdioServer(store) {
  const handleMessage = createMcpMessageHandler(store);
  const input = createInterface({ input: process.stdin, crlfDelay: Infinity });

  input.on('line', (line) => {
    if (line.length > MAX_LINE_LENGTH) {
      process.stderr.write('Ignored oversized MCP message.\n');
      return;
    }
    let response;
    try {
      response = handleMessage(JSON.parse(line));
    } catch {
      response = { jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error.' } };
    }
    if (response) process.stdout.write(`${JSON.stringify(response)}\n`);
  });

  input.on('close', () => {
    store.close();
  });
}

async function confirmOwnerAction(action, taskId, task) {
  if (!process.stdin.isTTY || !process.stdout.isTTY) {
    throw new Error('Owner approval requires a directly operated interactive terminal.');
  }

  process.stdout.write(`\nTask ${task.id}: ${task.title}\nStatus: ${task.status}\n`);
  process.stdout.write(`${task.description}\n`);
  if (task.result) process.stdout.write(`\nSubmitted result:\n${task.result.summary}\nFiles: ${task.result.files.join(', ') || '(none)'}\n`);
  const phrase = `${action.toUpperCase()} ${taskId}`;
  const prompt = createPrompt({ input: process.stdin, output: process.stdout });
  try {
    const answer = await prompt.question(`\nType ${phrase} to confirm: `);
    if (answer.trim() !== phrase) throw new Error('Confirmation did not match; no state was changed.');
  } finally {
    prompt.close();
  }
}

async function runOwnerCli(store, args) {
  const [action, taskId, ...rest] = args;
  if (action === 'list') {
    process.stdout.write(`${JSON.stringify(store.listTasks(), null, 2)}\n`);
    return;
  }
  if (action === 'workers') {
    process.stdout.write(`${JSON.stringify(store.listWorkers(), null, 2)}\n`);
    return;
  }
  if (action === 'show' && taskId) {
    process.stdout.write(`${JSON.stringify(store.getTask(taskId), null, 2)}\n`);
    return;
  }
  if (!['approve', 'request-changes', 'accept'].includes(action) || !taskId) {
    throw new Error('Usage: node broker.mjs owner list | workers | show <id> | approve <id> | request-changes <id> <reason> | accept <id>');
  }

  const task = store.getTask(taskId);
  const reason = action === 'request-changes' ? requiredText(rest.join(' '), 'reason', 2000) : null;
  await confirmOwnerAction(action === 'request-changes' ? 'request changes' : action, taskId, task);
  let updatedTask;
  if (action === 'approve') updatedTask = store.approveTask(taskId);
  else if (action === 'request-changes') updatedTask = store.requestChanges(taskId, reason);
  else updatedTask = store.acceptTask(taskId);
  process.stdout.write(`\nUpdated task:\n${JSON.stringify(updatedTask, null, 2)}\n`);
}

async function main() {
  const store = new BrokerStore();
  if (process.argv[2] === 'owner') {
    try {
      await runOwnerCli(store, process.argv.slice(3));
    } finally {
      store.close();
    }
    return;
  }
  startStdioServer(store);
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  main().catch((error) => {
    process.stderr.write(`${error instanceof Error ? error.message : 'Broker failed.'}\n`);
    process.exitCode = 1;
  });
}