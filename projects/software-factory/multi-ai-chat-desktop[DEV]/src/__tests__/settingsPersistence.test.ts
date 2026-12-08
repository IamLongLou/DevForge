import { describe, expect, it, vi } from 'vitest';
import { applyProviderSelectionToLiveSettings, applyStandbyProviderToLiveSettings } from '../ui/SettingsModal';
import { createSettingsPersistence } from '../ui/settingsPersistence';
import {
  defaultSettings,
  normalizeSettings,
  settingsWithEnabledProvider,
  settingsWithStandbyProvider,
  type AppSettings,
} from '../ui/settingsModel';

function deferred<T>() {
  let resolve!: (value: T | PromiseLike<T>) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((resolvePromise, rejectPromise) => {
    resolve = resolvePromise;
    reject = rejectPromise;
  });
  return { promise, resolve, reject };
}

function storeWith(settings: AppSettings) {
  let persisted = settings;
  const commit = async (next: unknown) => {
    persisted = next as AppSettings;
  };
  return {
    get: vi.fn(async () => persisted),
    set: vi.fn(commit),
    commit,
  };
}

describe('settings persistence', () => {
  it('defaults new settings to Vietnamese while preserving a saved language choice', () => {
    expect(defaultSettings().language).toBe('vi');
    expect(normalizeSettings({ ...defaultSettings(), language: 'en' }).language).toBe('en');
  });

  it('applies enabled-service and standby changes to live provider state', () => {
    const live = defaultSettings();
    live.openProviders = ['meta', 'chatgpt', 'claude', 'grok', 'deepseek'];
    live.presentation = {
      ...live.presentation,
      meta: 'center',
      claude: 'side',
      grok: 'side',
      deepseek: 'chip',
    };

    const result = applyProviderSelectionToLiveSettings(
      live.enabledProviders,
      ['meta', 'chatgpt', 'gemini', 'grok', 'deepseek'],
      'claude',
      'meta',
      live.openProviders,
      live.presentation,
    );

    expect(result.openProviders).toEqual(['chatgpt', 'grok', 'deepseek']);
    expect(result.presentation.meta).toBe('chip');
    expect(result.presentation.claude).toBe('chip');
    expect(result.presentation.deepseek).toBe('side');
    expect(live.presentation.meta).toBe('center');
  });

  it('applies a standby swap over the latest live provider state', () => {
    const live = defaultSettings();
    live.openProviders = ['chatgpt', 'claude', 'grok'];
    live.presentation = {
      ...live.presentation,
      chatgpt: 'center',
      claude: 'chip',
      grok: 'side',
      meta: 'side',
    };

    const result = applyStandbyProviderToLiveSettings('claude', 'grok', live.openProviders, live.presentation);

    expect(result.openProviders).toEqual(['chatgpt', 'claude']);
    expect(result.presentation).toEqual({
      ...live.presentation,
      claude: 'side',
      grok: 'chip',
    });
    expect(result.presentation.chatgpt).toBe('center');
    expect(live.openProviders).toEqual(['chatgpt', 'claude', 'grok']);
    expect(live.presentation.claude).toBe('chip');
  });

  it('preserves live provider state when the standby provider is unchanged', () => {
    const live = defaultSettings();
    live.openProviders = ['chatgpt'];
    live.presentation = { ...live.presentation, chatgpt: 'center' };

    const result = applyStandbyProviderToLiveSettings('claude', 'claude', live.openProviders, live.presentation);

    expect(result).toEqual({ openProviders: live.openProviders, presentation: live.presentation });
    expect(result.openProviders).not.toBe(live.openProviders);
    expect(result.presentation).not.toBe(live.presentation);
  });

  it('updates standby assignments and presentation without mutating current settings', () => {
    const live = defaultSettings();
    live.openProviders = ['chatgpt', 'claude', 'grok'];
    live.presentation = { ...live.presentation, claude: 'chip', grok: 'center', meta: 'center' };
    live.modeRoles = { ...live.modeRoles, debate: { ...live.modeRoles.debate, pro: 'grok' } };

    const next = settingsWithStandbyProvider(live, 'grok');

    expect(next.standbyProvider).toBe('grok');
    expect(next.openProviders).toEqual(['chatgpt', 'claude']);
    expect(next.presentation).toMatchObject({ claude: 'side', grok: 'chip', meta: 'center' });
    expect(next.modeRoles.debate.pro).toBe('claude');
    expect(live.standbyProvider).toBe('claude');
    expect(live.presentation.grok).toBe('center');
  });

  it('enables providers and moves standby when its provider is disabled', () => {
    const live = defaultSettings();
    live.openProviders = ['meta', 'chatgpt', 'claude'];
    live.modeRoles = { ...live.modeRoles, debate: { ...live.modeRoles.debate, pro: 'claude' } };

    const enabled = settingsWithEnabledProvider(live, 'deepseek', true);
    expect(enabled.enabledProviders).toContain('deepseek');
    expect(enabled.presentation.deepseek).toBe('side');

    const disabled = settingsWithEnabledProvider(live, 'claude', false);
    expect(disabled.enabledProviders).not.toContain('claude');
    expect(disabled.standbyProvider).toBe('meta');
    expect(disabled.modeRoles.debate.pro).toBe('chatgpt');
    expect(disabled.openProviders).toEqual(['chatgpt']);
    expect(disabled.presentation.claude).toBe('chip');
  });

  it('keeps at least two providers enabled', () => {
    const live = defaultSettings();
    live.enabledProviders = ['meta', 'claude'];

    expect(settingsWithEnabledProvider(live, 'meta', false)).toBe(live);
  });

  it('persists rapid font-size updates in order so the last input wins', async () => {
    const initial = defaultSettings();
    const store = storeWith(initial);
    const firstWrite = deferred<void>();
    store.set.mockImplementationOnce(async (next: unknown) => {
      await firstWrite.promise;
      await store.commit(next);
    });
    const persistence = createSettingsPersistence(store);
    persistence.replaceCurrent(initial);

    const first = persistence.update({ fontSize: 18 });
    const second = persistence.update({ fontSize: 20 });

    await vi.waitFor(() => expect(store.set).toHaveBeenCalledTimes(1));
    expect((store.set.mock.calls[0][0] as AppSettings).fontSize).toBe(18);
    firstWrite.resolve();
    await Promise.all([first, second]);

    expect(store.set.mock.calls.map(([settings]) => (settings as AppSettings).fontSize)).toEqual([18, 20]);
    expect(persistence.current()?.fontSize).toBe(20);
  });

  it('continues with the latest update after an earlier write fails', async () => {
    const initial = defaultSettings();
    const store = storeWith(initial);
    store.set.mockRejectedValueOnce(new Error('write failed'));
    const persistence = createSettingsPersistence(store);
    persistence.replaceCurrent(initial);

    const first = persistence.update({ fontSize: 18 });
    const second = persistence.update({ fontSize: 20 });

    await expect(first).rejects.toThrow('write failed');
    await expect(second).resolves.toMatchObject({ fontSize: 20 });
    expect(store.set).toHaveBeenCalledTimes(2);
    expect(persistence.current()?.fontSize).toBe(20);
  });

  it('builds a queued patch from the most recently committed settings', async () => {
    const initial = defaultSettings();
    const store = storeWith(initial);
    const firstWrite = deferred<void>();
    store.set.mockImplementationOnce(async () => firstWrite.promise);
    const persistence = createSettingsPersistence(store);
    persistence.replaceCurrent(initial);

    const language = persistence.update({ language: 'vi', responseLanguage: 'en' });
    const fontSize = persistence.update({ fontSize: 20 });
    await vi.waitFor(() => expect(store.set).toHaveBeenCalledTimes(1));
    firstWrite.resolve();
    await Promise.all([language, fontSize]);

    expect(store.set.mock.calls[1][0]).toMatchObject({ language: 'vi', responseLanguage: 'en', fontSize: 20 });
  });

  it('waits for a pending write before loading settings again', async () => {
    const initial = defaultSettings();
    const store = storeWith(initial);
    const firstWrite = deferred<void>();
    store.set.mockImplementationOnce(async (next: unknown) => {
      await firstWrite.promise;
      await store.commit(next);
    });
    const persistence = createSettingsPersistence(store);
    persistence.replaceCurrent(initial);

    const update = persistence.update({ fontSize: 18 });
    const load = persistence.load();
    await vi.waitFor(() => expect(store.set).toHaveBeenCalledTimes(1));
    expect(store.get).not.toHaveBeenCalled();

    firstWrite.resolve();
    await update;
    await expect(load).resolves.toMatchObject({ fontSize: 18 });
    expect(store.get).toHaveBeenCalledTimes(1);
  });

  it('times out a hung settings read and lets a later load proceed', async () => {
    vi.useFakeTimers();
    const store = storeWith(defaultSettings());
    const hangingRead = deferred<AppSettings>();
    store.get.mockReturnValueOnce(hangingRead.promise);
    const persistence = createSettingsPersistence(store, { loadTimeoutMs: 100 });
    const firstLoad = persistence.load();

    try {
      await Promise.resolve();
      expect(store.get).toHaveBeenCalledTimes(1);
      expect(vi.getTimerCount()).toBe(1);
      await vi.advanceTimersByTimeAsync(99);
      expect(vi.getTimerCount()).toBe(1);

      await vi.advanceTimersByTimeAsync(1);
      await expect(firstLoad).rejects.toThrow('timed out');

      await expect(persistence.load()).resolves.toEqual(defaultSettings());
    } finally {
      hangingRead.resolve(defaultSettings());
      await firstLoad.catch(() => undefined);
      vi.useRealTimers();
    }
  });
});
