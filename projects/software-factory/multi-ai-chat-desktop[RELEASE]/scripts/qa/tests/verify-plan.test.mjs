import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { getVerificationPlan, runVerification } from '../../verify.mjs';

describe('canonical pnpm verify scopes', () => {
  it('runs static checks in a stable order', () => {
    assert.deepEqual(getVerificationPlan('static'), [
      ['pnpm', ['build:injected']],
      ['pnpm', ['typecheck']],
      ['pnpm', ['lint']],
      ['node', ['scripts/check-adapters.mjs']],
      ['pnpm', ['build']],
    ]);
  });

  it('separates frontend unit/component and synthetic integration checks', () => {
    assert.deepEqual(getVerificationPlan('frontend'), [
      ['pnpm', ['test:unit']],
      ['pnpm', ['agent:verify']],
      ['pnpm', ['qa:verify']],
    ]);
    assert.deepEqual(getVerificationPlan('integration'), [
      ['pnpm', ['test:integration']],
    ]);
  });

  it('runs each verification scope exactly once in the full plan', () => {
    const fullPlan = getVerificationPlan('all');

    assert.deepEqual(fullPlan, [
      ['pnpm', ['build:injected']],
      ['pnpm', ['typecheck']],
      ['pnpm', ['lint']],
      ['node', ['scripts/check-adapters.mjs']],
      ['pnpm', ['build']],
      ['pnpm', ['test:unit']],
      ['pnpm', ['agent:verify']],
      ['pnpm', ['qa:verify']],
      ['pnpm', ['test:integration']],
    ]);
    assert.equal(fullPlan.filter(([command, args]) => command === 'pnpm' && args[0] === 'test:integration').length, 1);
  });

  it('rejects unknown scopes instead of silently running a partial verification', () => {
    assert.throws(() => getVerificationPlan('fast'), /Unknown verification scope/);
  });

  it('stops executing the selected plan at the first failed command', () => {
    const calls = [];
    const exitCode = runVerification('frontend', (command, args) => {
      calls.push([command, args]);
      return { status: calls.length === 2 ? 1 : 0 };
    });

    assert.equal(exitCode, 1);
    assert.deepEqual(calls, [
      ['pnpm', ['test:unit']],
      ['pnpm', ['agent:verify']],
    ]);
  });
});