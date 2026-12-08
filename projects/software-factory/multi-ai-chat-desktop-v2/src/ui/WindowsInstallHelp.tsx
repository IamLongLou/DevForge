import { useI18n } from '../i18n/context';

export function WindowsInstallHelp() {
  const { t } = useI18n();

  return (
    <details className="rounded border border-amber-300 bg-amber-50 dark:border-amber-900 dark:bg-amber-950">
      <summary className="cursor-pointer px-3 py-2 text-xs font-medium text-amber-900 dark:text-amber-100">
        {t('settings.windowsInstallHelp')}
      </summary>
      <div className="space-y-2 border-t border-amber-200 px-3 py-2 text-xs leading-relaxed text-amber-900 dark:border-amber-900 dark:text-amber-100">
        <p>{t('settings.windowsSmartScreenHelp')}</p>
        <p>{t('settings.windowsSecurityHelp')}</p>
        <p>{t('settings.windowsWebViewHelp')}</p>
      </div>
    </details>
  );
}