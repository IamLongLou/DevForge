import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { BrokerStore } from './broker.mjs';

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
  assert.ok(!names.includes('approve_task'));

  const created = await send({
    jsonrpc: '2.0',
    id: 3,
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
    id: 4,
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