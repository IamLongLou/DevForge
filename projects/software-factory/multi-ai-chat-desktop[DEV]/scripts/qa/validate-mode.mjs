import path from 'node:path';
import { fileURLToPath } from 'node:url';

export function validateQaMode(qaMode) {
  if (qaMode !== 'full' && qaMode !== 'affected') {
    throw new Error('QA_MODE must be either "full" or "affected".');
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    validateQaMode(process.env.QA_MODE);
  } catch (error) {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    process.exitCode = 1;
  }
}