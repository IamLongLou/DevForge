import { describe, expect, it } from 'vitest';
import { DEFAULT_FREE_TARGET_PROVIDERS, DEFAULT_STANDBY_PROVIDER } from '../../shared/constants';
import type { AIProvider } from '../../shared/types';
import {
  DEFAULT_MODE_ROLE_ASSIGNMENTS,
  replaceModeRoleProvider,
} from '../ui/modeRoleAssignment';
import {
  activeProvidersForStandby,
  defaultSettings,
  normalizeSettings,
  providersToOpenAtStartup,
  reconcileEnabledTargets,
} from '../ui/settingsModel';

describe('optional standby provider', () => {
  it('makes Meta AI active by default and keeps Claude as the standby provider', () => {
    const settings = defaultSettings();

    expect(settings.standbyProvider).toBe(DEFAULT_STANDBY_PROVIDER);
    expect(settings.enabledProviders).toEqual(['meta', 'chatgpt', 'claude', 'gemini', 'grok']);
    expect(activeProvidersForStandby(settings.standbyProvider, settings.enabledProviders)).toEqual(DEFAULT_FREE_TARGET_PROVIDERS);
    expect(settings.presentation.meta).toBe('side');
    expect(settings.presentation.claude).toBe('chip');
  });

  it('repairs invalid standby values to Claude and excludes standby from restore-open providers', () => {
    const settings = normalizeSettings({
      standbyProvider: 'not-a-provider',
      openProviders: ['chatgpt', 'meta'],
    });

    expect(settings.standbyProvider).toBe('claude');
    expect(settings.openProviders).toEqual(['chatgpt', 'meta']);
  });

  it('normalizes enabled providers, removes duplicates and keeps the standby selectable', () => {
    const settings = normalizeSettings({
      settingsSchemaVersion: 3,
      standbyProvider: 'claude',
      enabledProviders: ['deepseek', 'meta', 'deepseek', 'unknown'],
    });

    expect(settings.enabledProviders).toEqual(['meta', 'claude', 'deepseek']);
    expect(activeProvidersForStandby(settings.standbyProvider, settings.enabledProviders)).toEqual(['meta', 'deepseek']);
  });

  it('opens every enabled non-standby provider at startup without relying on prior open state', () => {
    const settings = normalizeSettings({
      enabledProviders: ['deepseek', 'chatgpt', 'claude'],
      standbyProvider: 'claude',
      openProviders: [],
    });

    expect(providersToOpenAtStartup(settings)).toEqual(['chatgpt', 'deepseek']);
  });

  it('adds newly enabled services to free targets without discarding the user selection', () => {
    const previousEnabledProviders: AIProvider[] = ['meta', 'chatgpt', 'claude', 'gemini', 'grok'];
    const enabledProviders: AIProvider[] = [...previousEnabledProviders, 'deepseek'];

    expect(
      reconcileEnabledTargets(
        ['meta', 'chatgpt'],
        previousEnabledProviders,
        enabledProviders,
        'claude',
        'claude',
        true,
      ),
    ).toEqual(['meta', 'chatgpt', 'deepseek']);
    expect(
      reconcileEnabledTargets(
        [],
        previousEnabledProviders,
        enabledProviders,
        'claude',
        'claude',
        false,
      ),
    ).toEqual(['meta', 'chatgpt', 'gemini', 'grok', 'deepseek']);
  });

  it('activates Meta AI when a core provider becomes standby and repairs its workflow seats', () => {
    const settings = normalizeSettings({
      settingsSchemaVersion: 2,
      standbyProvider: 'grok',
      modeRoles: DEFAULT_MODE_ROLE_ASSIGNMENTS,
      openProviders: ['grok', 'meta'],
    });

    expect(activeProvidersForStandby(settings.standbyProvider, settings.enabledProviders)).toEqual([
      'meta',
      'chatgpt',
      'claude',
      'gemini',
    ]);
    expect(settings.openProviders).toEqual(['meta']);
    expect(settings.presentation.grok).toBe('chip');
    expect(settings.presentation.meta).toBe('side');
    expect(JSON.stringify(settings.modeRoles)).not.toContain('grok');
    for (const roles of Object.values(settings.modeRoles)) {
      expect(new Set(Object.values(roles))).toEqual(new Set(['chatgpt', 'claude', 'gemini', 'meta']));
    }
  });

  it('does not let a stale standby center consume the active provider center slot', () => {
    const settings = normalizeSettings({
      standbyProvider: 'grok',
      presentation: {
        meta: 'center',
        chatgpt: 'side',
        claude: 'side',
        gemini: 'side',
        grok: 'center',
      },
    });

    expect(settings.presentation.grok).toBe('chip');
    expect(settings.presentation.meta).toBe('center');
  });

  it('moves every seat owned by the newly selected standby to the previous standby', () => {
    const swapped = replaceModeRoleProvider(DEFAULT_MODE_ROLE_ASSIGNMENTS, 'grok', 'meta');

    expect(JSON.stringify(swapped)).not.toContain('grok');
    expect(JSON.stringify(swapped)).toContain('meta');
    expect(DEFAULT_MODE_ROLE_ASSIGNMENTS.debate.judge).toBe('grok');
  });
});
