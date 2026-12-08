import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');

test('DEV distribution uses an isolated identity and never targets the release updater', () => {
  const tauriConfig = readJson(path.join(root, 'src-tauri', 'tauri.conf.json'));
  const devConfig = readJson(path.join(root, 'src-tauri', 'tauri.dev.conf.json'));
  const packageJson = readJson(path.join(root, 'package.json'));

  assert.equal(tauriConfig.productName, 'MultiAIChat DEV');
  assert.equal(tauriConfig.identifier, 'com.tedh.multiaichat.dev');
  assert.equal(tauriConfig.plugins?.updater, undefined);
  assert.equal(tauriConfig.build.beforeBuildCommand, 'pnpm build:injected && pnpm build:dev');
  assert.equal(devConfig.identifier, tauriConfig.identifier);
  assert.equal(devConfig.bundle.createUpdaterArtifacts, false);
  assert.match(packageJson.scripts['tauri:build:dev'], /--config src-tauri\/tauri\.dev\.conf\.json/);
  assert.match(packageJson.scripts['tauri:build:dev'], /--features dev/);
  assert.equal(packageJson.scripts['build:dev'], 'vite build --mode dev');

  const appSource = readFileSync(path.join(root, 'src', 'App.tsx'), 'utf8');
  const rustSource = readFileSync(path.join(root, 'src-tauri', 'src', 'lib.rs'), 'utf8');
  const capabilities = readJson(path.join(root, 'src-tauri', 'capabilities', 'default.json'));
  assert.match(appSource, /import\.meta\.env\.MODE !== 'dev'/);
  assert.doesNotMatch(rustSource, /tauri_plugin_updater::Builder/);
  assert.equal(capabilities.permissions.includes('updater:default'), false);
});

function readJson(filePath) {
  return JSON.parse(readFileSync(filePath, 'utf8'));
}