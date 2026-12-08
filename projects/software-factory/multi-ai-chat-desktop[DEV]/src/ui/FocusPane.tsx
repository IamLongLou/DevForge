import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AI_PROVIDERS, DEFAULT_FREE_TARGET_PROVIDERS } from '../../shared/constants';
import type { AIProvider, ProviderState } from '../../shared/types';
import { resetProviderBootState } from '../bridge/pull';
import { host } from '../host';
import { useI18n } from '../i18n/context';
import { formatI18n } from '../i18n/t';
import type { AdapterPermissionSummary } from './adapterPermissions';
import { ProviderIcon } from './ProviderIcon';
import { MarkdownText } from './MarkdownText';
import type { PresentationByProvider, WebviewPresentationState } from './presentation';
import { getProviderFitCount, getProviderPage, getProviderPageCount, getProvidersForPage, PROVIDERS_PER_PAGE } from './providerStrip';
import { createProviderPageScrollScript, providerPageScrollSucceeded } from './providerPageScroll';
import { adjustProviderWebviewZoom, PROVIDER_WEBVIEW_ZOOM_MAX, PROVIDER_WEBVIEW_ZOOM_MIN } from './providerWebviewZoom';
import { chipState, isStuckProvider } from './providerChipState';

export type CenterSurface = 'text' | 'native';

type ProviderActionState = {
  provider: AIProvider;
  action: 'open' | 'login' | 'reload' | 'browser' | 'reconnect' | 'report';
  status: 'opening' | 'error';
};

type ProviderControlError = {
  provider: AIProvider;
  action: 'zoom' | 'scroll';
};

