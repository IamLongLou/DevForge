import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it } from 'node:test';
import { buildAdvisorContext, sanitizeLogContent, sanitizeLogDirectory } from '../advisor-input.mjs';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));

describe('read-only QA advisor input', () => {
  it('includes only job results and bounded log tails, redacting secret-shaped values', () => {
    const context = buildAdvisorContext({
      needs: {
        frontend: { result: 'failure', outputs: { token: 'must-not-be-included' } },
        rust: { result: 'success' },
        security: { result: 'skipped' },
      },
      logEntries: [{
        name: 'frontend.log',
        content: [
          'older line outside the limit',
          'build started',
          'TOKEN=ghp_abcdefghijklmnopqrstuvwxyz012345',
          'API_KEY=private-value',
          '{"apiKey":"json-private","authorization":"Bearer json-bearer-secret","AWS_SECRET_ACCESS_KEY":"aws-private"}',
          '-----BEGIN PRIVATE KEY-----',
          'private-key-body',
          '-----END PRIVATE KEY-----',
          'host error details',
          'test failed at scripts/qa/report.mjs:42',
        ].join('\n'),
      }],
      maxLines: 7,
    });

    assert.match(context, /frontend: failure/);
    assert.match(context, /rust: success/);
    assert.doesNotMatch(context, /must-not-be-included/);
    assert.doesNotMatch(context, /older line outside the limit/);
    assert.doesNotMatch(context, /json-private|json-bearer-secret|aws-private|private-key-body/);
    assert.match(context, /TOKEN=\[REDACTED\]/);
    assert.match(context, /API_KEY=\[REDACTED\]/);
    assert.match(context, /"apiKey":"\[REDACTED\]"/);
    assert.match(context, /"authorization":"\[REDACTED\]"/);
    assert.match(context, /"AWS_SECRET_ACCESS_KEY":"\[REDACTED\]"/);
    assert.match(context, /\[REDACTED PRIVATE KEY BLOCK\]/);
    assert.match(context, /test failed at scripts\/qa\/report\.mjs:42/);
  });

  it('caps the combined diagnostic context without dropping the status header', () => {
    const context = buildAdvisorContext({
      needs: { frontend: { result: 'failure' } },
      logEntries: [{ name: 'frontend.log', content: 'x'.repeat(1000) }],
      maxCharacters: 400,
    });

    assert.ok(context.length <= 400);
    assert.match(context, /frontend: failure/);
  });

  it('includes the split static and integration job outcomes in advisor context', () => {
    const context = buildAdvisorContext({
      needs: {
        static: { result: 'failure' },
        integration: { result: 'skipped' },
        security: {
          result: 'failure',
          outputs: { javascript_audit: 'failure', rust_audit: 'success', dependency_review: 'skipped' },
        },
      },
      logEntries: [],
    });

    assert.match(context, /- static: failure/);
    assert.match(context, /- integration: skipped/);
    assert.match(context, /- security.javascript_audit: failure/);
    assert.match(context, /- security.rust_audit: success/);
    assert.match(context, /- security.dependency_review: skipped/);
  });

  it('sanitizes and bounds failure logs before they are stored as artifacts', () => {
    const log = sanitizeLogContent([
      'old diagnostic line',
      'COPILOT_GITHUB_TOKEN=ghp_abcdefghijklmnopqrstuvwxyz012345',
      'AWS_SECRET_ACCESS_KEY=aws-private',
      '-----BEGIN PRIVATE KEY-----',
      'private-key-body',
      '-----END PRIVATE KEY-----',
      'test failed',
    ].join('\n'), { maxLines: 4, maxCharacters: 400 });

    assert.ok(log.length <= 400);
    assert.doesNotMatch(log, /ghp_|aws-private|private-key-body|old diagnostic line/);
    assert.match(log, /COPILOT_GITHUB_TOKEN=\[REDACTED\]/);
    assert.match(log, /AWS_SECRET_ACCESS_KEY=\[REDACTED\]/);
    assert.match(log, /\[REDACTED PRIVATE KEY BLOCK\]/);
  });

  it('sanitizes only log files in place before artifact upload', async () => {
    const directory = await mkdtemp(path.join(testDirectory, '.sanitize-test-'));
    const logPath = path.join(directory, 'failure.log');
    const textPath = path.join(directory, 'notes.txt');

    try {
      await writeFile(logPath, 'API_KEY=private-value\nfailure\n', 'utf8');
      await writeFile(textPath, 'leave this file unchanged', 'utf8');
      await sanitizeLogDirectory(directory);

      const log = await readFile(logPath, 'utf8');
      const notes = await readFile(textPath, 'utf8');
      assert.doesNotMatch(log, /private-value/);
      assert.match(log, /API_KEY=\[REDACTED\]/);
      assert.equal(notes, 'leave this file unchanged');
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });
});