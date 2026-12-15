import { useEffect, useState } from 'react';
import { useI18n } from '../i18n/context';
import type { ConversationSession } from './conversationSessions';
import {
  DEFAULT_SUPABASE_PROJECT_URL,
  flushSupabaseConversationBackups,
  getSupabaseBackupEmail,
  getSupabaseBackupSyncStatus,
  loadSupabaseBackupConfig,
  queueConversationBackups,
  restoreSupabaseConversationBackups,
  saveSupabaseBackupConfig,
  setAutomaticConversationBackupEnabled,
  signInSupabaseBackup,
  signOutSupabaseBackup,
  signUpSupabaseBackup,
  subscribeSupabaseBackupStatus,
  type SupabaseBackupConfig,
  type SupabaseBackupSyncStatus,
} from './supabaseConversationBackup';

const inputClass = 'w-full border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-2 py-1.5 text-sm text-zinc-900 dark:text-zinc-100 outline-none focus:border-sky-500 dark:focus:border-sky-600';
const buttonClass = 'border border-zinc-300 dark:border-zinc-700 px-3 py-1.5 text-xs text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50';

export function ConversationCloudBackupSettings({
  sessions,
  onRestore,
}: {
  sessions: readonly ConversationSession[];
  onRestore: (sessions: readonly ConversationSession[]) => void;
}) {
  const { t } = useI18n();
  const [config, setConfig] = useState<SupabaseBackupConfig>(() => loadSupabaseBackupConfig());
  const [email, setEmail] = useState(() => getSupabaseBackupEmail() ?? '');
  const [password, setPassword] = useState('');
  const [status, setStatus] = useState<SupabaseBackupSyncStatus>(() => getSupabaseBackupSyncStatus());
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => subscribeSupabaseBackupStatus(setStatus), []);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setNotice('');
    try {
      await action();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : t('settings.cloudBackupUnexpectedError'));
    } finally {
      setBusy(false);
    }
  };

  const saveSettings = () => {
    try {
      const saved = saveSupabaseBackupConfig(config.projectUrl, config.publishableKey);
      setConfig(saved);
      setNotice(t('settings.cloudBackupSettingsSaved'));
    } catch (error) {
      setNotice(error instanceof Error ? error.message : t('settings.cloudBackupUnexpectedError'));
    }
  };

  const authenticate = (createAccount: boolean) => run(async () => {
    if (createAccount) {
      const result = await signUpSupabaseBackup(email, password);
      if (result.confirmationRequired) {
        setNotice(t('settings.cloudBackupConfirmEmail'));
        return;
      }
    } else {
      await signInSupabaseBackup(email, password);
    }
    setPassword('');
    if (config.automaticBackupEnabled) {
      queueConversationBackups(sessions);
      await flushSupabaseConversationBackups();
    }
    setNotice(createAccount ? t('settings.cloudBackupAccountCreated') : t('settings.cloudBackupSignedIn'));
  });

  const toggleAutomaticBackup = (enabled: boolean) => run(async () => {
    const saved = setAutomaticConversationBackupEnabled(enabled);
    setConfig(saved);
    if (enabled) {
      queueConversationBackups(sessions);
      await flushSupabaseConversationBackups();
    }
  });

  const statusText = status.phase === 'error'
    ? `${t('settings.cloudBackupStatusError')}: ${status.error ?? ''}`
    : status.phase === 'disabled'
      ? t('settings.cloudBackupStatusDisabled')
      : status.phase === 'syncing'
        ? t('settings.cloudBackupStatusSyncing')
        : status.phase === 'pending'
          ? `${t('settings.cloudBackupStatusPending')} (${status.pendingCount})`
          : status.phase === 'synced'
            ? t('settings.cloudBackupStatusSynced')
            : t('settings.cloudBackupStatusIdle');

  return (
    <section className="space-y-3 border-t border-zinc-200 dark:border-zinc-800 pt-4">
      <div>
        <h3 className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">{t('settings.cloudBackupTitle')}</h3>
        <p className="mt-1 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">{t('settings.cloudBackupDescription')}</p>
      </div>

      <label className="block text-xs text-zinc-600 dark:text-zinc-400">
        <span className="mb-1 block">{t('settings.cloudBackupProjectUrl')}</span>
        <input
          value={config.projectUrl || DEFAULT_SUPABASE_PROJECT_URL}
          onChange={(event) => setConfig((current) => ({ ...current, projectUrl: event.target.value }))}
          className={inputClass}
          autoComplete="url"
          spellCheck={false}
        />
      </label>
      <label className="block text-xs text-zinc-600 dark:text-zinc-400">
        <span className="mb-1 block">{t('settings.cloudBackupPublishableKey')}</span>
        <input
          type="password"
          value={config.publishableKey}
          onChange={(event) => setConfig((current) => ({ ...current, publishableKey: event.target.value }))}
          className={inputClass}
          autoComplete="off"
          spellCheck={false}
        />
      </label>
      <p className="text-xs leading-relaxed text-amber-700 dark:text-amber-300">{t('settings.cloudBackupKeyWarning')}</p>
      <button type="button" className={buttonClass} onClick={saveSettings} disabled={busy}>
        {t('settings.cloudBackupSaveSettings')}
      </button>

      <div className="grid gap-2 sm:grid-cols-2">
        <label className="block text-xs text-zinc-600 dark:text-zinc-400">
          <span className="mb-1 block">{t('settings.cloudBackupEmail')}</span>
          <input value={email} onChange={(event) => setEmail(event.target.value)} className={inputClass} type="email" autoComplete="email" />
        </label>
        <label className="block text-xs text-zinc-600 dark:text-zinc-400">
          <span className="mb-1 block">{t('settings.cloudBackupPassword')}</span>
          <input value={password} onChange={(event) => setPassword(event.target.value)} className={inputClass} type="password" autoComplete="current-password" />
        </label>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={buttonClass} disabled={busy || !email || !password} onClick={() => authenticate(false)}>
          {t('settings.cloudBackupSignIn')}
        </button>
        <button type="button" className={buttonClass} disabled={busy || !email || !password} onClick={() => authenticate(true)}>
          {t('settings.cloudBackupSignUp')}
        </button>
        {getSupabaseBackupEmail() ? (
          <button type="button" className={buttonClass} disabled={busy} onClick={() => run(signOutSupabaseBackup)}>
            {t('settings.cloudBackupSignOut')}
          </button>
        ) : null}
      </div>
      {getSupabaseBackupEmail() ? (
        <p className="text-xs text-zinc-600 dark:text-zinc-400">
          {t('settings.cloudBackupSignedInAs')}: {getSupabaseBackupEmail()}
        </p>
      ) : null}

      <label className="flex items-start gap-2 text-xs text-zinc-700 dark:text-zinc-300">
        <input
          type="checkbox"
          checked={config.automaticBackupEnabled}
          onChange={(event) => void toggleAutomaticBackup(event.target.checked)}
          className="mt-0.5 h-4 w-4 accent-sky-700"
          disabled={busy}
        />
        <span>{t('settings.cloudBackupAutomatic')}</span>
      </label>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          className={buttonClass}
          disabled={busy || !getSupabaseBackupEmail()}
          onClick={() => run(async () => {
            queueConversationBackups(sessions, true);
            await flushSupabaseConversationBackups(true);
          })}
        >
          {t('settings.cloudBackupNow')}
        </button>
        <button
          type="button"
          className={buttonClass}
          disabled={busy || !getSupabaseBackupEmail()}
          onClick={() => run(async () => {
            const restored = await restoreSupabaseConversationBackups();
            if (restored.length === 0) {
              setNotice(t('settings.cloudBackupNoCloudData'));
              return;
            }
            onRestore(restored);
            setNotice(t('settings.cloudBackupRestored'));
          })}
        >
          {t('settings.cloudBackupRestore')}
        </button>
      </div>

      <p className="text-xs text-zinc-600 dark:text-zinc-400" role="status">{statusText}</p>
      {notice ? <p className="text-xs text-zinc-700 dark:text-zinc-300" role="status">{notice}</p> : null}
    </section>
  );
}
