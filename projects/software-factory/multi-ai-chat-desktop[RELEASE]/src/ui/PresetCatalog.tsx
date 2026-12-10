import { useEffect, useId, useRef, useState, type HTMLAttributes } from 'react';
import type { AIProvider, ChatMode, ProviderState, WorkflowPresetId } from '../../shared/types';
import { AI_PROVIDERS, DEFAULT_FREE_TARGET_PROVIDERS } from '../../shared/constants';
import { formatI18n, t } from '../i18n/t';
import type { I18nKey } from '../i18n/keys';
import type { Locale } from '../i18n/resolve';
import { isSendable } from '../workflow/sendability';
import { PRESET_CATALOG, defaultRolesForPreset, type PresetCatalogEntry } from './presetCatalogData';
import type { ModeRoleAssignments } from './modeRoleAssignment';
import { TargetChips } from './TargetChips';

export function PresetCatalog({
  mode,
  selectedPresetId,
  onSelectPreset,
  locale = 'vi',
  visiblePresetCount = PRESET_CATALOG.length,
  states,
  modeRoles,
  activeProviders,
  selectedProviders,
  disabled = false,
  layout = 'wide',
  onTargetsChange,
  onOpenInspector,
  onOpenProviders,
}: {
  mode: ChatMode;
  selectedPresetId?: WorkflowPresetId;
  onSelectPreset: (presetId: WorkflowPresetId) => void;
  locale?: Locale;
  visiblePresetCount?: number;
  states?: Record<AIProvider, ProviderState>;
  modeRoles?: ModeRoleAssignments;
  activeProviders?: readonly AIProvider[];
  selectedProviders?: readonly AIProvider[];
  disabled?: boolean;
  layout?: 'wide' | 'sidebar' | 'compact';
  onTargetsChange?: (next: AIProvider[]) => void;
  onOpenInspector?: () => void;
  onOpenProviders?: () => void;
}) {
  const [roleHelpOpen, setRoleHelpOpen] = useState(false);
  const [roleHelpPosition, setRoleHelpPosition] = useState<{ left: number; top: number } | null>(null);
  const roleHelpRef = useRef<HTMLDivElement | null>(null);
  const roleHelpButtonRef = useRef<HTMLButtonElement | null>(null);
  const roleHelpPanelRef = useRef<HTMLDivElement | null>(null);
  const roleHelpId = useId();
  const visiblePresets = PRESET_CATALOG.slice(0, visiblePresetCount);
  const quickMode = visiblePresetCount < PRESET_CATALOG.length;
  const activePresetId = selectedPresetId ?? mode;
  const activePreset = PRESET_CATALOG.find((preset) => preset.id === activePresetId);
  const participants = selectedProviders ?? activeProviders ?? [];
  const isVi = locale === 'vi';

  useEffect(() => {
    if (!roleHelpOpen) {
      setRoleHelpPosition(null);
      return;
    }
    const updatePosition = () => {
      const trigger = roleHelpButtonRef.current;
      if (!trigger) return;
      const triggerRect = trigger.getBoundingClientRect();
      const panelWidth = Math.min(288, Math.max(0, window.innerWidth - 24));
      const panelHeight = roleHelpPanelRef.current?.scrollHeight ?? 200;
      const left = Math.max(12, Math.min(triggerRect.right - panelWidth, window.innerWidth - panelWidth - 12));
      const top = Math.max(12, Math.min(triggerRect.bottom + 8, window.innerHeight - panelHeight - 12));
      setRoleHelpPosition((current) => current?.left === left && current.top === top ? current : { left, top });
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setRoleHelpOpen(false);
    };
    const closeOnOutsidePointer = (event: PointerEvent) => {
      const target = event.target instanceof Node ? event.target : null;
      if (target && roleHelpRef.current?.contains(target)) return;
      setRoleHelpOpen(false);
    };
    updatePosition();
    document.addEventListener('keydown', closeOnEscape);
    document.addEventListener('pointerdown', closeOnOutsidePointer);
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      document.removeEventListener('keydown', closeOnEscape);
      document.removeEventListener('pointerdown', closeOnOutsidePointer);
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [roleHelpOpen]);

  if (layout === 'compact') {
    const activeSummary = activePreset
      ? presetText(activePreset.descriptionKey, activePreset, locale, participants.length)
      : '';
    const activeReadiness = activePreset && states
      ? presetReadiness(activePreset, states, locale, modeRoles, activeProviders, selectedProviders)
      : undefined;
    const shelfProviders = activeProviders ?? participants;
    const readyProviderCount = states
      ? shelfProviders.filter((provider) => isSendable(states[provider])).length
      : 0;
    const totalProviderCount = shelfProviders.length;

    return (
      <section aria-label={t('preset.catalog.aria', locale)} className="space-y-1">
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[13px] font-semibold tracking-tight text-[var(--app-ink)]">
              {isVi ? 'Bạn muốn làm việc theo cách nào?' : 'How would you like to work?'}
            </span>
            {states && totalProviderCount > 0 ? (
              <span
                className={`inline-flex items-center gap-1 text-xs font-medium tabular-nums ${
                  readyProviderCount > 0 ? 'text-[var(--app-success)]' : 'text-[var(--app-muted)]'
                }`}
              >
                <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="8" cy="8" r="6.25" />
                  <path d="m5.5 8.1 1.7 1.7 3.3-3.5" />
                </svg>
                <span>
                  {readyProviderCount}/{totalProviderCount} {isVi ? 'AI sẵn sàng' : 'AIs ready'}
                </span>
              </span>
            ) : null}
          </div>
        </div>

        <div className="workbench-preset-segment" role="group" aria-label={t('preset.catalog.aria', locale)}>
          {visiblePresets.map((preset) => {
            const selected = activePresetId === preset.id;
            const displayName = t(preset.displayNameKey, locale);
            const readiness = states
              ? presetReadiness(preset, states, locale, modeRoles, activeProviders, selectedProviders)
              : undefined;
            const participantCount = selectedProviders?.length ?? activeProviders?.length ?? 0;
            const description = presetText(preset.descriptionKey, preset, locale, participantCount);
            const eta = compactEta(preset, participantCount, locale);
            return (
              <button
                key={`compact-${preset.id}`}
                type="button"
                onClick={() => onSelectPreset(preset.id)}
                disabled={disabled}
                className={`workbench-preset-tab ${selected ? 'is-selected' : ''}`}
                aria-pressed={selected}
                aria-label={`${displayName}. ${readiness?.label ?? ''} ${description}`}
                title={`${displayName}${readiness ? ` · ${readiness.shortLabel}` : ''} (${eta})`}
              >
                <PresetModeIcon
                  presetId={preset.id}
                  className={`h-3.5 w-3.5 shrink-0 ${selected ? 'text-[var(--app-accent)]' : 'opacity-75'}`}
                />
                <span className={`truncate text-[12px] leading-tight ${selected ? 'font-semibold text-[var(--app-ink)]' : 'font-medium'}`}>
                  {displayName}
                </span>
              </button>
            );
          })}
        </div>

        {activePreset ? (
          <div className="space-y-1 text-xs text-[var(--app-muted)]">
            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
              <span className="text-[12px] text-[var(--app-muted)]">{activeSummary}</span>
              <span aria-hidden="true" className="opacity-45">•</span>
              <span className="inline-flex items-center gap-1 text-[12px] tabular-nums text-[var(--app-muted)]">
                <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 shrink-0 opacity-75" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="8" cy="8" r="5.75" />
                  <path d="M8 5v3.2l2.1 1.2" />
                </svg>
                <span>{compactEtaVerbose(activePreset, participants.length, locale)}</span>
              </span>
              {activeReadiness && !activeReadiness.ready ? (
                <>
                  <span aria-hidden="true" className="opacity-45">·</span>
                  <span className="text-[11.5px] font-medium text-[var(--app-warning)]">
                    {activeReadiness.shortLabel}
                  </span>
                </>
              ) : null}
            </div>

            {states && activeProviders ? (
              <div className="flex flex-col items-start gap-1.5 pt-1.5">
                <div className="flex w-full min-w-0 items-center gap-1.5">
                  <span className="mr-0.5 shrink-0 text-[12px] font-medium text-[var(--app-muted)]">
                    {isVi ? 'Gửi tới:' : 'Send to:'}
                  </span>
                  {onTargetsChange ? (
                    <TargetChips
                      providers={[...activeProviders]}
                      states={states}
                      selected={[...participants]}
                      onChange={onTargetsChange}
                      disabled={disabled}
                      locale={locale}
                    />
                  ) : (
                    participants.map((provider) => {
                      const ready = isSendable(states[provider]);
                      return (
                        <span key={provider} className={`ai-sister-selected-provider-chip ${ready ? 'ready' : 'not-ready'}`}>
                          {AI_PROVIDERS[provider].name} · {t(ready ? 'connection.ready' : 'connection.notReady', locale)}
                        </span>
                      );
                    })
                  )}
                </div>
                {(onOpenProviders || onOpenInspector) ? (
                  <div className="flex items-center gap-1.5 text-[12px]">
                    {onOpenProviders ? (
                      <button
                        type="button"
                        onClick={onOpenProviders}
                        className="workbench-btn-quiet !h-7 !px-2.5 text-[12px] font-semibold !border-[color-mix(in_srgb,var(--app-accent)_60%,var(--app-line))] !bg-[var(--app-accent-soft)] !text-[var(--app-accent)] !shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:!border-[var(--app-accent)] hover:!shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--app-accent)]"
                      >
                        <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
                          <path d="M2 4h4m3 0h5M2 8h7m3 0h2M2 12h2m3 0h7" />
                          <circle cx="7.5" cy="4" r="1.2" fill="currentColor" stroke="none" />
                          <circle cx="10.5" cy="8" r="1.2" fill="currentColor" stroke="none" />
                          <circle cx="5.5" cy="12" r="1.2" fill="currentColor" stroke="none" />
                        </svg>
                        {isVi ? 'Quản lý AI' : 'Manage AIs'}
                      </button>
                    ) : null}
                    {onOpenProviders && onOpenInspector ? (
                      <span className="h-3.5 w-px bg-[var(--app-line-strong)]" aria-hidden="true" />
                    ) : null}
                    {onOpenInspector ? (
                      <>
                        <button
                          type="button"
                          onClick={onOpenInspector}
                          className="workbench-btn cursor-pointer !border-[var(--app-line-strong)] !px-3 !font-semibold !text-[var(--app-ink)] !shadow-none outline-hidden"
                        >
                          <span>{isVi ? 'Vai trò & chi tiết' : 'Roles & details'}</span>
                          <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M3.5 8h9M9 4.5 12.5 8 9 11.5" />
                          </svg>
                        </button>
                        <div ref={roleHelpRef} className="relative shrink-0">
                          <button
                            ref={roleHelpButtonRef}
                            type="button"
                            aria-label={t('preset.rolesHelp.open', locale)}
                            aria-expanded={roleHelpOpen}
                            aria-controls={roleHelpId}
                            aria-describedby={roleHelpOpen ? roleHelpId : undefined}
                            title={t('preset.rolesHelp.open', locale)}
                            onClick={() => setRoleHelpOpen((open) => !open)}
                            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-[var(--app-line)] bg-[var(--app-surface)] text-sm font-semibold text-[var(--app-muted)] outline-hidden transition-colors hover:border-[var(--app-line-strong)] hover:text-[var(--app-ink)]"
                          >
                            <span aria-hidden="true">?</span>
                          </button>
                          <div
                            ref={roleHelpPanelRef}
                            id={roleHelpId}
                            role="note"
                            aria-labelledby={`${roleHelpId}-title`}
                            aria-hidden={!roleHelpOpen}
                            {...(!roleHelpOpen ? ({ inert: '' } as unknown as HTMLAttributes<HTMLDivElement>) : {})}
                            className={`z-[70] grid w-72 max-w-[calc(100vw-1.5rem)] origin-top-right overflow-x-hidden overflow-y-auto transition-[grid-template-rows,opacity] duration-200 ease-out motion-reduce:transition-none ${
                              roleHelpOpen ? 'pointer-events-auto grid-rows-[1fr] opacity-100' : 'pointer-events-none grid-rows-[0fr] opacity-0'
                            }`}
                            style={roleHelpPosition ? {
                              position: 'fixed',
                              left: roleHelpPosition.left,
                              top: roleHelpPosition.top,
                              maxHeight: 'calc(100dvh - 1.5rem)',
                            } : { visibility: 'hidden' }}
                          >
                            <div ref={roleHelpPanelRef} className="min-h-0 overflow-hidden">
                              <div className="rounded-lg border border-[var(--app-line)] bg-[var(--app-surface)] p-3 text-left text-xs text-[var(--app-ink)] shadow-lg">
                                <h3 id={`${roleHelpId}-title`} className="font-semibold">
                                  {t('preset.rolesHelp.title', locale)}
                                </h3>
                                <p className="mt-1.5 leading-relaxed text-[var(--app-muted)]">
                                  {t('preset.rolesHelp.description', locale)}
                                </p>
                              </div>
                            </div>
                          </div>
                        </div>
                      </>
                    ) : null}
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
        ) : null}
      </section>
    );
  }

  return (
    <section aria-label={t('preset.catalog.aria', locale)} className="space-y-2">
      {renderPresetGrid({
        presets: visiblePresets,
        onSelectPreset,
        locale,
        states,
        modeRoles,
        activeProviders,
        selectedProviders,
        disabled,
        compact: layout === 'sidebar',
        className:
          layout === 'sidebar'
            ? 'grid grid-cols-2 gap-1.5'
            : quickMode
              ? 'grid gap-1.5 lg:grid-cols-3'
              : 'ai-sister-preset-grid-wide grid gap-1.5',
        activePresetId,
      })}
      {layout === 'wide' && activePreset ? (
        <div className="ai-sister-preset-summary grid gap-2 border-t border-[var(--app-line)] pt-2 text-xs">
          <p className="font-medium text-[var(--app-ink)]">
            {presetText(activePreset.descriptionKey, activePreset, locale, participants.length)}
          </p>
          <p className="ai-sister-preset-cost text-[var(--app-muted)]">
            {presetText(activePreset.costLabelKey, activePreset, locale, participants.length)}
          </p>
          <div className="ai-sister-selected-provider-list flex flex-wrap items-center gap-2" aria-label={t('input.sendSelectedProviders', locale)}>
            <span className="ai-sister-selected-provider-label font-medium text-[var(--app-ink)]">{t('input.sendSelectedProviders', locale)}:</span>
            {participants.length > 0 ? participants.map((provider) => {
              const ready = states ? isSendable(states[provider]) : undefined;
              return (
                <span key={provider} className={`ai-sister-selected-provider-chip ${ready === false ? 'not-ready' : 'ready'}`}>
                  {AI_PROVIDERS[provider].name}{ready === undefined ? '' : ` · ${t(ready ? 'connection.ready' : 'connection.notReady', locale)}`}
                </span>
              );
            }) : <span className="text-[var(--app-muted)]">{t('preset.readinessNone', locale)}</span>}
          </div>
        </div>
      ) : null}
    </section>
  );
}

function renderPresetGrid({
  presets,
  onSelectPreset,
  locale,
  states,
  modeRoles,
  activeProviders,
  selectedProviders,
  disabled,
  className,
  compact = false,
  activePresetId,
  keyPrefix = 'preset',
}: {
  presets: PresetCatalogEntry[];
  onSelectPreset: (presetId: WorkflowPresetId) => void;
  locale: Locale;
  states?: Record<AIProvider, ProviderState>;
  modeRoles?: ModeRoleAssignments;
  activeProviders?: readonly AIProvider[];
  selectedProviders?: readonly AIProvider[];
  disabled: boolean;
  className: string;
  compact?: boolean;
  activePresetId: WorkflowPresetId;
  keyPrefix?: string;
}) {
  return (
    <div className={className}>
      {presets.map((preset, index) => {
        const selected = activePresetId === preset.id;
        const displayName = t(preset.displayNameKey, locale);
        const readiness = states ? presetReadiness(preset, states, locale, modeRoles, activeProviders, selectedProviders) : undefined;
        const participants = selectedProviders?.length ?? activeProviders?.length ?? 0;
        const description = presetText(preset.descriptionKey, preset, locale, participants);
        const costLabel = presetText(preset.costLabelKey, preset, locale, participants);
        return (
          <div key={`${keyPrefix}-${preset.id}`} className="group relative min-w-0">
            <button
              type="button"
              onClick={() => onSelectPreset(preset.id)}
              disabled={disabled}
              className={`ai-sister-preset-card flex w-full min-w-0 ${compact ? 'min-h-[4.25rem] px-2 py-1.5 pr-8' : 'min-h-[4.75rem] px-3 py-2 pr-9'} flex-col items-start justify-center rounded-lg border text-left transition ${
                selected
                  ? 'border-[var(--app-accent)] bg-[var(--app-accent-soft)] text-[var(--app-ink)]'
                  : 'border-[var(--app-line)] bg-[var(--app-soft)] text-[var(--app-ink)] hover:border-[var(--app-line-strong)]'
              } disabled:cursor-not-allowed disabled:opacity-60`}
              aria-pressed={selected}
              aria-label={`${displayName}. ${readiness?.label ?? ''} ${description}`}
            >
              <span className="grid w-full min-w-0 gap-1.5">
                <span className="block min-w-0 whitespace-normal break-words pr-1 text-sm font-semibold leading-tight">{index + 1}. {displayName}</span>
                {readiness ? (
                  <span
                    className={`inline-flex max-w-full self-start whitespace-normal break-words rounded-full px-2 py-0.5 text-[0.6875rem] font-semibold leading-tight ${
                      readiness.ready
                        ? 'bg-[var(--app-success-soft)] text-[var(--app-success-ink)]'
                        : 'bg-[var(--app-page)] text-[var(--app-muted)]'
                    }`}
                  >
                    {readiness.label}
                  </span>
                ) : null}
                {readiness ? (
                  <span className="block min-w-0 whitespace-normal break-words text-[0.6875rem] leading-snug text-[var(--app-muted)]">{costLabel}</span>
                ) : null}
              </span>
            </button>
          </div>
        );
      })}
    </div>
  );
}

function compactEta(preset: PresetCatalogEntry, participants: number, locale: Locale): string {
  const est = Math.ceil((preset.estMinutes * Math.max(1, participants)) / 4);
  if (preset.id === 'free') return locale === 'vi' ? '<1p' : '<1m';
  if (preset.id === 'brainstorm') return `~${est}-${est * 2}${locale === 'vi' ? 'p' : 'm'}`;
  return `~${est}${locale === 'vi' ? 'p' : 'm'}`;
}

function compactEtaVerbose(preset: PresetCatalogEntry, participants: number, locale: Locale): string {
  const est = Math.ceil((preset.estMinutes * Math.max(1, participants)) / 4);
  if (preset.id === 'free') return locale === 'vi' ? 'Dưới 1 phút' : 'Under 1 min';
  if (preset.id === 'brainstorm') return locale === 'vi' ? `~${est}–${est * 2} phút` : `~${est}–${est * 2} min`;
  return locale === 'vi' ? `~${est} phút` : `~${est} min`;
}

function presetReadiness(
  preset: PresetCatalogEntry,
  states: Record<AIProvider, ProviderState>,
  locale: Locale,
  modeRoles?: ModeRoleAssignments,
  activeProviders?: readonly AIProvider[],
  selectedProviders?: readonly AIProvider[],
): { label: string; shortLabel: string; ready: boolean } {
  const isVi = locale === 'vi';
  if (selectedProviders) {
    if (selectedProviders.length === 0) {
      return {
        label: t('preset.readinessNone', locale),
        shortLabel: isVi ? 'Chưa chọn AI' : 'No AI selected',
        ready: false,
      };
    }
    const readyCount = selectedProviders.filter((provider) => isSendable(states[provider])).length;
    if (preset.id !== 'free' && readyCount < 2) {
      return {
        label: formatI18n(t('input.modeNotReady', locale), { remaining: 2 - readyCount }),
        shortLabel: isVi ? `Cần thêm ${2 - readyCount} AI` : `Need +${2 - readyCount} AI`,
        ready: false,
      };
    }
    return {
      label: formatI18n(t('preset.readinessSelected', locale), { ready: readyCount, total: selectedProviders.length }),
      shortLabel: isVi ? `Sẵn sàng ${readyCount}/${selectedProviders.length}` : `Ready ${readyCount}/${selectedProviders.length}`,
      ready: preset.id === 'free' ? readyCount > 0 : readyCount >= 2,
    };
  }
  const roles = defaultRolesForPreset(preset.graphId, preset.id, modeRoles);
  const required = roles ? ([...new Set(Object.values(roles))] as AIProvider[]) : preset.requiredProviders;
  if (required.length === 0) {
    const providers = activeProviders ?? DEFAULT_FREE_TARGET_PROVIDERS;
    const readyCount = providers.filter((provider) => isSendable(states[provider])).length;
    return {
      label: formatI18n(t('preset.readinessAny', locale), { ready: readyCount }),
      shortLabel: isVi ? `Sẵn sàng ${readyCount}` : `Ready ${readyCount}`,
      ready: readyCount > 0,
    };
  }

  const readyCount = required.filter((provider) => isSendable(states[provider])).length;
  return {
    label: formatI18n(t('preset.readinessRequired', locale), { ready: readyCount, total: required.length }),
    shortLabel: `${readyCount}/${required.length}`,
    ready: readyCount === required.length,
  };
}

function presetText(key: I18nKey, preset: PresetCatalogEntry, locale: Locale, participants: number): string {
  const estimatedMinutes = Math.ceil(preset.estMinutes * Math.max(1, participants) / 4);
  return formatI18n(t(key, locale), {
    participants,
    contributions: participants * (preset.id === 'brainstorm' ? 12 : preset.id === 'roundtable' ? 5 : 0),
    estimatedMinutes,
    estimatedMinutesMax: estimatedMinutes * 2,
  });
}

function PresetModeIcon({ presetId, className = 'h-3.5 w-3.5' }: { presetId: WorkflowPresetId; className?: string }) {
  switch (presetId) {
    case 'free':
      return (
        <svg viewBox="0 0 16 16" className={className} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 2.5h10A1.5 1.5 0 0 1 14.5 4v5A1.5 1.5 0 0 1 13 10.5H7l-3.5 3v-3H3A1.5 1.5 0 0 1 1.5 9V4A1.5 1.5 0 0 1 3 2.5Z" fill="currentColor" stroke="none" />
          <path d="M4.5 5.2h6.8M4.5 7.7h4.8" stroke="var(--app-surface)" strokeWidth="1.25" />
        </svg>
      );
    case 'debate':
      return (
        <svg viewBox="0 0 16 16" className={className} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M8 2v12M3 5h10M4.5 5l-2 4h4l-2-4ZM11.5 5l-2 4h4l-2-4ZM5.5 14h5" />
        </svg>
      );
    case 'consult':
      return (
        <svg viewBox="0 0 16 16" className={className} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="6.1" cy="5.2" r="2.1" fill="currentColor" stroke="none" />
          <path d="M1.9 13.5v-.8a4.2 4.2 0 0 1 8.4 0v.8Z" fill="currentColor" stroke="none" />
          <path d="M10.2 3.5a2 2 0 0 1 0 3.8M11.5 8.1a3.5 3.5 0 0 1 2.7 3.4v.6h-2.2" />
        </svg>
      );
    case 'coding':
      return (
        <svg viewBox="0 0 16 16" className={className} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M5.5 4.5 2 8l3.5 3.5M10.5 4.5 14 8l-3.5 3.5M9 3l-2 10" />
        </svg>
      );
    case 'roundtable':
      return (
        <svg viewBox="0 0 16 16" className={className} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="8" cy="4.2" r="1.8" fill="currentColor" stroke="none" />
          <circle cx="3.2" cy="6.1" r="1.45" fill="currentColor" stroke="none" />
          <circle cx="12.8" cy="6.1" r="1.45" fill="currentColor" stroke="none" />
          <path d="M4.1 13.5v-.8a3.9 3.9 0 0 1 7.8 0v.8ZM.8 13v-.6a2.5 2.5 0 0 1 2.5-2.5h.3M15.2 13v-.6a2.5 2.5 0 0 0-2.5-2.5h-.3" />
        </svg>
      );
    case 'brainstorm':
      return (
        <svg viewBox="0 0 16 16" className={className} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M6 12.5h4M6.5 14.5h3M5.5 10.5c0-1.2-1.5-2-1.5-4a4 4 0 1 1 8 0c0 2-1.5 2.8-1.5 4H5.5Z" />
        </svg>
      );
  }
}
