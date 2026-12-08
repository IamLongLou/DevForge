import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const jobNames = ['static', 'frontend', 'integration', 'rust', 'security', 'release-metadata', 'desktop-smoke'];
const credentialPattern = /\b(?:gh[pousr]_[A-Za-z0-9_]{20,}|github_pat_[A-Za-z0-9_]{20,})\b/g;
const sensitiveAssignmentPattern = /(["']?(?:[A-Za-z0-9]+[_-])*(?:api[_-]?key|access[_-]?token|token|password|secret|authorization|private[_-]?key)(?:[_-][A-Za-z0-9_-]+)?["']?\s*[:=]\s*)(?:(?:bearer|basic)\s+)?("[^"]*"|'[^']*'|[^\s,;}&]+)/gi;
const privateKeyBlockPattern = /-----BEGIN ([A-Z0-9 ]*PRIVATE KEY)-----[\s\S]*?-----END \1-----/gi;

function redact(line) {
  return line
    .replace(credentialPattern, '[REDACTED]')
    .replace(sensitiveAssignmentPattern, (match, prefix, value) => {
      const quote = value.startsWith('"') || value.startsWith("'") ? value[0] : '';
      return `${prefix}${quote}[REDACTED]${quote}`;
    });
}

export function sanitizeLogContent(content, { maxLines = 1_000, maxCharacters = 100_000, maxLineCharacters = 1_000 } = {}) {
  if (!Number.isInteger(maxLines) || maxLines < 1
    || !Number.isInteger(maxCharacters) || maxCharacters < 1
    || !Number.isInteger(maxLineCharacters) || maxLineCharacters < 1) {
    throw new TypeError('log limits must be positive integers');
  }

  const sanitized = String(content ?? '')
    .replace(privateKeyBlockPattern, '[REDACTED PRIVATE KEY BLOCK]')
    .split(/\r?\n/)
    .slice(-maxLines)
    .map((line) => redact(line).slice(0, maxLineCharacters))
    .join('\n');
  return sanitized.length > maxCharacters ? sanitized.slice(-maxCharacters) : sanitized;
}

export async function sanitizeLogDirectory(logDirectory) {
  if (typeof logDirectory !== 'string' || !logDirectory) {
    throw new TypeError('logDirectory must be a non-empty path');
  }

  let logNames;
  try {
    logNames = (await readdir(logDirectory, { withFileTypes: true }))
      .filter((entry) => entry.isFile() && entry.name.endsWith('.log'))
      .map((entry) => entry.name)
      .sort();
  } catch (error) {
    if (error?.code === 'ENOENT') return 0;
    throw error;
  }

  for (const name of logNames) {
    const filePath = path.join(logDirectory, name);
    const content = await readFile(filePath, 'utf8');
    await writeFile(filePath, sanitizeLogContent(content), 'utf8');
  }
  return logNames.length;
}

export function buildAdvisorContext({ needs, logEntries, maxLines = 80, maxCharacters = 48_000 }) {
  if (!needs || typeof needs !== 'object' || !Array.isArray(logEntries)) {
    throw new TypeError('needs and logEntries are required');
  }
  if (!Number.isInteger(maxLines) || maxLines < 1 || !Number.isInteger(maxCharacters) || maxCharacters < 1) {
    throw new TypeError('maxLines and maxCharacters must be positive integers');
  }

  const statuses = [
    ...jobNames.map((name) => `- ${name}: ${needs[name]?.result ?? 'missing'}`),
    `- security.javascript_audit: ${needs.security?.outputs?.javascript_audit ?? 'missing'}`,
    `- security.rust_audit: ${needs.security?.outputs?.rust_audit ?? 'missing'}`,
    `- security.dependency_review: ${needs.security?.outputs?.dependency_review ?? 'missing'}`,
  ];
  const header = [
    '# Headless QA job results',
    ...statuses,
    '',
    '# Bounded, redacted failure log excerpts',
    '',
  ].join('\n');
  if (header.length > maxCharacters) {
    throw new RangeError('maxCharacters is too small to retain the QA status header');
  }

  let context = header;
  for (const entry of logEntries) {
    if (context.length >= maxCharacters) break;
    const name = path.basename(String(entry.name ?? 'unnamed.log'));
    const logContent = sanitizeLogContent(entry.content, { maxLines, maxCharacters, maxLineCharacters: 500 });
    const block = `## ${name}\n${logContent}\n\n`;
    context += block.slice(0, maxCharacters - context.length);
  }

  return context;
}

async function writeAdvisorContextFromEnvironment() {
  const logDirectory = process.env.QA_LOGS_DIR;
  const needsJson = process.env.QA_NEEDS_JSON;
  const outputPath = process.env.QA_ADVISOR_INPUT;
  if (!logDirectory || !needsJson || !outputPath) {
    throw new Error('QA_LOGS_DIR, QA_NEEDS_JSON and QA_ADVISOR_INPUT are required');
  }

  await sanitizeLogDirectory(logDirectory);
  const logNames = (await readdir(logDirectory)).filter((name) => name.endsWith('.log')).sort();
  const logEntries = await Promise.all(logNames.map(async (name) => ({
    name,
    content: await readFile(path.join(logDirectory, name), 'utf8'),
  })));
  const context = buildAdvisorContext({ needs: JSON.parse(needsJson), logEntries });
  await mkdir(path.dirname(outputPath), { recursive: true });
  await writeFile(outputPath, context, 'utf8');
}

async function sanitizeLogsFromEnvironment() {
  const logDirectory = process.env.QA_LOGS_DIR;
  if (!logDirectory) {
    throw new Error('QA_LOGS_DIR is required');
  }
  await sanitizeLogDirectory(logDirectory);
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  const run = process.argv[2] === '--sanitize-logs' ? sanitizeLogsFromEnvironment : writeAdvisorContextFromEnvironment;
  run().catch((error) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 2;
  });
}