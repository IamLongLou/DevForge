import { appendFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const statuses = new Set(['PASS', 'FAIL', 'UNVERIFIED', 'SKIPPED']);
const modes = new Set(['affected', 'full']);

function normalizedReason(reason) {
  return typeof reason === 'string' && reason.trim() ? reason.trim() : undefined;
}

export function classifyCheck({ result, required, reason }) {
  if (typeof required !== 'boolean') {
    throw new TypeError('required must be a boolean');
  }

  const detail = normalizedReason(reason);
  if (result === 'success') {
    return { status: 'PASS', reason: detail, required };
  }
  if (result === 'failure') {
    return { status: 'FAIL', reason: detail, required };
  }
  if (result === 'skipped' && !required && detail) {
    return { status: 'SKIPPED', reason: detail, required };
  }

  if (result === 'skipped' && required) {
    return { status: 'UNVERIFIED', reason: detail ?? 'A required check was skipped.', required };
  }
  if (result === 'skipped') {
    return { status: 'UNVERIFIED', reason: 'A skipped check has no explicit reason.', required };
  }
  if (result === 'cancelled') {
    return { status: 'UNVERIFIED', reason: detail ?? 'The check was cancelled before completion.', required };
  }

  return {
    status: 'UNVERIFIED',
    reason: detail ?? `Unrecognized runner result: ${String(result)}`,
    required,
  };
}

export function summarizeChecks(checks) {
  if (!Array.isArray(checks)) {
    throw new TypeError('checks must be an array');
  }
  for (const check of checks) {
    if (!check || !statuses.has(check.status) || typeof check.required !== 'boolean') {
      throw new TypeError('each check must have a valid status and required flag');
    }
  }

  if (checks.some((check) => check.status === 'FAIL')) return 'FAIL';
  const requiredChecks = checks.filter((check) => check.required);
  if (requiredChecks.length === 0) return 'SKIPPED';
  if (requiredChecks.some((check) => check.status !== 'PASS')) return 'UNVERIFIED';
  return 'PASS';
}

export function createReport({ mode, checks }) {
  if (!modes.has(mode)) {
    throw new TypeError('mode must be affected or full');
  }
  if (!Array.isArray(checks)) {
    throw new TypeError('checks must be an array');
  }

  const classifiedChecks = checks.map((check) => {
    if (!check || typeof check.name !== 'string' || !check.name.trim()) {
      throw new TypeError('each check must have a non-empty name');
    }
    return {
      name: check.name.trim(),
      ...classifyCheck(check),
    };
  });

  return {
    schemaVersion: 1,
    mode,
    status: summarizeChecks(classifiedChecks),
    checks: classifiedChecks,
  };
}

export function createWorkflowReport({ mode, needs, desktopSmokeRequested = false }) {
  if (!needs || typeof needs !== 'object') {
    throw new TypeError('needs must contain workflow job results');
  }

  const outputs = needs.changes?.outputs ?? {};
  const full = mode === 'full' || outputs.full === 'true';
  const appChanged = outputs.app === 'true';
  const rustChanged = outputs.rust === 'true';
  const integrationChanged = outputs.integration === 'true';
  const dependenciesChanged = outputs.dependencies === 'true' || outputs.security === 'true';
  const security = needs.security;
  const securityOutputs = security?.outputs ?? {};
  const javascriptAuditRequired = full || outputs.javascript_dependencies === 'true';
  const rustAuditRequired = full || outputs.rust_dependencies === 'true';
  const dependencyReviewRequired = securityOutputs.dependency_review_required === 'true';
  const securityRequired = full || dependenciesChanged;
  const releaseMetadata = needs['release-metadata'];
  const releaseMetadataRequired = releaseMetadata?.outputs?.required === 'true';
  const advisor = needs['qa-advisor'];
  const advisorStatus = advisor?.outputs?.status;
  const advisorResult = advisor?.result === 'failure'
    ? 'failure'
    : advisorStatus === 'PASS'
      ? 'success'
      : advisorStatus === 'FAIL'
        ? 'failure'
        : advisorStatus === 'SKIPPED'
          ? 'skipped'
          : advisorStatus === 'UNVERIFIED'
            ? 'cancelled'
            : advisor?.result ?? 'unexpected';
  const advisorReason = advisor?.result === 'failure'
    ? 'Advisor job failed; inspect the advisor job log and artifact upload status.'
    : advisor?.outputs?.reason
      ?? (advisor?.result === 'skipped' ? 'Advisor job did not run.' : 'Advisor produced no status output.');
  const smokeRequested = desktopSmokeRequested === true || desktopSmokeRequested === 'true';
  const smokeResult = needs['desktop-smoke']?.result ?? 'unexpected';
  const checks = [
    {
      name: 'Change-scope detection',
      result: needs.changes?.result ?? 'unexpected',
      required: false,
      reason: needs.changes?.result === 'failure' ? 'Unable to determine changed file scope.' : undefined,
    },
    {
      name: 'Static analysis',
      result: needs.static?.result ?? 'unexpected',
      required: full || appChanged,
      reason: full || appChanged
        ? needs.static?.result === 'failure' ? 'Static checks failed; inspect the static job log.' : undefined
        : 'No application files changed in the selected scope.',
    },
    {
      name: 'Frontend unit/component tests',
      result: needs.frontend?.result ?? 'unexpected',
      required: full || appChanged,
      reason: full || appChanged
        ? needs.frontend?.result === 'failure' ? 'Frontend tests failed; inspect the frontend job log.' : undefined
        : 'No application files changed in the selected scope.',
    },
    {
      name: 'Synthetic integration tests (mocked host)',
      result: needs.integration?.result ?? 'unexpected',
      required: full || integrationChanged,
      reason: full || integrationChanged
        ? needs.integration?.result === 'failure' ? 'Synthetic integration tests failed; inspect the integration job log.' : undefined
        : 'No integration boundary files changed in the selected scope.',
    },
    {
      name: 'Rust tests, fmt and Clippy',
      result: needs.rust?.result ?? 'unexpected',
      required: full || rustChanged,
      reason: full || rustChanged
        ? needs.rust?.result === 'failure' ? 'Rust verification failed; inspect the matrix job logs.' : undefined
        : 'No Rust or injected bridge files changed in the selected scope.',
    },
    {
      name: 'JavaScript dependency audit',
      result: javascriptAuditRequired ? securityOutputs.javascript_audit ?? 'unexpected' : 'skipped',
      required: javascriptAuditRequired,
      reason: javascriptAuditRequired
        ? securityOutputs.javascript_audit === 'failure' ? 'pnpm audit found advisories or failed; inspect the security job log.' : undefined
        : 'JavaScript dependency manifests and lockfiles did not change in the selected scope.',
    },
    {
      name: 'Rust dependency audit',
      result: rustAuditRequired ? securityOutputs.rust_audit ?? 'unexpected' : 'skipped',
      required: rustAuditRequired,
      reason: rustAuditRequired
        ? securityOutputs.rust_audit === 'failure' ? 'cargo audit found advisories or failed; inspect the security job log.' : undefined
        : 'Rust dependency manifests and lockfiles did not change in the selected scope.',
    },
    {
      name: 'Dependency review',
      result: dependencyReviewRequired ? securityOutputs.dependency_review ?? 'unexpected' : 'skipped',
      required: dependencyReviewRequired,
      reason: dependencyReviewRequired
        ? securityOutputs.dependency_review === 'failure' ? 'Dependency review found a new advisory; inspect the security job log.' : undefined
        : 'Dependency review applies only to pull requests with dependency changes.',
    },
    {
      name: 'Security job aggregation',
      result: security?.result ?? 'unexpected',
      required: securityRequired,
      reason: securityRequired
        ? security?.result === 'failure' ? 'One or more security checks or artifact handling failed.' : undefined
        : 'No security-sensitive files changed in the selected scope.',
    },
    {
      name: 'Release tag/version validation',
      result: releaseMetadata?.result === 'failure'
        ? 'failure'
        : releaseMetadataRequired ? releaseMetadata?.result ?? 'unexpected' : 'skipped',
      required: releaseMetadataRequired,
      reason: releaseMetadata?.result === 'failure'
        ? 'Release metadata validation failed; inspect the release-metadata job log.'
        : releaseMetadataRequired ? undefined : 'This run is not validating a versioned release tag.',
    },
    {
      name: 'QA Agent advisor',
      result: advisorResult,
      required: false,
      reason: advisorReason,
    },
    {
      name: 'Desktop smoke: window startup',
      result: smokeResult,
      required: smokeRequested,
      reason: smokeRequested
        ? smokeResult === 'failure' ? 'The development app did not show its expected window.' : undefined
        : 'Opt-in disabled; routine headless QA does not launch Tauri or WebView.',
    },
    {
      name: 'Desktop smoke: IPC',
      result: smokeRequested ? 'cancelled' : 'skipped',
      required: smokeRequested,
      reason: smokeRequested
        ? 'The startup-only smoke does not invoke Tauri IPC; IPC remains unverified.'
        : 'Opt-in disabled; no desktop IPC check was requested.',
    },
  ];

  return createReport({ mode, checks });
}

function markdownCell(value) {
  return String(value ?? '—').replaceAll('|', '\\|').replaceAll('\r', ' ').replaceAll('\n', ' ');
}

export function renderReportMarkdown(report) {
  if (!report || !statuses.has(report.status) || !modes.has(report.mode) || !Array.isArray(report.checks)) {
    throw new TypeError('report is invalid');
  }

  const rows = report.checks.map((check) => {
    const required = check.required ? 'Yes' : 'No';
    return `| ${markdownCell(check.name)} | ${check.status} | ${required} | ${markdownCell(check.reason)} |`;
  });
  return [
    `### Headless QA: ${report.status}`,
    '',
    `Mode: \`${report.mode}\``,
    '',
    '| Check | Status | Required | Reason |',
    '|---|---|---:|---|',
    ...rows,
    '',
  ].join('\n');
}

export async function writeReportFiles(report, { jsonPath, summaryPath }) {
  if (typeof jsonPath !== 'string' || !jsonPath) {
    throw new TypeError('jsonPath must be a non-empty path');
  }

  await mkdir(path.dirname(jsonPath), { recursive: true });
  await writeFile(jsonPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
  if (summaryPath) {
    await mkdir(path.dirname(summaryPath), { recursive: true });
    await appendFile(summaryPath, `${renderReportMarkdown(report)}\n`, 'utf8');
  }
}

async function writeReportFromEnvironment() {
  let report;
  if (process.env.QA_NEEDS_JSON) {
    report = createWorkflowReport({
      mode: process.env.QA_MODE,
      needs: JSON.parse(process.env.QA_NEEDS_JSON),
      desktopSmokeRequested: process.env.QA_DESKTOP_SMOKE,
    });
  } else {
    const inputPath = process.env.QA_RESULTS_FILE;
    if (!inputPath) {
      throw new Error('QA_NEEDS_JSON or QA_RESULTS_FILE must provide report input');
    }
    report = createReport(JSON.parse(await readFile(inputPath, 'utf8')));
  }

  const reportPath = process.env.QA_REPORT_PATH ?? path.join(process.cwd(), 'qa-report.json');
  await writeReportFiles(report, {
    jsonPath: reportPath,
    summaryPath: process.env.GITHUB_STEP_SUMMARY,
  });

  if (report.status !== 'PASS') {
    process.exitCode = 1;
  }
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  writeReportFromEnvironment().catch((error) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 2;
  });
}