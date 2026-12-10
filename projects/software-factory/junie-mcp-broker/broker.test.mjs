import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { BrokerStore, createMcpMessageHandler, WORKER_ONLINE_TIMEOUT_MS } from './broker.mjs';
import { dispatchNextTask, parseArguments, runJunieCli, startWorkerHeartbeat } from './dispatcher.mjs';
import { createDashboardServer } from './dashboard.mjs';

const testDirectory = fileURLToPath(new URL('.', import.meta.url));

function temporaryDatabase() {
  const directory = mkdtempSync(path.join(tmpdir(), 'devforge-junie-broker-'));
  return {
    path: path.join(directory, 'broker.sqlite'),
    cleanup: () => rmSync(directory, { recursive: true, force: true }),
  };
}

function proposedTask(store) {
  return store.createTask({
    title: 'Review adapter behavior',
    description: 'Check the adapter implementation and report findings.',
    acceptance_criteria: ['Report the relevant files', 'Include verification results'],
    created_by: 'coordinator',
  });
}

test('owner approval gates claiming and accepting work, with changes returned to the worker', (t) => {
  const database = temporaryDatabase();
  const store = new BrokerStore(database.path);
  t.after(() => {
    store.close();
    database.cleanup();
  });
  const task = proposedTask(store);

  assert.equal(task.status, 'proposed');
  assert.throws(() => store.claimTask(task.id, 'worker-a'), /Only approved tasks can be claimed/);

  store.approveTask(task.id);
  const claimed = store.claimTask(task.id, 'worker-a');
  assert.equal(claimed.status, 'claimed');
  assert.equal(claimed.assigned_to, 'worker-a');
  assert.throws(() => store.claimTask(task.id, 'worker-b'), /Only approved tasks can be claimed/);

  store.postUpdate(task.id, 'worker-a', 'Reviewed the adapter and started the report.');
  const submitted = store.submitResult(task.id, 'worker-a', 'Review complete.', ['src/adapter.ts']);
  assert.equal(submitted.status, 'submitted');
  assert.throws(() => store.acceptTask(task.id + '-missing'), /was not found/);

  store.requestChanges(task.id, 'Please include a test result.');
  const resubmitted = store.submitResult(task.id, 'worker-a', 'Added the requested verification.', []);
  assert.equal(resubmitted.status, 'submitted');
  const accepted = store.acceptTask(task.id);
  assert.equal(accepted.status, 'accepted');
  assert.equal(accepted.events.filter((event) => event.actor === 'owner').length, 3);
});

test('manager plans delegate tasks and support worker questions without accepting results', (t) => {
  const database = temporaryDatabase();
  const store = new BrokerStore(database.path);
  t.after(() => {
    store.close();
    database.cleanup();
  });

  const plan = store.createManagerPlan({
    goal: 'Review the adapter behavior and summarize the findings.',
    created_by: 'manager',
    tasks: [{
      title: 'Review adapter behavior',
      description: 'Inspect the adapter and report its behavior.',
      acceptance_criteria: ['Include relevant files and verification results'],
    }],
  });
  assert.equal(plan.status, 'proposed');
  assert.equal(plan.tasks.length, 1);
  assert.equal(plan.tasks[0].status, 'proposed');
  assert.throws(() => store.claimTask(plan.tasks[0].id, 'worker-a'), /Only approved tasks can be claimed/);

  const approvedPlan = store.approveManagerPlan(plan.id);
  assert.equal(approvedPlan.status, 'active');
  assert.equal(approvedPlan.tasks[0].status, 'approved');

  const claimed = store.claimTask(approvedPlan.tasks[0].id, 'worker-a');
  assert.equal(claimed.status, 'claimed');
  const question = store.askManager(claimed.id, 'worker-a', 'Should I include the legacy adapter?');
  assert.equal(question.status, 'pending');
  assert.equal(store.listManagerInbox(plan.id)[0].question, 'Should I include the legacy adapter?');

  store.markQuestionForUser(question.id, 'Should the legacy adapter be included in this review?');
  assert.equal(store.getOrchestration(plan.id).status, 'needs_user');
  store.answerQuestion(question.id, 'Yes, include the legacy adapter.');
  const answer = store.waitForQuestionAnswer(question.id, 'worker-a', 1_000);
  assert.equal(answer.status, 'answered');
  assert.equal(answer.answer, 'Yes, include the legacy adapter.');

  store.postUpdate(claimed.id, 'worker-a', 'Included the legacy adapter in the review.');
  store.submitResult(claimed.id, 'worker-a', 'Review complete.', ['src/adapter.ts']);
  const completed = store.completeOrchestration(plan.id, 'The adapter review is complete.');
  assert.equal(completed.status, 'completed');
  assert.equal(completed.final_summary, 'The adapter review is complete.');
  assert.equal(store.getTask(claimed.id).status, 'submitted');
});

