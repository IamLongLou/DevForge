import { memo, useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import appIconUrl from '../site/assets/1024x1024.png';
import { AI_PROVIDERS, CHAT_MODES, DEFAULT_FREE_TARGET_PROVIDERS } from '../shared/constants';
import type { AIProvider, BridgeMessage, ChatMode, ModeRoles, ProviderState, WorkflowPresetId } from '../shared/types';
import { startBridgePull, resetProviderBootState } from './bridge/pull';
import { isRenderableResponseMessage } from './bridge/render';
import { publishBridgeMessage } from './bridge/bus';
import { getRuntimeAppVersion } from './appVersion';
import { host } from './host';
import { useI18n } from './i18n/context';
import { MODE_NAME_KEYS } from './i18n/modes';
import type { Locale } from './i18n/resolve';
import { formatI18n, t as translateKey } from './i18n/t';
import { mergePullBridgeState, type PullBridgeState } from './appBridgeState';
import { onCheckpoint, type PendingCheckpoint } from './workflow/checkpoint';
import { isSendable, onStepTimeoutEvent, runWorkflow } from './workflow';
import { createResponseLanguagePolicy } from './workflow/responseLanguage';
import type { PreflightResult } from './workflow/preflight';
import { bubbleAuthorLabel } from './bubbleAuthorLabel';
import {
  manualFocusLockForControl,
  pointerDebounceLock,
  providerFromRoleAssignment,
  refreshManualLockOnRoleAssignment,
  shouldAutoFocus,
  type ManualFocusLock,
  type ManualFocusPointerDown,
} from './ui/autoFocus';
import { CheckpointCard } from './ui/CheckpointCard';
import { ProviderIcon } from './ui/ProviderIcon';
import { ConversationSidebar } from './ui/ConversationSidebar';
import { adjustChatZoom, CHAT_ZOOM_MAX, CHAT_ZOOM_MIN } from './ui/chatZoom';
import { GlobalSearchDialog } from './ui/GlobalSearchDialog';
import { ModalDialog } from './ui/ModalDialog';
import { BottomToolWindow } from './ui/BottomToolWindow';
import { RightToolWindow } from './ui/RightToolWindow';
import type { TemporaryWorkflowSeats } from './ui/dynamicWorkflowSeats';
import {
  clampFocusStageHeightToAvailable,
  clampLeftSidebarWidth,
  DEFAULT_WORKSPACE_LAYOUT,
  loadWorkspaceLayout,
  MAX_LEFT_SIDEBAR_WIDTH,
  MIN_LEFT_SIDEBAR_WIDTH,
  saveWorkspaceLayout,
  type BottomToolId,
  type RightToolId,
} from './ui/workspaceLayout';
import {
  DEFAULT_CONVERSATION_SESSION_TITLE,
  beginNewConversationSession,
  createConversationSession,
  loadConversationSessions,
  removeConversationSession,
  saveConversationSessionsWithQuotaRecovery,
  sessionContentChanged,
  titleFromFirstUserMessage,
  upsertConversationSession,
  type ConversationSession,
  type ConversationSessionMessage,
} from './ui/conversationSessions';
import {
  buildConversationReplayContext,
  canResetProviderSession,
  createActiveProviderResponse,
  createConversationMessageId,
  ensureFreshProviderSessions,
  pendingProviderSessionResets,
  providerSessionResetPlan,
  ProviderSessionResetError,
  type ActiveProviderResponse,
} from './ui/conversationContinuity';
import { FocusPane, type CenterSurface } from './ui/FocusPane';
import { InputBar } from './ui/InputBar';
import { MarkdownText } from './ui/MarkdownText';
import { makeFileDragGuard } from './ui/fileDrop';
import { PreflightDialog } from './ui/PreflightDialog';
import { PresetCatalog } from './ui/PresetCatalog';
import { createProcessTrace, reduceProcessTraceEvent, settleProcessTrace, type ProcessTraceState } from './ui/processTraceModel';
import { ReplayPanel, type ReplaySource } from './ui/ReplayPanel';
import { SessionCheckpointNotice } from './ui/SessionCheckpointNotice';
import { saveSessionSidebarCollapsed } from './ui/sessionSidebarPreference';
import { StepTimeoutDialog, type StepTimeoutDialogState } from './ui/StepTimeoutDialog';
import { findScrollActiveProvider, isTranscriptNearEnd, scrollTranscriptToEnd, scrollTranscriptToProviderMessage } from './ui/transcriptScroll';
import {
  clampFocusPaneWidth,
  createLatestTaskQueue,
  driveCenteredProviderToStage as driveCenteredProviderToStageCommand,
  nonEmptyRect,
  throttleWithFrame,
} from './ui/focusLayout';
import { isSerialMode } from './ui/modeRoles';
import {
  centerHiddenProviders,
  centerPresentationProvider,
  defaultPresentation,
  setProviderPresentation,
  type PresentationByProvider,
  type WebviewPresentationState,
} from './ui/presentation';
import {
  applyCenterHiddenCommands,
  applyCenterStageCommand,
  applyPresentationTransitionCommand,
  type PresentationCommandHost,
  waitForPresentationTargetBounds,
} from './ui/presentationCommands';
import { preflightGraph, workflowGraphForProviderSelection } from './workflow/graph';
import { defaultRolesForPreset, presetForId } from './ui/presetCatalogData';
import { buildPreflightDialogModel } from './ui/preflightModel';
import { preflightFromResult, type PreflightSubject } from './ui/preflightFromResult';
import { processingAfterSend, processingAfterSettle, processingAfterWorkflowStatus } from './ui/processing';
import { Resizer } from './ui/Resizer';
import { SettingsModal } from './ui/SettingsModal';
import { UpdatePrompt } from './ui/UpdatePrompt';
import { useAppUpdater } from './ui/useAppUpdater';
import { withInitialMessageGuidance } from './ui/initialMessageGuidance';
import {
  activeProvidersForStandby,
  defaultSettings,
  mergeSettings,
  normalizeSettings,
  providersToOpenAtStartup,
  reconcileEnabledTargets,
  settingsWithEnabledProvider,
  settingsWithStandbyProvider,
  type AppSettings,
} from './ui/settingsModel';
import { createSettingsPersistence } from './ui/settingsPersistence';
import {
  clearStartupSessionCheckpointNotice,
  loadStartupSessionCheckpointNotice,
  type StartupSessionCheckpointNotice,
} from './ui/sessionCheckpointStartup';
import { nextStepTimeoutState } from './ui/stepTimeoutState';
import {
  freeModeTargets,
  markFreeTargetsTouched,
  waitForProvidersSendable,
  type FreeTargetSelection,
} from './ui/targets';
import { useOverlayGuard } from './ui/useOverlayGuard';
import { buildMarkdown, exportFilename, matchingSnapshotForConversation } from './ui/exportMarkdown';
import { formatReportBody, type AdapterNotice, type ReportDigest } from './ui/reportBroken';
import { persistSnapshotIfEnabled } from './workflow/snapshot/persistence';
import { getLastSnapshot } from './workflow/snapshot/recorder';
import type { ReplayPlan } from './workflow/snapshot/replay';
import type { ExecutionSnapshot } from './workflow/snapshot/types';
import {
  eventFromAdapterNotice,
  eventFromBridgeMessage,
  eventFromNavBlocked,
  eventFromProviderState,
  eventFromStepTimeout,
  eventFromWorkflowPreflightBlocked,
  eventFromWorkflowSettled,
  eventFromWorkflowStart,
} from './diagnostics/eventLog';
import { recordEventLog } from './diagnostics/eventLogStore';
import { ReportPreviewDialog } from './ui/ReportPreviewDialog';

interface Bubble {
  id: string;
  provider?: AIProvider | 'system' | (string & {});
  authorLabel?: string;
  role: 'user' | 'ai';
  content: string;
  final?: boolean;
  truncated?: boolean;
  modeRole?: string;
}

const PROVIDERS = Object.keys(AI_PROVIDERS) as AIProvider[];
function initialConversationState(): { sessions: ConversationSession[]; active: ConversationSession } {
  const loaded = loadConversationSessions();
  const active = loaded[0] ?? createConversationSession({ mode: 'debate', presetId: 'debate' });
  return { sessions: upsertConversationSession(loaded, active), active };
}

function HeaderIcon({ name }: { name: 'replay' | 'export' | 'settings' }) {
  const paths = {
    replay: <><path d="M3 10a9 9 0 1 1 2 8M3 4v6h6" /><path d="m10 8 5 4-5 4Z" /></>,
    export: <><path d="M12 15V3m-4 4 4-4 4 4M4 14v6h16v-6" /></>,
    settings: <><path d="m9 3-1 3-3 1-2 4 2 2v4l4 3 3-1 3 1 4-3v-4l2-2-2-4-3-1-1-3Z" /><circle cx="12" cy="12" r="3" /></>,
  };
  return <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>;
}

function conversationMessages(messages: readonly Bubble[]): ConversationSessionMessage[] {
  return messages.map((message) => ({
    id: message.id,
    role: message.role,
    content: message.content,
    ...(message.provider ? { provider: message.provider } : {}),
    ...(message.authorLabel ? { authorLabel: message.authorLabel } : {}),
    ...(message.modeRole ? { modeRole: message.modeRole } : {}),
    ...(typeof message.final === 'boolean' ? { final: message.final } : {}),
    ...(typeof message.truncated === 'boolean' ? { truncated: message.truncated } : {}),
  }));
}

function persistConversationSessions(sessions: readonly ConversationSession[]): ConversationSession[] {
  const result = saveConversationSessionsWithQuotaRecovery(sessions);
  if (!result.saved) {
    recordEventLog({
      kind: 'workflow-error',
      summary: 'Conversation history save failed; recent messages may be lost on restart',
      detail: { sessions: sessions.length, reason: result.reason ?? 'unknown' },
    });
    return [...sessions];
  }
  if (result.evictedSessionIds.length > 0) {
    recordEventLog({
      kind: 'workflow-error',
      summary: 'Oldest conversation history was removed to stay within local storage quota',
      detail: { evictedSessionIds: result.evictedSessionIds.join(',') },
    });
  }
  return result.sessions;
}

function bubblesFromSession(session: ConversationSession): Bubble[] {
  return session.messages.map((message) => ({
    id: message.id,
    role: message.role,
    content: message.content,
    ...(message.provider ? { provider: message.provider } : {}),
    ...(message.authorLabel ? { authorLabel: message.authorLabel } : {}),
    ...(message.modeRole ? { modeRole: message.modeRole } : {}),
    ...(typeof message.final === 'boolean' ? { final: message.final } : {}),
    ...(typeof message.truncated === 'boolean' ? { truncated: message.truncated } : {}),
  }));
}

// eslint-disable-next-line react-refresh/only-export-components
export const presentationHost: PresentationCommandHost = {
  close: host.provider.close,
  hide: (provider) => host.provider.hide(provider),
  open: host.provider.open,
  setBounds: host.layout.setBounds,
  show: host.provider.show,
};

function nextAnimationFrame(): Promise<void> {
  return new Promise((resolve) => window.requestAnimationFrame(() => resolve()));
}

function providerSetEquals(left: ReadonlySet<AIProvider>, right: ReadonlySet<AIProvider>): boolean {
  if (left.size !== right.size) return false;
  for (const provider of left) {
    if (!right.has(provider)) return false;
  }
  return true;
}

function hiddenProviderLoadBounds(): DOMRectReadOnly {
  return {
    x: -10_000,
    y: -10_000,
    width: 420,
    height: 320,
    top: -10_000,
    left: -10_000,
    right: -9_580,
    bottom: -9_680,
    toJSON: () => ({}),
  };
}

// eslint-disable-next-line react-refresh/only-export-components
export function presentationHiddenProvidersForCenterSurface({
  centerSurface,
  presentation,
  states,
  userHidden,
  providers,
  centerTransitionsInFlight = new Set(),
}: {
  centerSurface: CenterSurface;
  presentation: PresentationByProvider;
  states: Record<AIProvider, ProviderState>;
  userHidden: ReadonlySet<AIProvider>;
  providers: readonly AIProvider[];
  centerTransitionsInFlight?: ReadonlySet<AIProvider>;
}): Set<AIProvider> {
  if (centerSurface === 'native') {
    return new Set(centerHiddenProviders(presentation, states, userHidden, providers, centerTransitionsInFlight));
  }

  const centered = centerPresentationProvider(presentation);
  if (!centered) return new Set();
  if (states[centered]?.webview !== 'loaded' && !centerTransitionsInFlight.has(centered)) return new Set();
  return new Set([centered]);
}

function renderablePayload(payload: unknown): { content: string; truncated: boolean } {
  if (typeof payload === 'string') return { content: payload, truncated: false };
  if (payload && typeof payload === 'object' && 'text' in payload) {
    const typed = payload as { text?: unknown; truncated?: unknown };
    return {
      content: typeof typed.text === 'string' ? typed.text : '',
      truncated: typed.truncated === true,
    };
  }
  return { content: JSON.stringify(payload ?? ''), truncated: false };
}

function isGeneratedImageResponse(content: string): boolean {
  return /^\[Image generated(?::[^\]]+)?\]$/.test(content.trim());
}

