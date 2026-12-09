import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const validatorPath = fileURLToPath(new URL('../validate-inputs.mjs', import.meta.url));
const validatorModule = await import('../validate-inputs.mjs').catch(() => undefined);

function requireValidator() {
  assert.ok(validatorModule, 'the shared QA input validator must be available');
  return validatorModule;
}

function runValidator(qaMode, qaTarget) {
  const env = { ...process.env, QA_MODE: qaMode, QA_TARGET: qaTarget };
  delete env.GITHUB_OUTPUT;

  return spawnSync(process.execPath, [validatorPath], {
    encoding: 'utf8',
    env,
  });
}

test('resolves supported modes and targets to the exact DEV and V2 project paths', () => {
  const { validateQaInputs } = requireValidator();

  assert.equal(validateQaInputs('affected', 'dev'), 'projects/software-factory/multi-ai-chat-desktop[DEV]');
  assert.equal(validateQaInputs('full', 'v2'), 'projects/software-factory/multi-ai-chat-desktop-v2');
});

test('rejects unsupported QA modes and targets instead of falling back to DEV', () => {
  const { validateQaInputs } = requireValidator();

  assert.throws(() => validateQaInputs('unexpected', 'v2'), /QA_MODE must be either "full" or "affected"/);
  assert.throws(() => validateQaInputs('full', 'unexpected'), /QA_TARGET must be either "dev" or "v2"/);
});

test('writes the resolved project path when invoked as the workflow validator', () => {
  requireValidator();
  const result = runValidator('full', 'v2');

  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout, 'project_path=projects/software-factory/multi-ai-chat-desktop-v2\n');
});