test('manager orchestration tools are callable over MCP and require a plan approval step', (t) => {
  const database = temporaryDatabase();
  const store = new BrokerStore(database.path);
  t.after(() => {
    store.close();
    database.cleanup();
  });
  const handle = createMcpMessageHandler(store);
  handle({
    jsonrpc: '2.0',
    id: 1,
    method: 'initialize',
    params: { protocolVersion: '2025-11-25' },
  });
  handle({ jsonrpc: '2.0', method: 'notifications/initialized' });

  const created = handle({
    jsonrpc: '2.0',
    id: 2,
    method: 'tools/call',
    params: {
      name: 'manager_create_plan',
      arguments: {
        goal: 'Review the broker safely.',
        tasks: [{
          title: 'Inspect broker',
          description: 'Read the broker and summarize its behavior.',
          acceptance_criteria: ['Include the main files'],
        }],
      },
    },
  });
  const plan = JSON.parse(created.result.content[0].text);
  assert.equal(plan.status, 'proposed');

  const approved = handle({
    jsonrpc: '2.0',
    id: 3,
    method: 'tools/call',
    params: { name: 'manager_approve_plan', arguments: { orchestration_id: plan.id } },
  });
  assert.equal(JSON.parse(approved.result.content[0].text).tasks[0].status, 'approved');
});

