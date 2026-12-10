import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const validatorPath = fileURLToPath(new URL('../validate-inputs.mjs', import.meta.url));

function runValidator(qaMode, qaTarget) {
  const env = { ...process.env, QA_MODE: qaMode, QA_TARGET: qaTarget };
  delete env.GITHUB_OUTPUT;

  return spawnSync(process.execPath, [validatorPath], {
    encoding: 'utf8',
    env,
  });
}

test('resolves supported modes and targets to the exact DEV and V2 project paths', () => {
  const dev = runValidator('affected', 'dev');
  const v2 = runValidator('full', 'v2');

  assert.equal(dev.status, 0, dev.stderr);
  assert.match(dev.stdout, /project_path=projects\/software-factory\/multi-ai-chat-desktop\[DEV\]/);
  assert.equal(v2.status, 0, v2.stderr);
  assert.match(v2.stdout, /project_path=projects\/software-factory\/multi-ai-chat-desktop-v2/);
});

test('rejects unsupported QA modes and targets instead of falling back to DEV', () => {
  const invalidMode = runValidator('unexpected', 'v2');
  const invalidTarget = runValidator('full', 'unexpected');

  assert.notEqual(invalidMode.status, 0);
  assert.match(invalidMode.stderr, /QA_MODE must be either "full" or "affected"/);
  assert.notEqual(invalidTarget.status, 0);
  assert.match(invalidTarget.stderr, /QA_TARGET must be either "dev" or "v2"/);
});