export function FocusPane({
  centeredProvider,
  scrollFocusedProvider,
  states,
  presentation,
  centerSurface,
  centerText,
  centerTextFinal,
  userHidden,
  presentationHidden,
  setPaneRef,
  setCenterStageRef,
  changeProviderPresentation,
  onManualFocusControl,
  onEnlargeCenter,
  onCollapseCenter,
  onOpenLogin,
  syncBounds,
  onFocusScroll,
  reportProvider,
  reportBusy,
  onChipClick,
  providers = DEFAULT_FREE_TARGET_PROVIDERS,
  enabledProviders,
  onSwapPanels,
  onOpenProviders,
  stageExpanded = false,
  onToggleStageExpanded,
  stageHeight = null,
  onResizeStageCorner,
  onResetStageSize,
}: {
  centeredProvider?: AIProvider;
  scrollFocusedProvider?: AIProvider;
  states: Record<AIProvider, ProviderState>;
  presentation: PresentationByProvider;
  centerSurface: CenterSurface;
  centerText?: string;
  centerTextFinal: boolean;
  userHidden: ReadonlySet<AIProvider>;
  presentationHidden: ReadonlySet<AIProvider>;
  setPaneRef: (provider: AIProvider, el: HTMLElement | null) => void;
  setCenterStageRef: (el: HTMLDivElement | null) => void;
  changeProviderPresentation: (provider: AIProvider, state: WebviewPresentationState) => Promise<void>;
  onManualFocusControl: (provider: AIProvider) => void;
  onEnlargeCenter: () => void;
  onCollapseCenter: () => void;
  onOpenLogin: (provider: AIProvider) => Promise<void>;
  syncBounds: (provider: AIProvider) => Promise<void>;
  onFocusScroll?: () => void;
  reportProvider: (provider: AIProvider) => Promise<void>;
  reportBusy: boolean;
  processTrace?: unknown;
  onTraceDetailOpenChange?: (open: boolean) => void;
  onChipClick?: (provider: AIProvider) => void;
  providers?: readonly AIProvider[];
  allProviders?: readonly AIProvider[];
  enabledProviders?: readonly AIProvider[];
  onOpenSettings?: () => void;
  onSwapPanels?: () => void;
  onOpenProviders?: () => void;
  connectionTools?: ReactNode;
  connectionHeaderAction?: ReactNode;
  panelHeight?: number;
  stageExpanded?: boolean;
  onToggleStageExpanded?: () => void;
  stageHeight?: number | null;
  onResizeStageCorner?: (deltaX: number, deltaY: number, phase: 'start' | 'move' | 'end') => void;
  onResetStageSize?: () => void;
}) {
  const { locale, t } = useI18n();
  const [providerAction, setProviderAction] = useState<ProviderActionState | undefined>();
  const [headerMenuOpen, setHeaderMenuOpen] = useState(false);
  const [providerPage, setProviderPage] = useState(0);
  const [providerZoomLevels, setProviderZoomLevels] = useState<Partial<Record<AIProvider, number>>>({});
  const [providerZoomBusy, setProviderZoomBusy] = useState(false);
  const [providerScrollBusy, setProviderScrollBusy] = useState(false);
  const [providerControlError, setProviderControlError] = useState<ProviderControlError>();
  const headerMenuRef = useRef<HTMLDivElement | null>(null);
  const providerActionGeneration = useRef(0);
  const reportInFlight = useRef(false);
  const reloadInFlight = useRef(new Set<AIProvider>());
  const loginInFlight = useRef(new Set<AIProvider>());
  const providerTrackRef = useRef<HTMLDivElement | null>(null);
  const providerMeasureRef = useRef<HTMLDivElement | null>(null);
  const [providersPerPage, setProvidersPerPage] = useState(PROVIDERS_PER_PAGE);
  const providerKey = providers.join('|');
  const providerPageCount = getProviderPageCount(providers.length, providersPerPage);
  const visibleProviderPage = Math.min(providerPage, providerPageCount - 1);
  const visibleProviders = getProvidersForPage(providers, visibleProviderPage, providersPerPage);
  const providerPageLabel = formatI18n(t('provider.providerPage'), {
    page: visibleProviderPage + 1,
    total: providerPageCount,
  });
  useEffect(() => () => {
    providerActionGeneration.current += 1;
  }, []);
  useEffect(() => {
    const track = providerTrackRef.current;
    const measure = providerMeasureRef.current;
    if (!track || !measure) return;

    const updateFit = () => {
      const widths = Array.from(measure.children, (child) => (child as HTMLElement).getBoundingClientRect().width);
      const gap = Number.parseFloat(window.getComputedStyle(measure).columnGap) || 0;
      setProvidersPerPage(getProviderFitCount(widths, track.clientWidth, gap));
    };

    updateFit();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', updateFit);
      return () => window.removeEventListener('resize', updateFit);
    }

    const observer = new ResizeObserver(updateFit);
    observer.observe(track);
    observer.observe(measure);
    return () => observer.disconnect();
  }, [providerKey, scrollFocusedProvider]);
  useEffect(() => {
    const selectedPage = getProviderPage(providers, centeredProvider, providersPerPage);
    setProviderPage((current) => current === selectedPage ? current : selectedPage);
  }, [centeredProvider, providers, providersPerPage]);
  useEffect(() => {
    if (providerTrackRef.current) providerTrackRef.current.scrollLeft = 0;
  }, [visibleProviderPage]);
  useEffect(() => {
    if (!headerMenuOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setHeaderMenuOpen(false);
    };
    const closeOnOutsidePointer = (event: PointerEvent) => {
      const target = event.target instanceof Node ? event.target : null;
      if (target && headerMenuRef.current?.contains(target)) return;
      setHeaderMenuOpen(false);
    };
    document.addEventListener('keydown', closeOnEscape);
    document.addEventListener('pointerdown', closeOnOutsidePointer);
    return () => {
      document.removeEventListener('keydown', closeOnEscape);
      document.removeEventListener('pointerdown', closeOnOutsidePointer);
    };
  }, [headerMenuOpen]);
  const effectiveStageExpanded = stageExpanded && Boolean(onToggleStageExpanded);

  const runProviderAction = async (provider: AIProvider, action: ProviderActionState['action']) => {
    if (action === 'report') {
      if (reportInFlight.current || reportBusy) return;
      reportInFlight.current = true;
    }
    if (action === 'reload') {
      if (reloadInFlight.current.has(provider)) return;
      reloadInFlight.current.add(provider);
    }
    if (action === 'login') {
      if (loginInFlight.current.has(provider)) return;
      loginInFlight.current.add(provider);
    }
    const generation = (providerActionGeneration.current += 1);
    setProviderAction({ provider, action, status: 'opening' });
    try {
      if (action === 'report') await reportProvider(provider);
      else if (action === 'login') await onOpenLogin(provider);
      else if (action === 'reload') {
        resetProviderBootState(provider);
        await host.provider.reload(provider);
        if (generation !== providerActionGeneration.current) return;
        await syncBounds(provider);
      } else if (action === 'browser') await host.provider.openLoginExternal(provider);
      else if (action === 'reconnect') {
        resetProviderBootState(provider);
        await host.provider.reconnect(provider);
        if (generation !== providerActionGeneration.current) return;
        await changeProviderPresentation(provider, 'center');
      } else await changeProviderPresentation(provider, 'center');
      if (generation === providerActionGeneration.current) setProviderAction(undefined);
    } catch {
      if (generation === providerActionGeneration.current) setProviderAction({ provider, action, status: 'error' });
    } finally {
      if (action === 'report') reportInFlight.current = false;
      if (action === 'reload') reloadInFlight.current.delete(provider);
      if (action === 'login') loginInFlight.current.delete(provider);
    }
  };

  const activateProvider = (provider: AIProvider) => runProviderAction(provider, 'open');
  const openProviderLogin = (provider: AIProvider) => runProviderAction(provider, 'login');
  const reloadProvider = (provider: AIProvider) => runProviderAction(provider, 'reload');
  const openProviderInBrowser = (provider: AIProvider) => runProviderAction(provider, 'browser');
  const reconnectProvider = (provider: AIProvider) => runProviderAction(provider, 'reconnect');
  const openingProvider = providerAction?.status === 'opening' && providerAction.action !== 'report' ? providerAction.provider : undefined;
  const selectedProviderState = centeredProvider ? states[centeredProvider] : undefined;
  const selectedProviderZoom = centeredProvider ? providerZoomLevels[centeredProvider] ?? 1 : 1;
  const canControlProviderPage = centerSurface === 'native' && selectedProviderState?.webview === 'loaded' &&
    selectedProviderState.dom === 'ready' && selectedProviderState.login !== 'blocked';

  const changeProviderZoom = async (direction: -1 | 1 | 'reset') => {
    if (!centeredProvider || selectedProviderState?.webview !== 'loaded' || providerZoomBusy) return;
    const provider = centeredProvider;
    const currentZoom = providerZoomLevels[provider] ?? 1;
    const nextZoom = direction === 'reset' ? 1 : adjustProviderWebviewZoom(currentZoom, direction);
    if (nextZoom === currentZoom) return;

    setProviderZoomBusy(true);
    setProviderControlError(undefined);
    try {
      await host.provider.setZoom(provider, nextZoom);
      setProviderZoomLevels((current) => ({ ...current, [provider]: nextZoom }));
    } catch {
      setProviderControlError({ provider, action: 'zoom' });
    } finally {
      setProviderZoomBusy(false);
    }
  };

  const scrollProviderPage = async (direction: 'up' | 'down') => {
    if (!centeredProvider || !canControlProviderPage || providerScrollBusy) return;
    const provider = centeredProvider;

    setProviderScrollBusy(true);
    setProviderControlError(undefined);
    try {
      const result = await host.provider.evalWithCallback(provider, createProviderPageScrollScript(provider, direction));
      if (!providerPageScrollSucceeded(result)) setProviderControlError({ provider, action: 'scroll' });
    } catch {
      setProviderControlError({ provider, action: 'scroll' });
    } finally {
      setProviderScrollBusy(false);
    }
  };

  const readyCount = providers.filter((provider) => states[provider].webview === 'loaded' && states[provider].login === 'logged_in').length;
  const anyProviderReady = readyCount > 0;
  const isVi = locale === 'vi';

  return (
    <aside
      data-workspace-panel="focus"
      className="ai-sister-focus-panel workbench-pane flex h-full min-h-0 flex-1 flex-col overflow-hidden"
      onScroll={onFocusScroll}
    >
      <div className="workbench-pane-header flex shrink-0 items-center justify-between gap-2 px-4 py-2">
        <div
          draggable
          className="flex min-w-0 cursor-grab items-center gap-2"
          onDragStart={(event) => {
            event.dataTransfer.effectAllowed = 'move';
            event.dataTransfer.setData('application/x-multi-ai-panel', 'focus');
          }}
        >
          <h2 className="truncate text-[13px] font-semibold tracking-tight text-[var(--app-ink)]">
            AI WebView
          </h2>
          <span
            title={`${anyProviderReady ? t('connection.ready') : t('connection.notReady')} (${readyCount}/${providers.length})`}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-medium ${anyProviderReady ? 'text-[var(--app-success)]' : 'text-[var(--app-muted)]'}`}
          >
            <span className={`h-2 w-2 rounded-full ${anyProviderReady ? 'bg-[var(--app-success)]' : 'bg-[var(--app-warning)]/85'}`} aria-hidden="true" />
            {anyProviderReady ? t('connection.ready') : t('connection.notReady')}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <select
            aria-label={isVi ? 'Chọn AI' : 'Select AI'}
            value={centeredProvider ?? ''}
            onChange={(event) => {
              const value = event.currentTarget.value as AIProvider | '';
              if (value) void activateProvider(value);
            }}
            className="h-7 max-w-[8rem] rounded-full border border-[var(--app-line)] bg-[var(--app-surface)] dark:bg-[var(--app-soft)] px-3 text-xs font-medium text-[var(--app-ink)] outline-none transition-colors hover:border-[var(--app-line-strong)] focus:border-[var(--app-accent)]"
          >
            <option value="">{isVi ? 'Chọn AI' : 'Select AI'}</option>
            {providers.map((provider) => (
              <option key={provider} value={provider}>
                {AI_PROVIDERS[provider].name}
              </option>
            ))}
          </select>
          {centerSurface === 'native' && centeredProvider ? (
            <>
              <div className="workbench-zoom-controls" role="group" aria-label={t('provider.webviewZoom')}>
                <button
                  type="button"
                  onClick={() => void changeProviderZoom(-1)}
                  disabled={selectedProviderState?.webview !== 'loaded' || providerZoomBusy || selectedProviderZoom <= PROVIDER_WEBVIEW_ZOOM_MIN}
                  aria-label={t('provider.webviewZoomOut')}
                  title={t('provider.webviewZoomOut')}
                >
                  −
                </button>
                <button
                  type="button"
                  className="workbench-zoom-reset"
                  onClick={() => void changeProviderZoom('reset')}
                  disabled={providerZoomBusy || selectedProviderZoom === 1}
                  aria-label={t('provider.webviewZoomReset')}
                  title={t('provider.webviewZoomReset')}
                >
                  {Math.round(selectedProviderZoom * 100)}%
                </button>
                <button
                  type="button"
                  onClick={() => void changeProviderZoom(1)}
                  disabled={selectedProviderState?.webview !== 'loaded' || providerZoomBusy || selectedProviderZoom >= PROVIDER_WEBVIEW_ZOOM_MAX}
                  aria-label={t('provider.webviewZoomIn')}
                  title={t('provider.webviewZoomIn')}
                >
                  +
                </button>
              </div>
              <div className="flex shrink-0 items-center gap-0.5" role="group" aria-label={t('provider.webviewScroll')}>
                <button
                  type="button"
                  className="workbench-icon-btn !h-8 !w-8"
                  onClick={() => void scrollProviderPage('up')}
                  disabled={!canControlProviderPage || providerScrollBusy}
                  aria-label={t('provider.scrollUp')}
                  title={t('provider.scrollUp')}
                >
                  <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="m3.5 9.5 4.5-4.5 4.5 4.5" />
                  </svg>
                </button>
                <button
                  type="button"
                  className="workbench-icon-btn !h-8 !w-8"
                  onClick={() => void scrollProviderPage('down')}
                  disabled={!canControlProviderPage || providerScrollBusy}
                  aria-label={t('provider.scrollDown')}
                  title={t('provider.scrollDown')}
                >
                  <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="m3.5 6.5 4.5 4.5 4.5-4.5" />
                  </svg>
                </button>
              </div>
            </>
          ) : null}
          {onToggleStageExpanded ? (
            <button
              type="button"
              className={`workbench-icon-btn ${effectiveStageExpanded ? 'workbench-stage-restore-btn' : ''}`}
              aria-pressed={effectiveStageExpanded}
              aria-expanded={effectiveStageExpanded}
              aria-label={effectiveStageExpanded ? t('provider.collapseStage') : t('provider.expandStage')}
              title={effectiveStageExpanded ? `${t('provider.collapseStage')} (Esc)` : t('provider.expandStage')}
              onClick={onToggleStageExpanded}
            >
              <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                {effectiveStageExpanded ? (
                  <path d="M6 2v4H2M10 14v-4h4M10 2v4h4M6 14v-4H2" />
                ) : (
                  <path d="M2.5 6V3a.5.5 0 0 1 .5-.5h3M13.5 10v3a.5.5 0 0 1-.5.5h-3M10 2.5h3a.5.5 0 0 1 .5.5v3M6 13.5H3a.5.5 0 0 1-.5-.5v-3" />
                )}
              </svg>
              {effectiveStageExpanded ? <span>{t('provider.collapseStage')}</span> : null}
            </button>
          ) : null}
          {onSwapPanels && !effectiveStageExpanded ? (
            <button
              type="button"
              className="workbench-icon-btn"
              aria-label={isVi ? 'Đổi vị trí bảng' : 'Swap panels'}
              title={isVi ? 'Đổi vị trí WebView / Hội thoại' : 'Swap WebView / Chat'}
              onClick={onSwapPanels}
            >
              <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M3 5.5h10M10.5 3 13 5.5 10.5 8M13 10.5H3M5.5 8 3 10.5 5.5 13" />
              </svg>
            </button>
          ) : null}
          <div ref={headerMenuRef} className="relative">
            <button
              type="button"
              className="workbench-icon-btn"
              aria-label={t('provider.moreActions')}
              aria-haspopup="menu"
              aria-expanded={headerMenuOpen}
              onClick={() => setHeaderMenuOpen((open) => !open)}
            >
              <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="currentColor" aria-hidden="true">
                <circle cx="3.5" cy="8" r="1.2" />
                <circle cx="8" cy="8" r="1.2" />
                <circle cx="12.5" cy="8" r="1.2" />
              </svg>
            </button>
            {headerMenuOpen ? (
              <div
                role="menu"
                className="absolute right-0 z-30 mt-1 min-w-40 rounded-xl border border-[var(--app-line-strong)] bg-[var(--app-surface)] p-1 shadow-xl"
              >
                {centeredProvider ? (
                  <>
                    <button
                      type="button"
                      role="menuitem"
                      className="block w-full rounded-lg px-2.5 py-1.5 text-left text-xs text-[var(--app-ink)] transition-colors hover:bg-[var(--app-soft)]"
                      onClick={() => {
                        setHeaderMenuOpen(false);
                        if (centerSurface === 'text') onEnlargeCenter();
                        else onCollapseCenter();
                      }}
                    >
                      {centerSurface === 'text' ? t('provider.realPage') : t('provider.textView')}
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      className="block w-full rounded-lg px-2.5 py-1.5 text-left text-xs text-[var(--app-ink)] transition-colors hover:bg-[var(--app-soft)] disabled:cursor-not-allowed disabled:opacity-50"
                      disabled={states[centeredProvider].webview !== 'loaded'}
                      onClick={() => {
                        setHeaderMenuOpen(false);
                        void reloadProvider(centeredProvider);
                      }}
                    >
                      {t('provider.reload')}
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      className="block w-full rounded-lg px-2.5 py-1.5 text-left text-xs text-[var(--app-ink)] transition-colors hover:bg-[var(--app-soft)] disabled:cursor-not-allowed disabled:opacity-50"
                      disabled={reportBusy}
                      onClick={() => {
                        setHeaderMenuOpen(false);
                        void runProviderAction(centeredProvider, 'report');
                      }}
                    >
                      {t('provider.report')}
                    </button>
                  </>
                ) : null}
                {onOpenProviders ? (
                  <button
                    type="button"
                    role="menuitem"
                    className="block w-full rounded-lg px-2.5 py-1.5 text-left text-xs text-[var(--app-ink)] transition-colors hover:bg-[var(--app-soft)]"
                    onClick={() => {
                      setHeaderMenuOpen(false);
                      onOpenProviders();
                    }}
                  >
                    {isVi ? 'Quản lý AI' : 'Manage AIs'}
                  </button>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
      </div>

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        {centeredProvider ? (
          <FocusStage
            provider={centeredProvider}
            state={states[centeredProvider]}
            centerSurface={centerSurface}
            centerText={centerText}
            centerTextFinal={centerTextFinal}
            hiddenByUser={userHidden.has(centeredProvider)}
            hiddenByCenter={presentationHidden.has(centeredProvider)}
            setCenterStageRef={setCenterStageRef}
            activateProvider={activateProvider}
            opening={openingProvider === centeredProvider || states[centeredProvider].webview === 'creating'}
            onManualFocusControl={onManualFocusControl}
            onEnlargeCenter={onEnlargeCenter}
            onCollapseCenter={onCollapseCenter}
            onOpenLogin={openProviderLogin}
            onReload={reloadProvider}
            onOpenInBrowser={openProviderInBrowser}
            reportProvider={(provider) => runProviderAction(provider, 'report')}
            reportBusy={reportBusy || (providerAction?.action === 'report' && providerAction.status === 'opening')}
            stageHeight={effectiveStageExpanded ? null : stageHeight}
            onResizeStageCorner={effectiveStageExpanded ? undefined : onResizeStageCorner}
            onResetStageSize={effectiveStageExpanded ? undefined : onResetStageSize}
          />
        ) : (
          <FirstRunPanel
            providers={providers}
            setCenterStageRef={setCenterStageRef}
            activateProvider={activateProvider}
            openingProvider={openingProvider}
            stageHeight={effectiveStageExpanded ? null : stageHeight}
            onResizeStageCorner={effectiveStageExpanded ? undefined : onResizeStageCorner}
            onResetStageSize={effectiveStageExpanded ? undefined : onResetStageSize}
          />
        )}

        {providerAction?.status === 'error' ? (
          <div className="mx-3 my-2 flex shrink-0 items-center justify-between gap-3 rounded-lg border border-[color-mix(in_srgb,var(--app-danger)_40%,var(--app-line))] bg-[var(--app-danger-soft)] px-3 py-1.5 text-xs text-[var(--app-danger-ink)]" role="alert">
            <span>{formatI18n(t(providerAction.action === 'report' ? 'provider.reportFailed' : 'provider.openFailed'), { provider: AI_PROVIDERS[providerAction.provider].name })}</span>
            <button
              type="button"
              className="workbench-btn-danger !h-6 !px-2 text-[11px]"
              onClick={() => void runProviderAction(providerAction.provider, providerAction.action)}
            >
              {t('provider.retry')}
            </button>
          </div>
        ) : null}
        {providerControlError && providerControlError.provider === centeredProvider ? (
          <div className="mx-3 my-2 shrink-0 rounded-lg border border-[color-mix(in_srgb,var(--app-danger)_40%,var(--app-line))] bg-[var(--app-danger-soft)] px-3 py-1.5 text-xs text-[var(--app-danger-ink)]" role="alert">
            {formatI18n(
              t(providerControlError.action === 'zoom' ? 'provider.zoomFailed' : 'provider.scrollFailed'),
              { provider: AI_PROVIDERS[providerControlError.provider].name },
            )}
          </div>
        ) : null}
      </div>

      <div className="workbench-provider-switcher relative flex min-w-0 shrink-0 flex-col gap-1 border-t border-[var(--app-line)] bg-[var(--app-surface)] px-3 py-1.5">
        <div
          ref={providerTrackRef}
          role="group"
          aria-label={t('provider.providerList')}
          tabIndex={0}
          className="workbench-provider-switcher-track flex min-w-0 flex-nowrap items-center gap-1.5 overflow-x-auto overscroll-x-contain focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--app-accent)]"
        >
          {visibleProviders.map((provider) => {
            const state = states[provider];
            const enabled = enabledProviders ? enabledProviders.includes(provider) : true;
            const centered = centeredProvider === provider;
            const stuck = isStuckProvider(state);
            const status = chipState(state, presentation[provider], t);
            const scrollFocused = scrollFocusedProvider === provider;
            const accessibleLabel = `${AI_PROVIDERS[provider].name}: ${status.label}${stuck ? ` · ${t('provider.clickToRecover')}` : ''}${scrollFocused ? ` · ${t('provider.currentlyReading')}` : ''}`;
            const readyDot = state.webview === 'loaded' && state.login === 'logged_in';

            return (
              <button
                key={provider}
                type="button"
                ref={(el) => setPaneRef(provider, el)}
                aria-label={accessibleLabel}
                title={accessibleLabel}
                aria-pressed={centered}
                disabled={state.webview === 'creating' || openingProvider !== undefined}
                onClick={() => {
                  onChipClick?.(provider);
                  if (stuck) {
                    void reconnectProvider(provider);
                    return;
                  }
                  if (centered && state.webview === 'loaded') return;
                  void activateProvider(provider);
                }}
                className={`relative inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 text-xs font-medium transition-colors disabled:opacity-55 ${
                  centered
                    ? 'border-[color-mix(in_srgb,var(--app-accent)_48%,var(--app-line))] bg-[var(--app-accent-soft)] text-[var(--app-ink)]'
                    : enabled
                      ? 'border-[var(--app-line)] bg-[var(--app-surface)] dark:bg-[var(--app-soft)] text-[var(--app-muted)] hover:border-[var(--app-line-strong)] hover:text-[var(--app-ink)]'
                      : 'border-[var(--app-line)] bg-transparent text-[var(--app-muted)] opacity-55'
                }`}
              >
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={
                    readyDot
                      ? { backgroundColor: AI_PROVIDERS[provider].color }
                      : undefined
                  }
                  aria-hidden="true"
                >
                  {!readyDot ? (
                    <span className={`block h-2 w-2 rounded-full ${status.dotClassName}`} />
                  ) : null}
                </span>
                <span>{AI_PROVIDERS[provider].name}</span>
                {scrollFocused ? (
                  <span className="h-1.5 w-1.5 rounded-full bg-[var(--app-accent)]" aria-hidden="true" />
                ) : null}
              </button>
            );
          })}
        </div>
        <div
          ref={providerMeasureRef}
          aria-hidden="true"
          className="pointer-events-none invisible absolute left-0 top-0 flex w-max items-center gap-1.5 whitespace-nowrap"
        >
          {providers.map((provider) => (
            <span
              key={`measure-${provider}`}
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium"
            >
              <span className="h-2 w-2 shrink-0 rounded-full" />
              <span>{AI_PROVIDERS[provider].name}</span>
              {scrollFocusedProvider === provider ? <span className="h-1.5 w-1.5 rounded-full" /> : null}
            </span>
          ))}
        </div>

        {providerPageCount > 1 || onOpenProviders ? (
          <div className="workbench-provider-switcher-controls flex min-w-0 flex-wrap items-center justify-between gap-1.5">
            {providerPageCount > 1 ? (
              <div className="flex shrink-0 items-center gap-0.5" role="group" aria-label={providerPageLabel}>
                <button
                  type="button"
                  aria-label={t('provider.previousProviderPage')}
                  title={t('provider.previousProviderPage')}
                  className="workbench-icon-btn !h-8 !w-8"
                  disabled={visibleProviderPage <= 0}
                  onClick={() => setProviderPage(Math.max(0, visibleProviderPage - 1))}
                >
                  <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="m9.5 3.5-4.5 4.5 4.5 4.5" />
                  </svg>
                </button>
                <span
                  className="min-w-8 whitespace-nowrap text-center text-[10px] tabular-nums text-[var(--app-muted)]"
                  aria-label={providerPageLabel}
                  title={providerPageLabel}
                  aria-live="polite"
                >
                  {visibleProviderPage + 1}/{providerPageCount}
                </span>
                <button
                  type="button"
                  aria-label={t('provider.nextProviderPage')}
                  title={t('provider.nextProviderPage')}
                  className="workbench-icon-btn !h-8 !w-8"
                  disabled={visibleProviderPage >= providerPageCount - 1}
                  onClick={() => setProviderPage(Math.min(providerPageCount - 1, visibleProviderPage + 1))}
                >
                  <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="m6.5 3.5 4.5 4.5-4.5 4.5" />
                  </svg>
                </button>
              </div>
            ) : null}

            {onOpenProviders ? (
              <button
                type="button"
                onClick={onOpenProviders}
                className="workbench-btn-quiet !h-7 !px-2.5 text-xs font-semibold !border-[color-mix(in_srgb,var(--app-accent)_60%,var(--app-line))] !bg-[var(--app-accent-soft)] !text-[var(--app-accent)] !shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:!border-[var(--app-accent)] hover:!shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--app-accent)]"
              >
                <span>{isVi ? 'Quản lý AI' : 'Manage AIs'}</span>
                <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M3.5 8h9M9 4.5 12.5 8 9 11.5" />
                </svg>
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
    </aside>
  );
}

function FirstRunPanel({
  providers,
  setCenterStageRef,
  activateProvider,
  openingProvider,
  stageHeight,
  onResizeStageCorner,
  onResetStageSize,
}: {
  providers: readonly AIProvider[];
  setCenterStageRef: (el: HTMLDivElement | null) => void;
  activateProvider: (provider: AIProvider) => Promise<void>;
  openingProvider?: AIProvider;
  stageHeight?: number | null;
  onResizeStageCorner?: (deltaX: number, deltaY: number, phase: 'start' | 'move' | 'end') => void;
  onResetStageSize?: () => void;
}) {
  const { locale, t } = useI18n();
  return (
    <section
      ref={setCenterStageRef}
      aria-labelledby="first-run-title"
      className="ai-sister-first-run relative grid min-h-[160px] flex-1 place-items-center overflow-auto bg-[radial-gradient(ellipse_at_top,var(--app-accent-soft),transparent_68%)] p-6"
      style={stageHeight ? { height: `${stageHeight}px`, minHeight: '180px', maxHeight: '100%', flex: '0 0 auto' } : undefined}
    >
      <div className="w-full max-w-md text-center">
        <div className="ai-sister-onboarding-star mx-auto grid h-10 w-10 place-items-center rounded-xl border border-[color-mix(in_srgb,var(--app-accent)_26%,var(--app-line))] bg-[var(--app-accent-soft)] text-[var(--app-accent)]" aria-hidden="true">
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="4" width="18" height="14" rx="2.5" />
            <path d="M8 21h8M12 18v3" />
          </svg>
        </div>
        <h1 id="first-run-title" className="mt-3 text-[15px] font-semibold text-[var(--app-ink)]">
          {t('onboarding.title')}
        </h1>
        <p className="mx-auto mt-1.5 max-w-sm text-xs leading-relaxed text-[var(--app-muted)]">
          {t('onboarding.description')}
        </p>
        <div className="mt-4 grid grid-cols-2 gap-2.5">
          {providers.map((provider) => {
            const opening = openingProvider === provider;
            return (
              <button
                key={provider}
                type="button"
                className="rounded-xl border border-[var(--app-line)] bg-[var(--app-page)] px-3 py-2.5 text-left text-xs font-medium text-[var(--app-ink)] transition-colors hover:border-[var(--app-accent)] hover:bg-[var(--app-soft)] disabled:cursor-wait disabled:opacity-60"
                disabled={openingProvider !== undefined}
                onClick={() => void activateProvider(provider)}
              >
                <span className="flex items-center gap-2.5">
                  <ProviderIcon provider={provider} size="sm" active={opening} />
                  <span className="min-w-0 truncate">{opening ? t('provider.opening') : `${t('provider.open')} ${AI_PROVIDERS[provider].name}`}</span>
                </span>
              </button>
            );
          })}
        </div>
        <p className="mt-3.5 text-[11px] leading-relaxed text-[var(--app-muted)]">{t('onboarding.hint')}</p>
      </div>
      {onResizeStageCorner ? (
        <CornerResizeHandle
          label={locale === 'vi' ? 'Kéo góc để thay đổi kích thước AI WebView' : 'Drag corner to resize AI WebView'}
          onResize={onResizeStageCorner}
          onReset={onResetStageSize}
        />
      ) : null}
    </section>
  );
}

function FocusStage({
  provider,
  state,
  centerSurface,
  centerText,
  centerTextFinal,
  hiddenByUser,
  hiddenByCenter,
  setCenterStageRef,
  activateProvider,
  opening,
  onManualFocusControl,
  onEnlargeCenter,
  onCollapseCenter,
  onOpenLogin,
  onReload,
  onOpenInBrowser,
  reportProvider,
  reportBusy,
  stageHeight,
  onResizeStageCorner,
  onResetStageSize,
}: {
  provider: AIProvider;
  state: ProviderState;
  centerSurface: CenterSurface;
  centerText?: string;
  centerTextFinal: boolean;
  hiddenByUser: boolean;
  hiddenByCenter: boolean;
  setCenterStageRef: (el: HTMLDivElement | null) => void;
  activateProvider: (provider: AIProvider) => Promise<void>;
  opening: boolean;
  onManualFocusControl: (provider: AIProvider) => void;
  onEnlargeCenter: () => void;
  onCollapseCenter: () => void;
  onOpenLogin: (provider: AIProvider) => Promise<void>;
  onReload: (provider: AIProvider) => Promise<void>;
  onOpenInBrowser: (provider: AIProvider) => Promise<void>;
  reportProvider: (provider: AIProvider) => Promise<void>;
  reportBusy: boolean;
  stageHeight?: number | null;
  onResizeStageCorner?: (deltaX: number, deltaY: number, phase: 'start' | 'move' | 'end') => void;
  onResetStageSize?: () => void;
}) {
  const { locale, t } = useI18n();
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const moreMenuRef = useRef<HTMLDivElement | null>(null);
  const hidden = hiddenByUser || hiddenByCenter;
  const showLoginCta = state.login === 'logged_out' || state.login === 'blocked';
  const moreMenuId = `provider-actions-${provider}`;

  useEffect(() => {
    if (!moreMenuOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMoreMenuOpen(false);
    };
    const closeOnOutsidePointer = (event: PointerEvent) => {
      const target = event.target instanceof Node ? event.target : null;
      if (target && moreMenuRef.current?.contains(target)) return;
      setMoreMenuOpen(false);
    };
    document.addEventListener('keydown', closeOnEscape);
    document.addEventListener('pointerdown', closeOnOutsidePointer);
    return () => {
      document.removeEventListener('keydown', closeOnEscape);
      document.removeEventListener('pointerdown', closeOnOutsidePointer);
    };
  }, [moreMenuOpen]);

  return (
    <section
      className="ai-sister-focus-stage relative flex min-h-[160px] flex-1 flex-col overflow-hidden bg-transparent"
      style={stageHeight ? { height: `${stageHeight}px`, minHeight: '180px', maxHeight: '100%', flex: '0 0 auto' } : undefined}
      onPointerDownCapture={() => onManualFocusControl(provider)}
    >
      <div className="flex min-h-[38px] items-center justify-between gap-2 border-b border-[var(--app-line)] bg-[var(--app-page)]/60 px-3.5 py-1 text-xs">
        <span className="flex min-w-0 items-center gap-2 truncate font-medium text-[var(--app-ink)]">
          <ProviderIcon provider={provider} size="xs" active={state.thinking} />
          <span className="truncate">{AI_PROVIDERS[provider].name}</span>
        </span>
        <div className="flex flex-wrap justify-end gap-1.5 text-[11.5px]">
          {centerSurface === 'text' ? (
            <button type="button" className="workbench-btn !h-7 !px-2.5 text-[11.5px]" onClick={onEnlargeCenter}>
              {t('provider.realPage')}
            </button>
          ) : (
            <button type="button" className="workbench-btn !h-7 !px-2.5 text-[11.5px]" onClick={onCollapseCenter}>
              {t('provider.textView')}
            </button>
          )}
          {showLoginCta ? (
            <button
              type="button"
              className="inline-flex h-7 items-center rounded-lg border border-[color-mix(in_srgb,var(--app-warning)_40%,transparent)] bg-[var(--app-warning-soft)] px-2.5 text-[11.5px] font-medium text-[var(--app-warning-ink)] transition-opacity hover:opacity-90"
              onClick={() => void onOpenLogin(provider)}
            >
              {t('provider.login')}
            </button>
          ) : null}
          <div ref={moreMenuRef} className="relative">
            <button
              type="button"
              className="workbench-icon-btn !h-7 !w-7"
              aria-label={t('provider.moreActions')}
              aria-haspopup="menu"
              aria-expanded={moreMenuOpen}
              aria-controls={moreMenuId}
              onClick={() => setMoreMenuOpen((current) => !current)}
            >
              <span aria-hidden="true">&#8943;</span>
            </button>
            {moreMenuOpen ? (
              <div
                id={moreMenuId}
                role="menu"
                className="absolute right-0 z-20 mt-1 min-w-36 rounded-lg border border-[var(--app-line-strong)] bg-[var(--app-surface)] p-1 shadow-xl"
              >
                <button
                  type="button"
                  role="menuitem"
                  className="block w-full rounded-md px-2.5 py-1.5 text-left text-xs text-[var(--app-ink)] transition-colors hover:bg-[var(--app-soft)] disabled:cursor-not-allowed disabled:opacity-50"
                  onClick={() => {
                    setMoreMenuOpen(false);
                    void onReload(provider);
                  }}
                  disabled={state.webview !== 'loaded'}
                >
                  {t('provider.reload')}
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="block w-full rounded-md px-2.5 py-1.5 text-left text-xs text-[var(--app-ink)] transition-colors hover:bg-[var(--app-soft)] disabled:cursor-not-allowed disabled:opacity-50"
                  onClick={() => {
                    setMoreMenuOpen(false);
                    void reportProvider(provider);
                  }}
                  disabled={reportBusy}
                >
                  {t('provider.report')}
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      {showLoginCta ? (
        <div className="border-b border-[color-mix(in_srgb,var(--app-warning)_36%,var(--app-line))] bg-[var(--app-warning-soft)] px-3 py-1.5 text-xs text-[var(--app-warning-ink)]">
          {provider === 'meta' ? t('provider.metaLoginGuidance') : (
            <>
              {t('provider.embeddedLoginGuidance')}
              {provider === 'notebooklm' ? ` ${t('provider.notebookLoginGuidance')}` : null}
            </>
          )}
        </div>
      ) : null}

      <div ref={setCenterStageRef} className="flex min-h-0 flex-1 flex-col">
        {state.adapter === 'broken' ? (
          <div className="border-b border-[color-mix(in_srgb,var(--app-danger)_40%,var(--app-line))] bg-[var(--app-danger-soft)] px-3 py-1.5 text-xs text-[var(--app-danger-ink)]">
            {t('provider.adapterBroken')}
          </div>
        ) : null}
        {state.bridge === 'degraded' ? (
          <div className="border-b border-[color-mix(in_srgb,var(--app-warning)_36%,var(--app-line))] bg-[var(--app-warning-soft)] px-3 py-1.5 text-xs text-[var(--app-warning-ink)]">
            {t('provider.bridgeDegradedReload')}
          </div>
        ) : null}
        {(provider === 'gemini' || provider === 'grok') && state.login === 'blocked' ? (
          <div className="flex items-center justify-between gap-2 border-b border-[color-mix(in_srgb,var(--app-warning)_36%,var(--app-line))] bg-[var(--app-warning-soft)] px-3 py-1.5 text-xs text-[var(--app-warning-ink)]">
            <span>{t(provider === 'grok' ? 'provider.grokChallengeActive' : 'provider.embeddedLoginBlocked')}</span>
            <button
              type="button"
              className="rounded-md border border-[color-mix(in_srgb,var(--app-warning)_50%,transparent)] px-2 py-0.5 font-medium hover:opacity-90"
              onClick={() => void onOpenInBrowser(provider)}
            >
              {t('provider.openInBrowser')}
            </button>
          </div>
        ) : null}

        {state.webview !== 'loaded' ? (
          <div className="grid flex-1 place-items-center p-6 text-center" role="status" aria-live="polite">
            {opening || state.webview === 'creating' ? (
              <div className="text-xs text-[var(--app-muted)]">
                <span className="mx-auto mb-2.5 block h-5 w-5 animate-spin rounded-full border-2 border-[var(--app-line)] border-t-[var(--app-accent)] motion-reduce:animate-none" aria-hidden="true" />
                {t('provider.opening')} {AI_PROVIDERS[provider].name}
              </div>
            ) : (
              <button
                type="button"
                className="workbench-btn !px-4 !py-2 text-xs font-medium"
                onClick={() => void activateProvider(provider)}
              >
                {t('provider.open')} {AI_PROVIDERS[provider].name}
              </button>
            )}
          </div>
        ) : centerSurface === 'text' ? (
          <TextCenterView
            provider={provider}
            thinking={state.thinking}
            centerText={centerText}
            centerTextFinal={centerTextFinal}
            idleText={showLoginCta ? t('provider.signInPrompt') : state.dom === 'ready' ? t('provider.centerReady') : t('provider.checking')}
          />
        ) : state.webview === 'loaded' ? (
          <div className="grid flex-1 place-items-center p-3 text-xs text-[var(--app-muted)]">
            {hidden ? t('provider.nativeWebviewHidden') : t('provider.nativeWebviewCentered')}
          </div>
        ) : null}
      </div>
      {onResizeStageCorner ? (
        <CornerResizeHandle
          label={locale === 'vi' ? 'Kéo góc để thay đổi kích thước AI WebView' : 'Drag corner to resize AI WebView'}
          onResize={onResizeStageCorner}
          onReset={onResetStageSize}
        />
      ) : null}
    </section>
  );
}

function CornerResizeHandle({
  label,
  onResize,
  onReset,
}: {
  label: string;
  onResize: (deltaX: number, deltaY: number, phase: 'start' | 'move' | 'end') => void;
  onReset?: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={`${label} (double-click to reset)`}
      onDoubleClick={(event) => {
        event.stopPropagation();
        onReset?.();
      }}
      onPointerDown={(event) => {
        event.preventDefault();
        event.stopPropagation();
        const startX = event.clientX;
        const startY = event.clientY;
        onResize(0, 0, 'start');
        const move = (moveEvent: PointerEvent) => {
          onResize(moveEvent.clientX - startX, moveEvent.clientY - startY, 'move');
        };
        const stop = (endEvent: PointerEvent) => {
          window.removeEventListener('pointermove', move);
          window.removeEventListener('pointerup', stop);
          window.removeEventListener('pointercancel', stop);
          onResize(endEvent.clientX - startX, endEvent.clientY - startY, 'end');
        };
        window.addEventListener('pointermove', move);
        window.addEventListener('pointerup', stop);
        window.addEventListener('pointercancel', stop);
      }}
      onKeyDown={(event) => {
        const step = 28;
        if (event.key === 'ArrowRight') {
          event.preventDefault();
          onResize(0, 0, 'start');
          onResize(step, 0, 'move');
          onResize(step, 0, 'end');
        } else if (event.key === 'ArrowLeft') {
          event.preventDefault();
          onResize(0, 0, 'start');
          onResize(-step, 0, 'move');
          onResize(-step, 0, 'end');
        } else if (event.key === 'ArrowDown') {
          event.preventDefault();
          onResize(0, 0, 'start');
          onResize(0, step, 'move');
          onResize(0, step, 'end');
        } else if (event.key === 'ArrowUp') {
          event.preventDefault();
          onResize(0, 0, 'start');
          onResize(0, -step, 'move');
          onResize(0, -step, 'end');
        }
      }}
      className="workbench-corner-resize-handle absolute bottom-0 right-0 z-20 flex h-5 w-5 cursor-nwse-resize touch-none select-none items-end justify-end rounded-tl p-0.5 text-[var(--app-muted)] transition-colors hover:text-[var(--app-accent)] focus-visible:text-[var(--app-accent)]"
    >
      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
        <path d="M13.5 3.5 3.5 13.5" />
        <path d="M13.5 8.5 8.5 13.5" />
      </svg>
    </button>
  );
}

export function TextCenterView({
  provider,
  thinking,
  centerText,
  centerTextFinal,
  idleText,
}: {
  provider?: AIProvider;
  thinking: boolean;
  centerText?: string;
  centerTextFinal: boolean;
  idleText?: string;
}) {
  const { t } = useI18n();
  if (thinking && !centerTextFinal) {
    return (
      <div className="grid flex-1 place-items-center p-3">
        <div className="flex items-center gap-3">
          {provider ? <ProviderIcon provider={provider} size="md" active /> : null}
          <div className="whitespace-pre-wrap text-xs italic text-[var(--app-muted)]">{t('chat.thinking')}</div>
        </div>
      </div>
    );
  }

  if (centerText) {
    return (
      <div className="flex-1 overflow-auto p-3 text-[var(--app-ink)]">
        <div className="text-sm">
          <MarkdownText text={centerText} />
        </div>
      </div>
    );
  }

  return <div className="grid flex-1 place-items-center p-3 text-center text-xs text-[var(--app-muted)]" role="status">{idleText ?? t('provider.centerIdle')}</div>;
}

export function AdapterAccessPanel({ id, summary }: { id: string; summary: AdapterPermissionSummary }) {
  const { t } = useI18n();

  return (
    <section id={id} className="border-b border-[var(--app-line)] bg-[var(--app-soft)] px-3 py-3 text-xs text-[var(--app-ink)]">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">{t('provider.access.heading')}</h3>
        <span className="shrink-0 text-[11px] text-[var(--app-accent)]">{summary.providerName}</span>
      </div>
      <div className="grid gap-3">
        <PermissionGroup title={t('provider.access.readTitle')} lines={summary.reads} />
        <PermissionGroup title={t('provider.access.writeTitle')} lines={summary.writes} />
        <PermissionGroup title={t('provider.access.cannotTitle')} lines={summary.cannot} />
      </div>
      {summary.note ? <p className="mt-3 border-t border-[var(--app-line)] pt-2 text-[11px] leading-relaxed text-[var(--app-muted)]">{summary.note}</p> : null}
    </section>
  );
}

function PermissionGroup({ title, lines }: { title: string; lines: AdapterPermissionSummary['reads'] }) {
  return (
    <section>
      <div className="mb-1 font-semibold uppercase">{title}</div>
      <ul className="space-y-2">
        {lines.map((line) => (
          <li key={line.title}>
            <span className="font-medium">{line.title}:</span> <span className="leading-relaxed text-[var(--app-muted)]">{line.detail}</span>
            {line.selectors ? (
              <ul className="mt-1 space-y-1 border-l border-[var(--app-line)] pl-2">
                {line.selectors.map((selector) => (
                  <li key={selector}>
                    <code className="break-all text-[11px] text-[var(--app-accent)]">{selector}</code>
                  </li>
                ))}
              </ul>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}
