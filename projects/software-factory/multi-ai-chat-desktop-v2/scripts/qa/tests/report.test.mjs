import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it } from 'node:test';
import {
  classifyCheck,
  createReport,
  createWorkflowReport,
  renderReportMarkdown,
  summarizeChecks,
  writeReportFiles,
} from '../report.mjs';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));

describe('QA report status classification', () => {
  it('marks a completed successful check as PASS', () => {
    assert.deepEqual(classifyCheck({ result: 'success', required: true }), {
      status: 'PASS',
      reason: undefined,
      required: true,
    });
  });

  it('marks a failed check as FAIL', () => {
    assert.deepEqual(classifyCheck({ result: 'failure', required: true }), {
      status: 'FAIL',
      reason: undefined,
      required: true,
    });
  });

  it('keeps an intentionally out-of-scope check SKIPPED with its reason', () => {
    assert.deepEqual(classifyCheck({
      result: 'skipped',
      required: false,
      reason: 'No Rust files changed in the selected scope.',
    }), {
      status: 'SKIPPED',
      reason: 'No Rust files changed in the selected scope.',
      required: false,
    });
  });

  it('marks a required but skipped check UNVERIFIED', () => {
    assert.deepEqual(classifyCheck({
      result: 'skipped',
      required: true,
      reason: 'A prerequisite failed before this check ran.',
    }), {
      status: 'UNVERIFIED',
      reason: 'A prerequisite failed before this check ran.',
      required: true,
    });
  });

  it('marks cancellation or an unknown result UNVERIFIED', () => {
    assert.equal(classifyCheck({ result: 'cancelled', required: true }).status, 'UNVERIFIED');
    assert.equal(classifyCheck({ result: 'unexpected', required: true }).status, 'UNVERIFIED');
  });

  it('does not report PASS when a required check is not verified', () => {
    assert.equal(summarizeChecks([
      { status: 'PASS', required: true },
      { status: 'UNVERIFIED', required: true },
    ]), 'UNVERIFIED');
  });

  it('reports PASS only when all required checks pass, without relabeling skipped checks', () => {
    const checks = [
      { status: 'PASS', required: true },
      { status: 'SKIPPED', required: false, reason: 'No dependency files changed.' },
    ];

    assert.equal(summarizeChecks(checks), 'PASS');
    assert.equal(checks[1].status, 'SKIPPED');
  });

  it('does not report PASS when no checks were required or executed', () => {
    assert.equal(summarizeChecks([{ status: 'SKIPPED', required: false, reason: 'No project files changed.' }]), 'SKIPPED');
  });

  it('prioritizes a required failure over other incomplete statuses', () => {
    assert.equal(summarizeChecks([
      { status: 'UNVERIFIED', required: true },
      { status: 'FAIL', required: true },
    ]), 'FAIL');
  });

  it('creates a report without promoting skipped checks to PASS', () => {
    const report = createReport({
      mode: 'affected',
      checks: [
        { name: 'static', result: 'success', required: true },
        { name: 'rust', result: 'skipped', required: false, reason: 'No Rust files changed.' },
      ],
    });

    assert.equal(report.status, 'PASS');
    assert.equal(report.checks[1].status, 'SKIPPED');
    assert.match(renderReportMarkdown(report), /\| rust \| SKIPPED \| No \| No Rust files changed\./);
  });

  it('rejects invalid report scopes and malformed checks', () => {
    assert.throws(() => createReport({ mode: 'fast', checks: [] }), /mode/);
    assert.throws(() => createReport({ mode: 'full', checks: [{ name: '', result: 'success', required: true }] }), /name/);
  });

  it('writes a machine-readable report and human-readable summary', async () => {
    const directory = await mkdtemp(path.join(testDirectory, '.report-test-'));
    const report = createReport({
      mode: 'full',
      checks: [{ name: 'rust', result: 'failure', required: true, reason: 'One unit test failed.' }],
    });

    try {
      await writeReportFiles(report, {
        jsonPath: path.join(directory, 'qa-report.json'),
        summaryPath: path.join(directory, 'summary.md'),
      });

      const savedReport = JSON.parse(await readFile(path.join(directory, 'qa-report.json'), 'utf8'));
      const summary = await readFile(path.join(directory, 'summary.md'), 'utf8');
      assert.equal(savedReport.status, 'FAIL');
      assert.match(summary, /\| rust \| FAIL \| Yes \| One unit test failed\./);
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });

  it('reports unaffected jobs as SKIPPED with reasons and keeps their status distinct from PASS', () => {
    const report = createWorkflowReport({
      mode: 'affected',
      needs: {
        changes: { result: 'success', outputs: { full: 'false', app: 'true', rust: 'false', dependencies: 'false', integration: 'false' } },
        static: { result: 'success', outputs: {} },
        frontend: { result: 'success', outputs: {} },
        integration: { result: 'skipped', outputs: {} },
        rust: { result: 'skipped', outputs: {} },
        security: { result: 'skipped', outputs: {} },
        'qa-advisor': { result: 'success', outputs: { status: 'SKIPPED', reason: 'No failed checks to analyze.' } },
        'release-metadata': { result: 'success', outputs: { required: 'false' } },
        'desktop-smoke': { result: 'skipped', outputs: {} },
      },
    });

    assert.equal(report.status, 'PASS');
    assert.equal(report.checks.find((check) => check.name === 'Static analysis')?.status, 'PASS');
    assert.equal(report.checks.find((check) => check.name === 'Frontend unit/component tests')?.status, 'PASS');
    assert.equal(report.checks.find((check) => check.name === 'Synthetic integration tests (mocked host)')?.status, 'SKIPPED');
    assert.equal(report.checks.find((check) => check.name === 'Rust tests, fmt and Clippy')?.status, 'SKIPPED');
    assert.equal(report.checks.find((check) => check.name === 'JavaScript dependency audit')?.status, 'SKIPPED');
    assert.equal(report.checks.find((check) => check.name === 'Rust dependency audit')?.status, 'SKIPPED');
    assert.equal(report.checks.find((check) => check.name === 'Dependency review')?.status, 'SKIPPED');
    assert.equal(report.checks.find((check) => check.name === 'Desktop smoke: IPC')?.status, 'SKIPPED');
    assert.match(renderReportMarkdown(report), /No Rust or injected bridge files changed in the selected scope\./);
  });

  it('marks a skipped required Rust check UNVERIFIED in full mode', () => {
    const report = createWorkflowReport({
      mode: 'full',
      needs: {
        changes: { result: 'success', outputs: { full: 'true' } },
        static: { result: 'success', outputs: {} },
        frontend: { result: 'success', outputs: {} },
        integration: { result: 'success', outputs: {} },
        rust: { result: 'skipped', outputs: {} },
        security: {
          result: 'success',
          outputs: {
            javascript_audit: 'success',
            rust_audit: 'success',
            dependency_review: 'skipped',
          },
        },
        'qa-advisor': { result: 'success', outputs: { status: 'SKIPPED', reason: 'No failed checks to analyze.' } },
        'release-metadata': { result: 'success', outputs: { required: 'false' } },
        'desktop-smoke': { result: 'skipped', outputs: {} },
      },
    });

    assert.equal(report.status, 'UNVERIFIED');
    assert.equal(report.checks.find((check) => check.name === 'Rust tests, fmt and Clippy')?.status, 'UNVERIFIED');
  });

  it('does not report PASS when an affected run selected no verification jobs', () => {
    const report = createWorkflowReport({
      mode: 'affected',
      needs: {
        changes: { result: 'success', outputs: { full: 'false', app: 'false', rust: 'false', dependencies: 'false', integration: 'false' } },
        static: { result: 'skipped', outputs: {} },
        frontend: { result: 'skipped', outputs: {} },
        integration: { result: 'skipped', outputs: {} },
        rust: { result: 'skipped', outputs: {} },
        security: { result: 'skipped', outputs: {} },
        'qa-advisor': { result: 'success', outputs: { status: 'SKIPPED', reason: 'No failed checks to analyze.' } },
        'release-metadata': { result: 'success', outputs: { required: 'false' } },
        'desktop-smoke': { result: 'skipped', outputs: {} },
      },
    });

    assert.equal(report.status, 'SKIPPED');
  });

  it('marks a skipped selected integration job UNVERIFIED', () => {
    const report = createWorkflowReport({
      mode: 'affected',
      needs: {
        changes: { result: 'success', outputs: { full: 'false', app: 'true', rust: 'false', dependencies: 'false', integration: 'true' } },
        static: { result: 'success', outputs: {} },
        frontend: { result: 'success', outputs: {} },
        integration: { result: 'skipped', outputs: {} },
        rust: { result: 'skipped', outputs: {} },
        security: { result: 'skipped', outputs: {} },
        'qa-advisor': { result: 'success', outputs: { status: 'SKIPPED', reason: 'No failed checks to analyze.' } },
        'release-metadata': { result: 'success', outputs: { required: 'false' } },
        'desktop-smoke': { result: 'skipped', outputs: {} },
      },
    });

    assert.equal(report.status, 'UNVERIFIED');
    assert.equal(report.checks.find((check) => check.name === 'Synthetic integration tests (mocked host)')?.status, 'UNVERIFIED');
  });

  it('does not hide a failed release metadata job when its required output is missing', () => {
    const report = createWorkflowReport({
      mode: 'affected',
      needs: {
        changes: { result: 'success', outputs: { full: 'false', app: 'true', rust: 'false', dependencies: 'false', integration: 'false' } },
        static: { result: 'success', outputs: {} },
        frontend: { result: 'success', outputs: {} },
        integration: { result: 'skipped', outputs: {} },
        rust: { result: 'skipped', outputs: {} },
        security: { result: 'skipped', outputs: {} },
        'qa-advisor': { result: 'success', outputs: { status: 'SKIPPED', reason: 'No failed checks to analyze.' } },
        'release-metadata': { result: 'failure', outputs: {} },
        'desktop-smoke': { result: 'skipped', outputs: {} },
      },
    });

    assert.equal(report.status, 'FAIL');
    assert.equal(report.checks.find((check) => check.name === 'Release tag/version validation')?.status, 'FAIL');
  });

  it('does not hide an advisor job failure behind an earlier step output', () => {
    const report = createWorkflowReport({
      mode: 'affected',
      needs: {
        changes: { result: 'success', outputs: { full: 'false', app: 'true', rust: 'false', dependencies: 'false', integration: 'false' } },
        static: { result: 'success', outputs: {} },
        frontend: { result: 'success', outputs: {} },
        integration: { result: 'skipped', outputs: {} },
        rust: { result: 'skipped', outputs: {} },
        security: { result: 'skipped', outputs: {} },
        'qa-advisor': { result: 'failure', outputs: { status: 'UNVERIFIED', reason: 'Recommendation generated.' } },
        'release-metadata': { result: 'success', outputs: { required: 'false' } },
        'desktop-smoke': { result: 'skipped', outputs: {} },
      },
    });

    assert.equal(report.status, 'FAIL');
    assert.equal(report.checks.find((check) => check.name === 'QA Agent advisor')?.status, 'FAIL');
  });

  it('reports JavaScript, Rust and dependency-review results independently', () => {
    const report = createWorkflowReport({
      mode: 'full',
      needs: {
        changes: { result: 'success', outputs: { full: 'true' } },
        static: { result: 'success', outputs: {} },
        frontend: { result: 'success', outputs: {} },
        integration: { result: 'success', outputs: {} },
        rust: { result: 'success', outputs: {} },
        security: {
          result: 'failure',
          outputs: {
            javascript_audit_required: 'true',
            javascript_audit: 'failure',
            rust_audit_required: 'true',
            rust_audit: 'success',
            dependency_review_required: 'false',
            dependency_review: 'skipped',
          },
        },
        'qa-advisor': { result: 'success', outputs: { status: 'SKIPPED', reason: 'No failed checks to analyze.' } },
        'release-metadata': { result: 'success', outputs: { required: 'false' } },
        'desktop-smoke': { result: 'skipped', outputs: {} },
      },
    });

    assert.equal(report.status, 'FAIL');
    assert.equal(report.checks.find((check) => check.name === 'JavaScript dependency audit')?.status, 'FAIL');
    assert.equal(report.checks.find((check) => check.name === 'Rust dependency audit')?.status, 'PASS');
    assert.equal(report.checks.find((check) => check.name === 'Dependency review')?.status, 'SKIPPED');
  });

  it('marks a required Rust audit that did not run as UNVERIFIED', () => {
    const report = createWorkflowReport({
      mode: 'full',
      needs: {
        changes: { result: 'success', outputs: { full: 'true' } },
        static: { result: 'success', outputs: {} },
        frontend: { result: 'success', outputs: {} },
        integration: { result: 'success', outputs: {} },
        rust: { result: 'success', outputs: {} },
        security: {
          result: 'failure',
          outputs: {
            javascript_audit_required: 'true',
            javascript_audit: 'failure',
            rust_audit_required: 'true',
            rust_audit: 'skipped',
            dependency_review_required: 'false',
            dependency_review: 'skipped',
          },
        },
        'qa-advisor': { result: 'success', outputs: { status: 'SKIPPED', reason: 'No failed checks to analyze.' } },
        'release-metadata': { result: 'success', outputs: { required: 'false' } },
        'desktop-smoke': { result: 'skipped', outputs: {} },
      },
    });

    assert.equal(report.status, 'FAIL');
    assert.equal(report.checks.find((check) => check.name === 'Rust dependency audit')?.status, 'UNVERIFIED');
  });

  it('does not claim full desktop smoke PASS when IPC was not exercised', () => {
    const report = createWorkflowReport({
      mode: 'affected',
      desktopSmokeRequested: true,
      needs: {
        changes: { result: 'success', outputs: { full: 'false', app: 'true', rust: 'false', dependencies: 'false', integration: 'false' } },
        static: { result: 'success', outputs: {} },
        frontend: { result: 'success', outputs: {} },
        integration: { result: 'skipped', outputs: {} },
        rust: { result: 'skipped', outputs: {} },
        security: { result: 'skipped', outputs: {} },
        'qa-advisor': { result: 'success', outputs: { status: 'SKIPPED', reason: 'No failed checks to analyze.' } },
        'release-metadata': { result: 'success', outputs: { required: 'false' } },
        'desktop-smoke': { result: 'success', outputs: {} },
      },
    });

    assert.equal(report.checks.find((check) => check.name === 'Desktop smoke: window startup')?.status, 'PASS');
    assert.equal(report.checks.find((check) => check.name === 'Desktop smoke: IPC')?.status, 'UNVERIFIED');
    assert.equal(report.status, 'UNVERIFIED');
  });
});