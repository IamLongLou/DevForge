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

test('writes project and cache paths when invoked as the workflow validator', () => {
  requireValidator();
  const dev = runValidator('full', 'dev');
  const v2 = runValidator('full', 'v2');

  assert.equal(dev.status, 0, dev.stderr);
  assert.equal(dev.stdout, 'project_path=projects/software-factory/multi-ai-chat-desktop[DEV]\ncache_dependency_path=projects/software-factory/multi-ai-chat-desktop*/pnpm-lock.yaml\n');
  assert.equal(v2.status, 0, v2.stderr);
  assert.equal(v2.stdout, 'project_path=projects/software-factory/multi-ai-chat-desktop-v2\ncache_dependency_path=projects/software-factory/multi-ai-chat-desktop-v2/pnpm-lock.yaml\n');
});