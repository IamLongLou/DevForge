import { appendFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectPaths = {
  dev: 'projects/software-factory/multi-ai-chat-desktop[DEV]',
  v2: 'projects/software-factory/multi-ai-chat-desktop-v2',
};
const cacheDependencyPaths = {
  dev: 'projects/software-factory/multi-ai-chat-desktop*/pnpm-lock.yaml',
  v2: 'projects/software-factory/multi-ai-chat-desktop-v2/pnpm-lock.yaml',
};

export function validateQaInputs(qaMode, qaTarget) {
  if (qaMode !== 'full' && qaMode !== 'affected') {
    throw new Error('QA_MODE must be either "full" or "affected".');
  }
  if (!Object.hasOwn(projectPaths, qaTarget)) {
    throw new Error('QA_TARGET must be either "dev" or "v2".');
  }

  return projectPaths[qaTarget];
}

function writeValidationOutputs() {
  const { QA_MODE, QA_TARGET } = process.env;
  const projectPath = validateQaInputs(QA_MODE, QA_TARGET);
  const output = `project_path=${projectPath}\ncache_dependency_path=${cacheDependencyPaths[QA_TARGET]}\n`;

  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, output);
  else process.stdout.write(output);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    writeValidationOutputs();
  } catch (error) {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    process.exitCode = 1;
  }
}