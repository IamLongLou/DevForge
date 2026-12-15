import type { ConversationSession } from './conversationSessions';
import { normalizeConversationSessions } from './conversationSessions';

export const DEFAULT_SUPABASE_PROJECT_URL =
  import.meta.env.VITE_SUPABASE_URL?.trim() || 'https://aibfrpresfzqrozazpio.supabase.co';

const DEFAULT_PUBLISHABLE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim() || '';
const CONFIG_KEY = 'multi-ai-chat:cloud-backup-config:v1';
const AUTH_KEY = 'multi-ai-chat:cloud-backup-auth:v1';
const OUTBOX_KEY = 'multi-ai-chat:cloud-backup-outbox:v1';
const SYNCED_KEY = 'multi-ai-chat:cloud-backup-synced:v1';
const PAGE_SIZE = 1000;

export interface SupabaseBackupConfig {
  projectUrl: string;
  publishableKey: string;
  automaticBackupEnabled: boolean;
}

export interface SupabaseBackupSyncStatus {
  phase: 'disabled' | 'idle' | 'pending' | 'syncing' | 'synced' | 'error';
  pendingCount: number;
  error?: string;
}

interface SupabaseAuth {
  projectUrl: string;
  userId: string;
  email: string;
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
}

interface OutboxItem {
  userId: string;
  session: ConversationSession;
  updatedAt: number;
}

type JsonRecord = Record<string, unknown>;

const listeners = new Set<(status: SupabaseBackupSyncStatus) => void>();
let syncStatus: SupabaseBackupSyncStatus = { phase: 'idle', pendingCount: 0 };
let activeFlush: Promise<void> | undefined;

function localStorageOrUndefined(): Storage | undefined {
  try {
    return typeof window === 'undefined' ? undefined : window.localStorage;
  } catch {
    return undefined;
  }
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorageOrUndefined()?.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): void {
  const storage = localStorageOrUndefined();
  if (!storage) throw new Error('Local storage is unavailable.');
  storage.setItem(key, JSON.stringify(value));
}

function isRecord(value: unknown): value is JsonRecord {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value));
}

function normalizedProjectUrl(value: string): string {
  return value.trim().replace(/\/+$/, '');
}

export function isSupabaseProjectUrl(value: string): boolean {
  try {
    const url = new URL(value.trim());
    return url.protocol === 'https:' && url.hostname.endsWith('.supabase.co') && url.pathname === '/' && !url.search && !url.hash;
  } catch {
    return false;
  }
}

export function isSupabasePublishableKey(value: string): boolean {
  const key = value.trim();
  if (!key || /service_role|sb_secret_/i.test(key)) return false;
  if (key.startsWith('sb_publishable_')) return true;
  const parts = key.split('.');
  if (parts.length !== 3) return false;
  try {
    const encodedPayload = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const paddedPayload = encodedPayload.padEnd(Math.ceil(encodedPayload.length / 4) * 4, '=');
    const payload = JSON.parse(atob(paddedPayload)) as JsonRecord;
    return payload.role === 'anon';
  } catch {
    return false;
  }
}

function defaultConfig(): SupabaseBackupConfig {
  return {
    projectUrl: DEFAULT_SUPABASE_PROJECT_URL,
    publishableKey: DEFAULT_PUBLISHABLE_KEY,
    automaticBackupEnabled: false,
  };
}

export function loadSupabaseBackupConfig(): SupabaseBackupConfig {
  const stored = readJson<Partial<SupabaseBackupConfig>>(CONFIG_KEY, {});
  return {
    projectUrl: typeof stored.projectUrl === 'string' ? stored.projectUrl : defaultConfig().projectUrl,
    publishableKey: typeof stored.publishableKey === 'string' ? stored.publishableKey : defaultConfig().publishableKey,
    automaticBackupEnabled: stored.automaticBackupEnabled === true,
  };
}

function readAuth(): SupabaseAuth | undefined {
  const value = readJson<Partial<SupabaseAuth>>(AUTH_KEY, {});
  const config = loadSupabaseBackupConfig();
  if (
    value.projectUrl !== normalizedProjectUrl(config.projectUrl) ||
    typeof value.userId !== 'string' ||
    typeof value.email !== 'string' ||
    typeof value.accessToken !== 'string' ||
    typeof value.refreshToken !== 'string' ||
    typeof value.expiresAt !== 'number'
  ) {
    return undefined;
  }
  return value as SupabaseAuth;
}

export function getSupabaseBackupEmail(): string | undefined {
  return readAuth()?.email;
}