export default function App() {
  const { locale, t: translate, setLanguage } = useI18n();
  const [runtimeAppVersion, setRuntimeAppVersion] = useState<string>();
  useEffect(() => {
    void Promise.resolve()
      .then(() => host.dev.log('[MAC_AGENT] READY control-pane'))
      .catch(() => undefined);
  }, []);
  useEffect(() => {
    void getRuntimeAppVersion().then((version) => setRuntimeAppVersion(version));
  }, []);
  const initialConversation = useMemo(initialConversationState, []);
  const [states, setStates] = useState<Record<AIProvider, ProviderState>>(() =>
    Object.fromEntries(
      PROVIDERS.map((provider) => [
        provider,
        { provider, webview: 'none', dom: 'unknown', login: 'unknown', thinking: false, lastStatusAt: 0 },
      ]),
    ) as Record<AIProvider, ProviderState>,
  );
  const [sessions, setSessions] = useState<ConversationSession[]>(initialConversation.sessions);
  const [activeSessionId, setActiveSessionId] = useState(initialConversation.active.id);
  const [messages, setMessages] = useState<Bubble[]>(() => bubblesFromSession(initialConversation.active));
  const [chatFilter, setChatFilter] = useState<'all' | 'user' | AIProvider>('all');
  const [chatZoom, setChatZoom] = useState(1);
  const [workflowStatus, setWorkflowStatus] = useState('');
  const [mode, setMode] = useState<ChatMode>(initialConversation.active.mode);
  const [presetId, setPresetId] = useState<WorkflowPresetId>(initialConversation.active.presetId ?? initialConversation.active.mode);
  const [temporaryWorkflowSeats, setTemporaryWorkflowSeats] = useState<TemporaryWorkflowSeats>({});
  const [replayDrawerOpen, setReplayDrawerOpen] = useState(false);
  const [processTrace, setProcessTrace] = useState<ProcessTraceState | undefined>();
  const [processTraceDetailOpen, setProcessTraceDetailOpen] = useState(false);
  const [targetSelection, setTargetSelection] = useState<FreeTargetSelection>(() => ({
    targets: [...DEFAULT_FREE_TARGET_PROVIDERS],
    defaultsInitialized: true,
    userTouched: false,
  }));
  const [checkpoint, setCheckpoint] = useState<PendingCheckpoint | undefined>();
  const [checkpointDraft, setCheckpointDraft] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [preflightLoginPending, setPreflightLoginPending] = useState(false);
  const [preflight, setPreflight] = useState<{ mode: PreflightSubject; result: PreflightResult } | undefined>();
  const [stepTimeout, setStepTimeout] = useState<StepTimeoutDialogState | undefined>();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [sessionSwitcherOpen, setSessionSwitcherOpen] = useState(false);
  const [shareNotice, setShareNotice] = useState<{ kind: 'ok' | 'error'; text: string } | undefined>();
  const [sessionCheckpointNotice, setSessionCheckpointNotice] = useState<StartupSessionCheckpointNotice | undefined>();
  const [sessionCheckpointReplayBusy, setSessionCheckpointReplayBusy] = useState(false);
  const [reportPreview, setReportPreview] = useState<{ provider: AIProvider; digest: ReportDigest; body: string } | null>(null);
  const [reportBusy, setReportBusy] = useState(false);
  const [adapterNotice, setAdapterNotice] = useState<AdapterNotice | null>(null);
  const [sharing, setSharing] = useState(false);
  const [appSettings, setAppSettings] = useState<AppSettings>(() => defaultSettings());
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const [globalSearchOpen, setGlobalSearchOpen] = useState(false);
  const [initialRestoreComplete, setInitialRestoreComplete] = useState(false);
  const appUpdater = useAppUpdater(
    Boolean(!import.meta.env.DEV && import.meta.env.MODE !== 'dev' && runtimeAppVersion && settingsLoaded && initialRestoreComplete && !appSettings.portable),
  );
  const [connectionSnapshotLoaded, setConnectionSnapshotLoaded] = useState(false);
  const [focusPaneWidth, setFocusPaneWidth] = useState(() => defaultSettings().focusPaneWidth);
  const [workspaceLayout, setWorkspaceLayout] = useState(loadWorkspaceLayout);
  const [stageExpanded, setStageExpanded] = useState(false);
  const [chatExpanded, setChatExpanded] = useState(false);
  const [transcriptAtEnd, setTranscriptAtEnd] = useState(true);
  const panelsSwapped = workspaceLayout.panelsSwapped;
  const centerSplitRatio = workspaceLayout.centerSplitRatio;
  const focusStageHeight = workspaceLayout.focusStageHeight;
  const leftSidebarOpen = workspaceLayout.leftSidebarOpen;
  const leftSidebarWidth = workspaceLayout.leftSidebarWidth;
  const rightTool = workspaceLayout.rightTool;
  const rightPinned = workspaceLayout.rightPinned;
  const bottomTool = workspaceLayout.bottomTool;
  const bottomHeight = workspaceLayout.bottomHeight;
  const availableUpdateVersion = appUpdater.update?.version;

  const setPanelsSwapped = useCallback((next: boolean | ((current: boolean) => boolean)) => {
    setWorkspaceLayout((current) => ({ ...current, panelsSwapped: typeof next === 'function' ? next(current.panelsSwapped) : next }));
  }, []);
  const toggleLeftSidebar = useCallback(() => {
    setWorkspaceLayout((current) => ({ ...current, leftSidebarOpen: !current.leftSidebarOpen }));
  }, []);
  const toggleRightTool = useCallback((tool: RightToolId) => {
    setWorkspaceLayout((current) => ({ ...current, rightTool: current.rightTool === tool ? null : tool }));
  }, []);
  const openRightTool = useCallback((tool: RightToolId) => {
    setWorkspaceLayout((current) => ({ ...current, rightTool: tool }));
  }, []);
  const toggleRightPinned = useCallback(() => {
    setWorkspaceLayout((current) => ({ ...current, rightPinned: !current.rightPinned }));
  }, []);
  const toggleBottomTool = useCallback((tool: BottomToolId) => {
    setWorkspaceLayout((current) => ({ ...current, bottomTool: current.bottomTool === tool ? null : tool }));
  }, []);
  const [scrollFocusedProvider, setScrollFocusedProvider] = useState<AIProvider | undefined>();
  const [presentation, setPresentation] = useState<PresentationByProvider>(() => defaultPresentation());
  const [centerSurface, setCenterSurface] = useState<CenterSurface>('native');
  const [userHidden, setUserHidden] = useState<Set<AIProvider>>(() => new Set());
  const [centerHidden, setCenterHidden] = useState<Set<AIProvider>>(() => new Set());
  const [centerTransitionsInFlight, setCenterTransitionsInFlight] = useState<Set<AIProvider>>(() => new Set());
  const paneRefs = useRef<Record<string, HTMLElement | null>>({});
  const centerStageRef = useRef<HTMLDivElement | null>(null);
  const queueCenterBounds = useMemo(
    () => createLatestTaskQueue<AIProvider>((provider, reason) => {
      recordEventLog({
        kind: 'workflow-error',
        provider,
        summary: `${AI_PROVIDERS[provider].name} WebView layout update failed`,
        detail: { operation: 'sync-bounds', error: reason instanceof Error ? reason.message : String(reason) },
      });
    }, 16),
    [],
  );
  const gridRef = useRef<HTMLDivElement | null>(null);
  const transcriptRef = useRef<HTMLDivElement | null>(null);
  const transcriptStickToEndRef = useRef(true);
  const transcriptSessionRef = useRef<string | undefined>(undefined);
  const transcriptLastMessageIdRef = useRef<string | undefined>(undefined);
  const statesRef = useRef(states);
  const userHiddenRef = useRef<Set<AIProvider>>(userHidden);
  const settingsRef = useRef<AppSettings>(appSettings);
  const providerSettingsPersistenceRef = useRef(createSettingsPersistence(host.settings));
  const localeRef = useRef(locale);
  const autoFollowEnabledRef = useRef(true);
  const manualFocusLockRef = useRef<ManualFocusLock | undefined>(undefined);
  const manualFocusPointerDownRef = useRef<ManualFocusPointerDown | undefined>(undefined);
  const manualFocusIdlePausedRef = useRef(false);
  const manualFocusIdlePauseStartedAtRef = useRef<number | undefined>(undefined);
  const presentationRef = useRef<PresentationByProvider>(presentation);
  const centerSurfaceRef = useRef<CenterSurface>(centerSurface);
  const forcedNativeCenterProviderRef = useRef<AIProvider | undefined>(undefined);
  const changeProviderPresentationRef = useRef<(provider: AIProvider, state: WebviewPresentationState) => Promise<void>>(async () => {});
  const centerHiddenRef = useRef<Set<AIProvider>>(centerHidden);
  const centerTransitionsInFlightRef = useRef<Set<AIProvider>>(centerTransitionsInFlight);
  const centerTransitionGenerations = useRef<Map<AIProvider, number>>(new Map());
  const presentationTransitionGenerations = useRef<Record<AIProvider, number>>(
    Object.fromEntries(PROVIDERS.map((provider) => [provider, 0])) as Record<AIProvider, number>,
  );
  const overlayGuardOpenRef = useRef(false);
  const pendingRestore = useRef<Set<AIProvider>>(new Set());
  const dragStartSplitRatio = useRef(0.5);
  const dragStartStageHeight = useRef(360);
  const dragStartBottomHeight = useRef(220);
  const dragStartLeftSidebarWidth = useRef(240);
  const activeResponses = useRef(new Map<AIProvider, ActiveProviderResponse>());
  const replayContextSessionRef = useRef<string | undefined>(
    initialConversation.active.messages.length > 0 ? initialConversation.active.id : undefined,
  );
  const pendingProviderResetRef = useRef<Set<AIProvider>>(new Set());
  const providerSessionResetPromisesRef = useRef(new Map<AIProvider, Promise<void>>());
  const providerSessionGenerationRef = useRef(0);
  const providerSessionResetAttemptRef = useRef(0);
  const workflowExecutionGenerationRef = useRef(0);
  const workflowExecutionTailRef = useRef<Promise<void>>(Promise.resolve());
  const pullBridge = useRef(new Map<AIProvider, PullBridgeState>());
  const replayPanelRef = useRef<ReplayPanel | null>(null);
  const targets = targetSelection.targets;
  const activeProviders = useMemo(
    () => activeProvidersForStandby(appSettings.standbyProvider, appSettings.enabledProviders),
    [appSettings.enabledProviders, appSettings.standbyProvider],
  );
  const centeredProvider = useMemo(() => centerPresentationProvider(presentation), [presentation]);
  const presentationHidden = useMemo(() => {
    const next = new Set(centerHidden);
    if (centerSurface === 'text' && centeredProvider) next.add(centeredProvider);
    return next;
  }, [centerHidden, centeredProvider, centerSurface]);
  const modalHiddenProviders = useMemo(() => {
    const next = new Set<AIProvider>([...userHidden, ...presentationHidden]);
    return next;
  }, [presentationHidden, userHidden]);
  const loadedModalProviders = useMemo(() => {
    const centered = centerPresentationProvider(presentation);
    if (centerSurface !== 'native' || !centered) return [];
    if (states[centered].webview !== 'loaded') return [];
    if (modalHiddenProviders.has(centered)) return [];
    return [centered];
  }, [centerSurface, modalHiddenProviders, presentation, states]);
  const selectedModeProviders = targets;
  const readyModeProviders = useMemo(
    () => selectedModeProviders.filter((provider) => isSendable(states[provider])),
    [selectedModeProviders, states],
  );
  const noSendableProviders = !settingsLoaded || targets.length === 0 || readyModeProviders.length === 0;
  const modeSendBlocked =
    (mode !== 'free' || presetId === 'brainstorm') &&
    readyModeProviders.length < 2;
  const additionalModeProvidersNeeded = Math.max(0, 2 - readyModeProviders.length);
  const openProviders = useMemo(
    () => activeProviders.filter((provider) => states[provider].webview === 'loaded'),
    [activeProviders, states],
  );
  const latestCenterBubble = useMemo(() => {
    if (!centeredProvider) return undefined;
    for (let index = messages.length - 1; index >= 0; index -= 1) {
      const message = messages[index];
      if (message.role === 'ai' && message.provider === centeredProvider) return message;
    }
    return undefined;
  }, [centeredProvider, messages]);
  const centerText = latestCenterBubble?.content;
  const centerTextFinal = latestCenterBubble?.final === true;

  const overlayGuardOpen =
    (Boolean(preflight) && !preflightLoginPending) ||
    Boolean(stepTimeout?.timedOut) ||
    settingsOpen ||
    Boolean(reportPreview) ||
    processTraceDetailOpen ||
    globalSearchOpen ||
    sessionSwitcherOpen ||
    Boolean(rightTool && !rightPinned);
  const manualFocusIdlePaused = Boolean(checkpoint) || Boolean(stepTimeout);
  overlayGuardOpenRef.current = overlayGuardOpen;

  const setCenterSurfaceMode = useCallback((surface: CenterSurface) => {
    centerSurfaceRef.current = surface;
    setCenterSurface(surface);
  }, []);

  useEffect(() => {
    if (centeredProvider && forcedNativeCenterProviderRef.current === centeredProvider) {
      forcedNativeCenterProviderRef.current = undefined;
      setCenterSurfaceMode('native');
      return;
    }
    forcedNativeCenterProviderRef.current = undefined;
    setCenterSurfaceMode('native');
  }, [centeredProvider, setCenterSurfaceMode]);

  useOverlayGuard(overlayGuardOpen, loadedModalProviders);

  useEffect(() => {
    const guard = makeFileDragGuard();
    window.addEventListener('dragover', guard);
    window.addEventListener('drop', guard);
    return () => {
      window.removeEventListener('dragover', guard);
      window.removeEventListener('drop', guard);
    };
  }, []);

  useEffect(() => {
    statesRef.current = states;
  }, [states]);

  useEffect(() => {
    userHiddenRef.current = userHidden;
  }, [userHidden]);

  useEffect(() => {
    settingsRef.current = appSettings;
  }, [appSettings]);

  useEffect(() => {
    document.documentElement.dataset.uiPalette = 'emerald';
    document.documentElement.classList.toggle('dark', appSettings.theme === 'dark');
  }, [appSettings.theme]);

  useEffect(() => {
    const timer = window.setTimeout(() => saveWorkspaceLayout(workspaceLayout), 160);
    return () => window.clearTimeout(timer);
  }, [workspaceLayout]);

  useEffect(() => {
    const handleShortcuts = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setGlobalSearchOpen(true);
        return;
      }
      if (event.key === 'Escape' && !event.defaultPrevented && (stageExpanded || chatExpanded) && !overlayGuardOpenRef.current) {
        event.preventDefault();
        setStageExpanded(false);
        setChatExpanded(false);
      }
    };
    window.addEventListener('keydown', handleShortcuts);
    return () => window.removeEventListener('keydown', handleShortcuts);
  }, [chatExpanded, stageExpanded]);

  useEffect(() => {
    document.documentElement.style.fontSize = `${appSettings.fontSize}px`;
  }, [appSettings.fontSize]);

  useEffect(() => {
    localeRef.current = locale;
  }, [locale]);

  useEffect(() => {
    saveSessionSidebarCollapsed(!leftSidebarOpen);
  }, [leftSidebarOpen]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSessions((current) => {
        const existing = current.find((session) => session.id === activeSessionId);
        const storedMessages = conversationMessages(messages);
        const storedPresetId = conversationPresetId(presetId, mode);
        if (existing && !sessionContentChanged(existing, storedMessages, mode, storedPresetId)) return current;
        const base = existing ?? createConversationSession({ id: activeSessionId, mode, presetId: storedPresetId });
        const next = upsertConversationSession(current, {
          ...base,
          title: titleFromFirstUserMessage(storedMessages),
          updatedAt: Date.now(),
          mode,
          presetId: storedPresetId,
          messages: storedMessages,
        });
        return persistConversationSessions(next);
      });
    }, 300);
    return () => window.clearTimeout(timer);
  }, [activeSessionId, messages, mode, presetId]);

  const setManualFocusLock = useCallback((lock: ManualFocusLock | undefined) => {
    manualFocusLockRef.current = lock;
  }, []);

  const markManualFocusControl = useCallback((provider: AIProvider) => {
    const now = Date.now();
    manualFocusPointerDownRef.current = { provider, at: now };
    const lock = manualFocusLockForControl(provider, presentationRef.current[provider], now);
    if (lock) setManualFocusLock(lock);
  }, [setManualFocusLock]);

  useEffect(() => {
    presentationRef.current = presentation;
  }, [presentation]);

  useEffect(() => {
    centerHiddenRef.current = centerHidden;
  }, [centerHidden]);

  useEffect(() => {
    centerTransitionsInFlightRef.current = centerTransitionsInFlight;
  }, [centerTransitionsInFlight]);

  useEffect(() => {
    return onCheckpoint((pending) => {
      setCheckpoint(pending);
      setCheckpointDraft(pending?.draft ?? '');
    });
  }, []);

  useEffect(() => {
    manualFocusIdlePausedRef.current = manualFocusIdlePaused;
    if (manualFocusIdlePaused) {
      manualFocusIdlePauseStartedAtRef.current ??= Date.now();
      return;
    }

    if (manualFocusIdlePauseStartedAtRef.current !== undefined) {
      manualFocusIdlePauseStartedAtRef.current = undefined;
      if (manualFocusLockRef.current) setManualFocusLock({ ...manualFocusLockRef.current, at: Date.now() });
    }
  }, [manualFocusIdlePaused, setManualFocusLock]);

  useEffect(() => {
    if (!shareNotice) return;
    const t = window.setTimeout(() => setShareNotice(undefined), 5000);
    return () => window.clearTimeout(t);
  }, [shareNotice]);

  useEffect(() => {
    if (!adapterNotice) return;
    const t = window.setTimeout(() => setAdapterNotice(null), 5000);
    return () => window.clearTimeout(t);
  }, [adapterNotice]);

  useEffect(() => {
    let disposed = false;
    void loadStartupSessionCheckpointNotice()
      .then((notice) => {
        if (!disposed) setSessionCheckpointNotice(notice);
      })
      .catch(() => {
        // Startup interruption detection is best-effort.
      });
    return () => {
      disposed = true;
    };
  }, []);

  useEffect(() => {
    let disposed = false;
    let unlisten: (() => void) | undefined;
    void host.adapter
      .onNotice((notice) => {
        if (disposed) return;
        setAdapterNotice(notice);
        recordEventLog(eventFromAdapterNotice(notice));
      })
      .then((fn) => {
        if (disposed) {
          fn();
          return;
        }
        unlisten = fn;
      })
      .catch(() => {
        // Adapter notices are diagnostic-only and must not interrupt startup.
      });
    return () => {
      disposed = true;
      unlisten?.();
    };
  }, []);

  useEffect(() => {
    let disposed = false;
    let unlisten: (() => void) | undefined;
    void host.onNavBlocked((payload) => {
      recordEventLog(eventFromNavBlocked(payload));
    }).then((fn) => {
      if (disposed) {
        fn();
        return;
      }
      unlisten = fn;
    });
    return () => {
      disposed = true;
      unlisten?.();
    };
  }, []);

  const persistSettingsPatch = useCallback(async (patch: Partial<AppSettings>) => {
    const next = mergeSettings(settingsRef.current, patch);
    settingsRef.current = next;
    providerSettingsPersistenceRef.current.replaceCurrent(next);
    setAppSettings(next);
    setLanguage(next.language);
    await host.settings.set(next);
  }, [setLanguage]);

  useEffect(() => {
    setTargetSelection((current) => {
      const nextTargets = current.userTouched
        ? current.targets.filter((provider) => activeProviders.includes(provider))
        : [...activeProviders];
      if (
        current.defaultsInitialized &&
        nextTargets.length === current.targets.length &&
        nextTargets.every((provider, index) => provider === current.targets[index])
      ) {
        return current;
      }
      return { ...current, targets: nextTargets, defaultsInitialized: true };
    });
  }, [activeProviders]);

  useEffect(() => {
    let disposed = false;
    void host.settings
      .get()
      .then((value) => {
        if (disposed) return;
        const loaded = normalizeSettings(value);
        settingsRef.current = loaded;
        providerSettingsPersistenceRef.current.replaceCurrent(loaded);
        setAppSettings(loaded);
        setLanguage(loaded.language);
        setFocusPaneWidth(loaded.focusPaneWidth);
        setPresentation(loaded.presentation);
        pendingRestore.current = new Set(providersToOpenAtStartup(loaded));
        setInitialRestoreComplete(pendingRestore.current.size === 0);
      })
      .catch(() => {
        if (disposed) return;
        const defaults = defaultSettings();
        settingsRef.current = defaults;
        providerSettingsPersistenceRef.current.replaceCurrent(defaults);
        setAppSettings(defaults);
        setLanguage(defaults.language);
        setPresentation(defaults.presentation);
        pendingRestore.current = new Set(providersToOpenAtStartup(defaults));
        setInitialRestoreComplete(pendingRestore.current.size === 0);
      })
      .finally(() => {
        if (!disposed) setSettingsLoaded(true);
      });
    return () => {
      disposed = true;
    };
  }, [setLanguage]);

  useEffect(() => {
    const handleBridgeMessage = (message: BridgeMessage) => {
      recordEventLog(eventFromBridgeMessage(message));
      if (message.action === 'STATUS_REPORT' && message.provider) {
        const payload = message.payload as { bridge?: 'ok' | 'degraded'; reason?: string } | undefined;
        if (payload?.bridge) {
          if (message.transport === 'local') {
            if (payload.bridge === 'degraded') pullBridge.current.set(message.provider, { bridge: 'degraded', reason: payload.reason });
            else pullBridge.current.delete(message.provider);
          }
          setStates((current) => ({
            ...current,
            [message.provider as AIProvider]: {
              ...current[message.provider as AIProvider],
              bridge: payload.bridge,
              bridgeReason: payload.reason,
            },
          }));
        }
        return;
      }
      if (message.action === 'WORKFLOW_STATUS') {
        const status = typeof message.payload === 'string' ? message.payload : '';
        setWorkflowStatus(status);
        setProcessTrace((current) => (current ? reduceProcessTraceEvent(current, message, localeRef.current) : current));
        if (status === '') {
          setManualFocusLock(undefined);
          setStepTimeout((current) => nextStepTimeoutState(current, { type: 'settle' }));
        }
        setIsProcessing((current) => processingAfterWorkflowStatus(current, status));
        return;
      }
      if (message.action === 'ROLE_ASSIGNMENT') {
        const provider = providerFromRoleAssignment(message);
        if (!provider) return;
        const payload = message.payload as { label?: unknown } | undefined;
        activeResponses.current.set(
          provider,
          createActiveProviderResponse(provider, typeof payload?.label === 'string' ? payload.label : undefined),
        );
        setProcessTrace((current) => (current ? reduceProcessTraceEvent(current, message, localeRef.current) : current));
        const now = Date.now();
        const refreshedLock = refreshManualLockOnRoleAssignment(manualFocusLockRef.current, now, {
          idlePaused: manualFocusIdlePausedRef.current,
        });
        setManualFocusLock(refreshedLock);
        const manualLock = refreshedLock ?? pointerDebounceLock(manualFocusPointerDownRef.current, now);
        if (
          shouldAutoFocus({
            autoFollowEnabled: autoFollowEnabledRef.current,
            manualLock,
            candidate: provider,
            centered: centerPresentationProvider(presentationRef.current),
          })
        ) {
          void changeProviderPresentationRef.current(provider, 'center');
        }
        return;
      }
      if (!isRenderableResponseMessage(message) || !message.provider) return;
      setProcessTrace((current) => (current ? reduceProcessTraceEvent(current, message, localeRef.current) : current));
      let active = activeResponses.current.get(message.provider);
      if (!active) {
        active = createActiveProviderResponse(message.provider);
        activeResponses.current.set(message.provider, active);
      }
      const { content, truncated } = renderablePayload(message.payload);
      if (
        message.action === 'RESPONSE_DONE' &&
        isGeneratedImageResponse(content) &&
        centerPresentationProvider(presentationRef.current) === message.provider
      ) {
        setCenterSurfaceMode('native');
      }
      setMessages((current) => {
        const id = active.id;
        const existing = current.find((bubble) => bubble.id === id);
        if (existing) {
          return current.map((bubble) =>
            bubble.id === id
              ? { ...bubble, content, truncated, final: message.action === 'RESPONSE_DONE' ? true : bubble.final }
              : bubble,
          );
        }
        return [
          ...current,
          {
            id,
            role: 'ai',
            provider: message.provider,
            modeRole: active.label,
            content,
            truncated,
            final: message.action === 'RESPONSE_DONE',
          },
        ];
      });
      if (message.action === 'RESPONSE_DONE') {
        activeResponses.current.delete(message.provider);
      }
    };

    let disposed = false;
    let cleanupPull: (() => void) | undefined;
    let cleanupUpdates: (() => void) | undefined;
    let cleanupBridge: (() => void) | undefined;

    void startBridgePull().then((cleanup) => {
      if (disposed) cleanup();
      else cleanupPull = cleanup;
    });
    void host.connections.get().then((snapshot) => {
      if (disposed) return;
      const mergedSnapshot = snapshot.map((state) => mergePullBridgeState(state, pullBridge.current.get(state.provider)));
      for (const state of mergedSnapshot) recordEventLog(eventFromProviderState(state, 'snapshot'));
      setStates((current) => ({
        ...current,
        ...Object.fromEntries(mergedSnapshot.map((state) => [state.provider, state])),
      }));
      setConnectionSnapshotLoaded(true);
    });
    void host.connections.onUpdate((state) => {
      const merged = mergePullBridgeState(state, pullBridge.current.get(state.provider));
      recordEventLog(eventFromProviderState(merged));
      setStates((current) => ({ ...current, [state.provider]: merged }));
    }).then((cleanup) => {
      if (disposed) cleanup();
      else cleanupUpdates = cleanup;
    });
    void host.bridge.onMessage(handleBridgeMessage).then((cleanup) => {
      if (disposed) cleanup();
      else cleanupBridge = cleanup;
    });
    const cleanupTimeout = onStepTimeoutEvent((event) => {
      recordEventLog(eventFromStepTimeout(event));
      setStepTimeout((current) => nextStepTimeoutState(current, event));
    });

    return () => {
      disposed = true;
      cleanupPull?.();
      cleanupUpdates?.();
      cleanupBridge?.();
      cleanupTimeout();
    };
  }, [setCenterSurfaceMode, setManualFocusLock]);

  const handleTargetsChange = useCallback((nextTargets: AIProvider[]) => {
    setTargetSelection((current) => markFreeTargetsTouched(current, nextTargets));
  }, []);

  const boundsForCenterStage = useCallback((): DOMRectReadOnly | undefined => {
    const stage = centerStageRef.current;
    const panel = stage?.closest<HTMLElement>('[data-workspace-panel="focus"]');
    if (!stage || !panel) return nonEmptyRect(stage?.getBoundingClientRect());
    const stageRect = stage.getBoundingClientRect();
    const panelRect = panel.getBoundingClientRect();
    const left = Math.max(0, stageRect.left, panelRect.left + panel.clientLeft);
    const top = Math.max(0, stageRect.top, panelRect.top + panel.clientTop);
    const right = Math.min(window.innerWidth, stageRect.right, panelRect.left + panel.clientLeft + panel.clientWidth);
    const bottom = Math.min(window.innerHeight, stageRect.bottom, panelRect.top + panel.clientTop + panel.clientHeight);
    if (right <= left || bottom <= top) return undefined;
    return new DOMRect(left, top, right - left, bottom - top);
  }, []);

  const boundsForProvider = useCallback((provider: AIProvider): DOMRectReadOnly | undefined => {
    if (presentationRef.current[provider] === 'center') return boundsForCenterStage();
    return nonEmptyRect(paneRefs.current[provider]?.getBoundingClientRect());
  }, [boundsForCenterStage]);

  const scheduleCenteredBounds = useCallback((provider: AIProvider, _bounds: DOMRectReadOnly) => {
    queueCenterBounds(provider, async () => {
      if (
        presentationRef.current[provider] !== 'center' ||
        centerSurfaceRef.current !== 'native' ||
        userHiddenRef.current.has(provider) ||
        overlayGuardOpenRef.current ||
        statesRef.current[provider].webview !== 'loaded'
      ) {
        return;
      }
      const currentBounds = boundsForProvider(provider);
      if (!currentBounds) {
        await host.provider.hide(provider);
        return;
      }
      await host.layout.setBounds(provider, currentBounds);
    });
  }, [boundsForProvider, queueCenterBounds]);

  const scheduleProviderHide = useCallback((provider: AIProvider) => {
    queueCenterBounds(provider, async () => {
      const shouldPaintCenter =
        presentationRef.current[provider] === 'center' &&
        centerSurfaceRef.current === 'native' &&
        !userHiddenRef.current.has(provider) &&
        !overlayGuardOpenRef.current &&
        statesRef.current[provider].webview === 'loaded';
      if (shouldPaintCenter) {
        const bounds = boundsForProvider(provider);
        if (bounds) {
          await host.layout.setBounds(provider, bounds);
          return;
        }
      }
      await host.provider.hide(provider);
    });
  }, [boundsForProvider, queueCenterBounds]);

  const fallbackBoundsForProvider = useCallback(
    (provider: AIProvider): DOMRectReadOnly => boundsForProvider(provider) ?? new DOMRect(24, 24, 420, 320),
    [boundsForProvider],
  );

  const boundsForPresentationTarget = useCallback((_provider: AIProvider, state: WebviewPresentationState): DOMRectReadOnly | undefined => {
    if (state === 'center') return boundsForCenterStage();
    if (state === 'side') return hiddenProviderLoadBounds();
    return undefined;
  }, [boundsForCenterStage]);

  const beginPresentationTransition = useCallback((provider: AIProvider): number => {
    const generation = presentationTransitionGenerations.current[provider] + 1;
    presentationTransitionGenerations.current[provider] = generation;
    return generation;
  }, []);

  const presentationTransitionCurrent = useCallback(
    (provider: AIProvider, state: WebviewPresentationState, generation: number): boolean =>
      presentationTransitionGenerations.current[provider] === generation && presentationRef.current[provider] === state,
    [],
  );

  const publishCenterTransitionsInFlight = useCallback(() => {
    const next = new Set(centerTransitionGenerations.current.keys());
    centerTransitionsInFlightRef.current = next;
    setCenterTransitionsInFlight(next);
  }, []);

  const startCenterTransitionInFlight = useCallback(
    (provider: AIProvider, generation: number) => {
      centerTransitionGenerations.current.set(provider, generation);
      publishCenterTransitionsInFlight();
    },
    [publishCenterTransitionsInFlight],
  );

  const clearCenterTransitionInFlight = useCallback(
    (provider: AIProvider, generation?: number) => {
      if (generation !== undefined && centerTransitionGenerations.current.get(provider) !== generation) return;
      if (!centerTransitionGenerations.current.delete(provider)) return;
      publishCenterTransitionsInFlight();
    },
    [publishCenterTransitionsInFlight],
  );

  const clearUserHiddenProvider = useCallback((provider: AIProvider) => {
    setUserHidden((current) => {
      if (!current.has(provider)) {
        userHiddenRef.current = current;
        return current;
      }
      const copy = new Set(current);
      copy.delete(provider);
      userHiddenRef.current = copy;
      return copy;
    });
  }, []);

  const waitForProviderPresentationBounds = useCallback(
    (provider: AIProvider, state: WebviewPresentationState, generation: number): Promise<DOMRectReadOnly | undefined> =>
      waitForPresentationTargetBounds({
        getBounds: () => boundsForPresentationTarget(provider, state),
        waitFrame: nextAnimationFrame,
        shouldContinue: () =>
          presentationTransitionCurrent(provider, state, generation) &&
          (state !== 'center' || (centerSurfaceRef.current === 'native' && !overlayGuardOpenRef.current)),
      }),
    [boundsForPresentationTarget, presentationTransitionCurrent],
  );

  const openProvider = useCallback(async (provider: AIProvider) => {
    const rect = fallbackBoundsForProvider(provider);
    resetProviderBootState(provider);
    await host.provider.open(provider, rect);
  }, [fallbackBoundsForProvider]);

  const ensureProviderLoadedHidden = useCallback(
    async (provider: AIProvider, bounds: DOMRectReadOnly, shouldContinue: () => boolean = () => true) => {
      if (!shouldContinue()) return;
      if (statesRef.current[provider].webview !== 'loaded') {
        resetProviderBootState(provider);
        await host.provider.open(provider, bounds);
      }
      if (!shouldContinue()) return;
      await host.provider.hide(provider);
    },
    [],
  );

  const restoreProvider = useCallback(
    async (provider: AIProvider) => {
      const target = presentationRef.current[provider];
      if (target === 'chip') {
        await ensureProviderLoadedHidden(
          provider,
          hiddenProviderLoadBounds(),
          () => presentationRef.current[provider] === 'chip',
        );
        return;
      }
      if (target === 'side') {
        await ensureProviderLoadedHidden(
          provider,
          hiddenProviderLoadBounds(),
          () => presentationRef.current[provider] === 'side',
        );
        return;
      }
      if (target === 'center' && centerSurfaceRef.current === 'text') {
        await ensureProviderLoadedHidden(
          provider,
          hiddenProviderLoadBounds(),
          () => presentationRef.current[provider] === 'center' && centerSurfaceRef.current === 'text',
        );
        return;
      }
      await openProvider(provider);
    },
    [ensureProviderLoadedHidden, openProvider],
  );

  const syncBounds = useCallback(async (provider: AIProvider) => {
    if (statesRef.current[provider].webview !== 'loaded') return;
    const shouldPaintCenter =
      presentationRef.current[provider] === 'center' &&
      centerSurfaceRef.current === 'native' &&
      !userHiddenRef.current.has(provider) &&
      !overlayGuardOpenRef.current;
    if (!shouldPaintCenter) {
      scheduleProviderHide(provider);
      return;
    }
    const rect = boundsForProvider(provider);
    if (!rect) {
      scheduleProviderHide(provider);
      return;
    }
    scheduleCenteredBounds(provider, rect);
  }, [boundsForProvider, scheduleCenteredBounds, scheduleProviderHide]);

  const syncAllBounds = useCallback(() => {
    for (const provider of PROVIDERS) {
      void syncBounds(provider);
    }
  }, [syncBounds]);

  const driveCenteredProviderToStage = useCallback(async (provider: AIProvider) => {
    if (centerSurfaceRef.current !== 'native') return;
    // overlay(設定、preflight 等)開啟時 guard 已 hide webview；此處若照常把
    // bounds 推回舞台，syncBounds 的 park→show 會讓 webview 重新蓋在 overlay 上。
    if (overlayGuardOpenRef.current) return;
    const bounds = boundsForCenterStage();
    if (!bounds) {
      scheduleProviderHide(provider);
      return;
    }
    await driveCenteredProviderToStageCommand({
      provider,
      presentation: presentationRef.current[provider],
      webview: statesRef.current[provider].webview,
      bounds,
      setBounds: async (target, bounds) => scheduleCenteredBounds(target, bounds),
    });
  }, [boundsForCenterStage, scheduleCenteredBounds, scheduleProviderHide]);

  const setPaneRef = useCallback(
    (provider: AIProvider, el: HTMLElement | null) => {
      paneRefs.current[provider] = el;
      if (!el) return;
      void syncBounds(provider);
      if (pendingRestore.current.has(provider)) {
        pendingRestore.current.delete(provider);
        void restoreProvider(provider).finally(() => {
          if (pendingRestore.current.size === 0) setInitialRestoreComplete(true);
        });
      }
    },
    [restoreProvider, syncBounds],
  );

  const resyncNativeBounds = useCallback(() => {
    syncAllBounds();
    if (centeredProvider && centerSurfaceRef.current === 'native') void driveCenteredProviderToStage(centeredProvider);
  }, [centeredProvider, driveCenteredProviderToStage, syncAllBounds]);

  // FocusPane 面板在極端小視窗下允許捲動；捲動不會觸發 ResizeObserver（尺寸沒變，只是位置變了），
  // 靠這個 onScroll 立即重新同步原生 webview 座標，而不是只依賴既有的 2.5s 輪詢 fallback。
  const handleFocusPaneScroll = useMemo(() => throttleWithFrame(resyncNativeBounds), [resyncNativeBounds]);

  const updateScrollFocusedProvider = useCallback(() => {
    const container = transcriptRef.current;
    if (!container) return;
    const provider = findScrollActiveProvider(container);
    setScrollFocusedProvider((current) => (current === provider ? current : provider));
  }, []);

  // 訊息面板捲動時，換左側對應 chip 反白，讓長回應也能看得出是哪個 AI 講的。
  const handleTranscriptScroll = useMemo(() => throttleWithFrame(updateScrollFocusedProvider), [updateScrollFocusedProvider]);

  useEffect(() => {
    handleTranscriptScroll();
  }, [messages, handleTranscriptScroll]);

  useEffect(() => {
    const container = transcriptRef.current;
    if (!container || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(handleTranscriptScroll);
    observer.observe(container);
    return () => observer.disconnect();
  }, [handleTranscriptScroll]);

  const setCenterStageRef = useCallback(
    (el: HTMLDivElement | null) => {
      centerStageRef.current = el;
      if (!el) return;
      const provider = centerPresentationProvider(presentationRef.current);
      if (!provider) return;
      if (centerSurfaceRef.current === 'native') void syncBounds(provider);
      if (pendingRestore.current.has(provider)) {
        pendingRestore.current.delete(provider);
        void restoreProvider(provider).finally(() => {
          if (pendingRestore.current.size === 0) setInitialRestoreComplete(true);
        });
      }
    },
    [restoreProvider, syncBounds],
  );

  useEffect(() => {
    if (!settingsLoaded || initialRestoreComplete || pendingRestore.current.size === 0) return;

    for (const provider of Array.from(pendingRestore.current)) {
      const state = presentation[provider];
      const hasPlaceholder = state === 'center' ? Boolean(centerStageRef.current) : Boolean(paneRefs.current[provider]);
      if (!hasPlaceholder) continue;
      pendingRestore.current.delete(provider);
      void restoreProvider(provider).finally(() => {
        if (pendingRestore.current.size === 0) setInitialRestoreComplete(true);
      });
    }

    if (pendingRestore.current.size === 0) setInitialRestoreComplete(true);
  }, [centeredProvider, initialRestoreComplete, presentation, restoreProvider, settingsLoaded]);

  const persistPresentation = useCallback(
    async (next: PresentationByProvider) => {
      presentationRef.current = next;
      setPresentation(next);
      await persistSettingsPatch({ presentation: next });
      if (presentationRef.current !== next) {
        await host.settings.set(settingsRef.current);
      }
    },
    [persistSettingsPatch],
  );

  const hideCenterSiblingsForTransition = useCallback(
    async (provider: AIProvider, generation: number) => {
      if (centerSurfaceRef.current !== 'native') return;
      const previous = centerHiddenRef.current;
      const next = new Set(
        centerHiddenProviders(
          presentationRef.current,
          statesRef.current,
          userHiddenRef.current,
          PROVIDERS,
          centerTransitionsInFlightRef.current,
        ),
      );
      const snapshot = () => ({
        states: statesRef.current,
        presentation: presentationRef.current,
        userHidden: userHiddenRef.current,
        overlayGuardOpen: overlayGuardOpenRef.current,
      });
      const shouldContinueNative = () => presentationTransitionCurrent(provider, 'center', generation) && centerSurfaceRef.current === 'native';

      await applyCenterHiddenCommands({
        host: presentationHost,
        previousHidden: previous,
        nextHidden: next,
        snapshot,
        shouldContinue: shouldContinueNative,
        restoreRemoved: false,
      });

      if (shouldContinueNative() && !providerSetEquals(previous, next)) {
        centerHiddenRef.current = next;
        setCenterHidden(next);
      } else if (centerSurfaceRef.current !== 'native') {
        await applyCenterHiddenCommands({
          host: presentationHost,
          previousHidden: next,
          nextHidden: new Set(),
          snapshot,
          shouldContinue: () => centerSurfaceRef.current !== 'native',
        });
      }
    },
    [presentationTransitionCurrent],
  );

  const changeProviderPresentation = useCallback(
    async (provider: AIProvider, state: WebviewPresentationState) => {
      if (!activeProvidersForStandby(settingsRef.current.standbyProvider, settingsRef.current.enabledProviders).includes(provider)) return;
      const generation = beginPresentationTransition(provider);
      const next = setProviderPresentation(presentationRef.current, provider, state);
      if (state === 'center') startCenterTransitionInFlight(provider, generation);
      else clearCenterTransitionInFlight(provider);

      await persistPresentation(next);
      clearUserHiddenProvider(provider);

      if (state === 'chip') {
        await applyPresentationTransitionCommand({
          host: presentationHost,
          provider,
          state,
          bounds: new DOMRect(0, 0, 0, 0),
          webview: statesRef.current[provider].webview,
          currentWebview: () => statesRef.current[provider].webview,
          shouldContinue: () => presentationTransitionCurrent(provider, state, generation),
        });
        if (presentationTransitionCurrent(provider, state, generation)) resetProviderBootState(provider);
        return;
      }

      const ensureTextCenterLoadedHidden = async () => {
        try {
          await ensureProviderLoadedHidden(
            provider,
            hiddenProviderLoadBounds(),
            () => presentationTransitionCurrent(provider, 'center', generation) && centerSurfaceRef.current === 'text',
          );
        } catch (error) {
          clearCenterTransitionInFlight(provider, generation);
          throw error;
        }
      };

      if (state === 'center' && centerSurfaceRef.current !== 'native') {
        await ensureTextCenterLoadedHidden();
        return;
      }

      const bounds = await waitForProviderPresentationBounds(provider, state, generation);
      if (!bounds) {
        if (state === 'center' && centerSurfaceRef.current === 'text') {
          await ensureTextCenterLoadedHidden();
        } else if (state === 'center') {
          clearCenterTransitionInFlight(provider, generation);
        }
        return;
      }

      if (state === 'center' && centerSurfaceRef.current !== 'native') {
        await ensureTextCenterLoadedHidden();
        return;
      }

      if (state === 'center') await hideCenterSiblingsForTransition(provider, generation);
      if (!presentationTransitionCurrent(provider, state, generation)) return;

      try {
        const shouldContinue = () =>
          presentationTransitionCurrent(provider, state, generation) &&
          (state !== 'center' || (centerSurfaceRef.current === 'native' && !overlayGuardOpenRef.current && !userHiddenRef.current.has(provider)));
        if (statesRef.current[provider].webview !== 'loaded') resetProviderBootState(provider);
        await applyPresentationTransitionCommand({
          host: presentationHost,
          provider,
          state,
          bounds,
          webview: statesRef.current[provider].webview,
          currentWebview: () => statesRef.current[provider].webview,
          shouldContinue,
        });
        if (state === 'center' && !shouldContinue() && statesRef.current[provider].webview === 'loaded') {
          await host.provider.hide(provider);
        }
      } catch (error) {
        if (state === 'center') clearCenterTransitionInFlight(provider, generation);
        throw error;
      }
    },
    [
      beginPresentationTransition,
      clearCenterTransitionInFlight,
      clearUserHiddenProvider,
      ensureProviderLoadedHidden,
      hideCenterSiblingsForTransition,
      persistPresentation,
      presentationTransitionCurrent,
      startCenterTransitionInFlight,
      waitForProviderPresentationBounds,
    ],
  );

  useEffect(() => {
    changeProviderPresentationRef.current = changeProviderPresentation;
  }, [changeProviderPresentation]);

  const forceProviderNativeCenter = useCallback(
    async (provider: AIProvider) => {
      if (!activeProvidersForStandby(settingsRef.current.standbyProvider, settingsRef.current.enabledProviders).includes(provider)) {
        throw new Error(`${provider} is not enabled for this session`);
      }
      forcedNativeCenterProviderRef.current = provider;
      setCenterSurfaceMode('native');
      markManualFocusControl(provider);
      try {
        await changeProviderPresentationRef.current(provider, 'center');
      } finally {
        if (centerPresentationProvider(presentationRef.current) === provider) {
          setCenterSurfaceMode('native');
        } else if (forcedNativeCenterProviderRef.current === provider) {
          forcedNativeCenterProviderRef.current = undefined;
        }
      }
    },
    [markManualFocusControl, setCenterSurfaceMode],
  );

  const changeProviderPresentationManually = useCallback(
    async (provider: AIProvider, state: WebviewPresentationState) => {
      markManualFocusControl(provider);
      await changeProviderPresentation(provider, state);
    },
    [changeProviderPresentation, markManualFocusControl],
  );

  const autoFocusRunCandidate = useCallback((candidate: AIProvider | undefined) => {
    if (!candidate) return;
    const now = Date.now();
    const refreshedLock = refreshManualLockOnRoleAssignment(manualFocusLockRef.current, now, {
      idlePaused: manualFocusIdlePausedRef.current,
    });
    setManualFocusLock(refreshedLock);
    const manualLock = refreshedLock ?? pointerDebounceLock(manualFocusPointerDownRef.current, now);
    if (
      shouldAutoFocus({
        autoFollowEnabled: autoFollowEnabledRef.current,
        manualLock,
        candidate,
        centered: centerPresentationProvider(presentationRef.current),
      })
    ) {
      void changeProviderPresentationRef.current(candidate, 'center');
    }
  }, [setManualFocusLock]);

  useEffect(() => {
    const nativeCenterSurface = centerSurfaceRef.current === 'native';
    const next = presentationHiddenProvidersForCenterSurface({
      centerSurface: nativeCenterSurface ? 'native' : 'text',
      presentation,
      states,
      userHidden,
      providers: PROVIDERS,
      centerTransitionsInFlight,
    });
    const previous = centerHiddenRef.current;
    const centered = centerPresentationProvider(presentation);
    const snapshot = () => ({
      states: statesRef.current,
      presentation: presentationRef.current,
      userHidden: userHiddenRef.current,
      overlayGuardOpen: overlayGuardOpenRef.current,
    });

    if (centered && states[centered].webview === 'loaded') {
      if (nativeCenterSurface) {
        const bounds = nonEmptyRect(centerStageRef.current?.getBoundingClientRect());
        if (bounds) {
          const shouldPaintCenter = () =>
            presentationRef.current[centered] === 'center' &&
            centerSurfaceRef.current === 'native' &&
            !userHiddenRef.current.has(centered) &&
            !overlayGuardOpenRef.current;
          void (async () => {
            await applyPresentationTransitionCommand({
              host: presentationHost,
              provider: centered,
              state: 'center',
              bounds,
              webview: statesRef.current[centered].webview,
              currentWebview: () => statesRef.current[centered].webview,
              shouldContinue: shouldPaintCenter,
            });
            if (!shouldPaintCenter()) {
              if (presentationRef.current[centered] === 'center' && statesRef.current[centered].webview === 'loaded') {
                await host.provider.hide(centered);
              }
              return;
            }
            await applyCenterStageCommand({
              host: presentationHost,
              provider: centered,
              bounds,
              overlappingProviders: Array.from(next),
              currentWebview: (candidate) => statesRef.current[candidate].webview,
              shouldContinue: () => presentationRef.current[centered] === 'center' && centerSurfaceRef.current === 'native',
            });
            if (centerSurfaceRef.current !== 'native') {
              if (presentationRef.current[centered] === 'center' && statesRef.current[centered].webview === 'loaded') {
                await host.provider.hide(centered);
              }
              await applyCenterHiddenCommands({
                host: presentationHost,
                previousHidden: next,
                nextHidden: new Set(),
                snapshot,
                shouldContinue: () => centerSurfaceRef.current !== 'native',
              });
            }
          })();
        }
      }
    }

    void applyCenterHiddenCommands({
      host: presentationHost,
      previousHidden: previous,
      nextHidden: next,
      snapshot,
    });

    if (!providerSetEquals(previous, next)) {
      centerHiddenRef.current = next;
      setCenterHidden(next);
    }
  }, [centerSurface, centerTransitionsInFlight, presentation, states, userHidden]);

  useEffect(() => {
    for (const provider of Array.from(centerTransitionsInFlight)) {
      if (presentation[provider] !== 'center' || states[provider].webview === 'loaded') {
        clearCenterTransitionInFlight(provider);
      }
    }
  }, [centerTransitionsInFlight, clearCenterTransitionInFlight, presentation, states]);

  useEffect(() => {
    if (
      !settingsLoaded ||
      !connectionSnapshotLoaded ||
      !initialRestoreComplete ||
      settingsOpen ||
      openProviders.join('|') === settingsRef.current.openProviders.join('|')
    ) {
      return;
    }
    void persistSettingsPatch({ openProviders });
  }, [connectionSnapshotLoaded, initialRestoreComplete, openProviders, persistSettingsPatch, settingsLoaded, settingsOpen]);

  useEffect(() => {
    const onResize = () => {
      const containerWidth = gridRef.current?.getBoundingClientRect().width ?? window.innerWidth;
      setFocusPaneWidth((current) => clampFocusPaneWidth(current, containerWidth - (!leftSidebarOpen ? 48 : 184)));
      resyncNativeBounds();
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('scroll', resyncNativeBounds, { passive: true });

    const observers: ResizeObserver[] = [];
    if ('ResizeObserver' in window) {
      for (const provider of PROVIDERS) {
        const el = paneRefs.current[provider];
        if (!el) continue;
        const observer = new ResizeObserver(() => {
          void syncBounds(provider);
        });
        observer.observe(el);
        observers.push(observer);
      }
      if (centeredProvider && centerSurface === 'native' && centerStageRef.current) {
        const observer = new ResizeObserver(() => {
          void driveCenteredProviderToStage(centeredProvider);
        });
        observer.observe(centerStageRef.current);
        observers.push(observer);
      }
    }

    const timer = window.setInterval(onResize, 2500);
    onResize();
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', resyncNativeBounds);
      window.clearInterval(timer);
      for (const observer of observers) observer.disconnect();
    };
  }, [centerSurface, centeredProvider, driveCenteredProviderToStage, leftSidebarOpen, resyncNativeBounds, syncBounds]);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => syncAllBounds());
    return () => window.cancelAnimationFrame(raf);
  }, [chatExpanded, focusPaneWidth, focusStageHeight, presentation, stageExpanded, syncAllBounds]);

  useEffect(() => {
    const container = transcriptRef.current;
    if (!container) return;
    const sessionChanged = transcriptSessionRef.current !== activeSessionId;
    const latestMessage = messages[messages.length - 1];
    const userSentMessage =
      latestMessage?.role === 'user' && transcriptLastMessageIdRef.current !== latestMessage.id;
    transcriptSessionRef.current = activeSessionId;
    transcriptLastMessageIdRef.current = latestMessage?.id;
    if (sessionChanged || userSentMessage) {
      transcriptStickToEndRef.current = true;
      setTranscriptAtEnd(true);
    }
    if (transcriptStickToEndRef.current) {
      scrollTranscriptToEnd(container);
      setTranscriptAtEnd(true);
    }
  }, [activeSessionId, messages]);

  // overlay 關閉後立即把置中的 webview 推回舞台，不等 2.5 秒的定時同步。
  useEffect(() => {
    if (overlayGuardOpen) return;
    if (centeredProvider && centerSurfaceRef.current === 'native') void driveCenteredProviderToStage(centeredProvider);
  }, [overlayGuardOpen, centeredProvider, driveCenteredProviderToStage]);

  const startPendingProviderSessionResets = useCallback((providers: readonly AIProvider[], generation: number) => {
    const providersToFreshen = pendingProviderSessionResets(
      pendingProviderResetRef.current,
      providers,
      (provider) => canResetProviderSession(statesRef.current[provider]),
    );
    if (providersToFreshen.length === 0) return;

    for (const provider of providersToFreshen) {
      void ensureFreshProviderSessions(
        [provider],
        {
          resetBootState: resetProviderBootState,
          newSession: (resetProvider) => host.provider.newSession(resetProvider),
        },
        providerSessionResetPromisesRef.current,
      )
        .then(() => {
          if (providerSessionGenerationRef.current === generation) pendingProviderResetRef.current.delete(provider);
        })
        .catch((reason) => {
          if (providerSessionGenerationRef.current !== generation) return;
          const resetError = reason instanceof ProviderSessionResetError ? reason : undefined;
          const failure = resetError?.failures[0] ?? { provider, reason };
          recordEventLog({
            kind: 'workflow-error',
            provider: failure.provider,
            summary: `${AI_PROVIDERS[failure.provider].name} background session reset failed`,
            detail: { failure: failure.reason instanceof Error ? failure.reason.message : String(failure.reason) },
          });
        });
    }
  }, []);

  const executeSend = async (
    trimmed: string,
    preparedWorkflowTargets?: AIProvider[],
    preparedWorkflowRoles?: ModeRoles,
  ) => {
    if (!trimmed) return;
    const brainstorm = presetId === 'brainstorm';
    const workflowTargets = mode === 'free' && !brainstorm
      ? preparedWorkflowTargets ?? freeModeTargets(targets, statesRef.current)
      : preparedWorkflowTargets ?? targets;
    if (workflowTargets?.length === 0) return;
    const previousWorkflowExecution = workflowExecutionTailRef.current;
    let releaseWorkflowExecution = () => {};
    workflowExecutionTailRef.current = new Promise<void>((resolve) => {
      releaseWorkflowExecution = resolve;
    });
    await previousWorkflowExecution;
    try {
      const workflowExecutionGeneration = workflowExecutionGenerationRef.current + 1;
      workflowExecutionGenerationRef.current = workflowExecutionGeneration;
      if (mode === 'free') {
        autoFocusRunCandidate(workflowTargets?.[0]);
      }
      const replayContext =
        replayContextSessionRef.current === activeSessionId ? buildConversationReplayContext(messages) : undefined;
      const workflowText = withInitialMessageGuidance(trimmed, messages.some((message) => message.role === 'user'));
      setMessages((current) => [
        ...current,
        { id: createConversationMessageId('user'), role: 'user', content: trimmed, final: true },
      ]);
      setIsProcessing(processingAfterSend());
      setProcessTrace(createProcessTrace(mode, workflowTargets ?? [], localeRef.current, presetId));
      const workflowStartedAt = Date.now();
      const snapshotSettings = settingsRef.current;
      const workflowRoles = preparedWorkflowRoles ?? defaultRolesForPreset(mode, presetId, snapshotSettings.modeRoles);
      recordEventLog(eventFromWorkflowStart(mode, trimmed.length, workflowTargets?.length));
      const result = await runWorkflow({
        text: workflowText,
        context: replayContext,
        mode,
        presetId,
        roles: workflowRoles,
        targets: workflowTargets,
        activeProviders: activeProvidersForStandby(snapshotSettings.standbyProvider, snapshotSettings.enabledProviders),
        locale: localeRef.current,
        snapshotPersistence: snapshotSettings.snapshotPersistence,
        snapshotRedactionTier: snapshotSettings.snapshotRedactionTier,
        responseLanguagePolicy: createResponseLanguagePolicy(snapshotSettings.responseLanguage, localeRef.current),
      });
      if (workflowExecutionGeneration !== workflowExecutionGenerationRef.current) return;
      const blockedPreflight = preflightFromResult(mode, result, presetId);
      if (result.ok) replayContextSessionRef.current = undefined;
      if (blockedPreflight) {
        recordEventLog(
          eventFromWorkflowPreflightBlocked(mode, blockedPreflight.result.unavailable.length + blockedPreflight.result.aliased.length),
        );
        setPreflight(blockedPreflight);
        setProcessTrace((current) => (current?.steps.length === 0 ? undefined : current));
      }
      recordEventLog(eventFromWorkflowSettled(mode, Date.now() - workflowStartedAt));
      setStepTimeout(undefined);
      setCheckpoint(undefined);
      setCheckpointDraft('');
      activeResponses.current.clear();
      setIsProcessing(processingAfterSettle());
    } finally {
      setTemporaryWorkflowSeats((current) => {
        const next = { ...current };
        delete next[presetId];
        return next;
      });
      releaseWorkflowExecution();
    }
  };

  const send = async (trimmed: string): Promise<boolean> => {
    if (!trimmed) return false;
    const brainstorm = presetId === 'brainstorm';
    const serialMode = isSerialMode(mode) ? mode as Exclude<ChatMode, 'free'> : undefined;
    const modeRoles = settingsRef.current.modeRoles;
    const savedWorkflowRoles = brainstorm
      ? defaultRolesForPreset(mode, presetId, modeRoles)
      : serialMode
        ? defaultRolesForPreset(serialMode, undefined, modeRoles)
        : undefined;
    const workflowRoles = savedWorkflowRoles
      ? { ...savedWorkflowRoles, ...(temporaryWorkflowSeats[presetId] ?? {}) }
      : undefined;
    const participants = (mode !== 'free' || brainstorm)
      ? targets.filter((provider) => isSendable(statesRef.current[provider]))
      : targets;

    const providersToFreshen = pendingProviderSessionResets(
      pendingProviderResetRef.current,
      participants,
      (provider) => canResetProviderSession(statesRef.current[provider]),
    );
    if (providersToFreshen.length > 0) {
      const resetAttempt = ++providerSessionResetAttemptRef.current;
      setIsProcessing(processingAfterSend());
      setWorkflowStatus(translate('input.preparingSession'));
      try {
        await ensureFreshProviderSessions(providersToFreshen, {
          resetBootState: resetProviderBootState,
          newSession: (provider) => host.provider.newSession(provider),
        }, providerSessionResetPromisesRef.current);
        if (providerSessionResetAttemptRef.current !== resetAttempt) return false;
        for (const provider of providersToFreshen) pendingProviderResetRef.current.delete(provider);
        // 重置後頁面重新導航，login 狀態要等下一輪 STATUS_REPORT 才回穩；
        // 不等的話 fan-out 目標會被暫時性的 logged_out/blocked 誤過濾掉。
        await waitForProvidersSendable(
          providersToFreshen,
          () => statesRef.current,
          undefined,
          undefined,
          () => providerSessionResetAttemptRef.current !== resetAttempt,
        );
        if (providerSessionResetAttemptRef.current !== resetAttempt) return false;
        setWorkflowStatus('');
      } catch (reason) {
        const resetError = reason instanceof ProviderSessionResetError ? reason : undefined;
        for (const provider of resetError?.completedProviders ?? []) pendingProviderResetRef.current.delete(provider);
        const failures = resetError?.failures ?? providersToFreshen.map((provider) => ({ provider, reason }));
        for (const failure of failures) {
          recordEventLog({
            kind: 'workflow-error',
            provider: failure.provider,
            summary: `${AI_PROVIDERS[failure.provider].name} session restore reset failed`,
            detail: { failure: failure.reason instanceof Error ? failure.reason.message : String(failure.reason) },
          });
        }
        if (providerSessionResetAttemptRef.current === resetAttempt) {
          setWorkflowStatus(translate('input.sessionResetFailed'));
          setIsProcessing(false);
        }
        return false;
      }
    }

    const readyWorkflowParticipants = targets.filter((provider) => isSendable(statesRef.current[provider]));
    if ((brainstorm || serialMode) && readyWorkflowParticipants.length < 2) {
      setWorkflowStatus(formatI18n(translate('input.modeNotReady'), { remaining: 2 - readyWorkflowParticipants.length }));
      setIsProcessing(false);
      return false;
    }

    const selectedGraph = brainstorm || serialMode
      ? workflowGraphForProviderSelection(presetId ?? serialMode!, readyWorkflowParticipants, workflowRoles)
      : undefined;
    if (selectedGraph) {
      try {
        const result = await preflightGraph(
          selectedGraph.graph,
          selectedGraph.roles,
          activeProvidersForStandby(settingsRef.current.standbyProvider, settingsRef.current.enabledProviders),
        );
        if (!result.ok) {
          recordEventLog(eventFromWorkflowPreflightBlocked(mode, result.unavailable.length + result.aliased.length));
          setPreflight({ mode: brainstorm ? 'brainstorm' : serialMode!, result });
          setIsProcessing(false);
          return false;
        }
      } catch {
        setWorkflowStatus(translate('input.sendFailed'));
        setIsProcessing(false);
        return false;
      }
    }

    const workflowTargets = selectedGraph ? readyWorkflowParticipants : freeModeTargets(targets, statesRef.current);
    if (workflowTargets?.length === 0) {
      setWorkflowStatus(translate('input.sendFailed'));
      setIsProcessing(false);
      return false;
    }

    void executeSend(trimmed, workflowTargets, workflowRoles);
    return true;
  };

  const checkWorkflowReadiness = async () => {
    const brainstorm = presetId === 'brainstorm';
    const serialMode = isSerialMode(mode) ? mode as Exclude<ChatMode, 'free'> : undefined;
    if (!brainstorm && !serialMode) {
      setWorkflowStatus('Hỏi nhanh sẽ kiểm tra khả năng kết nối ngay trước khi gửi.');
      return;
    }
    const savedWorkflowRoles = brainstorm
      ? defaultRolesForPreset(mode, presetId, appSettings.modeRoles)
      : defaultRolesForPreset(serialMode!, undefined, appSettings.modeRoles);
    const workflowRoles: ModeRoles | undefined = savedWorkflowRoles
      ? { ...savedWorkflowRoles, ...(temporaryWorkflowSeats[presetId] ?? {}) }
      : undefined;
    try {
      const readyWorkflowParticipants = targets.filter((provider) => isSendable(statesRef.current[provider]));
      if (readyWorkflowParticipants.length < 2) {
        setWorkflowStatus(formatI18n(translate('input.modeNotReady'), { remaining: 2 - readyWorkflowParticipants.length }));
        return;
      }
      const selectedGraph = workflowGraphForProviderSelection(presetId ?? serialMode!, readyWorkflowParticipants, workflowRoles);
      const result = await preflightGraph(
        selectedGraph.graph,
        selectedGraph.roles,
        activeProvidersForStandby(appSettings.standbyProvider, appSettings.enabledProviders),
      );
      if (!result.ok) {
        setPreflight({ mode: brainstorm ? 'brainstorm' : serialMode!, result });
        return;
      }
      setWorkflowStatus('Kiểm tra trước khi chạy: Sẵn sàng thực hiện.');
    } catch {
      setWorkflowStatus(translate('input.sendFailed'));
    }
  };

  const dismissStartupSessionCheckpoint = useCallback(() => {
    setSessionCheckpointNotice(undefined);
    void clearStartupSessionCheckpointNotice();
  }, []);

  const replayStartupSessionCheckpoint = useCallback(() => {
    if (!sessionCheckpointNotice?.replaySnapshot) return;
    const source: ReplaySource = {
      kind: 'stored',
      snapshotId: sessionCheckpointNotice.replaySnapshot.id,
      info: sessionCheckpointNotice.replaySnapshot,
    };
    setReplayDrawerOpen(true);
    setSessionCheckpointReplayBusy(true);
    const replay = replayPanelRef.current?.startReplay(source);
    if (replay) {
      void replay.finally(() => setSessionCheckpointReplayBusy(false));
    } else {
      setSessionCheckpointReplayBusy(false);
    }
  }, [sessionCheckpointNotice]);

  const cancelWorkflow = () => {
    providerSessionResetAttemptRef.current += 1;
    publishBridgeMessage({ v: 1, action: 'CANCEL_WORKFLOW', transport: 'local' });
    setManualFocusLock(undefined);
    setIsProcessing(false);
    setWorkflowStatus('');
    setStepTimeout(undefined);
    setCheckpoint(undefined);
    setCheckpointDraft('');
    activeResponses.current.clear();
    setProcessTrace((current) => (current ? settleProcessTrace(current) : current));
  };

  const startNewConversation = useCallback(() => {
    if (isProcessing) return;
    const sessionGeneration = ++providerSessionGenerationRef.current;
    const now = Date.now();
    const transition = beginNewConversationSession({
      sessions,
      activeSessionId,
      messages: conversationMessages(messages),
      mode,
      presetId: conversationPresetId(presetId, mode),
      now,
    });
    setSessions(persistConversationSessions(transition.sessions));
    setActiveSessionId(transition.active.id);
    replayContextSessionRef.current = undefined;
    setMessages([]);
    setMode('free');
    setPresetId('free');
    setWorkflowStatus('');
    setProcessTrace(undefined);
    setReplayDrawerOpen(false);
    setTargetSelection({ targets: [...activeProviders], defaultsInitialized: true, userTouched: false });
    activeResponses.current.clear();
    const resetPlan = providerSessionResetPlan(
      appSettings.enabledProviders,
      (provider) => statesRef.current[provider].webview === 'loaded',
    );
    pendingProviderResetRef.current = new Set(resetPlan.pending);
    if (resetPlan.immediate.length > 0) {
      startPendingProviderSessionResets(resetPlan.immediate, sessionGeneration);
    }
  }, [activeProviders, activeSessionId, appSettings.enabledProviders, isProcessing, messages, mode, presetId, sessions, startPendingProviderSessionResets]);

  const selectConversationSession = useCallback(
    (session: ConversationSession, deferProviderResetUntilSend = false) => {
      if (isProcessing || session.id === activeSessionId) return;
      const sessionGeneration = ++providerSessionGenerationRef.current;
      setActiveSessionId(session.id);
      replayContextSessionRef.current = session.messages.length > 0 ? session.id : undefined;
      setMessages(bubblesFromSession(session));
      setMode(session.mode);
      setPresetId(session.presetId ?? session.mode);
      setWorkflowStatus('');
      setProcessTrace(undefined);
      setReplayDrawerOpen(false);
      setTargetSelection({ targets: [...activeProviders], defaultsInitialized: true, userTouched: false });
      activeResponses.current.clear();
      // 切換歷史只換本地畫面，保留 provider webview 原連線（不重連）讓使用者能繼續瀏覽；
      // 遠端 thread 仍屬於前一個 session，真正送出前 executeSend 會先建立乾淨 provider session。
      const resetPlan = providerSessionResetPlan(
        activeProviders,
        (provider) => statesRef.current[provider].webview === 'loaded',
        deferProviderResetUntilSend,
      );
      pendingProviderResetRef.current = new Set(resetPlan.pending);
      if (resetPlan.immediate.length > 0) {
        startPendingProviderSessionResets(resetPlan.immediate, sessionGeneration);
      }
    },
    [activeProviders, activeSessionId, isProcessing, startPendingProviderSessionResets],
  );

  const selectGlobalSearchResult = (session: ConversationSession, messageId?: string) => {
    if (isProcessing) return;
    selectConversationSession(session);
    setChatFilter('all');
    setGlobalSearchOpen(false);
    if (messageId) {
      window.setTimeout(() => {
        document.getElementById(`conversation-message-${messageId}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      }, 80);
    }
  };

  const deleteConversationSession = useCallback(
    (session: ConversationSession) => {
      if (isProcessing) return;
      const remaining = removeConversationSession(sessions, session.id);
      if (session.id !== activeSessionId) {
        setSessions(persistConversationSessions(remaining));
        return;
      }

      const nextActive = remaining[0] ?? createConversationSession();
      const next = upsertConversationSession(remaining, nextActive);
      setSessions(persistConversationSessions(next));
      selectConversationSession(nextActive, true);
    },
    [activeSessionId, isProcessing, selectConversationSession, sessions],
  );

  const renameConversationSession = useCallback(
    (session: ConversationSession, title: string) => {
      if (isProcessing) return;
      const renamed = sessions.map((item) => item.id === session.id ? { ...item, title } : item);
      setSessions(persistConversationSessions(renamed));
    },
    [isProcessing, sessions],
  );

  const exportConversation = async () => {
    if (messages.length === 0 || sharing) return;
    setSharing(true);
    try {
      const now = new Date();
      const appVersion = await getRuntimeAppVersion();
      const snapshot = matchingSnapshotForConversation(messages, getLastSnapshot());
      const exportPreset =
        presetId === 'brainstorm'
          ? {
              id: presetId,
              icon: '✨',
              name: translateKey('preset.brainstorm.displayName', localeRef.current),
            }
          : undefined;
      const { content } = buildMarkdown(messages, mode, now, { appVersion, snapshot, preset: exportPreset });
      const saved = await host.share.exportMarkdown(exportFilename(mode, now, exportPreset?.id), content);
      if (saved) setShareNotice({ kind: 'ok', text: formatI18n(translateKey('share.exported', localeRef.current), { path: saved }) });
    } catch (reason) {
      recordEventLog({
        ts: Date.now(),
        kind: 'workflow-error',
        summary: translateKey('share.exportFailed', localeRef.current),
        detail: { operation: 'export', error: reason instanceof Error ? reason.message : String(reason) },
      });
      setShareNotice({ kind: 'error', text: translateKey('share.exportFailed', localeRef.current) });
    } finally {
      setSharing(false);
    }
  };

  const reportProvider = useCallback(
    async (provider: AIProvider) => {
      if (reportBusy) return;
      setReportBusy(true);
      try {
        const raw = await host.adapter.reportBroken(provider);
        const digest = JSON.parse(raw) as ReportDigest;
        setReportPreview({ provider, digest, body: formatReportBody(digest) });
      } finally {
        setReportBusy(false);
      }
    },
    [reportBusy],
  );

  const openReportIssue = async () => {
    if (!reportPreview || reportBusy) return;
    setReportBusy(true);
    try {
      await host.adapter.openIssue(reportPreview.provider, reportPreview.body);
    } finally {
      setReportBusy(false);
    }
  };

  const dragLeftSidebar = (deltaX: number, phase: 'start' | 'move' | 'end') => {
    if (phase === 'start') {
      dragStartLeftSidebarWidth.current = leftSidebarWidth;
      return;
    }
    const nextWidth = clampLeftSidebarWidth(dragStartLeftSidebarWidth.current + deltaX);
    setWorkspaceLayout((current) => ({ ...current, leftSidebarWidth: nextWidth }));
  };

  const dragWorkspacePane = (deltaX: number, phase: 'start' | 'move' | 'end') => {
    if (phase === 'start') {
      dragStartSplitRatio.current = centerSplitRatio;
      return;
    }
    const containerWidth = Math.max(480, gridRef.current?.getBoundingClientRect().width ?? window.innerWidth);
    const ratioDelta = (panelsSwapped ? -deltaX : deltaX) / containerWidth;
    const nextRatio = Math.max(0.14, Math.min(0.82, dragStartSplitRatio.current + ratioDelta));
    if (phase === 'move') {
      if (gridRef.current) {
        const leftPct = Math.round((panelsSwapped ? 1 - nextRatio : nextRatio) * 1000) / 10;
        const rightPct = Math.round((100 - leftPct) * 10) / 10;
        gridRef.current.style.gridTemplateColumns = `minmax(0, ${leftPct}fr) 8px minmax(0, ${rightPct}fr)`;
      }
      return;
    }
    setWorkspaceLayout((current) => ({ ...current, centerSplitRatio: nextRatio }));
    if (phase === 'end') {
      const nextWidth = clampFocusPaneWidth(Math.round(containerWidth * nextRatio), containerWidth - 260);
      setFocusPaneWidth(nextWidth);
      void persistSettingsPatch({ focusPaneWidth: nextWidth });
    }
  };

  const resizeFocusStageCorner = (deltaX: number, deltaY: number, phase: 'start' | 'move' | 'end') => {
    if (phase === 'start') {
      dragStartSplitRatio.current = centerSplitRatio;
      const stageContainer = centerStageRef.current?.closest('.ai-sister-focus-stage, .ai-sister-first-run') ?? centerStageRef.current;
      const measuredHeight = stageContainer?.getBoundingClientRect().height;
      dragStartStageHeight.current =
        typeof measuredHeight === 'number' && measuredHeight > 120
          ? Math.round(measuredHeight)
          : focusStageHeight ?? 360;
      return;
    }
    const containerWidth = Math.max(480, gridRef.current?.getBoundingClientRect().width ?? window.innerWidth);
    const ratioDelta = (panelsSwapped ? -deltaX : deltaX) / containerWidth;
    const nextRatio = Math.max(0.14, Math.min(0.82, dragStartSplitRatio.current + ratioDelta));
    const stageContainer = centerStageRef.current?.closest<HTMLElement>('.ai-sister-focus-stage, .ai-sister-first-run');
    const availableHeight = stageContainer?.parentElement?.clientHeight;
    const nextHeight = clampFocusStageHeightToAvailable(dragStartStageHeight.current + deltaY, availableHeight);
    if (phase === 'move') {
      if (gridRef.current && !stageExpanded) {
        const leftPct = Math.round((panelsSwapped ? 1 - nextRatio : nextRatio) * 1000) / 10;
        const rightPct = Math.round((100 - leftPct) * 10) / 10;
        gridRef.current.style.gridTemplateColumns = `minmax(0, ${leftPct}fr) 8px minmax(0, ${rightPct}fr)`;
      }
      setWorkspaceLayout((current) => ({ ...current, focusStageHeight: nextHeight }));
      return;
    }
    setWorkspaceLayout((current) => ({
      ...current,
      centerSplitRatio: nextRatio,
      focusStageHeight: nextHeight,
    }));
    const nextWidth = clampFocusPaneWidth(Math.round(containerWidth * nextRatio), containerWidth - 260);
    setFocusPaneWidth(nextWidth);
    void persistSettingsPatch({ focusPaneWidth: nextWidth });
    syncAllBounds();
  };

  const resetFocusStageSize = useCallback(() => {
    setWorkspaceLayout((current) => ({
      ...current,
      centerSplitRatio: DEFAULT_WORKSPACE_LAYOUT.centerSplitRatio,
      focusStageHeight: null,
    }));
  }, []);

  const resetWorkspaceLayout = useCallback(() => {
    const defaultLayout = { ...DEFAULT_WORKSPACE_LAYOUT };
    setWorkspaceLayout(defaultLayout);
    saveWorkspaceLayout(defaultLayout);
    setStageExpanded(false);
    setChatExpanded(false);
  }, []);

  const resizeBottomToolWindow = (deltaY: number, phase: 'start' | 'move' | 'end') => {
    if (phase === 'start') {
      dragStartBottomHeight.current = bottomHeight;
      return;
    }
    const nextHeight = Math.max(150, Math.min(420, Math.round(dragStartBottomHeight.current - deltaY)));
    setWorkspaceLayout((current) => ({ ...current, bottomHeight: nextHeight }));
  };

  const enlargeCenter = useCallback(() => {
    const provider = centerPresentationProvider(presentationRef.current);
    setCenterSurfaceMode('native');
    if (provider) void changeProviderPresentationRef.current(provider, 'center');
  }, [setCenterSurfaceMode]);

  const collapseCenter = useCallback(() => {
    const provider = centerPresentationProvider(presentationRef.current);
    forcedNativeCenterProviderRef.current = undefined;
    if (provider) {
      beginPresentationTransition(provider);
      clearCenterTransitionInFlight(provider);
    }
    setCenterSurfaceMode('text');
    if (provider && statesRef.current[provider].webview === 'loaded') {
      void host.provider.hide(provider);
    }
  }, [beginPresentationTransition, clearCenterTransitionInFlight, setCenterSurfaceMode]);

  const openProviderLogin = useCallback(
    async (provider: AIProvider) => {
      if (!activeProvidersForStandby(settingsRef.current.standbyProvider, settingsRef.current.enabledProviders).includes(provider)) {
        throw new Error(`${provider} is not enabled for this session`);
      }
      for (let attempt = 0; attempt < 8 && overlayGuardOpenRef.current; attempt += 1) {
        await nextAnimationFrame();
      }
      if (overlayGuardOpenRef.current) throw new Error('Cannot open provider login while an overlay is active');
      await nextAnimationFrame();
      await forceProviderNativeCenter(provider);
      await host.provider.openLogin(provider);
    },
    [forceProviderNativeCenter],
  );

  const openPreflightLogin = useCallback(
    async (provider: AIProvider) => {
      setPreflightLoginPending(true);
      try {
        await openProviderLogin(provider);
      } finally {
        setPreflightLoginPending(false);
      }
    },
    [openProviderLogin],
  );

  const applySavedSettings = (settings: AppSettings) => {
    const previousSettings = settingsRef.current;
    const previousStandby = previousSettings.standbyProvider;
    const previousActiveProviders = activeProvidersForStandby(previousStandby, previousSettings.enabledProviders);
    const nextActiveProviders = activeProvidersForStandby(settings.standbyProvider, settings.enabledProviders);
    const deactivatedProviders = previousActiveProviders.filter((provider) => !nextActiveProviders.includes(provider));
    setTargetSelection((current) => {
      const nextTargets = reconcileEnabledTargets(
        current.targets,
        previousSettings.enabledProviders,
        settings.enabledProviders,
        previousStandby,
        settings.standbyProvider,
        current.userTouched,
      );
      return {
        ...current,
        targets: nextTargets,
        defaultsInitialized: true,
        userTouched: current.userTouched,
      };
    });
    for (const provider of deactivatedProviders) {
      pendingRestore.current.delete(provider);
      pendingProviderResetRef.current.delete(provider);
      if (statesRef.current[provider].webview !== 'none') {
        void host.provider.close(provider).catch(() => undefined);
      }
    }
    if (deactivatedProviders.length > 0) {
      setUserHidden((current) => {
        const next = new Set(current);
        deactivatedProviders.forEach((provider) => next.delete(provider));
        return next;
      });
    }
    settingsRef.current = settings;
    providerSettingsPersistenceRef.current.replaceCurrent(settings);
    presentationRef.current = settings.presentation;
    setAppSettings(settings);
    setLanguage(settings.language);
    setFocusPaneWidth(settings.focusPaneWidth);
    setPresentation(settings.presentation);
  };

  const updateProviderSettings = async (update: (settings: AppSettings) => AppSettings) => {
    if (!settingsLoaded || isProcessing) return;
    const persistence = providerSettingsPersistenceRef.current;
    const settings = await persistence.update(() => update(persistence.current() ?? settingsRef.current));
    applySavedSettings(settings);
  };

  const updateEnabledProvider = (provider: AIProvider, enabled: boolean) =>
    updateProviderSettings((settings) => settingsWithEnabledProvider(settings, provider, enabled));

  const updateStandbyProvider = (provider: AIProvider) =>
    updateProviderSettings((settings) => settingsWithStandbyProvider(settings, provider));

  const selectPreset = useCallback(
    (nextPresetId: WorkflowPresetId) => {
      if (isProcessing) return;
      const nextPreset = presetForId(nextPresetId);
      setMode(nextPreset.graphId);
      setPresetId(nextPreset.id);
    },
    [isProcessing],
  );

  const persistReplaySnapshot = useCallback((snapshot: ExecutionSnapshot) => {
    const snapshotSettings = settingsRef.current;
    return persistSnapshotIfEnabled(snapshot, {
      enabled: snapshotSettings.snapshotPersistence,
      tier: snapshotSettings.snapshotRedactionTier,
    });
  }, []);

  const prepareReplayTrace = useCallback((plan: ReplayPlan) => {
    const replayMode = modeFromReplayPlan(plan);
    if (!replayMode) return;
    const replayTargets = replayMode === 'free' ? plan.targets ?? [] : [];
    const replayPreset = plan.graph?.id === 'brainstorm' ? 'brainstorm' : undefined;
    setProcessTrace(createProcessTrace(replayMode, replayTargets, localeRef.current, replayPreset));
    setIsProcessing(processingAfterSend());
    recordEventLog(eventFromWorkflowStart(replayMode, plan.question?.length ?? 0, replayTargets.length || undefined));
  }, []);

  const settleReplayTrace = useCallback(() => {
    setManualFocusLock(undefined);
    setStepTimeout(undefined);
    setIsProcessing(processingAfterSettle());
  }, [setManualFocusLock]);

  const activeSessionTitle = sessions.find((session) => session.id === activeSessionId)?.title ?? DEFAULT_CONVERSATION_SESSION_TITLE;
  const activeSessionDisplayTitle = activeSessionTitle === DEFAULT_CONVERSATION_SESSION_TITLE ? translate('conversation.defaultTitle') : activeSessionTitle;
  const readyProviderCount = activeProviders.filter((provider) => isSendable(states[provider])).length;
  const modeBlockedMessage = modeSendBlocked
    ? formatI18n(translate('input.modeNotReady'), { remaining: additionalModeProvidersNeeded })
    : undefined;
  const leftSplitPct = Math.round((panelsSwapped ? 1 - centerSplitRatio : centerSplitRatio) * 1000) / 10;
  const rightSplitPct = Math.round((100 - leftSplitPct) * 10) / 10;
  const splitGridTemplateColumns = stageExpanded || chatExpanded
    ? 'minmax(0, 1fr)'
    : `minmax(0, ${leftSplitPct}fr) 8px minmax(0, ${rightSplitPct}fr)`;

  return (
    <main className="workbench-shell ai-sister-app-shell app-shell flex h-[100dvh] min-w-0 flex-col overflow-hidden bg-[var(--app-page)] text-[var(--app-ink)]">
      {/* Edge 1: Top Header Bar */}
      <header className="workbench-header flex h-[52px] shrink-0 items-center justify-between gap-2 border-b border-[var(--app-line)] bg-[var(--app-surface)] px-3">
        <div className="flex min-w-0 shrink-0 items-center gap-2">
          <img data-app-brand="true" src={appIconUrl} alt="" className="h-8 w-8 shrink-0 object-contain" />
          <div className="min-w-0">
            <h1 className="truncate text-[14px] font-semibold leading-tight tracking-tight text-[var(--app-ink)]">MultiAIChat</h1>
            <p className="truncate text-[10px] leading-tight text-[var(--app-muted)]">LongHaiVuong Corporation™</p>
          </div>
        </div>
        <div
          className="workbench-experiment-marquee"
          role="note"
          aria-label={locale === 'vi' ? 'Bản thử nghiệm' : 'Beta test build'}
        >
          <span className="workbench-experiment-track" aria-hidden="true">
            {Array.from(locale === 'vi' ? 'BẢN THỬ NGHIỆM' : 'BETA TEST BUILD').map((character, index) => (
              <span
                className={character === ' ' ? 'workbench-experiment-space' : 'workbench-experiment-letter'}
                key={`${index}-${character}`}
              >
                {character === ' ' ? '\u00a0' : character}
              </span>
            ))}
          </span>
        </div>
        <button type="button" className="workbench-search-trigger flex h-9 min-w-[8rem] max-w-md flex-1 items-center gap-2 rounded-full border border-[var(--app-line)] bg-[var(--app-soft)] px-3 text-left text-xs text-[var(--app-muted)] transition-colors hover:border-[var(--app-line-strong)] hover:text-[var(--app-ink)]" onClick={() => setGlobalSearchOpen(true)} aria-keyshortcuts="Control+K Meta+K">
          <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 shrink-0 opacity-70" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="7" cy="7" r="4.5" /><path d="m10.5 10.5 3 3" /></svg>
          <span className="flex-1 truncate">{translate('search.placeholder')}</span>
          <kbd className="rounded-md border border-[var(--app-line)] bg-[var(--app-surface)] px-1.5 py-0.5 text-[10px] font-medium tabular-nums text-[var(--app-ink)]/80">Ctrl K</kbd>
        </button>
        <div className="flex shrink-0 items-center gap-1">
          <button type="button" className="workbench-btn !h-8 !rounded-full !px-2 whitespace-nowrap" onClick={() => void checkWorkflowReadiness()} disabled={isProcessing || !settingsLoaded} aria-label={formatI18n(translate('header.providerReadiness'), { ready: readyProviderCount, total: activeProviders.length })}>
            <span className={modeSendBlocked || noSendableProviders ? "h-2 w-2 rounded-full bg-[var(--app-warning)]" : "h-2 w-2 rounded-full bg-[var(--app-success)]"} aria-hidden="true" />
            <span>{modeSendBlocked || noSendableProviders ? (locale === 'vi' ? 'Cần kết nối' : 'Need connection') : (locale === 'vi' ? 'Sẵn sàng' : 'Ready')}</span>
            <svg viewBox="0 0 16 16" className="h-3 w-3 opacity-60" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m4.5 6.5 3.5 3.5 3.5-3.5" /></svg>
          </button>
          <button type="button" className="workbench-btn !h-8 !rounded-full !px-2 whitespace-nowrap" aria-expanded={replayDrawerOpen} onClick={() => setReplayDrawerOpen((open) => !open)}><HeaderIcon name="replay" /><span className="hidden sm:inline">{locale === 'vi' ? 'Phát lại' : 'Replay'}</span></button>
          <button type="button" className="workbench-btn !h-8 !rounded-full !px-2 whitespace-nowrap disabled:opacity-45" onClick={() => void exportConversation()} disabled={messages.length === 0 || sharing}><HeaderIcon name="export" /><span className="hidden sm:inline">{locale === 'vi' ? 'Xuất' : 'Export'}</span></button>
          <div className="flex items-center rounded-full border border-[var(--app-line)] bg-[var(--app-soft)] p-0.5">
            <button type="button" aria-pressed={appSettings.theme === 'light'} aria-label={locale === 'vi' ? 'Chế độ Sáng' : 'Light Mode'} title={locale === 'vi' ? 'Chế độ Sáng' : 'Light Mode'} onClick={() => void persistSettingsPatch({ theme: 'light' })} className={appSettings.theme === 'light' ? "grid h-7 w-7 place-items-center rounded-full bg-[var(--app-surface)] text-[#f59e0b] shadow-sm" : "grid h-7 w-7 place-items-center rounded-full text-[var(--app-muted)] transition-colors hover:text-[var(--app-ink)]"}>
              <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="3" fill={appSettings.theme === 'light' ? 'currentColor' : 'none'} /><path d="M8 1.5v1.4M8 13.1v1.4M1.5 8h1.4M13.1 8h1.4M3.4 3.4l1 1M11.6 11.6l1 1M12.6 3.4l-1 1M4.4 11.6l-1 1" /></svg>
            </button>
            <button type="button" aria-pressed={appSettings.theme === 'dark'} aria-label={locale === 'vi' ? 'Chế độ Tối' : 'Dark Mode'} title={locale === 'vi' ? 'Chế độ Tối' : 'Dark Mode'} onClick={() => void persistSettingsPatch({ theme: 'dark' })} className={appSettings.theme === 'dark' ? "grid h-7 w-7 place-items-center rounded-full bg-[var(--app-surface)] text-[#e2e8f0] shadow-sm" : "grid h-7 w-7 place-items-center rounded-full text-[var(--app-muted)] transition-colors hover:text-[var(--app-ink)]"}>
              <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12.8 9.9A5.2 5.2 0 0 1 6.1 3.2a5.2 5.2 0 1 0 6.7 6.7Z" fill={appSettings.theme === 'dark' ? 'currentColor' : 'none'} /></svg>
            </button>
          </div>
          <button type="button" className="workbench-btn !h-8 !rounded-full !px-2 whitespace-nowrap" onClick={() => setSettingsOpen(true)}><HeaderIcon name="settings" /><span className="hidden sm:inline">{translate('header.settings')}</span></button>
        </div>
      </header>

      {/* Main Middle Row: Left Rail + Left Dock + Center Workbench + Right Tool Window + Right Rail */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* Edge 2a: Left Rail (48px) — Every icon owns one distinct real action */}
        <nav className="workbench-rail flex w-[48px] shrink-0 flex-col items-center gap-0.5 border-r border-[var(--app-line)] bg-[var(--app-surface)] py-1.5" aria-label={locale === 'vi' ? 'Thanh điều hướng trái' : 'Left Activity Rail'}>
          <button
            type="button"
            className={`workbench-rail-btn ${leftSidebarOpen ? 'is-active' : ''}`}
            aria-label={locale === 'vi' ? 'Phiên làm việc' : 'Sessions'}
            title={locale === 'vi' ? 'Phiên làm việc (ẩn/hiện)' : 'Toggle Sessions Dock'}
            onClick={toggleLeftSidebar}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 4.5h13A2.5 2.5 0 0 1 21 7v9a2.5 2.5 0 0 1-2.5 2.5H10l-5 3V18.5A2.5 2.5 0 0 1 3 16V7a2.5 2.5 0 0 1 2.5-2.5Z"/><path d="M7.5 9h9M7.5 12.5h6"/></svg>
          </button>
          <button
            type="button"
            className="workbench-rail-btn"
            aria-label={locale === 'vi' ? 'Tìm kiếm' : 'Global Search'}
            title={locale === 'vi' ? 'Tìm kiếm toàn cục (Ctrl+K)' : 'Global Search (Ctrl+K)'}
            onClick={() => setGlobalSearchOpen(true)}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 4 4"/></svg>
          </button>
          <button
            type="button"
            className={`workbench-rail-btn ${stageExpanded ? 'is-active' : ''}`}
            aria-label={locale === 'vi' ? 'Phóng to AI WebView' : 'Expand AI WebView'}
            title={stageExpanded ? (locale === 'vi' ? 'Thu gọn AI WebView' : 'Restore Split View') : (locale === 'vi' ? 'Phóng to AI WebView' : 'Expand AI WebView')}
            onClick={() => {
              setChatExpanded(false);
              setStageExpanded((current) => !current);
            }}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/></svg>
          </button>
          <button
            type="button"
            className={`workbench-rail-btn ${bottomTool === 'trace' ? 'is-active' : ''}`}
            aria-label="Process Trace"
            title={locale === 'vi' ? 'Process Trace (bật/tắt)' : 'Toggle Process Trace'}
            onClick={() => toggleBottomTool('trace')}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h4l3-7 4 14 3-7h2"/></svg>
          </button>
          <button
            type="button"
            className={`workbench-rail-btn ${bottomTool === 'diagnostics' ? 'is-active' : ''}`}
            aria-label={locale === 'vi' ? 'Chẩn đoán' : 'Diagnostics'}
            title={locale === 'vi' ? 'Chẩn đoán hệ thống (bật/tắt)' : 'Toggle Diagnostics'}
            onClick={() => toggleBottomTool('diagnostics')}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="14" rx="2"/><path d="M7 9h10M7 13h6"/></svg>
          </button>
          <span className="flex-1" />
          <button
            type="button"
            className={`workbench-rail-btn ${replayDrawerOpen ? 'is-active' : ''}`}
            aria-label={locale === 'vi' ? 'Phát lại' : 'Replay'}
            title={locale === 'vi' ? 'Phát lại workflow' : 'Toggle Replay Drawer'}
            onClick={() => setReplayDrawerOpen((open) => !open)}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11a8 8 0 1 1 2.3 5.7"/><path d="M4 11V6M4 11h5"/></svg>
          </button>
          <button
            type="button"
            className="workbench-rail-btn"
            aria-label={locale === 'vi' ? 'Xuất hội thoại' : 'Export Markdown'}
            title={locale === 'vi' ? 'Xuất Markdown' : 'Export Markdown'}
            disabled={messages.length === 0 || sharing}
            onClick={() => void exportConversation()}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3m-4 4 4-4 4 4M4 14v6h16v-6"/></svg>
          </button>
          <button
            type="button"
            className="workbench-rail-btn"
            aria-label={translate('header.settings')}
            title={translate('header.settings')}
            onClick={() => setSettingsOpen(true)}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-1.8 1.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6v.2H12.8V20a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1L8 17l.1-.1a1.7 1.7 0 0 0 .3-1.9A1.7 1.7 0 0 0 6.8 14h-.2V11.8h.2a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9L8 8.8 9.8 7l.1.1a1.7 1.7 0 0 0 1.9.3 1.7 1.7 0 0 0 1-1.6v-.2h2.2v.2a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1L19.8 9l-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.6 1h.2V14h-.2a1.7 1.7 0 0 0-1.6 1Z"/></svg>
          </button>
        </nav>

        {/* Edge 2b: Left Dock (Session Manager) */}
        <ConversationSidebar
          collapsed={!leftSidebarOpen}
          width={leftSidebarWidth}
          sessions={sessions}
          activeSessionId={activeSessionId}
          disabled={isProcessing}
          locale={locale}
          labels={{
            toggle: translate('conversation.toggle'),
            newConversation: translate('conversation.new'),
            history: translate('conversation.history'),
            empty: translate('conversation.empty'),
            deleteConversation: translate('conversation.delete'),
            confirmDeleteConversation: translate('conversation.deleteConfirm'),
            renameConversation: translate('conversation.rename'),
            saveName: translate('conversation.saveName'),
            cancelRename: translate('conversation.cancelRename'),
            defaultTitle: translate('conversation.defaultTitle'),
          }}
          onToggle={toggleLeftSidebar}
          onNewConversation={startNewConversation}
          onSelectSession={selectConversationSession}
          onDeleteSession={deleteConversationSession}
          onRenameSession={renameConversationSession}
          onSwitchSession={() => setSessionSwitcherOpen(true)}
        />
        {leftSidebarOpen ? (
          <Resizer
            label={locale === 'vi' ? 'Điều chỉnh độ rộng sidebar hội thoại' : 'Resize conversation sidebar'}
            axis="x"
            onDrag={dragLeftSidebar}
            value={leftSidebarWidth}
            min={MIN_LEFT_SIDEBAR_WIDTH}
            max={MAX_LEFT_SIDEBAR_WIDTH}
            className="workbench-left-sidebar-resizer"
          />
        ) : null}

        {/* Center Workbench Column + Bottom Tool Window */}
        <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
          <section
            id="workflow-control-shelf"
            aria-label={translate('preset.catalog.aria')}
            className="workbench-workflow-shelf shrink-0 border-b border-[var(--app-line)] bg-[var(--app-page)] px-2 pt-1.5 pb-1"
          >
            <PresetCatalog
              mode={mode}
              selectedPresetId={presetId}
              onSelectPreset={selectPreset}
              locale={locale}
              states={states}
              modeRoles={appSettings.modeRoles}
              activeProviders={activeProviders}
              selectedProviders={targets}
              disabled={isProcessing}
              layout="compact"
              onTargetsChange={handleTargetsChange}
              onOpenInspector={() => openRightTool('inspector')}
              onOpenProviders={() => openRightTool('providers')}
            />
          </section>

          {checkpoint ? (
            <details className="shrink-0 border-b border-amber-500/40 bg-amber-950/30" open>
              <summary className="cursor-pointer px-3 py-1.5 text-xs font-medium text-amber-200 hover:bg-amber-950/50">
                {translate('checkpoint.confirmEachStep')}
              </summary>
              <div className="border-t border-amber-500/30 px-3 pb-3">
                <CheckpointCard
                  checkpoint={checkpoint}
                  draft={checkpointDraft}
                  onDraftChange={setCheckpointDraft}
                  onNativeEdit={(provider) => {
                    void forceProviderNativeCenter(provider);
                  }}
                  locale={locale}
                />
              </div>
            </details>
          ) : null}

          {stepTimeout && !stepTimeout.timedOut ? (
            <div className="shrink-0 border-b border-[var(--app-line)] px-3 py-2">
              <StepTimeoutDialog event={stepTimeout} onClose={() => setStepTimeout(undefined)} locale={locale} />
            </div>
          ) : null}

          {/* Center 50/50 Split Workspace */}
          <div
            ref={gridRef}
            className={`workbench-center-grid grid min-h-0 flex-1 overflow-hidden px-2 pb-2 pt-1 gap-0 ${panelsSwapped ? 'is-swapped' : ''}`}
            style={{
              gridTemplateColumns: splitGridTemplateColumns,
              gridTemplateRows: 'minmax(0, 1fr)',
            }}
            onDragOver={(event) => {
              if (Array.from(event.dataTransfer.types).includes('application/x-multi-ai-panel')) event.preventDefault();
            }}
            onDrop={(event) => {
              const draggedPanel = event.dataTransfer.getData('application/x-multi-ai-panel');
              const dropTarget = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-workspace-panel]')?.dataset.workspacePanel : undefined;
              if ((draggedPanel === 'focus' || draggedPanel === 'chat') && (dropTarget === 'focus' || dropTarget === 'chat')) {
                event.preventDefault();
                setPanelsSwapped(draggedPanel !== dropTarget);
              }
            }}
          >
            {/* Center-Left Slot: AI WebView / AI Focus (or true viewport fullscreen when expanded) */}
            <div
              className={
                chatExpanded
                  ? 'hidden'
                  : stageExpanded
                  ? 'workbench-focus-fullscreen fixed inset-0 z-[60] flex min-h-0 flex-col bg-[var(--app-page)]'
                  : 'flex min-h-0 min-w-0 flex-col'
              }
              style={
                stageExpanded || chatExpanded
                  ? undefined
                  : {
                      gridColumn: panelsSwapped ? 3 : 1,
                      gridRow: 1,
                    }
              }
            >
              <FocusPane
                providers={activeProviders}
                centeredProvider={centeredProvider}
                scrollFocusedProvider={scrollFocusedProvider}
                states={states}
                presentation={presentation}
                centerSurface={centerSurface}
                centerText={centerText}
                centerTextFinal={centerTextFinal}
                userHidden={userHidden}
                presentationHidden={presentationHidden}
                setPaneRef={setPaneRef}
                setCenterStageRef={setCenterStageRef}
                changeProviderPresentation={changeProviderPresentationManually}
                onManualFocusControl={markManualFocusControl}
                onEnlargeCenter={enlargeCenter}
                onCollapseCenter={collapseCenter}
                onOpenLogin={openProviderLogin}
                syncBounds={syncBounds}
                onFocusScroll={handleFocusPaneScroll}
                reportProvider={reportProvider}
                reportBusy={reportBusy}
                onChipClick={(provider) => {
                  const container = transcriptRef.current;
                  if (container) scrollTranscriptToProviderMessage(container, provider);
                }}
                allProviders={PROVIDERS}
                enabledProviders={appSettings.enabledProviders}
                onOpenSettings={() => setSettingsOpen(true)}
                onSwapPanels={() => setPanelsSwapped((current) => !current)}
                onOpenProviders={() => {
                  setStageExpanded(false);
                  openRightTool('providers');
                }}
                stageExpanded={stageExpanded}
                onToggleStageExpanded={() => {
                  setChatExpanded(false);
                  setStageExpanded((current) => !current);
                }}
                stageHeight={stageExpanded ? null : focusStageHeight}
                onResizeStageCorner={resizeFocusStageCorner}
                onResetStageSize={resetFocusStageSize}
              />
            </div>

            {!stageExpanded && !chatExpanded ? (
              <div className="workbench-resizer-slot flex min-h-0 min-w-0 items-stretch justify-center" style={{ gridColumn: 2, gridRow: 1 }}>
                <Resizer
                  label={translate('layout.resizeFocusPane')}
                  axis="x"
                  onDrag={dragWorkspacePane}
                  value={Math.round(centerSplitRatio * 100)}
                  min={14}
                  max={82}
                />
              </div>
            ) : null}

            {/* Center-Right Slot: AI Chat & Composer */}
            {!stageExpanded ? (
              <section
                data-workspace-panel="chat"
                className={`workbench-pane ai-sister-conversation-workspace flex min-h-0 min-w-0 flex-col overflow-hidden ${chatExpanded ? 'workbench-chat-fullscreen fixed inset-0 z-[60] h-screen bg-[var(--app-page)]' : 'h-full'}`}
                style={chatExpanded ? undefined : {
                  gridColumn: panelsSwapped ? 1 : 3,
                  gridRow: 1,
                }}
              >
                <div className="workbench-pane-header flex shrink-0 items-center justify-between gap-2 px-3 py-1.5">
                  <div draggable={!chatExpanded} className="flex min-w-0 cursor-grab items-center gap-2" onDragStart={(event) => { event.dataTransfer.effectAllowed = 'move'; event.dataTransfer.setData('application/x-multi-ai-panel', 'chat'); }}>
                    <h2 className="truncate text-[13px] font-semibold tracking-tight text-[var(--app-ink)]">{locale === 'vi' ? 'Hội thoại' : 'AI Chat'}</h2>
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--app-muted)]/60" aria-hidden="true" />
                    <span className="truncate text-xs text-[var(--app-muted)]">{presetId === 'brainstorm' ? translate(presetForId(presetId).displayNameKey) : translate(MODE_NAME_KEYS[mode])}</span>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <span className={`hidden max-w-[11rem] items-center gap-1.5 truncate text-xs font-medium sm:inline-flex ${isProcessing ? 'text-[var(--app-accent)]' : 'text-[var(--app-success)]'}`}>
                      <span className="truncate">{workflowStatus || translate(isProcessing ? 'processTrace.active' : 'processTrace.settled')}</span>
                      {isProcessing ? (
                        <span className="h-3.5 w-3.5 shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden="true" />
                      ) : (
                        <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="6.25" /><path d="m5.5 8.1 1.7 1.7 3.3-3.5" /></svg>
                      )}
                    </span>
                    <div className="workbench-chat-zoom-controls" role="group" aria-label={locale === 'vi' ? 'Phóng to hoặc thu nhỏ hội thoại' : 'Zoom chat content'}>
                      <button
                        type="button"
                        onClick={() => setChatZoom((current) => adjustChatZoom(current, -1))}
                        disabled={chatZoom <= CHAT_ZOOM_MIN}
                        aria-label={locale === 'vi' ? 'Thu nhỏ nội dung hội thoại' : 'Zoom chat out'}
                        title={locale === 'vi' ? 'Thu nhỏ nội dung hội thoại' : 'Zoom chat out'}
                      >
                        −
                      </button>
                      <button
                        type="button"
                        className="workbench-chat-zoom-reset"
                        onClick={() => setChatZoom(1)}
                        aria-label={locale === 'vi' ? 'Đặt cỡ hội thoại về 100%' : 'Reset chat zoom to 100%'}
                        title={locale === 'vi' ? 'Đặt cỡ hội thoại về 100%' : 'Reset chat zoom to 100%'}
                      >
                        {Math.round(chatZoom * 100)}%
                      </button>
                      <button
                        type="button"
                        onClick={() => setChatZoom((current) => adjustChatZoom(current, 1))}
                        disabled={chatZoom >= CHAT_ZOOM_MAX}
                        aria-label={locale === 'vi' ? 'Phóng to nội dung hội thoại' : 'Zoom chat in'}
                        title={locale === 'vi' ? 'Phóng to nội dung hội thoại' : 'Zoom chat in'}
                      >
                        +
                      </button>
                    </div>
                    <label className="sr-only" htmlFor="conversation-author-filter">{translate('conversation.filter')}</label>
                    <select id="conversation-author-filter" value={chatFilter} onChange={(event) => setChatFilter(event.currentTarget.value as 'all' | 'user' | AIProvider)} className="h-7 max-w-32 rounded-full border border-[var(--app-line)] bg-[var(--app-surface)] dark:bg-[var(--app-soft)] px-3 text-xs font-medium text-[var(--app-ink)] outline-none transition-colors hover:border-[var(--app-line-strong)] focus:border-[var(--app-accent)]">
                      <option value="all">{translate('conversation.filterAll')}</option>
                      <option value="user">{translate('conversation.filterUser')}</option>
                      {PROVIDERS.map((provider) => <option key={provider} value={provider}>{AI_PROVIDERS[provider].name}</option>)}
                    </select>
                    <button
                      type="button"
                      className="workbench-btn !h-8 !w-8 !shrink-0 !rounded-lg !p-0"
                      aria-label={chatExpanded ? (locale === 'vi' ? 'Thu nhỏ Hội thoại' : 'Restore AI Chat') : (locale === 'vi' ? 'Toàn màn hình Hội thoại' : 'Expand AI Chat')}
                      aria-expanded={chatExpanded}
                      title={chatExpanded ? (locale === 'vi' ? 'Thu nhỏ Hội thoại' : 'Restore AI Chat') : (locale === 'vi' ? 'Toàn màn hình Hội thoại' : 'Expand AI Chat')}
                      onClick={() => {
                        setStageExpanded(false);
                        setChatExpanded((current) => !current);
                      }}
                    >
                      <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        {chatExpanded
                          ? <path d="M5.5 2.5v3h-3M10.5 2.5v3h3M5.5 13.5v-3h-3M10.5 13.5v-3h3" />
                          : <path d="M2.5 5.5v-3h3M13.5 5.5v-3h-3M2.5 10.5v3h3M13.5 10.5v3h-3" />}
                      </svg>
                    </button>
                  </div>
                </div>

                {replayDrawerOpen ? (
                  <div id="replay-history-panel" className="shrink-0 border-b border-[var(--app-line)] bg-[var(--app-page)] px-3 py-2.5">
                    <ReplayPanel
                      ref={replayPanelRef}
                      locale={locale}
                      responseLanguagePolicy={createResponseLanguagePolicy(appSettings.responseLanguage, locale)}
                      activeProviders={activeProviders}
                      onReplayWillRun={prepareReplayTrace}
                      onReplaySettled={settleReplayTrace}
                      onSnapshotComplete={persistReplaySnapshot}
                      onOpenLogin={openProviderLogin}
                      onOpenSettings={() => setSettingsOpen(true)}
                    />
                  </div>
                ) : null}

                {sessionCheckpointNotice ? (
                  <div className="shrink-0 px-3 pt-2">
                    <SessionCheckpointNotice
                      notice={sessionCheckpointNotice}
                      replaying={sessionCheckpointReplayBusy}
                      onDismiss={dismissStartupSessionCheckpoint}
                      onReplay={sessionCheckpointNotice.replaySnapshot ? replayStartupSessionCheckpoint : undefined}
                      locale={locale}
                    />
                  </div>
                ) : null}

                {shareNotice ? (
                  <div
                    role={shareNotice.kind === 'error' ? 'alert' : 'status'}
                    className={`mx-3 mt-2 shrink-0 rounded border px-3 py-1.5 text-xs ${
                      shareNotice.kind === 'error'
                        ? 'border-red-500/50 bg-red-950/40 text-red-200'
                        : 'border-emerald-500/50 bg-emerald-950/40 text-emerald-200'
                    }`}
                  >
                    {shareNotice.text}
                  </div>
                ) : null}

                {adapterNotice ? (
                  <div role={adapterNotice.kind.endsWith('failed') ? 'alert' : 'status'} className={`mx-3 mt-2 shrink-0 rounded border px-3 py-1.5 text-xs ${adapterNoticeClass(adapterNotice.kind)}`}>
                    {adapterNoticeText(adapterNotice)}
                  </div>
                ) : null}

                <div className="relative min-h-0 flex-1">
                  <div
                    ref={transcriptRef}
                    id="messages"
                    className="ai-sister-conversation-transcript h-full min-h-0 overflow-y-auto px-2.5 py-2"
                    onScroll={(event) => {
                      const atEnd = isTranscriptNearEnd(event.currentTarget);
                      transcriptStickToEndRef.current = atEnd;
                      setTranscriptAtEnd(atEnd);
                      handleTranscriptScroll();
                    }}
                  >
                    <div style={{ zoom: chatZoom }}>
                      <ChatArea messages={messages} locale={locale} states={states} filter={chatFilter} />
                    </div>
                  </div>
                  {!transcriptAtEnd && messages.length > 0 ? (
                    <button
                      type="button"
                      className="workbench-btn absolute bottom-4 right-5 z-10 !h-9 !w-9 !rounded-full !p-0 shadow-md"
                      aria-label={locale === 'vi' ? 'Cuộn đến tin nhắn mới nhất' : 'Scroll to latest message'}
                      title={locale === 'vi' ? 'Cuộn đến tin nhắn mới nhất' : 'Scroll to latest message'}
                      onClick={() => {
                        const container = transcriptRef.current;
                        if (!container) return;
                        transcriptStickToEndRef.current = true;
                        setTranscriptAtEnd(true);
                        scrollTranscriptToEnd(container, 'smooth');
                      }}
                    >
                      <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 2.5v10M4.5 9 8 12.5 11.5 9" /></svg>
                    </button>
                  ) : null}
                </div>

                <div className="ai-sister-conversation-composer shrink-0 border-t border-[var(--app-line)] bg-[var(--app-surface)] px-2.5 py-1">
                  <InputBar
                    onSend={send}
                    onCancel={cancelWorkflow}
                    disabled={noSendableProviders}
                    sendBlocked={modeSendBlocked}
                    blockedMessage={modeBlockedMessage}
                    isProcessing={isProcessing}
                    preparingSession={isProcessing && workflowStatus === translate('input.preparingSession')}
                    locale={locale}
                  />
                </div>
              </section>
            ) : null}
          </div>

          {/* Edge 4a: Bottom Tool Window (closed by default) */}
          {bottomTool ? (
            <BottomToolWindow
              activeTool={bottomTool}
              height={bottomHeight}
              onSelectTool={(tool) => setWorkspaceLayout((current) => ({ ...current, bottomTool: tool }))}
              onResizeHeight={resizeBottomToolWindow}
              onClose={() => setWorkspaceLayout((current) => ({ ...current, bottomTool: null }))}
              locale={locale}
              processTrace={processTrace}
              onTraceDetailOpenChange={setProcessTraceDetailOpen}
              onOpenSettingsDiagnostics={() => setSettingsOpen(true)}
            />
          ) : null}
        </div>

        {/* Edge 3a: Right Tool Window (closed by default, Dock or Unpin overlay) */}
        {rightTool ? (
          <RightToolWindow
            activeTool={rightTool}
            pinned={rightPinned}
            onSelectTool={openRightTool}
            onTogglePinned={toggleRightPinned}
            onClose={() => setWorkspaceLayout((current) => ({ ...current, rightTool: null }))}
            locale={locale}
            settings={appSettings}
            settingsLoaded={settingsLoaded}
            isProcessing={isProcessing}
            states={states}
            activeProviders={activeProviders}
            centeredProvider={centeredProvider}
            targets={targets}
            mode={mode}
            presetId={presetId}
            onTargetsChange={handleTargetsChange}
            onEnabledChange={updateEnabledProvider}
            onStandbyChange={updateStandbyProvider}
            onModeRolesChange={(nextRoles) => persistSettingsPatch({ modeRoles: nextRoles })}
            runSeatAssignments={temporaryWorkflowSeats[presetId] ?? {}}
            onRunSeatAssignmentsChange={(next) =>
              setTemporaryWorkflowSeats((current) => ({ ...current, [presetId]: next ?? {} }))
            }
            onActivateProvider={(provider) => changeProviderPresentationManually(provider, 'center')}
            onOpenLogin={openProviderLogin}
          />
        ) : null}

        {/* Edge 3b: Right Rail (48px) */}
        <nav className="workbench-rail flex w-[48px] shrink-0 flex-col items-center gap-0.5 border-l border-[var(--app-line)] bg-[var(--app-surface)] py-1.5" aria-label={locale === 'vi' ? 'Thanh công cụ phải' : 'Right Workbench Rail'}>
          <button
            type="button"
            className={`workbench-rail-btn ${rightTool === 'providers' ? 'is-active' : ''}`}
            aria-label="AI Providers"
            title={locale === 'vi' ? 'AI Providers & Targets' : 'AI Providers & Targets'}
            onClick={() => toggleRightTool('providers')}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16 20v-1.5a4.5 4.5 0 0 0-4.5-4.5h-3A4.5 4.5 0 0 0 4 18.5V20"/><circle cx="10" cy="7.5" r="3.5"/><path d="M17 14.2a4.5 4.5 0 0 1 3 4.3V20M16 4.2a3.5 3.5 0 0 1 0 6.7"/></svg>
          </button>
          <button
            type="button"
            className={`workbench-rail-btn ${rightTool === 'inspector' ? 'is-active' : ''}`}
            aria-label={locale === 'vi' ? 'Workflow & Vai trò' : 'Workflow & Roles'}
            title={locale === 'vi' ? 'Workflow & Vai trò' : 'Workflow & Roles'}
            onClick={() => toggleRightTool('inspector')}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/><circle cx="9" cy="6" r="2" fill="var(--app-surface)"/><circle cx="15" cy="12" r="2" fill="var(--app-surface)"/><circle cx="11" cy="18" r="2" fill="var(--app-surface)"/></svg>
          </button>
        </nav>
      </div>

      {/* Edge 4b: Bottom Status Bar (32px) */}
      <footer className="workbench-status-bar relative flex h-[32px] shrink-0 items-center justify-between gap-3 border-t border-[var(--app-line)] bg-[var(--app-surface)] px-3 text-[11px] text-[var(--app-muted)]" aria-label={locale === 'vi' ? 'Thanh trạng thái Workbench' : 'Workbench Status Bar'}>
        <div className="flex min-w-0 flex-1 items-center gap-3 overflow-x-auto">
          <button
            type="button"
            onClick={() => openRightTool('providers')}
            className="inline-flex shrink-0 items-center gap-1.5 tabular-nums hover:text-[var(--app-ink)]"
          >
            <span className={`h-1.5 w-1.5 rounded-full ${readyProviderCount > 0 ? 'bg-emerald-400' : 'bg-amber-400/80'}`} aria-hidden="true" />
            <span>{readyProviderCount > 0 ? (locale === 'vi' ? 'Sẵn sàng' : 'Ready') : (locale === 'vi' ? 'Chưa sẵn sàng' : 'Idle')}</span>
            <span className="opacity-80">{readyProviderCount}/{activeProviders.length} AI</span>
          </button>
          <span aria-hidden="true" className="opacity-45">›</span>
          <span className="shrink-0 whitespace-nowrap font-medium text-[var(--app-ink)]/90">
            {presetId === 'brainstorm' ? translate(presetForId(presetId).displayNameKey) : translate(MODE_NAME_KEYS[mode])}
          </span>
          <span aria-hidden="true" className="opacity-45">›</span>
          <button
            type="button"
            onClick={() => toggleBottomTool('trace')}
            className={`shrink-0 whitespace-nowrap hover:text-[var(--app-ink)] ${bottomTool === 'trace' ? 'font-medium text-[var(--app-accent)]' : ''}`}
          >
            Process Trace{processTrace ? ` (${processTrace.steps.length})` : ''}
          </button>
          <span aria-hidden="true" className="opacity-45">›</span>
          <button
            type="button"
            onClick={() => toggleBottomTool('diagnostics')}
            className={`shrink-0 whitespace-nowrap hover:text-[var(--app-ink)] ${bottomTool === 'diagnostics' ? 'font-medium text-[var(--app-accent)]' : ''}`}
          >
            {locale === 'vi' ? 'Chẩn đoán' : 'Diagnostics'}
          </button>
          {import.meta.env.DEV ? (
            <button
              type="button"
              onClick={() => toggleBottomTool('echo')}
              className={`shrink-0 whitespace-nowrap hover:text-[var(--app-ink)] ${bottomTool === 'echo' ? 'font-medium text-[var(--app-accent)]' : ''}`}
            >
              Dev Echo
            </button>
          ) : null}
        </div>
        <span
          className="workbench-version-chip"
          title={locale === 'vi' ? 'Phiên bản thử nghiệm beta' : 'Beta release version'}
          aria-label={`${locale === 'vi' ? 'Phiên bản thử nghiệm beta' : 'Beta release version'}${runtimeAppVersion ? ` v${runtimeAppVersion}` : ''}`}
        >
          <span className="workbench-version-beta">BETA</span>
          <span>{runtimeAppVersion ? `v${runtimeAppVersion}` : 'v…'}</span>
        </span>
        <span
          className="max-w-[35%] shrink truncate pl-2 text-[11px] tabular-nums"
          title={activeSessionDisplayTitle}
        >
          {activeSessionDisplayTitle}
        </span>
        {!import.meta.env.DEV && import.meta.env.MODE !== 'dev' && !appSettings.portable ? (
          <button
            type="button"
            className={`workbench-update-button ${availableUpdateVersion ? 'has-update' : ''}`}
            aria-label={availableUpdateVersion
              ? translate('settings.newVersionAvailable').replace('{version}', availableUpdateVersion)
              : translate('settings.checkForUpdates')}
            title={availableUpdateVersion
              ? translate('settings.newVersionAvailable').replace('{version}', availableUpdateVersion)
              : translate('settings.checkForUpdates')}
            onClick={appUpdater.openDialog}
            disabled={!runtimeAppVersion || !settingsLoaded || appUpdater.status === 'checking'}
          >
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 10.5V2.8m-3 3 3-3 3 3M3 9.5v3h10v-3" /></svg>
            <span>{locale === 'vi' ? 'Cập nhật' : 'Update'}</span>
            {availableUpdateVersion ? <span className="workbench-update-dot" aria-hidden="true" /> : null}
          </button>
        ) : null}
      </footer>

      {preflight ? (
        <PreflightDialog
          model={buildPreflightDialogModel(preflight.mode, preflight.result, states, locale)}
          hidden={preflightLoginPending}
          activeProviders={activeProviders}
          onOpenLogin={openPreflightLogin}
          onOpenSettings={() => {
            setPreflight(undefined);
            setSettingsOpen(true);
          }}
          onClose={() => setPreflight(undefined)}
          onSwitchMode={() => {
            setMode('free');
            setPresetId('free');
            setPreflight(undefined);
          }}
          locale={locale}
        />
      ) : null}
      {stepTimeout?.timedOut ? <StepTimeoutDialog event={stepTimeout} onClose={() => setStepTimeout(undefined)} locale={locale} /> : null}
      <SettingsModal
        open={settingsOpen}
        settings={appSettings}
        settingsLoaded={settingsLoaded}
        openProviders={openProviders}
        focusPaneWidth={focusPaneWidth}
        presentation={presentation}
        providerStates={states}
        activeModeRoleSettings={presetId === 'brainstorm' ? 'roundtable' : mode === 'free' ? undefined : mode}
        onResetWorkspaceLayout={resetWorkspaceLayout}
        onClose={() => setSettingsOpen(false)}
        onSaved={applySavedSettings}
      />
      <UpdatePrompt
        open={appUpdater.dialogOpen}
        status={appUpdater.status}
        version={appUpdater.update?.version}
        currentVersion={runtimeAppVersion}
        notes={appUpdater.update?.body}
        progress={appUpdater.progress}
        onUpdateNow={() => void appUpdater.install()}
        onCheckAgain={appUpdater.openDialog}
        onLater={appUpdater.dismiss}
      />
      {reportPreview ? (
        <ReportPreviewDialog
          preview={reportPreview}
          busy={reportBusy}
          onOpenIssue={openReportIssue}
          onCancel={() => setReportPreview(null)}
          locale={locale}
        />
      ) : null}
      <GlobalSearchDialog
        open={globalSearchOpen}
        sessions={sessions}
        disabled={isProcessing}
        defaultSessionTitle={translate('conversation.defaultTitle')}
        onClose={() => setGlobalSearchOpen(false)}
        onSelect={selectGlobalSearchResult}
      />
      {sessionSwitcherOpen ? (
        <ModalDialog
          titleId="session-switcher-title"
          descriptionId="session-switcher-description"
          onEscape={() => setSessionSwitcherOpen(false)}
          onBackdrop={() => setSessionSwitcherOpen(false)}
          panelClassName="ai-sister-search-dialog max-h-[88vh] w-full max-w-lg overflow-hidden rounded-lg border border-zinc-300 bg-white shadow-2xl dark:border-zinc-700 dark:bg-zinc-950"
        >
          <div className="border-b border-zinc-200 px-5 py-4 dark:border-zinc-800">
            <h2 id="session-switcher-title" className="font-semibold">{locale === 'vi' ? 'Chuyển phiên' : 'Switch session'}</h2>
            <p id="session-switcher-description" className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              {locale === 'vi' ? 'Chọn một phiên làm việc đã lưu' : 'Choose a saved conversation session'}
            </p>
          </div>
          <ol className="max-h-[65vh] divide-y divide-zinc-200 overflow-auto px-3 dark:divide-zinc-800">
            {sessions.map((session) => (
              <li key={session.id}>
                <button type="button" className="w-full px-3 py-3 text-left hover:bg-zinc-50 dark:hover:bg-zinc-900" aria-current={session.id === activeSessionId ? 'page' : undefined} disabled={isProcessing} onClick={() => { selectConversationSession(session); setSessionSwitcherOpen(false); }}>
                  <span className="flex items-center justify-between gap-3 text-sm font-medium"><span className="min-w-0 truncate">{session.title === DEFAULT_CONVERSATION_SESSION_TITLE ? translate('conversation.defaultTitle') : session.title}</span><span className="shrink-0 text-xs text-zinc-500">{session.id === activeSessionId ? (locale === 'vi' ? 'Đang mở' : 'Open') : ''}</span></span>
                  <span className="mt-1 block text-xs text-zinc-500">{new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }).format(session.updatedAt)}</span>
                </button>
              </li>
            ))}
          </ol>
          <div className="flex justify-end border-t border-zinc-200 px-4 py-3 dark:border-zinc-800"><button type="button" className="workbench-btn" onClick={() => setSessionSwitcherOpen(false)}>{translate('settings.close')}</button></div>
        </ModalDialog>
      ) : null}
    </main>
  );
}

function adapterNoticeClass(kind: string): string {
  if (kind === 'updated' || kind === 'downgraded') return 'border-emerald-300 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-200';
  if (kind === 'report-failed') return 'border-red-300 dark:border-red-900 bg-red-50 dark:bg-red-950 text-red-800 dark:text-red-200';
  if (kind.endsWith('-failed')) return 'border-amber-300 dark:border-amber-900 bg-amber-50 dark:bg-amber-950 text-amber-800 dark:text-amber-200';
  return 'border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 text-zinc-800 dark:text-zinc-200';
}

function adapterNoticeText(notice: AdapterNotice): string {
  const provider = notice.provider in AI_PROVIDERS ? AI_PROVIDERS[notice.provider as AIProvider].name : notice.provider;
  if (notice.kind === 'updated' || notice.kind === 'downgraded') {
    const version = notice.version != null ? ` to v${notice.version}` : '';
    return `${provider} adapter ${notice.kind}${version}.`;
  }
  return `${provider}: ${notice.message || notice.kind}`;
}

export const ChatMessage = memo(function ChatMessage({
  message,
  locale,
  thinking,
}: {
  message: Bubble;
  locale: Locale;
  thinking: boolean;
}) {
  const p = message.provider;
  const isProvider = typeof p === 'string' && p in AI_PROVIDERS;
  const isUser = message.role === 'user';
  const statusLabel =
    message.role === 'ai' && !message.final ? translateKey(thinking ? 'chat.thinking' : 'chat.streaming', locale) : '';
  const providerAccent = isProvider ? AI_PROVIDERS[p as AIProvider].color : undefined;

  return (
    <article
      id={`conversation-message-${message.id}`}
      className={`ai-sister-message workbench-chat-msg ${isUser ? 'workbench-chat-msg-user px-2.5 py-1.5' : 'workbench-chat-msg-ai px-2.5 py-1.5'}`}
      data-provider={isProvider ? p : undefined}
      style={providerAccent ? ({ '--msg-provider-accent': providerAccent } as React.CSSProperties) : undefined}
    >
      <div className="mb-1 flex flex-wrap items-center gap-1.5">
        {isProvider ? <ProviderIcon provider={p as AIProvider} active={thinking} size="sm" /> : null}
        <span className="text-xs font-semibold text-[var(--app-ink)]">
          {bubbleAuthorLabel(message)}
        </span>
        {message.modeRole ? (
          <span className="rounded-md bg-[var(--app-soft)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--app-muted)]">
            {message.modeRole}
          </span>
        ) : null}
        {statusLabel ? (
          <span className="text-[11px] italic text-[var(--app-accent)]">{statusLabel}</span>
        ) : null}
      </div>
      {thinking ? (
        <div className="whitespace-pre-wrap text-[13.5px] italic text-[var(--app-muted)]">{translateKey('chat.thinking', locale)}</div>
      ) : (
        <div className="text-[12.5px] leading-[1.5] text-[var(--app-ink)]">
          <MarkdownText text={message.content} />
        </div>
      )}
      {message.truncated ? <div className="mt-2 text-xs text-[var(--app-warning)]">{translateKey('chat.truncated', locale)}</div> : null}
    </article>
  );
});

export const ChatArea = memo(function ChatArea({
  messages,
  locale,
  states,
  filter = 'all',
}: {
  messages: Bubble[];
  locale: Locale;
  states: Record<AIProvider, ProviderState>;
  filter?: 'all' | 'user' | AIProvider;
}) {
  const illustrationId = useId().replace(/:/g, '');
  if (messages.length === 0) {
    const isVi = locale === 'vi';
    return (
      <div className="grid h-full min-h-48 place-items-center p-6 text-center" role="status">
        <div className="max-w-sm space-y-3">
          <div className="mx-auto flex h-24 w-36 items-center justify-center" aria-hidden="true">
            <svg viewBox="0 0 144 96" className="h-full w-full" fill="none">
              <defs>
                <radialGradient id={`${illustrationId}-glow`} cx="50%" cy="52%" r="50%">
                  <stop offset="0" stopColor="var(--app-accent)" stopOpacity="0.2" />
                  <stop offset="1" stopColor="var(--app-accent)" stopOpacity="0" />
                </radialGradient>
                <linearGradient id={`${illustrationId}-back-bubble`} x1="31" y1="20" x2="89" y2="76" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#a9d9c7" />
                  <stop offset="1" stopColor="var(--app-accent)" />
                </linearGradient>
                <linearGradient id={`${illustrationId}-front-bubble`} x1="63" y1="37" x2="113" y2="82" gradientUnits="userSpaceOnUse">
                  <stop stopColor="var(--app-surface)" />
                  <stop offset="1" stopColor="#f0f8f4" />
                </linearGradient>
              </defs>
              <ellipse cx="72" cy="54" rx="60" ry="31" fill={`url(#${illustrationId}-glow)`} />
              <ellipse cx="73" cy="76" rx="39" ry="8" fill="var(--app-accent)" opacity="0.08" />
              <path d="M22 48l3-7 3 7 7 3-7 3-3 7-3-7-7-3 7-3Z" fill="#d9efe5" opacity="0.75" />
              <path d="M122 54l2.5-5.5 2.5 5.5 5.5 2.5-5.5 2.5-2.5 5.5-2.5-5.5-5.5-2.5 5.5-2.5Z" fill="#d9efe5" opacity="0.65" />
              <path d="M111 19l2-5 2 5 5 2-5 2-2 5-2-5-5-2 5-2Z" fill="#f5b938" />
              <path d="M35 23h46a9 9 0 0 1 9 9v24a9 9 0 0 1-9 9H52L39 75V65h-4a9 9 0 0 1-9-9V32a9 9 0 0 1 9-9Z" fill="var(--app-accent)" opacity="0.12" />
              <path d="M35 20h46a9 9 0 0 1 9 9v24a9 9 0 0 1-9 9H52l-13 10v-10h-4a9 9 0 0 1-9-9V29a9 9 0 0 1 9-9Z" fill={`url(#${illustrationId}-back-bubble)`} />
              <path d="M41 34h32M41 42h24" stroke="#ffffff" strokeWidth="3.2" strokeLinecap="round" opacity="0.55" />
              <path d="M67 39h41a9 9 0 0 1 9 9v21a9 9 0 0 1-9 9h-4v9l-12-9H67a9 9 0 0 1-9-9V48a9 9 0 0 1 9-9Z" fill="#477b6b" opacity="0.1" />
              <path d="M67 36h41a9 9 0 0 1 9 9v21a9 9 0 0 1-9 9h-4v9l-12-9H67a9 9 0 0 1-9-9V45a9 9 0 0 1 9-9Z" fill={`url(#${illustrationId}-front-bubble)`} stroke="var(--app-line-strong)" strokeWidth="1.5" />
              <path d="M72 51h29M72 58h24M72 65h16" stroke="var(--app-accent)" strokeWidth="2.8" strokeLinecap="round" opacity="0.58" />
            </svg>
          </div>
          <div className="text-[15px] font-semibold tracking-tight text-[var(--app-ink)]">
            {isVi ? 'Chào bạn! Bắt đầu cuộc trò chuyện với các AI.' : translateKey('chat.noMessages', locale)}
          </div>
          <p className="text-xs leading-relaxed text-[var(--app-muted)]">
            {translateKey('chat.emptyDescription', locale)}
          </p>
        </div>
      </div>
    );
  }
  const visibleMessages = messages.filter((message) =>
    filter === 'all' ? true : filter === 'user' ? message.role === 'user' : message.provider === filter,
  );
  if (visibleMessages.length === 0) {
    return <p className="p-6 text-center text-sm text-[var(--app-muted)]" role="status">{translateKey('conversation.filterNoResults', locale)}</p>;
  }
  return (
    <div className="space-y-3">
      {visibleMessages.map((message) => {
        const p = message.provider;
        const isProvider = typeof p === 'string' && p in AI_PROVIDERS;
        const thinking = isProvider && !message.final && states[p as AIProvider]?.thinking === true;

        return (
          <ChatMessage
            key={message.id}
            message={message}
            locale={locale}
            thinking={thinking}
          />
        );
      })}
    </div>
  );
});

function modeFromReplayPlan(plan: ReplayPlan): ChatMode | undefined {
  const candidate = plan.graph?.mode ?? plan.graph?.id;
  return typeof candidate === 'string' && candidate in CHAT_MODES ? (candidate as ChatMode) : undefined;
}

function conversationPresetId(presetId: WorkflowPresetId, mode: ChatMode): WorkflowPresetId | undefined {
  return presetId === 'brainstorm' && mode === 'free' ? presetId : undefined;
}
