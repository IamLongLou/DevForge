import { formatI18n } from '../i18n/t';
import { useI18n } from '../i18n/context';
import { ModalDialog } from './ModalDialog';
import type { AppUpdateProgress, AppUpdateStatus } from './useAppUpdater';

export function UpdatePrompt({
  open,
  status,
  version,
  currentVersion,
  notes,
  progress,
  onUpdateNow,
  onCheckAgain,
  onLater,
}: {
  open: boolean;
  status: AppUpdateStatus;
  version?: string;
  currentVersion?: string;
  notes?: string;
  progress?: AppUpdateProgress;
  onUpdateNow: () => void;
  onCheckAgain: () => void;
  onLater: () => void;
}) {
  const { t } = useI18n();
  if (!open) return null;

  const updateAvailable = status === 'available' || status === 'install-error';
  const installing = status === 'installing';
  const title = updateAvailable && version
    ? formatI18n(t('settings.newVersionAvailable'), { version })
    : t('settings.updaterTitle');
  const description = status === 'checking'
    ? t('settings.checking')
    : status === 'up-to-date'
      ? formatI18n(t('settings.upToDate'), { version: currentVersion })
      : status === 'check-error'
        ? `${t('settings.updateCheckFailed')} ${t('settings.releasesUnavailable')}`
        : installing
          ? t('settings.updateDownloading')
          : formatI18n(t('settings.updatePromptDescription'), { version });
  const percent = progress?.total && progress.total > 0
    ? Math.min(100, Math.round((progress.downloaded / progress.total) * 100))
    : undefined;

  return (
    <ModalDialog
      titleId="app-update-title"
      descriptionId="app-update-description"
      onEscape={installing ? undefined : onLater}
      onBackdrop={installing ? undefined : onLater}
      panelClassName="w-full max-w-lg rounded-lg border border-zinc-300 bg-white shadow-2xl dark:border-zinc-700 dark:bg-zinc-950"
    >
      <div className="border-b border-zinc-200 px-5 py-4 dark:border-zinc-800">
        <h2 id="app-update-title" className="text-base font-semibold text-zinc-900 dark:text-zinc-100">{title}</h2>
        <p id="app-update-description" className="mt-1 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400" aria-live="polite">
          {description}
        </p>
      </div>

      {notes ? (
        <div className="max-h-48 overflow-auto whitespace-pre-wrap break-words px-5 py-4 text-xs leading-relaxed text-zinc-700 dark:text-zinc-300">
          {notes}
        </div>
      ) : null}

      {status === 'installing' ? (
        <div className="px-5 py-3 text-xs text-zinc-600 dark:text-zinc-400">
          {percent === undefined ? t('settings.updateDownloading') : formatI18n(t('settings.updateProgress'), { percent })}
          {percent !== undefined ? <progress className="mt-2 block h-2 w-full" value={percent} max={100} aria-label={t('settings.updateDownloading')} /> : null}
        </div>
      ) : null}

      {status === 'install-error' ? (
        <p className="mx-5 mb-3 rounded border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200" role="alert">
          {t('settings.updateInstallFailed')}
        </p>
      ) : null}

      <div className="flex justify-end gap-2 border-t border-zinc-200 px-5 py-3 dark:border-zinc-800">
        {updateAvailable ? (
          <button type="button" className="workbench-btn-primary" onClick={onUpdateNow} disabled={installing}>
            {status === 'install-error' ? t('settings.updateTryAgain') : t('settings.updateNow')}
          </button>
        ) : status === 'check-error' ? (
          <button type="button" className="workbench-btn-primary" onClick={onCheckAgain}>
            {t('settings.checkForUpdates')}
          </button>
        ) : null}
        <button type="button" className="workbench-btn" onClick={onLater} disabled={installing}>
          {updateAvailable ? t('settings.updateLater') : t('settings.close')}
        </button>
      </div>
    </ModalDialog>
  );
}