test('dashboard exposes read-only local status endpoints', async (t) => {
  const database = temporaryDatabase();
  const store = new BrokerStore(database.path);
  const plan = store.createManagerPlan({
    goal: 'Track this plan on the dashboard.',
    tasks: [{
      title: 'Read project status',
      description: 'Inspect the current state.',
      acceptance_criteria: ['Return a short status'],
    }],
  });
  const server = createDashboardServer({ store });
  t.after(async () => {
    await new Promise((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
      server.closeAllConnections();
    });
    store.close();
    database.cleanup();
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;

  const page = await fetch(baseUrl);
  assert.equal(page.status, 200);
  assert.match(await page.text(), /Bảng điều khiển DevForge Broker/);

  const post = await fetch(`${baseUrl}/api/orchestrations`, { method: 'POST' });
  assert.equal(post.status, 405);
  await post.arrayBuffer();
  const orchestrations = await fetch(`${baseUrl}/api/orchestrations`);
  const plans = await orchestrations.json();
  assert.equal(plans.length, 1);
  assert.equal(plans[0].id, plan.id);
  assert.equal(plans[0].status, 'proposed');
  const details = await fetch(`${baseUrl}/api/orchestrations/${plan.id}`);
  const orchestration = await details.json();
  assert.equal(orchestration.tasks[0].title, 'Read project status');
  assert.equal(orchestration.tasks[0].status, 'proposed');
});

test('manager wait returns when a task event arrives after its cursor', (t) => {
  const database = temporaryDatabase();
  const store = new BrokerStore(database.path);
  t.after(() => {
    store.close();
    database.cleanup();
  });

  const plan = store.createManagerPlan({
    goal: 'Inspect one adapter.',
    tasks: [{
      title: 'Inspect adapter',
      description: 'Inspect the adapter implementation.',
      acceptance_criteria: ['Report findings'],
    }],
  });
  const approvedPlan = store.approveManagerPlan(plan.id);
  const cursor = approvedPlan.event_cursor;
  store.claimTask(approvedPlan.tasks[0].id, 'worker-a');

  const update = store.waitForOrchestrationUpdates(plan.id, cursor, 1_000);
  assert.equal(update.changed, true);
  assert.ok(update.event_cursor > cursor);
  assert.equal(update.tasks[0].assigned_to, 'worker-a');
});

test('separate MCP processes see the same SQLite tasks and owner actions are not MCP tools', async (t) => {
  const database = temporaryDatabase();
  const child = spawn(process.execPath, [path.join(testDirectory, 'broker.mjs')], {
    env: { ...process.env, DEVFORGE_BROKER_DB: database.path },
    stdio: ['pipe', 'pipe', 'pipe'],
  });
  const lines = createInterface({ input: child.stdout, crlfDelay: Infinity });
  const responses = [];
  const waiting = [];
  lines.on('line', (line) => {
    const response = JSON.parse(line);
    const resolve = waiting.shift();
    if (resolve) resolve(response);
    else responses.push(response);
  });
  t.after(async () => {
    lines.close();
    if (child.exitCode === null) {
      child.stdin.end();
      await once(child, 'exit');
    }
    database.cleanup();
  });

  const send = (message) => new Promise((resolve, reject) => {
    const existing = responses.shift();
    if (existing) {
      resolve(existing);
      return;
    }
    waiting.push(resolve);
    child.stdin.write(`${JSON.stringify(message)}\n`, (error) => {
      if (error) reject(error);
    });
  });

  const initialized = await send({
    jsonrpc: '2.0',
    id: 1,
    method: 'initialize',
    params: { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'test', version: '1' } },
  });
  assert.equal(initialized.result.protocolVersion, '2025-11-25');
  child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' })}\n`);

  const listed = await send({ jsonrpc: '2.0', id: 2, method: 'tools/list' });
  const names = listed.result.tools.map((tool) => tool.name);
  assert.ok(names.includes('create_task'));
  assert.ok(names.includes('submit_result'));
  assert.ok(names.includes('worker_heartbeat'));
  assert.ok(names.includes('list_workers'));
  assert.ok(!names.includes('approve_task'));

  const heartbeat = await send({
    jsonrpc: '2.0',
    id: 3,
    method: 'tools/call',
    params: { name: 'worker_heartbeat', arguments: { worker_id: 'mcp-worker', worker_name: 'MCP worker' } },
  });
  assert.equal(JSON.parse(heartbeat.result.content[0].text).online, true);
  const workers = await send({
    jsonrpc: '2.0',
    id: 4,
    method: 'tools/call',
    params: { name: 'list_workers', arguments: {} },
  });
  assert.equal(JSON.parse(workers.result.content[0].text)[0].worker_id, 'mcp-worker');

  const created = await send({
    jsonrpc: '2.0',
    id: 5,
    method: 'tools/call',
    params: {
      name: 'create_task',
      arguments: {
        title: 'Shared proposal',
        description: 'Visible to all connected sessions.',
        acceptance_criteria: ['The task is stored.'],
      },
    },
  });
  const task = JSON.parse(created.result.content[0].text);
  assert.equal(task.status, 'proposed');

  const deniedClaim = await send({
    jsonrpc: '2.0',
    id: 6,
    method: 'tools/call',
    params: { name: 'claim_task', arguments: { task_id: task.id, worker_id: 'worker-a' } },
  });
  assert.equal(deniedClaim.result.isError, true);

  const ownerStore = new BrokerStore(database.path);
  try {
    assert.equal(ownerStore.getTask(task.id).title, 'Shared proposal');
  } finally {
    ownerStore.close();
  }
});

test('dispatcher only runs approved tasks and submits the worker response for owner review', async (t) => {
  const database = temporaryDatabase();
  const store = new BrokerStore(database.path);
  t.after(() => {
    store.close();
    database.cleanup();
  });
  const task = proposedTask(store);
  let workerInput;

  const idle = await dispatchNextTask({
    store,
    workerId: 'junie-lite-1',
    command: 'junie',
    model: 'junie-lite',
    workspace: testDirectory,
    timeoutMs: 10_000,
    runWorker: async () => { throw new Error('Unapproved tasks must not launch.'); },
  });
  assert.equal(idle.status, 'idle');
  assert.equal(store.getTask(task.id).status, 'proposed');

  store.approveTask(task.id);
  const result = await dispatchNextTask({
    store,
    workerId: 'junie-lite-1',
    command: 'junie',
    model: 'junie-lite',
    workspace: testDirectory,
    timeoutMs: 10_000,
    runWorker: async (input) => {
      workerInput = input;
      return '\u001b[38;5;247m- DISPATCHER_RESULT_JSON: {"summary":"Reviewed the adapter.","files":["src/adapter.ts"]}\u001b[0m';
    },
  });

  assert.equal(result.status, 'submitted');
  assert.equal(result.task.status, 'submitted');
  assert.equal(result.task.assigned_to, 'junie-lite-1');
  assert.deepEqual(result.task.result, { summary: 'Reviewed the adapter.', files: ['src/adapter.ts'] });
  assert.equal(store.listWorkers()[0].worker_id, 'junie-lite-1');
  assert.match(workerInput.prompt, /Task description:/);
  assert.match(workerInput.prompt, /Acceptance criteria:/);
  assert.equal(workerInput.model, 'junie-lite');
});

test('dispatcher submits worker failures for owner review and can resume only after changes are requested', async (t) => {
  const database = temporaryDatabase();
  const store = new BrokerStore(database.path);
  t.after(() => {
    store.close();
    database.cleanup();
  });
  const task = proposedTask(store);
  store.approveTask(task.id);

  const failed = await dispatchNextTask({
    store,
    workerId: 'junie-lite-1',
    command: 'junie',
    model: 'junie-lite',
    workspace: testDirectory,
    timeoutMs: 10_000,
    runWorker: async () => { throw new Error('CLI exited with code 1.'); },
  });
  assert.equal(failed.status, 'failed');
  assert.equal(failed.task.status, 'submitted');
  assert.match(failed.task.result.summary, /CLI exited with code 1/);

  store.requestChanges(task.id, 'Retry after fixing the CLI setup.');
  const retried = await dispatchNextTask({
    store,
    workerId: 'junie-lite-1',
    command: 'junie',
    model: 'junie-lite',
    workspace: testDirectory,
    timeoutMs: 10_000,
    runWorker: async () => 'DISPATCHER_RESULT_JSON: {"summary":"Completed after retry.","files":[]} ',
  });
  assert.equal(retried.status, 'submitted');
  assert.equal(retried.task.status, 'submitted');
  assert.equal(retried.task.result.summary, 'Completed after retry.');
});

test('dispatcher submits a task failure if its initial heartbeat cannot be recorded', async (t) => {
  const database = temporaryDatabase();
  const store = new BrokerStore(database.path);
  t.after(() => {
    store.close();
    database.cleanup();
  });
  const task = proposedTask(store);
  store.approveTask(task.id);
  const heartbeatWorker = store.heartbeatWorker.bind(store);
  store.heartbeatWorker = () => { throw new Error('Heartbeat storage unavailable.'); };

  const result = await dispatchNextTask({
    store,
    workerId: 'junie-lite-1',
    command: 'junie',
    model: 'junie-lite',
    workspace: testDirectory,
    timeoutMs: 10_000,
    runWorker: async () => { throw new Error('Worker should not launch.'); },
  });

  store.heartbeatWorker = heartbeatWorker;
  assert.equal(result.status, 'failed');
  assert.equal(result.task.status, 'submitted');
  assert.match(result.task.result.summary, /Heartbeat storage unavailable/);
});

test('dispatcher requires an explicit CLI model instead of using Junie Default', () => {
  assert.throws(() => parseArguments([], {}), /Set JUNIE_MODEL or pass --model/);
  assert.throws(() => parseArguments(['--model', 'junie-lite', '--acknowledge-cli-terminal-access'], {}), /--workspace/);
  assert.throws(() => parseArguments(['--model', 'junie-lite', '--workspace', testDirectory], {}), /do not use RustRover approval/);
  const options = parseArguments([
    '--model', 'junie-lite',
    '--workspace', testDirectory,
    '--acknowledge-cli-terminal-access',
  ], {});
  assert.equal(options.model, 'junie-lite');
  assert.equal(options.workspace, path.resolve(testDirectory));
  assert.equal(options.acknowledgeCliTerminalAccess, true);
  assert.throws(() => parseArguments(['--model', 'Junie Lite'], {}), /model ID must contain only/);
});

test('Windows dispatcher starts a batch CLI without DEP0190', { skip: process.platform !== 'win32' }, async (t) => {
  const directory = mkdtempSync(path.join(tmpdir(), 'devforge junie dispatcher-'));
  const command = path.join(directory, 'fake junie.cmd');
  writeFileSync(command, '@echo off\r\necho fixture-response\r\n', 'utf8');
  t.after(() => rmSync(directory, { recursive: true, force: true }));

  const warnings = [];
  const onWarning = (warning) => warnings.push(warning);
  process.on('warning', onWarning);
  try {
    const output = await runJunieCli({
      command,
      model: 'junie-lite',
      prompt: 'fixture prompt',
      workspace: directory,
      timeoutMs: 5_000,
    });
    assert.equal(output, 'fixture-response');
    assert.ok(!warnings.some((warning) => warning.code === 'DEP0190'));
  } finally {
    process.off('warning', onWarning);
  }
});

test('worker heartbeat records presence and marks stale workers offline', (t) => {
  const database = temporaryDatabase();
  const store = new BrokerStore(database.path);
  t.after(() => {
    store.close();
    database.cleanup();
  });

  const firstHeartbeat = store.heartbeatWorker('worker-a', 'Build agent');
  const lastHeartbeat = Date.parse(firstHeartbeat.last_heartbeat_at);
  assert.equal(firstHeartbeat.worker_name, 'Build agent');
  assert.equal(firstHeartbeat.online, true);
  assert.equal(store.listWorkers({ now: lastHeartbeat + WORKER_ONLINE_TIMEOUT_MS })[0].online, true);
  assert.equal(store.listWorkers({ now: lastHeartbeat + WORKER_ONLINE_TIMEOUT_MS + 1 })[0].online, false);

  const refreshed = store.heartbeatWorker('worker-a');
  assert.equal(refreshed.worker_name, 'Build agent');
  assert.equal(refreshed.first_seen_at, firstHeartbeat.first_seen_at);
  assert.ok(Date.parse(refreshed.last_heartbeat_at) >= lastHeartbeat);
});

test('owner workers command lists workers known to the shared broker', (t) => {
  const database = temporaryDatabase();
  const store = new BrokerStore(database.path);
  store.heartbeatWorker('worker-a', 'Build agent');
  store.close();
  t.after(() => database.cleanup());

  const result = spawnSync(process.execPath, [path.join(testDirectory, 'broker.mjs'), 'owner', 'workers'], {
    env: { ...process.env, DEVFORGE_BROKER_DB: database.path },
    encoding: 'utf8',
  });
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout).map(({ worker_id, worker_name, online }) => ({ worker_id, worker_name, online })), [
    { worker_id: 'worker-a', worker_name: 'Build agent', online: true },
  ]);
});

test('dispatcher refreshes worker presence periodically and stops when asked', async () => {
  let heartbeats = 0;
  const stop = startWorkerHeartbeat({
    store: { heartbeatWorker: () => { heartbeats += 1; } },
    workerId: 'worker-a',
    intervalMs: 2,
  });

  await new Promise((resolve) => setTimeout(resolve, 12));
  stop();
  const countWhenStopped = heartbeats;
  await new Promise((resolve) => setTimeout(resolve, 12));

  assert.ok(countWhenStopped >= 2);
  assert.equal(heartbeats, countWhenStopped);
});