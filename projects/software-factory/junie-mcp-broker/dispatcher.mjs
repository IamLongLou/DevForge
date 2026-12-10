import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BrokerStore, WORKER_HEARTBEAT_INTERVAL_MS } from './broker.mjs';

const MAX_CAPTURED_OUTPUT = 64_000;
const MAX_RESULT_LENGTH = 8_000;

function appendOutput(current, chunk) {
  return `${current}${chunk.toString('utf8')}`.slice(-MAX_CAPTURED_OUTPUT);
}

function boundedText(value, maxLength) {
  const text = String(value).trim();
  return text.length > maxLength ? `${text.slice(0, maxLength - 1)}…` : text;
}

export function buildWorkerPrompt(task) {
  const criteria = task.acceptance_criteria.map((criterion) => `- ${criterion}`).join('\n');
  return [
    'You are a Junie Lite CLI worker executing one Owner-approved task from the DevForge broker.',
    `Task ID: ${task.id}`,
    `Title: ${task.title}`,
    '',
    'Task description:',
    task.description,
    '',
    'Acceptance criteria:',
    criteria,
    '',
    'Work only on this task in the current project. Do not approve tasks, commit, merge, publish, or deploy.',
    'When finished, respond with a concise summary and end with exactly one single-line marker:',
    'DISPATCHER_RESULT_JSON: {"summary":"...","files":["relative/path"]}',
    'Use an empty files array when no project files changed. Do not include secrets in the response.',
  ].join('\n');
}

