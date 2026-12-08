import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AI_PROVIDERS, ALL_AI_PROVIDERS, DEFAULT_STANDBY_PROVIDER } from '../../shared/constants';
import type { AIProvider, ProviderState } from '../../shared/types';
import { buildAdapterPermissionSummary } from './adapterPermissions';
import { AdapterAccessPanel } from './FocusPane';
import { useI18n } from '../i18n/context';
import { formatI18n } from '../i18n/t';
import type { PresentationByProvider } from './presentation';
import {
  activeProvidersForStandby,
  type AppSettings,
  DEFAULT_FONT_SIZE,
  MIN_FONT_SIZE,
} from './settingsModel';
import {
  MODE_ROLE_FIELDS,
  MODE_ROLE_LABEL_KEYS,
  MODE_ROLE_MODE_LABEL_KEYS,
  assignModeRole,
  type ModeRoleAssignments,
} from './modeRoleAssignment';
import { compareVersions, fetchLatestRelease } from './updateCheck';
import { host } from '../host';
import {
  filterEventLogByProvider,
  formatEventLogText,
  formatRelativeTime,
  providerName,
  type EventLogEvent,
  type EventLogProviderFilter,
} from '../diagnostics/eventLog';
import { buildDebugBundle, debugBundleFilename } from '../diagnostics/debugBundle';
import { useEventLog } from './useEventLog';
import { ModalDialog } from './ModalDialog';
import { FeedbackForm } from './FeedbackForm';
import { WindowsInstallHelp } from './WindowsInstallHelp';
import { MacInstallHelp } from './MacInstallHelp';
import { createSettingsPersistence } from './settingsPersistence';
import { createTrailingDebounce, type TrailingDebounce } from './trailingDebounce';

const PROVIDERS = [...ALL_AI_PROVIDERS];

type UpdateCheckState =
  | { status: 'idle' }
  | { status: 'checking' }
  | { status: 'up-to-date'; version: string }
  | { status: 'available'; tagName: string; htmlUrl: string }
  | { status: 'unavailable' }
  | { status: 'error'; message: string };

interface SettingsError {
  messageKey: 'settings.saveFailed';
  detail?: string;
}

interface PendingFontSizeUpdate {
  fontSize: number;
  updateSeq: number;
}

interface PersistSettingsOptions {
  standbyProvider?: AIProvider;
  enabledProviders?: AIProvider[];
}

interface SettingsDisclosureProps {
  id: string;
  label: string;
  expanded: boolean;
  onToggle: () => void;
  children: ReactNode;
}

function SettingsDisclosure({ id, label, expanded, onToggle, children }: SettingsDisclosureProps) {
  return (
    <section className="settings-disclosure">
      <button
        type="button"
        className="settings-disclosure-trigger"
        aria-expanded={expanded}
        aria-controls={id}
        onClick={onToggle}
      >
        <span>{label}</span>
        <span className={`settings-disclosure-chevron${expanded ? ' is-expanded' : ''}`} aria-hidden="true">⌄</span>
      </button>
      <div
        id={id}
        aria-hidden={!expanded}
        ref={(element) => {
          if (element) element.inert = !expanded;
        }}
        className={`settings-disclosure-content${expanded ? ' is-open' : ''}`}
      >
        <div className="settings-disclosure-inner">{children}</div>
      </div>
    </section>
  );
}

// Exported for the persistence regression test; keeping the merge beside the
// modal makes its live-prop precedence explicit.
// eslint-disable-next-line react-refresh/only-export-components
export function applyStandbyProviderToLiveSettings(
  previousStandbyProvider: AIProvider,
  nextStandbyProvider: AIProvider,
  openProviders: readonly AIProvider[],
  presentation: PresentationByProvider,
): Pick<AppSettings, 'openProviders' | 'presentation'> {
  if (previousStandbyProvider === nextStandbyProvider) {
    return { openProviders: [...openProviders], presentation: { ...presentation } };
  }

  return {
    openProviders: openProviders.filter((provider) => provider !== nextStandbyProvider),
    presentation: {
      ...presentation,
      [previousStandbyProvider]: 'side',
      [nextStandbyProvider]: 'chip',
    },
  };
}

// eslint-disable-next-line react-refresh/only-export-components
export function applyProviderSelectionToLiveSettings(
  previousEnabledProviders: readonly AIProvider[],
  nextEnabledProviders: readonly AIProvider[],
  previousStandbyProvider: AIProvider,
  nextStandbyProvider: AIProvider,
  openProviders: readonly AIProvider[],
  presentation: PresentationByProvider,
): Pick<AppSettings, 'openProviders' | 'presentation'> {
  const previousEnabled = new Set(previousEnabledProviders);
  const nextEnabled = new Set(nextEnabledProviders);
  const nextPresentation = { ...presentation };

  for (const provider of ALL_AI_PROVIDERS) {
    if (!nextEnabled.has(provider) || provider === nextStandbyProvider) {
      nextPresentation[provider] = 'chip';
    } else if (!previousEnabled.has(provider) || provider === previousStandbyProvider) {
      nextPresentation[provider] = 'side';
    }
  }

  return {
    openProviders: openProviders.filter((provider) => nextEnabled.has(provider) && provider !== nextStandbyProvider),
    presentation: nextPresentation,
  };
}