function readOutbox(): OutboxItem[] {
  const value = readJson<unknown>(OUTBOX_KEY, []);
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is OutboxItem => {
    if (!isRecord(item) || typeof item.userId !== 'string' || typeof item.updatedAt !== 'number') return false;
    return normalizeConversationSessions([item.session]).length === 1;
  });
}

function writeOutbox(items: OutboxItem[]): void {
  writeJson(OUTBOX_KEY, items);
}

function pendingCount(): number {
  return readOutbox().length;
}

function publishStatus(next: SupabaseBackupSyncStatus): void {
  syncStatus = next;
  for (const listener of listeners) listener(next);
}

export function getSupabaseBackupSyncStatus(): SupabaseBackupSyncStatus {
  return { ...syncStatus, pendingCount: pendingCount() };
}

export function subscribeSupabaseBackupStatus(listener: (status: SupabaseBackupSyncStatus) => void): () => void {
  listeners.add(listener);
  listener(getSupabaseBackupSyncStatus());
  return () => listeners.delete(listener);
}

function assertConfig(config: SupabaseBackupConfig): void {
  if (!isSupabaseProjectUrl(config.projectUrl)) {
    throw new Error('Enter a valid HTTPS Supabase project URL, such as https://project.supabase.co.');
  }
  if (!isSupabasePublishableKey(config.publishableKey)) {
    throw new Error('Use a Supabase publishable/anon key. Never use a secret or service_role key in the desktop app.');
  }
}

export function saveSupabaseBackupConfig(
  projectUrl: string,
  publishableKey: string,
): SupabaseBackupConfig {
  const normalizedUrl = normalizedProjectUrl(projectUrl);
  const next = { ...loadSupabaseBackupConfig(), projectUrl: normalizedUrl, publishableKey: publishableKey.trim() };
  assertConfig(next);

  const previous = loadSupabaseBackupConfig();
  if (normalizedProjectUrl(previous.projectUrl) !== normalizedUrl || previous.publishableKey !== next.publishableKey) {
    next.automaticBackupEnabled = false;
    localStorageOrUndefined()?.removeItem(AUTH_KEY);
    localStorageOrUndefined()?.removeItem(OUTBOX_KEY);
    localStorageOrUndefined()?.removeItem(SYNCED_KEY);
  }
  writeJson(CONFIG_KEY, next);
  publishStatus({ phase: next.automaticBackupEnabled ? 'idle' : 'disabled', pendingCount: pendingCount() });
  return next;
}

export function setAutomaticConversationBackupEnabled(enabled: boolean): SupabaseBackupConfig {
  const config = loadSupabaseBackupConfig();
  if (enabled) assertConfig(config);
  const next = { ...config, automaticBackupEnabled: enabled };
  writeJson(CONFIG_KEY, next);
  publishStatus({ phase: enabled ? (pendingCount() ? 'pending' : 'idle') : 'disabled', pendingCount: pendingCount() });
  return next;
}

async function requestJson(url: string, init: RequestInit): Promise<unknown> {
  const response = await fetch(url, init);
  const text = await response.text();
  let payload: unknown;
  try {
    payload = text ? JSON.parse(text) : undefined;
  } catch {
    payload = text;
  }
  if (!response.ok) {
    const detail = isRecord(payload)
      ? [payload.message, payload.msg, payload.error_description, payload.error].find((item) => typeof item === 'string')
      : undefined;
    throw new Error(typeof detail === 'string' ? detail : `Supabase request failed (${response.status}).`);
  }
  return payload;
}

function authFromPayload(payload: unknown, projectUrl: string, fallbackEmail: string): SupabaseAuth | undefined {
  if (!isRecord(payload)) return undefined;
  const user = isRecord(payload.user) ? payload.user : payload;
  if (
    typeof payload.access_token !== 'string' ||
    typeof payload.refresh_token !== 'string' ||
    typeof user.id !== 'string'
  ) {
    return undefined;
  }
  const expiresAt = typeof payload.expires_at === 'number'
    ? payload.expires_at * 1000
    : Date.now() + (typeof payload.expires_in === 'number' ? payload.expires_in : 3600) * 1000;
  return {
    projectUrl,
    userId: user.id,
    email: typeof user.email === 'string' ? user.email : fallbackEmail,
    accessToken: payload.access_token,
    refreshToken: payload.refresh_token,
    expiresAt,
  };
}

