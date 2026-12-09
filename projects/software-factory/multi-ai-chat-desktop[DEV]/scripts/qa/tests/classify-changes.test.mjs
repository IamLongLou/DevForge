import assert from 'node:assert/strict';
import test from 'node:test';
import { classifyChangedPaths } from '../classify-changes.mjs';

const projectPath = 'projects/software-factory/multi-ai-chat-desktop[DEV]';

test('classifies adapter-only project changes without selecting the app suite', () => {
  assert.deepEqual(classifyChangedPaths([
    `${projectPath}/adapters/chatgpt.json`,
    `${projectPath}/adapters/nested/claude.json`,
  ], projectPath), {
    adapters: true,
    app: false,
  });
});

test('classifies non-adapter project changes as app changes', () => {
  assert.deepEqual(classifyChangedPaths([`${projectPath}/src/App.tsx`], projectPath), {
    adapters: false,
    app: true,
  });
});

test('classifies mixed project changes as both adapter and app changes', () => {
  assert.deepEqual(classifyChangedPaths([
    `${projectPath}/adapters/gemini.json`,
    `${projectPath}/.github/workflows/ci.yml`,
  ], projectPath), {
    adapters: true,
    app: true,
  });
});

test('ignores changes outside the DEV project path', () => {
  assert.deepEqual(classifyChangedPaths([
    'docs/README.md',
    'projects/software-factory/multi-ai-chat-desktop-v2/src/App.tsx',
    `${projectPath}-copy/src/App.tsx`,
  ], projectPath), {
    adapters: false,
    app: false,
  });
});

test('an empty change list selects no checks', () => {
  assert.deepEqual(classifyChangedPaths([], projectPath), {
    adapters: false,
    app: false,
  });
});