export function SettingsModal({
  open,
  settings,
  settingsLoaded,
  openProviders,
  focusPaneWidth,
  presentation,
  providerStates,
  activeModeRoleSettings,
  onResetWorkspaceLayout,
  onClose,
  onSaved,
}: {
  open: boolean;
  settings: AppSettings;
  settingsLoaded: boolean;
  openProviders: AIProvider[];
  focusPaneWidth: number;
  presentation: PresentationByProvider;
  providerStates: Record<AIProvider, ProviderState>;
  activeModeRoleSettings?: keyof ModeRoleAssignments;
  onResetWorkspaceLayout: () => void;
  onClose: () => void;
  onSaved: (settings: AppSettings) => void;
}) {
  const { t, setLanguage } = useI18n();
  const roleModes = Object.keys(MODE_ROLE_FIELDS) as (keyof ModeRoleAssignments)[];
  const orderedRoleModes = activeModeRoleSettings
    ? [activeModeRoleSettings, ...roleModes.filter((roleMode) => roleMode !== activeModeRoleSettings)]
    : roleModes;
  const [draft, setDraft] = useState<AppSettings | undefined>();
  const [fontSizeText, setFontSizeText] = useState<string | undefined>();
  const [expandedRoleModes, setExpandedRoleModes] = useState<(keyof ModeRoleAssignments)[]>([]);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<SettingsError | undefined>();
  const [updateCheck, setUpdateCheck] = useState<UpdateCheckState>({ status: 'idle' });
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [activeSettingsSection, setActiveSettingsSection] = useState<'general' | 'roles' | 'privacy' | 'updates' | 'advanced'>('general');
  const [accessExpanded, setAccessExpanded] = useState(false);
  const [diagnosticsExpanded, setDiagnosticsExpanded] = useState(false);
  const [technicalDetailsOpen, setTechnicalDetailsOpen] = useState(false);
  const closeTimerRef = useRef<number | undefined>(undefined);
  const settingsContentRef = useRef<HTMLDivElement | null>(null);
  const settingsPersistenceRef = useRef(createSettingsPersistence(host.settings));
  const fontSizeDebounceRef = useRef<TrailingDebounce<PendingFontSizeUpdate> | undefined>(undefined);
  const modalSessionRef = useRef(0);
  const updateCheckSeqRef = useRef(0);
  const updateCheckAbortRef = useRef<AbortController | undefined>(undefined);
  const draftUpdateSeqRef = useRef(0);
  const languageUpdateSeqRef = useRef(0);
  const fontSizeUpdateSeqRef = useRef(0);
  const liveRef = useRef({ settings, openProviders, focusPaneWidth, presentation });
  const saveInFlightRef = useRef(false);
  liveRef.current = { settings, openProviders, focusPaneWidth, presentation };

  useEffect(() => {
    if (!open) return;
    setExpandedRoleModes(activeModeRoleSettings ? [activeModeRoleSettings] : []);
  }, [activeModeRoleSettings, open]);

  useEffect(() => {
    modalSessionRef.current += 1;
    if (!open) return;
    if (closeTimerRef.current !== undefined) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = undefined;
    }
    setDraft(undefined);
    fontSizeDebounceRef.current?.cancel();
    setFontSizeText(undefined);
    setSaved(false);
    setSaving(false);
    setError(undefined);
    setUpdateCheck({ status: 'idle' });
    setFeedbackOpen(false);
    setActiveSettingsSection('general');
    setAccessExpanded(false);
    setDiagnosticsExpanded(false);
    setTechnicalDetailsOpen(false);
    if (settingsLoaded) {
      const live = liveRef.current;
      settingsPersistenceRef.current.replaceCurrent(live.settings);
      setDraft({
        ...live.settings,
        openProviders: live.openProviders,
        focusPaneWidth: live.focusPaneWidth,
        presentation: live.presentation,
      });
    }
    return () => {
      updateCheckAbortRef.current?.abort();
    };
  }, [open, settingsLoaded]);

  useEffect(
    () => () => {
      if (closeTimerRef.current !== undefined) window.clearTimeout(closeTimerRef.current);
      fontSizeDebounceRef.current?.cancel();
    },
    [],
  );

  useEffect(() => {
    if (!open) return;
    const scrollElement = settingsContentRef.current;
    if (!scrollElement) return;

    let hideTimer: number | undefined;
    const handleScroll = () => {
      scrollElement.classList.add('is-scrolling');
      window.clearTimeout(hideTimer);
      hideTimer = window.setTimeout(() => scrollElement.classList.remove('is-scrolling'), 700);
    };

    scrollElement.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      scrollElement.removeEventListener('scroll', handleScroll);
      window.clearTimeout(hideTimer);
    };
  }, [open]);

  if (!open) return null;

  const updateDraft = (patch: Partial<AppSettings>) => {
    draftUpdateSeqRef.current += 1;
    setSaved(false);
    if (closeTimerRef.current !== undefined) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = undefined;
    }
    setDraft((current) => (current ? { ...current, ...patch } : current));
  };

  const persistSettingsPatch = (
    patch: Partial<AppSettings>,
    options: PersistSettingsOptions = {},
  ): Promise<AppSettings> =>
    settingsPersistenceRef.current.update(() => {
      const live = liveRef.current;
      const currentSettings = settingsPersistenceRef.current.current();
      const previousStandbyProvider = currentSettings?.standbyProvider ?? options.standbyProvider ?? DEFAULT_STANDBY_PROVIDER;
      const nextStandbyProvider = options.standbyProvider ?? previousStandbyProvider;
      const previousEnabledProviders = currentSettings?.enabledProviders ?? options.enabledProviders ?? [];
      const nextEnabledProviders = options.enabledProviders ?? previousEnabledProviders;
      const liveProviderSettings = options.standbyProvider !== undefined || options.enabledProviders !== undefined
        ? applyProviderSelectionToLiveSettings(
            previousEnabledProviders,
            nextEnabledProviders,
            previousStandbyProvider,
            nextStandbyProvider,
            live.openProviders,
            live.presentation,
          )
        : { openProviders: [...live.openProviders], presentation: { ...live.presentation } };
      return {
        ...patch,
        ...liveProviderSettings,
        focusPaneWidth: live.focusPaneWidth,
      };
    });

  const applySavedSettings = (settings: AppSettings) => {
    // A queued autosave can start before React renders the new parent props.
    // Keep its live provider state aligned with the just-committed standby swap.
    liveRef.current = {
      settings,
      openProviders: settings.openProviders,
      focusPaneWidth: settings.focusPaneWidth,
      presentation: settings.presentation,
    };
    onSaved(settings);
  };

  const updateLanguage = async (language: AppSettings['language']) => {
    const modalSession = modalSessionRef.current;
    const updateSeq = ++languageUpdateSeqRef.current;
    setError(undefined);
    updateDraft({ language });
    setLanguage(language);
    try {
      const next = await persistSettingsPatch({ language });
      applySavedSettings(next);
      if (modalSession === modalSessionRef.current) setError(undefined);
    } catch (reason) {
      if (updateSeq === languageUpdateSeqRef.current) {
        const persistedLanguage = settingsPersistenceRef.current.current()?.language ?? 'vi';
        setLanguage(persistedLanguage);
        if (modalSession === modalSessionRef.current) {
          updateDraft({ language: persistedLanguage });
          setError({ messageKey: 'settings.saveFailed', detail: errorDetail(reason) });
        }
      }
    }
  };

  const persistFontSize = async ({ fontSize, updateSeq }: PendingFontSizeUpdate) => {
    const modalSession = modalSessionRef.current;
    try {
      const next = await persistSettingsPatch({ fontSize });
      applySavedSettings(next);
      if (modalSession === modalSessionRef.current) setError(undefined);
    } catch (reason) {
      if (updateSeq === fontSizeUpdateSeqRef.current && modalSession === modalSessionRef.current) {
        updateDraft({ fontSize: settingsPersistenceRef.current.current()?.fontSize ?? DEFAULT_FONT_SIZE });
        setFontSizeText(undefined);
        setError({ messageKey: 'settings.saveFailed', detail: errorDetail(reason) });
      }
      throw reason;
    }
  };

  if (!fontSizeDebounceRef.current) {
    fontSizeDebounceRef.current = createTrailingDebounce((update) => persistFontSize(update), 250);
  }

  const scheduleFontSizeUpdate = (fontSize: number) => {
    const updateSeq = ++fontSizeUpdateSeqRef.current;
    setError(undefined);
    updateDraft({ fontSize });
    fontSizeDebounceRef.current?.schedule({ fontSize, updateSeq });
  };


  const closeSettings = async () => {
    if (saveInFlightRef.current) return;
    const modalSession = modalSessionRef.current;
    try {
      await fontSizeDebounceRef.current?.flush();
      if (modalSession === modalSessionRef.current && !saveInFlightRef.current) {
        updateCheckAbortRef.current?.abort();
        onClose();
      }
    } catch {
      // persistFontSize already restored the last persisted value and exposed the error.
    }
  };

  const save = async () => {
    if (!draft || saveInFlightRef.current) return;
    saveInFlightRef.current = true;
    const modalSession = modalSessionRef.current;
    const draftUpdateSeq = draftUpdateSeqRef.current;
    const languageUpdateSeq = ++languageUpdateSeqRef.current;
    fontSizeUpdateSeqRef.current += 1;
    fontSizeDebounceRef.current?.cancel();
    setSaving(true);
    setError(undefined);
    try {
      const next = await persistSettingsPatch(
        { ...draft },
        { standbyProvider: draft.standbyProvider, enabledProviders: draft.enabledProviders },
      );
      applySavedSettings(next);
      if (modalSession === modalSessionRef.current && draftUpdateSeq === draftUpdateSeqRef.current) {
        setSaved(true);
        closeTimerRef.current = window.setTimeout(onClose, 400);
      }
    } catch (reason) {
      if (languageUpdateSeq === languageUpdateSeqRef.current) {
        setLanguage(settingsPersistenceRef.current.current()?.language ?? 'vi');
      }
      if (modalSession === modalSessionRef.current && draftUpdateSeq === draftUpdateSeqRef.current) {
        setError({ messageKey: 'settings.saveFailed', detail: errorDetail(reason) });
      }
    } finally {
      saveInFlightRef.current = false;
      if (modalSession === modalSessionRef.current) setSaving(false);
    }
  };

  const checkForUpdates = async () => {
    updateCheckAbortRef.current?.abort();
    const controller = new AbortController();
    updateCheckAbortRef.current = controller;
    const modalSession = modalSessionRef.current;
    const updateCheckSeq = ++updateCheckSeqRef.current;
    const isCurrent = () =>
      !controller.signal.aborted &&
      modalSession === modalSessionRef.current &&
      updateCheckSeq === updateCheckSeqRef.current;
    setUpdateCheck({ status: 'checking' });
    try {
      const currentVersion = await host.app.version();
      if (!isCurrent()) return;
      const latest = await fetchLatestRelease(undefined, controller.signal);
      if (!isCurrent()) return;
      if (!latest) {
        setUpdateCheck({ status: 'unavailable' });
        return;
      }
      if (compareVersions(currentVersion, latest.tagName)) {
        setUpdateCheck({ status: 'available', tagName: latest.tagName, htmlUrl: latest.htmlUrl });
      } else {
        setUpdateCheck({ status: 'up-to-date', version: currentVersion });
      }
    } catch (reason) {
      if (!isCurrent()) return;
      setUpdateCheck({ status: 'error', message: reason instanceof Error ? reason.message : String(reason) });
    } finally {
      if (updateCheckAbortRef.current === controller) updateCheckAbortRef.current = undefined;
    }
  };

  const settingsSections = [
    { id: 'general' as const, label: t('settings.general') },
    { id: 'roles' as const, label: t('settings.modeRoles') },
    { id: 'privacy' as const, label: t('settings.privacyHistory') },
    { id: 'updates' as const, label: draft?.portable ? t('feedback.section') : t('settings.updates') },
    { id: 'advanced' as const, label: t('settings.advanced') },
  ];

  return (
    <ModalDialog
      titleId="settings-title"
      onEscape={closeSettings}
      onBackdrop={closeSettings}
      panelClassName="settings-modal-panel"
    >
        <div className="settings-modal-header">
          <h2 id="settings-title" className="settings-modal-title">{t('settings.title')}</h2>
          <button type="button" className="settings-modal-close" onClick={closeSettings} disabled={saving}>
            {t('settings.close')}
          </button>
        </div>

        <div className="settings-modal-body">
          <nav className="settings-modal-nav" aria-label={t('settings.title')}>
            {settingsSections.map((section) => (
              <button
                key={section.id}
                id={`settings-category-${section.id}`}
                type="button"
                aria-current={activeSettingsSection === section.id ? 'page' : undefined}
                aria-controls="settings-panel"
                onClick={() => setActiveSettingsSection(section.id)}
              >
                {section.label}
              </button>
            ))}
          </nav>

          <div
            id="settings-panel"
            className="settings-modal-content"
            ref={settingsContentRef}
            aria-labelledby={`settings-category-${activeSettingsSection}`}
          >
        {draft ? (
          <div className="settings-modal-section-stack">
            {activeSettingsSection === 'general' ? (
              <>
            <h3 className="settings-modal-category-title">{t('settings.general')}</h3>
            <section>
              <label className="block text-xs text-zinc-600 dark:text-zinc-400">
                <span className="mb-1 block font-medium text-zinc-700 dark:text-zinc-300">{t('settings.language')}</span>
                <select
                  value={draft.language}
                  onChange={(event) => {
                    void updateLanguage(event.target.value as AppSettings['language']);
                  }}
                  className="w-full border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-2 py-1.5 text-sm text-zinc-900 dark:text-zinc-100 outline-none focus:border-sky-500 dark:focus:border-sky-600"
                >
                  <option value="vi">{t('settings.language.vi')}</option>
                  <option value="en">{t('settings.language.en')}</option>
                </select>
              </label>
            </section>

            <WindowsInstallHelp />
            <MacInstallHelp />

            <section>
              <label className="block text-xs text-zinc-600 dark:text-zinc-400">
                <span className="mb-1 block font-medium text-zinc-700 dark:text-zinc-300">{t('settings.responseLanguage')}</span>
                <select
                  value={draft.responseLanguage}
                  aria-describedby="settings-response-language-description"
                  onChange={(event) =>
                    updateDraft({ responseLanguage: event.target.value as AppSettings['responseLanguage'] })
                  }
                  className="w-full border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-2 py-1.5 text-sm text-zinc-900 dark:text-zinc-100 outline-none focus:border-sky-500 dark:focus:border-sky-600"
                >
                  <option value="auto">{t('settings.responseLanguage.auto')}</option>
                  <option value="vi">{t('settings.language.vi')}</option>
                  <option value="en">{t('settings.language.en')}</option>
                </select>
              </label>
              <p id="settings-response-language-description" className="mt-1 text-xs leading-relaxed text-zinc-500 dark:text-zinc-500">
                {t('settings.responseLanguageDescription')}
              </p>
            </section>

            <section>
              <label className="block text-xs text-zinc-600 dark:text-zinc-400">
                <span className="mb-1 block font-medium text-zinc-700 dark:text-zinc-300">{t('settings.theme')}</span>
                <select
                  value={draft.theme}
                  onChange={(event) => updateDraft({ theme: event.target.value as AppSettings['theme'] })}
                  className="w-full border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-2 py-1.5 text-sm text-zinc-900 dark:text-zinc-100 outline-none focus:border-sky-500 dark:focus:border-sky-600"
                >
                  <option value="light">{t('settings.themeLight')}</option>
                  <option value="dark">{t('settings.themeDark')}</option>
                </select>
              </label>
            </section>

            <section>
              <label className="block text-xs text-zinc-600 dark:text-zinc-400">
                <span className="mb-1 block font-medium text-zinc-700 dark:text-zinc-300">{t('settings.fontSize')}</span>
                <input
                  type="number"
                  min={MIN_FONT_SIZE}
                  step={1}
                  value={fontSizeText ?? String(draft.fontSize)}
                  onChange={(event) => {
                    const text = event.target.value;
                    setFontSizeText(text);
                    const value = Number(text);
                    if (Number.isFinite(value) && value >= MIN_FONT_SIZE) scheduleFontSizeUpdate(value);
                  }}
                  onBlur={() => setFontSizeText(undefined)}
                  className="w-full border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-2 py-1.5 text-sm text-zinc-900 dark:text-zinc-100 outline-none focus:border-sky-500 dark:focus:border-sky-600"
                />
              </label>
            </section>

            <section className="space-y-2 border-t border-zinc-200 pt-4 dark:border-zinc-800">
              <div>
                <h3 className="text-xs font-medium text-zinc-700 dark:text-zinc-300">{t('settings.resetWorkspaceLayout')}</h3>
                <p className="mt-1 text-xs leading-relaxed text-zinc-500 dark:text-zinc-500">{t('settings.resetWorkspaceLayoutDescription')}</p>
              </div>
              <button
                type="button"
                className="border border-zinc-300 px-3 py-1.5 text-xs text-zinc-800 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
                onClick={onResetWorkspaceLayout}
              >
                {t('settings.resetWorkspaceLayout')}
              </button>
            </section>
              </>
            ) : null}

            {activeSettingsSection === 'roles' ? (
              <section className="settings-modal-category space-y-3">
                <h3 className="settings-modal-category-title">{t('settings.modeRoles')}</h3>
                <p className="text-xs leading-relaxed text-zinc-500 dark:text-zinc-500">{t('settings.modeRolesDescription')}</p>
                {orderedRoleModes.map((roleMode) => {
                  const expanded = expandedRoleModes.includes(roleMode);
                  return (
                    <SettingsDisclosure
                      key={roleMode}
                      id={`settings-role-${roleMode}`}
                      label={t(MODE_ROLE_MODE_LABEL_KEYS[roleMode])}
                      expanded={expanded}
                      onToggle={() => setExpandedRoleModes((current) =>
                        current.includes(roleMode)
                          ? current.filter((currentMode) => currentMode !== roleMode)
                          : [...current, roleMode],
                      )}
                    >
                      <div className="grid grid-cols-2 gap-3 p-3">
                        {MODE_ROLE_FIELDS[roleMode].map((role) => (
                          <label key={role} className="block text-xs text-zinc-600 dark:text-zinc-400">
                            <span className="mb-1 block">{t(MODE_ROLE_LABEL_KEYS[roleMode][role])}</span>
                            <select
                              value={(draft.modeRoles[roleMode] as unknown as Record<string, AIProvider>)[role]}
                              onChange={(event) =>
                                updateDraft({
                                  modeRoles: assignModeRole(draft.modeRoles, roleMode, role, event.target.value as AIProvider),
                                })
                              }
                              className="w-full border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-2 py-1.5 text-sm text-zinc-900 dark:text-zinc-100 outline-none focus:border-sky-500 dark:focus:border-sky-600"
                            >
                              {activeProvidersForStandby(draft.standbyProvider, draft.enabledProviders).map((provider) => (
                                <option key={provider} value={provider}>{AI_PROVIDERS[provider].name}</option>
                              ))}
                            </select>
                          </label>
                        ))}
                      </div>
                    </SettingsDisclosure>
                  );
                })}
              </section>
            ) : null}

            {activeSettingsSection === 'privacy' ? (
              <section className="settings-modal-category space-y-3">
              <h3 className="settings-modal-category-title">{t('settings.privacyHistory')}</h3>
              <label className="flex items-start gap-3 text-xs text-zinc-600 dark:text-zinc-400">
                <input
                  type="checkbox"
                  checked={draft.snapshotPersistence}
                  onChange={(event) => updateDraft({ snapshotPersistence: event.target.checked })}
                  className="mt-0.5 h-4 w-4 accent-sky-700"
                />
                <span>
                  <span className="block font-medium text-zinc-700 dark:text-zinc-300">{t('settings.durableSnapshots')}</span>
                  <span className="mt-1 block leading-relaxed">
                    {t('settings.durableSnapshotsDescription')}
                  </span>
                </span>
              </label>
              {draft.snapshotPersistence ? (
                <label className="block text-xs text-zinc-600 dark:text-zinc-400">
                  <span className="mb-1 block">{t('settings.snapshotRedactionTier')}</span>
                  <select
                    value={draft.snapshotRedactionTier}
                    onChange={(event) =>
                      updateDraft({ snapshotRedactionTier: event.target.value as AppSettings['snapshotRedactionTier'] })
                    }
                    className="w-full border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-2 py-1.5 text-sm text-zinc-900 dark:text-zinc-100 outline-none focus:border-sky-500 dark:focus:border-sky-600"
                  >
                    <option value="metadata-only">{t('settings.snapshotTierMetadataOnly')}</option>
                    <option value="hashes">{t('settings.snapshotTierHashes')}</option>
                    <option value="prompt-text">{t('settings.snapshotTierPromptText')}</option>
                    <option value="full-local">{t('settings.snapshotTierFullLocal')}</option>
                  </select>
                </label>
              ) : null}
            </section>
            ) : null}

            {activeSettingsSection === 'updates' ? (
              <section className="settings-modal-category space-y-3">
              <h3 className="settings-modal-category-title">{draft.portable ? t('feedback.section') : t('settings.updates')}</h3>
              <div className="flex flex-wrap items-center justify-between gap-3">
                {!feedbackOpen ? (
                  <button
                    type="button"
                    className="border border-zinc-300 dark:border-zinc-700 px-3 py-1.5 text-xs text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                    onClick={() => setFeedbackOpen(true)}
                  >
                    {t('feedback.button')}
                  </button>
                ) : null}
              </div>
              {!draft.portable ? (
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    className="border border-zinc-300 dark:border-zinc-700 px-3 py-1.5 text-xs text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50"
                    onClick={() => void checkForUpdates()}
                    disabled={updateCheck.status === 'checking'}
                  >
                    {updateCheck.status === 'checking' ? t('settings.checking') : t('settings.checkForUpdates')}
                  </button>
                  {updateCheck.status === 'up-to-date' ? (
                    <span className="text-xs text-zinc-600 dark:text-zinc-400">{t('settings.upToDate').replace('{version}', updateCheck.version)}</span>
                  ) : null}
                  {updateCheck.status === 'available' ? (
                    <span className="text-xs text-sky-700 dark:text-sky-300">
                      {t('settings.newVersionAvailable').replace('{version}', updateCheck.tagName)} {'->'}{' '}
                      <DownloadPageLink key={updateCheck.htmlUrl} url={updateCheck.htmlUrl} />
                    </span>
                  ) : null}
                  {updateCheck.status === 'unavailable' ? (
                    <span className="text-xs text-amber-700 dark:text-amber-300">{t('settings.releasesUnavailable')}</span>
                  ) : null}
                  {updateCheck.status === 'error' ? (
                    <span className="text-xs text-red-700 dark:text-red-300">{t('settings.updateCheckFailed')} {updateCheck.message}</span>
                  ) : null}
                </div>
              ) : null}
              {feedbackOpen ? <FeedbackForm onCancel={() => setFeedbackOpen(false)} /> : null}
            </section>
            ) : null}

            {activeSettingsSection === 'advanced' ? (
              <section className="settings-modal-category space-y-4">
                <div>
                  <h3 className="settings-modal-category-title">{t('settings.advanced')}</h3>
                  <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">{t('settings.advancedDescription')}</p>
                </div>
                <section>
                  <label className="block text-xs text-zinc-600 dark:text-zinc-400">
                    <span className="mb-1 block">{t('settings.adapterBaseUrl')}</span>
                    <input
                      value={draft.adapterBaseUrl}
                      onChange={(event) => updateDraft({ adapterBaseUrl: event.target.value })}
                      className="w-full border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-2 py-1.5 text-sm text-zinc-900 dark:text-zinc-100 outline-none focus:border-sky-500 dark:focus:border-sky-600"
                    />
                  </label>
                </section>
                <SettingsDisclosure
                  id="settings-access-transparency"
                  label={t('provider.access')}
                  expanded={accessExpanded}
                  onToggle={() => setAccessExpanded((current) => !current)}
                >
                  <AccessTransparencySection />
                </SettingsDisclosure>
                <SettingsDisclosure
                  id="settings-diagnostics"
                  label={t('settings.diagnostics')}
                  expanded={diagnosticsExpanded}
                  onToggle={() => setDiagnosticsExpanded((current) => !current)}
                >
                  <DiagnosticsSection providerStates={providerStates} settings={draft} />
                </SettingsDisclosure>
              </section>
            ) : null}
          </div>
        ) : (
          <div className="py-8 text-sm text-zinc-500 dark:text-zinc-500">{t('settings.loading')}</div>
        )}

        {error ? (
          <div className="mt-4 border border-red-300 dark:border-red-900 bg-red-50 dark:bg-red-950 px-3 py-2 text-xs text-red-800 dark:text-red-200" role="alert">
            <div>{t(error.messageKey)}</div>
            {error.detail ? (
              <SettingsDisclosure
                id="settings-error-details"
                label={t('settings.technicalDetails')}
                expanded={technicalDetailsOpen}
                onToggle={() => setTechnicalDetailsOpen((current) => !current)}
              >
                <code className="block break-words text-xs opacity-80">{error.detail}</code>
              </SettingsDisclosure>
            ) : null}
          </div>
        ) : null}
          </div>
        </div>

        <div className="settings-modal-footer">
          <div className="space-y-1 text-xs text-zinc-500 dark:text-zinc-400">
            <div>{t('settings.builtByLongLou')}</div>
            <div className="select-all">KeMongMo@Junwduwa</div>
          </div>
          <div className="flex items-center justify-end gap-2">
            <button type="button" className="settings-modal-cancel" onClick={closeSettings} disabled={saving}>
              {t('settings.cancel')}
            </button>
            <button
              type="button"
              className="settings-modal-save"
              onClick={() => void save()}
              disabled={!draft || saving}
            >
              {saved ? t('settings.saved') : t('settings.save')}
            </button>
          </div>
        </div>
    </ModalDialog>
  );
}