export async function signUpSupabaseBackup(email: string, password: string): Promise<{ confirmationRequired: boolean }> {
  const config = loadSupabaseBackupConfig();
  assertConfig(config);
  const normalizedEmail = email.trim();
  if (!normalizedEmail || password.length < 6) throw new Error('Enter a valid email and a password of at least 6 characters.');
  const payload = await requestJson(`${normalizedProjectUrl(config.projectUrl)}/auth/v1/signup`, {
    method: 'POST',
    headers: { apikey: config.publishableKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: normalizedEmail, password }),
  });
  const auth = authFromPayload(payload, normalizedProjectUrl(config.projectUrl), normalizedEmail);
  if (auth) writeJson(AUTH_KEY, auth);
  return { confirmationRequired: !auth };
}

export async function signInSupabaseBackup(email: string, password: string): Promise<void> {
  const config = loadSupabaseBackupConfig();
  assertConfig(config);
  const normalizedEmail = email.trim();
  const payload = await requestJson(
    `${normalizedProjectUrl(config.projectUrl)}/auth/v1/token?grant_type=password`,
    {
      method: 'POST',
      headers: { apikey: config.publishableKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: normalizedEmail, password }),
    },
  );
  const auth = authFromPayload(payload, normalizedProjectUrl(config.projectUrl), normalizedEmail);
  if (!auth) throw new Error('Supabase did not return a valid sign-in session.');
  writeJson(AUTH_KEY, auth);
}

export async function signOutSupabaseBackup(): Promise<void> {
  const config = loadSupabaseBackupConfig();
  const auth = readAuth();
  try {
    if (auth) {
      await requestJson(`${normalizedProjectUrl(config.projectUrl)}/auth/v1/logout`, {
        method: 'POST',
        headers: { apikey: config.publishableKey, Authorization: `Bearer ${auth.accessToken}` },
      });
    }
  } finally {
    localStorageOrUndefined()?.removeItem(AUTH_KEY);
    publishStatus({ phase: config.automaticBackupEnabled ? 'idle' : 'disabled', pendingCount: pendingCount() });
  }
}

async function authForRequest(config: SupabaseBackupConfig): Promise<SupabaseAuth> {
  let auth = readAuth();
  if (!auth) throw new Error('Sign in to your Supabase account first.');
  if (auth.expiresAt > Date.now() + 60_000) return auth;

  const payload = await requestJson(
    `${normalizedProjectUrl(config.projectUrl)}/auth/v1/token?grant_type=refresh_token`,
    {
      method: 'POST',
      headers: { apikey: config.publishableKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: auth.refreshToken }),
    },
  );
  const refreshed = authFromPayload(payload, normalizedProjectUrl(config.projectUrl), auth.email);
  if (!refreshed) {
    localStorageOrUndefined()?.removeItem(AUTH_KEY);
    throw new Error('Supabase session expired. Sign in again.');
  }
  auth = refreshed;
  writeJson(AUTH_KEY, auth);
  return auth;
}

function authHeaders(config: SupabaseBackupConfig, auth: SupabaseAuth): HeadersInit {
  return {
    apikey: config.publishableKey,
    Authorization: `Bearer ${auth.accessToken}`,
    'Content-Type': 'application/json',
  };
}

function syncKey(userId: string, sessionId: string): string {
  return `${userId}:${sessionId}`;
}

function sessionSignature(session: ConversationSession): string {
  const serialized = JSON.stringify(session);
  let first = 2166136261;
  let second = 5381;
  for (let index = 0; index < serialized.length; index += 1) {
    const code = serialized.charCodeAt(index);
    first = Math.imul(first ^ code, 16777619);
    second = Math.imul(second, 33) ^ code;
  }
  return `${serialized.length}:${first >>> 0}:${second >>> 0}`;
}

function readSyncedVersions(): Record<string, { updatedAt: number; signature: string }> {
  const value = readJson<unknown>(SYNCED_KEY, {});
  if (!isRecord(value)) return {};
  return Object.fromEntries(Object.entries(value).filter((entry): entry is [string, { updatedAt: number; signature: string }] =>
    isRecord(entry[1]) && typeof entry[1].updatedAt === 'number' && typeof entry[1].signature === 'string',
  ));
}

