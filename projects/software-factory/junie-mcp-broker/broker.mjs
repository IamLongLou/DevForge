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
    description: 'Claim an owner-approved task. Only one worker can claim each task.',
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
    status: row.status,
    assigned_to: row.assigned_to,
    latest_update: row.latest_update,
    result: row.result ? JSON.parse(row.result) : null,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export class BrokerStore {
  constructor(databasePath = defaultDatabasePath()) {
    this.databasePath = path.resolve(databasePath);
    mkdirSync(path.dirname(this.databasePath), { recursive: true });
    this.db = new DatabaseSync(this.databasePath);
    this.db.exec('PRAGMA busy_timeout = 5000; PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;');
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS tasks (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        description TEXT NOT NULL,
        acceptance_criteria TEXT NOT NULL,
        created_by TEXT NOT NULL,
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

  #findTask(taskId) {
    const id = requiredText(taskId, 'task_id', 80);
    const task = asTask(this.db.prepare('SELECT * FROM tasks WHERE id = ?').get(id));
    if (!task) throw new Error(`Task ${id} was not found.`);
    return task;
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

  listTasks(status) {
    if (status !== undefined && !TASK_STATUSES.has(status)) {
      throw new Error(`status must be one of: ${[...TASK_STATUSES].join(', ')}.`);
    }
    const rows = status
      ? this.db.prepare('SELECT * FROM tasks WHERE status = ? ORDER BY created_at DESC, id').all(status)
      : this.db.prepare('SELECT * FROM tasks ORDER BY created_at DESC, id').all();
    return rows.map(asTask);
  }

  getTask(taskId) {
    return this.#taskWithEvents(this.#findTask(taskId));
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
        instructions: 'Tasks are shared through local SQLite. Owner approval is performed only with the interactive owner CLI.',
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
  if (action === 'show' && taskId) {
    process.stdout.write(`${JSON.stringify(store.getTask(taskId), null, 2)}\n`);
    return;
  }
  if (!['approve', 'request-changes', 'accept'].includes(action) || !taskId) {
    throw new Error('Usage: node broker.mjs owner list | show <id> | approve <id> | request-changes <id> <reason> | accept <id>');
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