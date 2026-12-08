import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import Ajv from 'ajv';
import { manifest, root } from '../contract.mjs';
import { supportedNodeRange } from '../environment.mjs';
import { getVerificationPlan } from '../../verify.mjs';

test('agent release manifest validates against its schema', () => {
  const schema = readJson(path.join(root, 'agent-release.schema.json'));
  const ajv = new Ajv({ allErrors: true, strict: true });
  ajv.addFormat('uri', {
    type: 'string',
    validate(value) {
      try {
        return Boolean(new URL(value));
      } catch {
        return false;
      }
    },
  });
  const validate = ajv.compile(schema);
  assert.equal(validate(manifest), true, JSON.stringify(validate.errors, null, 2));
});

test('manifest entrypoints and package scripts stay aligned', () => {
  const packageJson = readJson(path.join(root, 'package.json'));
  for (const [name, entrypoint] of Object.entries(manifest.entrypoints)) {
    assert.equal(entrypoint.argv[0], 'node');
    assert.equal(existsSync(path.join(root, entrypoint.argv[1])), true, `${name} entrypoint is missing`);
    assert.equal(packageJson.scripts[`agent:${name}`], entrypoint.argv.join(' '));
  }
  assert.equal(packageJson.scripts['agent:verify'], 'node --test scripts/agent/tests/*.test.mjs');
  assert.equal(packageJson.scripts.verify, 'node scripts/verify.mjs');
  assert.equal(getVerificationPlan('all').some(([command, args]) => command === 'pnpm' && args[0] === 'agent:verify'), true);
  assert.equal(packageJson.engines.node, supportedNodeRange);
  assert.equal(manifest.requirements.common.includes(`Node.js ${supportedNodeRange}`), true);
});

test('source launch contract does not bundle platform-specific Skills', () => {
  const schema = readJson(path.join(root, 'agent-release.schema.json'));
  const sourceDoc = readFileSync(path.join(root, 'docs', 'AGENT-READY-SOURCE-RELEASE.md'), 'utf8');
  const spec = readFileSync(path.join(root, 'docs', 'SPEC.md'), 'utf8');
  const sourceSpec = spec.slice(spec.indexOf('### 12.1 Agent-Ready Source Release'), spec.indexOf('\n## 13. Error handling'));

  assert.equal(manifest.skills, undefined);
  assert.equal(schema.properties.skills, undefined);
  assert.equal(existsSync(path.join(root, '.agents', 'skills', 'launch-multi-ai-chat')), false);
  assert.equal(existsSync(path.join(root, '.claude', 'skills', 'launch-multi-ai-chat')), false);
  assert.doesNotMatch(sourceDoc, /Codex|Claude Code|\.claude\/skills/);
  assert.doesNotMatch(sourceSpec, /Codex|Claude Code|Skill version|Skill instruction bodies|Codex UI metadata/);
});

test('contract declares explicit trust and host-change boundaries', () => {
  assert.equal(manifest.trust.invocation, 'explicit-only');
  assert.match(manifest.trust.warning, /JavaScript dependency lifecycle scripts/);
  assert.ok(manifest.permissions.requiresSeparateExplicitApproval.some((item) => item.includes('host toolchains')));
  assert.ok(manifest.permissions.requiresSeparateExplicitApproval.some((item) => item.includes('PATH')));
  assert.ok(manifest.permissions.deniedByAgent.some((item) => item.includes('automatic host rollback')));
  assert.equal(manifest.sideEffects.hostConfigurationByScripts.startsWith('none'), true);
  assert.equal(manifest.privacy.localOnly, true);
  assert.equal(manifest.runtime.launchLock, '.agent-runtime/launch.lock');
  assert.ok(manifest.entrypoints.stop.flags.includes('--clear-invalid-state'));
  for (const effect of manifest.sideEffects.repositoryLocal) {
    assert.ok(effect.evidence.length > 0);
    for (const evidencePath of effect.evidence) {
      const relative = path.relative(path.join(root, effect.path), path.join(root, evidencePath));
      assert.equal(relative === '' || (!relative.startsWith('..') && !path.isAbsolute(relative)), true);
    }
  }
});

test('README exposes the Agent contract boundary', () => {
  const source = readFileSync(path.join(root, 'README.md'), 'utf8');
  assert.match(source, /agent-release\.json/);
  assert.match(source, /AGENT-READY-SOURCE-RELEASE\.md/);
  assert.match(source, /launch\.mjs --wait --timeout-ms 600000 --json/);
  assert.match(source, /Docker/i);
  assert.equal(source.includes(`Node.js ${supportedNodeRange}`), true);
});

test('lifecycle scripts contain no host package-manager or privilege escalation command', () => {
  const lifecycleFiles = ['doctor.mjs', 'audit.mjs', 'launch.mjs', 'status.mjs', 'stop.mjs'];
  const forbidden = /(?:winget\s+install|brew\s+install|apt(?:-get)?\s+install|rustup\s+install|npm\s+(?:install|i)\s+(?:--global|-g)|pnpm\s+(?:add|install)\s+(?:--global|-g)|\bsudo\b|Start-Process\s+[^\n]*-Verb\s+RunAs)/i;
  for (const file of lifecycleFiles) {
    const source = readFileSync(path.join(root, 'scripts', 'agent', file), 'utf8');
    assert.doesNotMatch(source, forbidden, `${file} must not mutate host prerequisites`);
  }
});

function readJson(filePath) {
  return JSON.parse(readFileSync(filePath, 'utf8'));
}