export function queueConversationBackups(sessions: readonly ConversationSession[], force = false): void {
  const config = loadSupabaseBackupConfig();
  const auth = readAuth();
  if ((!config.automaticBackupEnabled && !force) || !auth || sessions.length === 0) return;

  try {
    const outbox = readOutbox();
    const synced = readSyncedVersions();
    const byKey = new Map(outbox.map((item) => [syncKey(item.userId, item.session.id), item]));
    for (const session of sessions) {
      const key = syncKey(auth.userId, session.id);
      const previous = byKey.get(key);
      const signature = sessionSignature(session);
      const syncedVersion = synced[key];
      if (previous && sessionSignature(previous.session) === signature && previous.updatedAt >= session.updatedAt) continue;
      if (!previous && syncedVersion?.signature === signature && syncedVersion.updatedAt >= session.updatedAt) continue;
      const lastKnown = Math.max(syncedVersion?.updatedAt ?? -1, previous?.updatedAt ?? -1);
      const updatedAt = session.updatedAt > lastKnown ? session.updatedAt : lastKnown + 1;
      byKey.set(key, { userId: auth.userId, session, updatedAt });
    }
    writeOutbox([...byKey.values()]);
    const count = pendingCount();
    publishStatus({ phase: count ? 'pending' : 'synced', pendingCount: count });
    if (count) void flushSupabaseConversationBackups(force).catch(() => undefined);
  } catch (error) {
    publishStatus({ phase: 'error', pendingCount: pendingCount(), error: errorMessage(error) });
  }
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Unexpected backup error.';
}

async function flushOutbox(force: boolean): Promise<void> {
  const config = loadSupabaseBackupConfig();
  if (!config.automaticBackupEnabled && !force) {
    publishStatus({ phase: 'disabled', pendingCount: pendingCount() });
    return;
  }
  const auth = readAuth();
  if (!auth) {
    publishStatus({ phase: 'idle', pendingCount: pendingCount() });
    return;
  }

  publishStatus({ phase: 'syncing', pendingCount: pendingCount() });
  try {
    while (true) {
      const item = readOutbox().find((candidate) => candidate.userId === auth.userId);
      if (!item) break;
      const currentAuth = await authForRequest(config);
      if (currentAuth.userId !== item.userId) throw new Error('The signed-in Supabase account changed. Sign in as the account that owns this pending backup.');
      await requestJson(`${normalizedProjectUrl(config.projectUrl)}/rest/v1/rpc/upsert_conversation_backup`, {
        method: 'POST',
        headers: authHeaders(config, currentAuth),
        body: JSON.stringify({
          p_session_id: item.session.id,
          p_updated_at: item.updatedAt,
          p_conversation: item.session,
        }),
      });
      writeOutbox(readOutbox().filter((candidate) =>
        candidate.userId !== item.userId || candidate.session.id !== item.session.id || candidate.updatedAt !== item.updatedAt,
      ));
      const key = syncKey(item.userId, item.session.id);
      writeJson(SYNCED_KEY, {
        ...readSyncedVersions(),
        [key]: { updatedAt: item.updatedAt, signature: sessionSignature(item.session) },
      });
      publishStatus({ phase: 'syncing', pendingCount: pendingCount() });
    }
    publishStatus({ phase: 'synced', pendingCount: pendingCount() });
  } catch (error) {
    publishStatus({ phase: 'error', pendingCount: pendingCount(), error: errorMessage(error) });
    throw error;
  }
}

export function flushSupabaseConversationBackups(force = false): Promise<void> {
  if (activeFlush) return activeFlush;
  activeFlush = flushOutbox(force).finally(() => {
    activeFlush = undefined;
  });
  return activeFlush;
}

export function startSupabaseConversationBackupSync(): () => void {
  if (typeof window === 'undefined') return () => undefined;
  const onOnline = () => void flushSupabaseConversationBackups().catch(() => undefined);
  window.addEventListener('online', onOnline);
  return () => window.removeEventListener('online', onOnline);
}

export async function restoreSupabaseConversationBackups(): Promise<ConversationSession[]> {
  const config = loadSupabaseBackupConfig();
  assertConfig(config);
  const initialAuth = await authForRequest(config);
  const sessions = new Map<string, ConversationSession>();
  let offset = 0;

  while (true) {
    const currentAuth = await authForRequest(config);
    if (currentAuth.userId !== initialAuth.userId) throw new Error('The signed-in Supabase account changed during restore. Try again.');
    const query = new URLSearchParams({ select: 'session_id,updated_at,conversation', order: 'updated_at.asc', limit: String(PAGE_SIZE), offset: String(offset) });
    const payload = await requestJson(`${normalizedProjectUrl(config.projectUrl)}/rest/v1/conversation_backups?${query}`, {
      headers: authHeaders(config, currentAuth),
    });
    if (!Array.isArray(payload)) throw new Error('Supabase returned an invalid backup list.');
    for (const row of payload) {
      if (!isRecord(row)) continue;
      const session = normalizeConversationSessions([row.conversation])[0];
      if (session) sessions.set(session.id, session);
    }
    if (payload.length < PAGE_SIZE) break;
    offset += PAGE_SIZE;
  }

  return [...sessions.values()].sort((left, right) => right.updatedAt - left.updatedAt);
}
