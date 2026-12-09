import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

function normalizePath(value) {
  return value.replaceAll('\\', '/').replace(/^\.\/+|\/+$/g, '');
}

export function classifyChangedPaths(paths, projectPath) {
  const projectPrefix = normalizePath(projectPath);
  const projectFiles = paths
    .filter((changedPath) => typeof changedPath === 'string' && changedPath.length > 0)
    .map(normalizePath)
    .filter((changedPath) => changedPath === projectPrefix || changedPath.startsWith(`${projectPrefix}/`))
    .map((changedPath) => changedPath === projectPrefix ? '' : changedPath.slice(projectPrefix.length + 1));
  const adapters = projectFiles.some((changedPath) => changedPath === 'adapters' || changedPath.startsWith('adapters/'));
  const app = projectFiles.some((changedPath) => changedPath === '' || (changedPath !== 'adapters' && !changedPath.startsWith('adapters/')));

  return { adapters, app };
}

function writeChangeOutputs() {
  const baseSha = process.env.QA_BASE_SHA;
  const headSha = process.env.QA_HEAD_SHA;
  const projectPath = process.env.QA_PROJECT_PATH;
  const shaPattern = /^[a-f0-9]{40}$/i;
  if (!baseSha || !headSha || !shaPattern.test(baseSha) || !shaPattern.test(headSha)) {
    throw new Error('QA_BASE_SHA and QA_HEAD_SHA must be full 40-character commit IDs.');
  }
  if (!projectPath) throw new Error('QA_PROJECT_PATH is required to classify changes in this monorepo.');

  const changedFiles = execFileSync('git', ['diff', '--name-only', baseSha, headSha], {
    encoding: 'utf8',
  }).split(/\r?\n/).filter(Boolean);
  const { adapters, app } = classifyChangedPaths(changedFiles, projectPath);
  const output = `adapters=${adapters}\napp=${app}\n`;

  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, output);
  else process.stdout.write(output);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    writeChangeOutputs();
  } catch (error) {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    process.exitCode = 1;
  }
}