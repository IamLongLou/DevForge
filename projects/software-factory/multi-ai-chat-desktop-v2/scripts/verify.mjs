import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const verificationGroups = {
  static: [
    ['pnpm', ['build:injected']],
    ['pnpm', ['typecheck']],
    ['pnpm', ['lint']],
    ['node', ['scripts/check-adapters.mjs']],
    ['pnpm', ['build']],
  ],
  frontend: [
    ['pnpm', ['test:unit']],
    ['pnpm', ['agent:verify']],
    ['pnpm', ['qa:verify']],
  ],
  integration: [
    ['pnpm', ['test:integration']],
  ],
};

export function getVerificationPlan(scope = 'all') {
  if (scope === 'all') {
    return Object.values(verificationGroups).flatMap((commands) => commands.map(([command, args]) => [command, [...args]]));
  }
  if (!Object.hasOwn(verificationGroups, scope)) {
    throw new Error(`Unknown verification scope: ${scope}`);
  }
  return verificationGroups[scope].map(([command, args]) => [command, [...args]]);
}

export function runVerification(scope = process.env.QA_VERIFY_SCOPE ?? 'all', execute = spawnSync) {
  for (const [command, args] of getVerificationPlan(scope)) {
    const result = execute(command, args, {
      shell: process.platform === 'win32',
      stdio: 'inherit',
    });
    if (result.error) throw result.error;
    if (result.status !== 0) return result.status ?? 1;
  }
  return 0;
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  try {
    process.exitCode = runVerification();
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 2;
  }
}