type DebugBundleExportState =
  | { status: 'idle' }
  | { status: 'exporting' }
  | { status: 'saved'; message: string }
  | { status: 'cancelled' }
  | { status: 'error'; message: string };

function AccessTransparencySection() {
  const { locale } = useI18n();
  const [provider, setProvider] = useState<AIProvider>(PROVIDERS[0]);
  const summary = useMemo(() => buildAdapterPermissionSummary(provider, undefined, locale), [locale, provider]);

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {PROVIDERS.map((candidate) => {
          const selected = candidate === provider;
          return (
            <button
              key={candidate}
              className={`border px-3 py-1.5 text-xs ${
                selected
                  ? 'border-sky-300 dark:border-sky-700 bg-sky-50 dark:bg-sky-950 text-sky-800 dark:text-sky-100'
                  : 'border-zinc-300 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800'
              }`}
              aria-pressed={selected}
              onClick={() => setProvider(candidate)}
            >
              {AI_PROVIDERS[candidate].name}
            </button>
          );
        })}
      </div>
      <AdapterAccessPanel id={`settings-adapter-access-${provider}`} summary={summary} />
    </section>
  );
}

export function DiagnosticsSection({
  providerStates,
  settings,
}: {
  providerStates: Record<AIProvider, ProviderState>;
  settings: AppSettings;
}) {
  const { t } = useI18n();
  const events = useEventLog();
  const [providerFilter, setProviderFilter] = useState<EventLogProviderFilter>('all');
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'error'>('idle');
  const copyGeneration = useRef(0);
  const [exportState, setExportState] = useState<DebugBundleExportState>({ status: 'idle' });
  const exportInFlight = useRef(false);
  const exportGeneration = useRef(0);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 15_000);
    return () => {
      copyGeneration.current += 1;
      exportGeneration.current += 1;
      window.clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    if (copyState === 'idle') return;
    const timer = window.setTimeout(() => setCopyState('idle'), 2500);
    return () => window.clearTimeout(timer);
  }, [copyState]);

  useEffect(() => {
    if (exportState.status === 'idle' || exportState.status === 'exporting') return;
    const timer = window.setTimeout(() => setExportState({ status: 'idle' }), 5000);
    return () => window.clearTimeout(timer);
  }, [exportState]);

  const lastEventByProvider = useMemo(() => {
    const map = new Map<AIProvider, number>();
    for (const event of events) {
      if (event.provider) map.set(event.provider, event.ts);
    }
    return map;
  }, [events]);

  const filteredEvents = useMemo(() => filterEventLogByProvider(events, providerFilter), [events, providerFilter]);
  const recentEvents = useMemo(() => {
    const result = [];
    for (let i = filteredEvents.length - 1; i >= 0 && result.length < 120; i--) {
      result.push(filteredEvents[i]);
    }
    return result;
  }, [filteredEvents]);

  const copyLog = async () => {
    const generation = ++copyGeneration.current;
    setCopyState('idle');
    try {
      if (!navigator.clipboard) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(formatEventLogText(filteredEvents));
      if (generation === copyGeneration.current) setCopyState('copied');
    } catch {
      if (generation === copyGeneration.current) setCopyState('error');
    }
  };

  const exportDebugBundle = async () => {
    if (exportInFlight.current) return;
    exportInFlight.current = true;
    const generation = ++exportGeneration.current;
    setExportState({ status: 'exporting' });
    try {
      const generatedAt = new Date();
      const appVersion = await host.app.version();
      if (generation !== exportGeneration.current) return;
      const bundle = buildDebugBundle({
        appVersion,
        timestampMs: generatedAt.getTime(),
        userAgent: navigator.userAgent,
        platform: navigator.platform,
        providerStates,
        settings,
        events,
      });
      const saved = await host.share.exportMarkdown(debugBundleFilename(generatedAt), bundle);
      if (generation !== exportGeneration.current) return;
      setExportState(saved ? { status: 'saved', message: formatI18n(t('share.exported'), { path: saved }) } : { status: 'cancelled' });
    } catch (reason) {
      if (generation !== exportGeneration.current) return;
      setExportState({ status: 'error', message: reason instanceof Error ? reason.message : String(reason) });
    } finally {
      exportInFlight.current = false;
    }
  };

  return (
    <section className="space-y-3 border-t border-zinc-200 dark:border-zinc-800 pt-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-xs font-medium text-zinc-700 dark:text-zinc-300">{t('settings.diagnostics')}</h3>
          <div className="mt-1 text-xs text-zinc-500 dark:text-zinc-500">{t('settings.diagnosticsDescription')}</div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-400">
            {t('settings.provider')}
            <select
              value={providerFilter}
              onChange={(event) => {
                copyGeneration.current += 1;
                setCopyState('idle');
                setProviderFilter(event.target.value as EventLogProviderFilter);
              }}
              className="border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-2 py-1.5 text-xs text-zinc-900 dark:text-zinc-100 outline-none focus:border-sky-500 dark:focus:border-sky-600"
            >
              <option value="all">{t('settings.all')}</option>
              {PROVIDERS.map((provider) => (
                <option key={provider} value={provider}>
                  {providerName(provider)}
                </option>
              ))}
            </select>
          </label>
          <button
            className="border border-zinc-300 dark:border-zinc-700 px-3 py-1.5 text-xs text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50"
            onClick={() => void copyLog()}
            disabled={filteredEvents.length === 0}
          >
            {copyState === 'copied' ? t('settings.copied') : copyState === 'error' ? t('settings.copyFailed') : t('settings.copyLog')}
          </button>
          <button
            className="border border-zinc-300 dark:border-zinc-700 px-3 py-1.5 text-xs text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50"
            onClick={() => void exportDebugBundle()}
            disabled={exportState.status === 'exporting'}
          >
            {exportState.status === 'exporting' ? t('settings.exporting') : t('settings.exportDebugBundle')}
          </button>
        </div>
      </div>

      {exportState.status === 'saved' ? (
        <div className="border border-emerald-300 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950 px-3 py-2 text-xs text-emerald-800 dark:text-emerald-200">{exportState.message}</div>
      ) : null}
      {exportState.status === 'cancelled' ? (
        <div className="border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 text-xs text-zinc-600 dark:text-zinc-400">{t('settings.exportCancelled')}</div>
      ) : null}
      {exportState.status === 'error' ? (
        <div className="border border-red-300 dark:border-red-900 bg-red-50 dark:bg-red-950 px-3 py-2 text-xs text-red-800 dark:text-red-200">
          {t('settings.exportFailed')} {exportState.message}
        </div>
      ) : null}

      <div className="grid gap-2 sm:grid-cols-2">
        {PROVIDERS.map((provider) => {
          const state = providerStates[provider];
          const lastEvent = lastEventByProvider.get(provider);
          return (
            <div key={provider} className="border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 px-3 py-2 text-xs">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="font-medium text-zinc-900 dark:text-zinc-100">{providerName(provider)}</span>
                <span className="text-zinc-500 dark:text-zinc-500">{lastEvent ? formatRelativeTime(lastEvent, now) : t('settings.noEvents')}</span>
              </div>
              <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-zinc-600 dark:text-zinc-400">
                <StatusPair label={t('settings.bridge')} value={state.bridge ?? 'unknown'} />
                <StatusPair label={t('settings.adapter')} value={state.adapter ?? 'ok'} />
                <StatusPair label={t('settings.login')} value={state.login} />
                <StatusPair label={t('settings.dom')} value={state.dom} />
                <StatusPair label={t('settings.thinking')} value={state.thinking ? t('settings.yes') : t('settings.no')} />
                <StatusPair label={t('settings.webview')} value={state.webview} />
              </div>
            </div>
          );
        })}
      </div>

      <div className="max-h-72 overflow-auto border border-zinc-200 dark:border-zinc-800">
        {recentEvents.length === 0 ? (
          <div className="p-3 text-xs text-zinc-500 dark:text-zinc-500">{t('settings.noDiagnosticEvents')}</div>
        ) : (
          <ol className="divide-y divide-zinc-200 dark:divide-zinc-800">
            {recentEvents.map((event, index) => (
              <EventLogRow key={`${event.ts}-${index}-${event.kind}-${event.summary}`} event={event} now={now} />
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}

function StatusPair({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <span className="text-zinc-500 dark:text-zinc-500">{label}: </span>
      <span className="break-words text-zinc-800 dark:text-zinc-200">{value}</span>
    </div>
  );
}

function EventLogRow({ event, now }: { event: EventLogEvent; now: number }) {
  return (
    <li className="px-3 py-2 text-xs">
      <div className="flex flex-wrap items-center gap-2 text-zinc-500 dark:text-zinc-500">
        <span>{formatRelativeTime(event.ts, now)}</span>
        <span className="border border-zinc-300 dark:border-zinc-700 px-1.5 py-0.5 text-[0.6875rem] uppercase text-zinc-700 dark:text-zinc-300">{event.kind}</span>
        {event.provider ? <span className="text-sky-700 dark:text-sky-300">{providerName(event.provider)}</span> : null}
      </div>
      <div className="mt-1 break-words text-zinc-800 dark:text-zinc-200">{event.summary}</div>
      {event.detail ? <code className="mt-1 block break-words text-[0.6875rem] text-zinc-500 dark:text-zinc-500">{JSON.stringify(event.detail)}</code> : null}
    </li>
  );
}

function errorDetail(reason: unknown): string {
  return reason instanceof Error ? reason.message : String(reason);
}

export function DownloadPageLink({ url }: { url: string }) {
  const { t } = useI18n();
  return (
    <SettingsExternalLink
      url={url}
      label={t('settings.downloadPage')}
      errorMessage={t('settings.downloadPageFailed')}
    />
  );
}

export function SettingsExternalLink({
  url,
  label,
  errorMessage,
  className = 'underline hover:text-sky-800 dark:hover:text-sky-200',
}: {
  url: string;
  label: string;
  errorMessage: string;
  className?: string;
}) {
  const { t } = useI18n();
  const [status, setStatus] = useState<'opening' | 'error'>();
  const inFlight = useRef(false);
  const generation = useRef(0);
  useEffect(() => () => { generation.current += 1; }, []);

  const openLink = async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    const request = ++generation.current;
    setStatus('opening');
    try {
      await host.app.openExternal(url);
      if (request === generation.current) setStatus(undefined);
    } catch {
      if (request === generation.current) setStatus('error');
    } finally {
      inFlight.current = false;
    }
  };

  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      {status === 'error' ? (
        <span role="alert" className="text-red-700 dark:text-red-300">{errorMessage}</span>
      ) : null}
      <button
        type="button"
        className={`${className} disabled:cursor-wait disabled:opacity-50`}
        disabled={status === 'opening'}
        onClick={() => void openLink()}
      >
        {status === 'error' ? t('provider.retry') : label}
      </button>
    </span>
  );
}
