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

  it('builds versioned releases from the RELEASE project as signed drafts', () => {
    const workflow = readReleaseWorkflow();

    assert.match(workflow, /multi-ai-chat-desktop-v\*/);
    assert.match(workflow, /projects\/software-factory\/multi-ai-chat-desktop\[RELEASE\]/);
    assert.match(workflow, /tauri-apps\/tauri-action@[0-9a-f]{40}/);
    assert.match(workflow, /releaseDraft:\s*true/);
    assert.match(workflow, /uploadUpdaterJson:\s*true/);
    assert.match(workflow, /TAURI_SIGNING_PRIVATE_KEY/);
    assert.match(workflow, /max-parallel:\s*1/);
    assert.doesNotMatch(workflow, /tauri\.dev\.conf\.json|--features\s+dev/);
  });

  it('injects the release version into Cargo.toml before Rust checks', () => {
    const workflow = readReleaseWorkflow();
    const injectionStep = workflow.match(/- name: Inject release version[\s\S]*?(?=\n {6}- name:)/)?.[0];

    assert.ok(injectionStep, 'the release version injection step must exist');
    assert.match(injectionStep, /src-tauri\/Cargo\.toml/);
    assert.ok(workflow.indexOf(injectionStep) < workflow.indexOf('- name: Run Rust tests'));
  });

  it('builds injected WebView scripts before Rust tests', () => {
    const workflow = readReleaseWorkflow();
    const injectedScriptsStep = workflow.match(/- name: Build injected WebView scripts[\s\S]*?(?=\n {6}- name:)/)?.[0];

    assert.ok(injectedScriptsStep, 'the injected WebView scripts step must exist');
    assert.match(injectedScriptsStep, /pnpm build:injected/);
    assert.ok(workflow.indexOf(injectedScriptsStep) < workflow.indexOf('- name: Run Rust tests'));
  });

  it('uploads the Windows portable ZIP from the app directory without a glob-sensitive path', () => {
    const workflow = readReleaseWorkflow();
    const uploadStep = workflow.match(/- name: Upload Windows portable ZIP[\s\S]*?(?=\n {6}- name:|\n {2}publish-updater-manifest:)/)?.[0];

    assert.ok(uploadStep, 'the Windows portable ZIP upload step must exist');
    assert.match(uploadStep, /working-directory:\s*\$\{\{\s*env\.APP_PATH\s*\}\}/);
    assert.match(uploadStep, /gh release upload "\$RELEASE_TAG" "dist\/portable\/MultiAIChat-\$\{VERSION\}-windows-portable\.zip"/);
    assert.doesNotMatch(uploadStep, /\$\{APP_PATH\}\/dist\/portable/);
  });

  it('updates the dedicated manifest only after a versioned release is published', () => {
    const workflow = readReleaseWorkflow();

    assert.match(workflow, /release:\s*\n\s*types:\s*\[\s*published\s*\]/);
    assert.match(workflow, /multi-ai-chat-desktop-updates/);
    assert.match(workflow, /contents:\s*write/);
  });
});