import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const validatorPath = fileURLToPath(new URL('../validate-mode.mjs', import.meta.url));

function runValidator(qaMode) {
  return spawnSync(process.execPath, [validatorPath], {
    encoding: 'utf8',
    env: { ...process.env, QA_MODE: qaMode },
  });
}

test('accepts the supported full and affected QA modes', () => {
  for (const qaMode of ['full', 'affected']) {
    const result = runValidator(qaMode);
    assert.equal(result.status, 0, `${qaMode} should pass validation: ${result.stderr}`);
  }
});

test('rejects an unsupported QA mode with a useful error', () => {
  const result = runValidator('unexpected');

  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /QA_MODE must be either "full" or "affected"/);
});