function parseWorkerResult(output) {
  const text = (typeof output === 'string' ? output : String(output?.stdout ?? ''))
    .replace(/\u001b\[[0-?]*[ -/]*[@-~]/g, '')
    .trim();
  const markerPrefix = 'DISPATCHER_RESULT_JSON:';
  const markerLine = text.split(/\r?\n/).reverse().find((line) => line.includes(markerPrefix));
  if (markerLine) {
    try {
      const marker = markerLine.slice(markerLine.indexOf(markerPrefix) + markerPrefix.length).trim();
      const parsed = JSON.parse(marker);
      if (typeof parsed.summary === 'string' && parsed.summary.trim()) {
        const files = Array.isArray(parsed.files)
          ? parsed.files.filter((file) => typeof file === 'string' && file.trim()).slice(0, 100).map((file) => boundedText(file, 500))
          : [];
        return { summary: boundedText(parsed.summary, MAX_RESULT_LENGTH), files };
      }
    } catch {
      // Fall back to the captured CLI response when the worker marker is malformed.
    }
  }

  return {
    summary: boundedText(text || 'Junie CLI completed without returning a response.', MAX_RESULT_LENGTH),
    files: [],
  };
}

export function parseArguments(args, env = process.env) {
  const options = {
    workerId: env.DEVFORGE_WORKER_ID || 'junie-lite-cli-worker',
    command: env.JUNIE_CLI || 'junie',
    model: env.JUNIE_MODEL || '',
    workspace: null,
    taskId: null,
    watch: false,
    acknowledgeCliTerminalAccess: false,
    pollIntervalMs: 5_000,
    timeoutMs: 60 * 60 * 1_000,
    help: false,
  };

  for (let index = 0; index < args.length; index += 1) {
    const argument = args[index];
    if (argument === '--help' || argument === '-h') options.help = true;
    else if (argument === '--watch') options.watch = true;
    else if (argument === '--acknowledge-cli-terminal-access') options.acknowledgeCliTerminalAccess = true;
    else if (['--worker-id', '--junie-cli', '--model', '--workspace', '--task-id', '--poll-interval-ms', '--timeout-ms'].includes(argument)) {
      const value = args[index + 1];
      if (!value || value.startsWith('--')) throw new Error(`${argument} requires a value.`);
      index += 1;
      if (argument === '--worker-id') options.workerId = value;
      else if (argument === '--junie-cli') options.command = value;
      else if (argument === '--model') options.model = value;
      else if (argument === '--workspace') options.workspace = path.resolve(value);
      else if (argument === '--task-id') options.taskId = value;
      else if (argument === '--poll-interval-ms') options.pollIntervalMs = Number(value);
      else if (argument === '--timeout-ms') options.timeoutMs = Number(value);
    } else {
      throw new Error(`Unknown option: ${argument}`);
    }
  }

  if (options.help) return options;
  if (!options.model) throw new Error('Set JUNIE_MODEL or pass --model with a model ID available to your Junie CLI.');
  if (!/^[A-Za-z0-9][A-Za-z0-9._:-]*$/.test(options.model)) {
    throw new Error('The model ID must contain only letters, numbers, dots, underscores, colons, or hyphens.');
  }
  if (!options.workspace) throw new Error('Pass --workspace with a dedicated worker workspace; implicit workspace selection is disabled.');
  if (!options.acknowledgeCliTerminalAccess) {
    throw new Error('Junie CLI non-interactive workers retain terminal tools and do not use RustRover approval. Pass --acknowledge-cli-terminal-access only after reviewing this permission boundary.');
  }
  if (!Number.isFinite(options.pollIntervalMs) || options.pollIntervalMs < 250) {
    throw new Error('--poll-interval-ms must be at least 250.');
  }
  if (!Number.isFinite(options.timeoutMs) || options.timeoutMs < 1_000) {
    throw new Error('--timeout-ms must be at least 1000.');
  }
  return options;
}

export function runJunieCli({ command, model, prompt, workspace, timeoutMs }) {
  return new Promise((resolve, reject) => {
    const args = ['--model', model, '--input-format', 'text'];
    const spawnCommand = process.platform === 'win32' ? (process.env.ComSpec || 'cmd.exe') : command;
    const spawnArgs = process.platform === 'win32' ? ['/d', '/s', '/c', 'call', command, ...args] : args;
    const child = spawn(spawnCommand, spawnArgs, {
      cwd: workspace,
      shell: false,
      windowsHide: true,
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    let settled = false;
    let timedOut = false;

    const finish = (error, output) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      if (error) reject(error);
      else resolve(output);
    };

    child.stdout.on('data', (chunk) => { stdout = appendOutput(stdout, chunk); });
    child.stderr.on('data', (chunk) => { stderr = appendOutput(stderr, chunk); });
    child.on('error', (error) => finish(error));
    child.on('close', (code, signal) => {
      if (code === 0 && !timedOut) finish(null, stdout.trim() || stderr.trim());
      else {
        const reason = timedOut ? `Junie CLI exceeded the ${timeoutMs} ms timeout.` : `Junie CLI exited with code ${code ?? signal}.`;
        const error = new Error([reason, stderr.trim()].filter(Boolean).join('\n'));
        error.output = stdout.trim();
        finish(error);
      }
    });

    const timeout = setTimeout(() => {
      timedOut = true;
      child.kill();
    }, timeoutMs);
    child.stdin.on('error', (error) => finish(error));
    child.stdin.end(prompt);
  });
}

function findNextTask(store, workerId, taskId) {
  if (taskId) {
    const task = store.getTask(taskId);
    if (task.status === 'approved') return task;
    if (task.status === 'changes_requested' && task.assigned_to === workerId) return task;
    throw new Error(`Task ${taskId} is not approved or returned to worker ${workerId}.`);
  }

  const approved = store.listTasks('approved');
  const returned = store.listTasks('changes_requested').filter((task) => task.assigned_to === workerId);
  return [...approved, ...returned].sort((left, right) => left.created_at.localeCompare(right.created_at))[0] ?? null;
}

export function startWorkerHeartbeat({ store, workerId, intervalMs = WORKER_HEARTBEAT_INTERVAL_MS }) {
  if (!Number.isFinite(intervalMs) || intervalMs <= 0) throw new Error('Heartbeat interval must be a positive number.');
  const heartbeat = () => {
    try {
      store.heartbeatWorker(workerId);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown heartbeat error.';
      process.stderr.write(`Worker heartbeat failed: ${message}\n`);
    }
  };
  store.heartbeatWorker(workerId);
  const timer = setInterval(heartbeat, intervalMs);
  timer.unref();
  return () => clearInterval(timer);
}

export async function dispatchNextTask({ store, workerId, command, model, workspace, timeoutMs, taskId, runWorker = runJunieCli, maintainHeartbeat = true }) {
  const task = findNextTask(store, workerId, taskId);
  if (!task) return { status: 'idle' };

  let assignedTask = task;
  if (task.status === 'approved') {
    try {
      assignedTask = store.claimTask(task.id, workerId);
    } catch (error) {
      return { status: 'skipped', taskId: task.id, reason: error instanceof Error ? error.message : 'Task could not be claimed.' };
    }
  }

  store.postUpdate(task.id, workerId, 'Dispatcher started a Junie CLI worker for this Owner-approved task.');
  const prompt = buildWorkerPrompt(assignedTask);
  let stopHeartbeat = () => {};
  try {
    if (maintainHeartbeat) stopHeartbeat = startWorkerHeartbeat({ store, workerId });
    const output = await runWorker({ command, model, prompt, workspace, timeoutMs, task: assignedTask });
    const result = parseWorkerResult(output);
    const submittedTask = store.submitResult(task.id, workerId, result.summary, result.files);
    return { status: 'submitted', task: submittedTask };
  } catch (error) {
    const details = [error instanceof Error ? error.message : 'Junie CLI worker failed.', error?.output].filter(Boolean).join('\n');
    const summary = boundedText(`Junie CLI worker failed. Owner review is required before retrying.\n${details}`, MAX_RESULT_LENGTH);
    store.postUpdate(task.id, workerId, boundedText(`Worker execution failed: ${details || 'unknown error'}`, 2_000));
    const submittedTask = store.submitResult(task.id, workerId, summary, []);
    return { status: 'failed', task: submittedTask };
  } finally {
    stopHeartbeat();
  }
}

const HELP = `Junie Lite broker dispatcher\n\nUsage: npm run dispatch -- [options]\n\nOptions:\n  --model <id>             Junie CLI model ID (or set JUNIE_MODEL); required\n  --worker-id <id>          Broker worker identity\n  --junie-cli <command>     Junie CLI executable (or set JUNIE_CLI; default: junie)\n  --workspace <path>        Dedicated project/worktree; required\n  --acknowledge-cli-terminal-access\n                            Acknowledge that headless CLI terminal tools do not use IDE approval\n  --task-id <id>            Dispatch only this eligible task\n  --watch                   Poll for eligible tasks and run them sequentially\n  --poll-interval-ms <n>    Watch interval (default: 5000)\n  --timeout-ms <n>          Per-task worker timeout (default: 3600000)\n  --help                    Show this help\n\nOnly Owner-approved tasks and Owner-returned changes for this worker are eligible.\n`;

async function main() {
  const options = parseArguments(process.argv.slice(2));
  if (options.help) {
    process.stdout.write(HELP);
    return;
  }

  const store = new BrokerStore();
  let stopHeartbeat = () => {};
  try {
    if (options.watch) stopHeartbeat = startWorkerHeartbeat({ store, workerId: options.workerId });
    do {
      const outcome = await dispatchNextTask({ ...options, store, maintainHeartbeat: !options.watch });
      if (outcome.status !== 'idle') {
        process.stdout.write(`${JSON.stringify({ status: outcome.status, taskId: outcome.task?.id ?? outcome.taskId, reason: outcome.reason })}\n`);
      }
      if (!options.watch) break;
      if (outcome.status === 'idle' || outcome.status === 'skipped') {
        await new Promise((resolve) => setTimeout(resolve, options.pollIntervalMs));
      }
    } while (options.watch);
  } finally {
    stopHeartbeat();
    store.close();
  }
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  main().catch((error) => {
    process.stderr.write(`${error instanceof Error ? error.message : 'Dispatcher failed.'}\n`);
    process.exitCode = 1;
  });
}
