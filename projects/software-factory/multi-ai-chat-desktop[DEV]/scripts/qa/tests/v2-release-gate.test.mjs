import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const devRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const repoRoot = path.resolve(devRoot, '../../..');
const headlessQa = readFileSync(path.join(repoRoot, '.github', 'workflows', 'headless-qa.yml'), 'utf8');
const release = readFileSync(path.join(repoRoot, '.github', 'workflows', 'multi-ai-chat-release.yml'), 'utf8');

function getJobBlock(workflow, jobName) {
  const lines = workflow.split(/\r?\n/);
  const start = lines.findIndex((line) => line === `  ${jobName}:`);
  if (start === -1) return '';

  const end = lines.findIndex((line, index) => index > start && /^  [A-Za-z0-9_-]+:$/.test(line));
  return lines.slice(start, end === -1 ? lines.length : end).join('\n');
}

test('keeps DEV as the default reusable QA target and exposes V2 explicitly', () => {
  assert.match(headlessQa, /qa_target:[\s\S]*?default: dev/);
  assert.match(headlessQa, /options:[\s\S]*?- dev[\s\S]*?- v2/);
  assert.match(headlessQa, /QA_TARGET: \$\{\{ inputs\.qa_target \}\}/);
});

test('runs full V2 QA before release verification, builds, and updater publication', () => {
  const qaJob = getJobBlock(release, 'headless-qa');
  const verifyJob = getJobBlock(release, 'verify');
  const buildJob = getJobBlock(release, 'build');
  const manifestJob = getJobBlock(release, 'publish-updater-manifest');

  assert.match(qaJob, /uses: \.\/\.github\/workflows\/headless-qa\.yml/);
  assert.match(qaJob, /qa_mode: full/);
  assert.match(qaJob, /qa_target: v2/);
  assert.match(verifyJob, /needs: headless-qa/);
  assert.match(buildJob, /needs: verify/);
  assert.match(manifestJob, /needs: headless-qa/);
});