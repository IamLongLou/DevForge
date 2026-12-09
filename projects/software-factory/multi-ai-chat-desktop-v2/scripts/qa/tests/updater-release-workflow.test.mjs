import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it } from 'node:test';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const repositoryRoot = path.resolve(projectRoot, '../../..');
const workflowPath = path.join(repositoryRoot, '.github', 'workflows', 'multi-ai-chat-release.yml');
const updaterConfig = JSON.parse(readFileSync(path.join(projectRoot, 'src-tauri', 'tauri.conf.json'), 'utf8'));

function readReleaseWorkflow() {
  assert.ok(existsSync(workflowPath), 'the monorepo release workflow must exist at the repository root');
  return readFileSync(workflowPath, 'utf8');
}

describe('monorepo release updater', () => {
  it('uses the DevForge manifest for signed production updater artifacts', () => {
    assert.equal(updaterConfig.bundle.createUpdaterArtifacts, true);
    assert.deepEqual(updaterConfig.plugins.updater.endpoints, [
      'https://github.com/IamLongLou/DevForge/releases/download/multi-ai-chat-desktop-updates/latest.json',
    ]);
    assert.ok(updaterConfig.plugins.updater.pubkey);
  });

  it('builds versioned releases from the v2 project as signed drafts', () => {
    const workflow = readReleaseWorkflow();

    assert.match(workflow, /multi-ai-chat-desktop-v\*/);
    assert.match(workflow, /projects\/software-factory\/multi-ai-chat-desktop-v2/);
    assert.match(workflow, /tauri-apps\/tauri-action@[0-9a-f]{40}/);
    assert.match(workflow, /releaseDraft:\s*true/);
    assert.match(workflow, /uploadUpdaterJson:\s*true/);
    assert.match(workflow, /TAURI_SIGNING_PRIVATE_KEY/);
    assert.match(workflow, /max-parallel:\s*1/);
    assert.doesNotMatch(workflow, /tauri\.dev\.conf\.json|--features\s+dev/);
  });

  it('updates the dedicated manifest only after a versioned release is published', () => {
    const workflow = readReleaseWorkflow();

    assert.match(workflow, /release:\s*\n\s*types:\s*\[\s*published\s*\]/);
    assert.match(workflow, /multi-ai-chat-desktop-updates/);
    assert.match(workflow, /contents:\s*write/);
  });
});