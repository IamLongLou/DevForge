import { createSerialTaskQueue } from './serialTaskQueue';
import { type AppSettings, mergeSettings, normalizeSettings } from './settingsModel';

interface SettingsStore {
  get: () => Promise<unknown>;
  set: (settings: unknown) => Promise<void>;
}

interface SettingsPersistenceOptions {
  loadTimeoutMs?: number;
}

const DEFAULT_SETTINGS_LOAD_TIMEOUT_MS = 15_000;

export type SettingsPatch = Partial<AppSettings> | (() => Partial<AppSettings>);

export function createSettingsPersistence(
  store: SettingsStore,
  { loadTimeoutMs = DEFAULT_SETTINGS_LOAD_TIMEOUT_MS }: SettingsPersistenceOptions = {},
) {
  const enqueue = createSerialTaskQueue();
  let current: AppSettings | undefined;

  return {
    load: (): Promise<AppSettings> =>
      enqueue(async () => {
        const loaded = normalizeSettings(await withTimeout(store.get(), loadTimeoutMs));
        current = loaded;
        return loaded;
      }),

    update: (patch: SettingsPatch): Promise<AppSettings> =>
      enqueue(async () => {
        const resolvedPatch = typeof patch === 'function' ? patch() : patch;
        const next = mergeSettings(current, resolvedPatch);
        await store.set(next);
        current = next;
        return next;
      }),

    replaceCurrent: (settings: AppSettings): void => {
      current = settings;
    },

    current: (): AppSettings | undefined => current,
  };
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  let timer: ReturnType<typeof globalThis.setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = globalThis.setTimeout(() => reject(new Error(`Settings load timed out after ${timeoutMs}ms`)), timeoutMs);
  });
  return Promise.race([promise, timeout]).finally(() => {
    if (timer !== undefined) globalThis.clearTimeout(timer);
  });
}
