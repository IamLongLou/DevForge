export type RightToolId = 'providers' | 'inspector';
export type BottomToolId = 'trace' | 'diagnostics' | 'echo';

export interface WorkspaceLayoutState {
  panelsSwapped: boolean;
  centerSplitRatio: number;
  chatPaneHeight: number;
  focusStageHeight: number | null;
  leftSidebarOpen: boolean;
  leftSidebarWidth: number;
  rightTool: RightToolId | null;
  rightPinned: boolean;
  bottomTool: BottomToolId | null;
  bottomHeight: number;
}

const WORKSPACE_LAYOUT_STORAGE_KEY = 'mac_four_edge_workbench_layout_v3';
const MIN_SPLIT_RATIO = 0.14;
const MAX_SPLIT_RATIO = 0.82;
const MIN_STAGE_HEIGHT = 180;
const MAX_STAGE_HEIGHT = 1100;
const DEFAULT_STAGE_HEIGHT = 360;
const MIN_BOTTOM_HEIGHT = 150;
const MAX_BOTTOM_HEIGHT = 420;
const MIN_CHAT_PANE_HEIGHT = 420;
const MAX_CHAT_PANE_HEIGHT = 1200;
export const MIN_LEFT_SIDEBAR_WIDTH = 140;
export const MAX_LEFT_SIDEBAR_WIDTH = 480;

export const DEFAULT_WORKSPACE_LAYOUT: WorkspaceLayoutState = {
  panelsSwapped: false,
  centerSplitRatio: 0.3,
  chatPaneHeight: 590,
  focusStageHeight: null,
  leftSidebarOpen: true,
  leftSidebarWidth: 220,
  rightTool: null,
  rightPinned: true,
  bottomTool: null,
  bottomHeight: 220,
};

function clampSplitRatio(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return DEFAULT_WORKSPACE_LAYOUT.centerSplitRatio;
  }
  return Math.max(MIN_SPLIT_RATIO, Math.min(MAX_SPLIT_RATIO, value));
}

function clampFocusStageHeight(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  if (typeof value !== 'number' || !Number.isFinite(value)) return null;
  return clampFocusStageHeightToAvailable(value);
}

export function clampFocusStageHeightToAvailable(value: number, availableHeight = MAX_STAGE_HEIGHT): number {
  const requestedHeight = Number.isFinite(value) ? Math.round(value) : DEFAULT_STAGE_HEIGHT;
  const requestedMax = Number.isFinite(availableHeight) ? Math.floor(availableHeight) : MAX_STAGE_HEIGHT;
  const maxHeight = Math.max(MIN_STAGE_HEIGHT, Math.min(MAX_STAGE_HEIGHT, requestedMax));
  return Math.max(MIN_STAGE_HEIGHT, Math.min(maxHeight, requestedHeight));
}

function clampBottomHeight(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return DEFAULT_WORKSPACE_LAYOUT.bottomHeight;
  }
  return Math.max(MIN_BOTTOM_HEIGHT, Math.min(MAX_BOTTOM_HEIGHT, Math.round(value)));
}

function clampChatPaneHeight(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return DEFAULT_WORKSPACE_LAYOUT.chatPaneHeight;
  }
  return Math.max(MIN_CHAT_PANE_HEIGHT, Math.min(MAX_CHAT_PANE_HEIGHT, Math.round(value)));
}

export function clampLeftSidebarWidth(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return DEFAULT_WORKSPACE_LAYOUT.leftSidebarWidth;
  }
  return Math.max(MIN_LEFT_SIDEBAR_WIDTH, Math.min(MAX_LEFT_SIDEBAR_WIDTH, Math.round(value)));
}

function validRightTool(value: unknown): RightToolId | null {
  return value === 'providers' || value === 'inspector' ? value : null;
}

function validBottomTool(value: unknown): BottomToolId | null {
  if (value === 'trace' || value === 'diagnostics') return value;
  if (value === 'echo' && import.meta.env.DEV) return value;
  return null;
}

function isLegacyDefaultLayout(layout: Partial<WorkspaceLayoutState>): boolean {
  return (
    layout.panelsSwapped === false &&
    layout.centerSplitRatio === 0.5 &&
    layout.chatPaneHeight === 590 &&
    layout.focusStageHeight === null &&
    layout.leftSidebarOpen === true &&
    layout.leftSidebarWidth === 240 &&
    layout.rightTool === null &&
    layout.rightPinned === true &&
    layout.bottomTool === null &&
    layout.bottomHeight === 220
  );
}

export function loadWorkspaceLayout(): WorkspaceLayoutState {
  try {
    const raw = globalThis.localStorage?.getItem(WORKSPACE_LAYOUT_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_WORKSPACE_LAYOUT };
    const parsed = JSON.parse(raw) as Partial<WorkspaceLayoutState>;
    if (isLegacyDefaultLayout(parsed)) return { ...DEFAULT_WORKSPACE_LAYOUT };
    return {
      panelsSwapped: parsed.panelsSwapped === true,
      centerSplitRatio: clampSplitRatio(parsed.centerSplitRatio),
      chatPaneHeight: clampChatPaneHeight(parsed.chatPaneHeight),
      focusStageHeight: clampFocusStageHeight(parsed.focusStageHeight),
      leftSidebarOpen: parsed.leftSidebarOpen !== false,
      leftSidebarWidth: clampLeftSidebarWidth(parsed.leftSidebarWidth),
      rightTool: validRightTool(parsed.rightTool),
      rightPinned: parsed.rightPinned !== false,
      bottomTool: validBottomTool(parsed.bottomTool),
      bottomHeight: clampBottomHeight(parsed.bottomHeight),
    };
  } catch {
    return { ...DEFAULT_WORKSPACE_LAYOUT };
  }
}

export function saveWorkspaceLayout(layout: WorkspaceLayoutState): void {
  try {
    globalThis.localStorage?.setItem(
      WORKSPACE_LAYOUT_STORAGE_KEY,
      JSON.stringify({
        panelsSwapped: Boolean(layout.panelsSwapped),
        centerSplitRatio: clampSplitRatio(layout.centerSplitRatio),
        chatPaneHeight: clampChatPaneHeight(layout.chatPaneHeight),
        focusStageHeight: clampFocusStageHeight(layout.focusStageHeight),
        leftSidebarOpen: Boolean(layout.leftSidebarOpen),
        leftSidebarWidth: clampLeftSidebarWidth(layout.leftSidebarWidth),
        rightTool: validRightTool(layout.rightTool),
        rightPinned: Boolean(layout.rightPinned),
        bottomTool: validBottomTool(layout.bottomTool),
        bottomHeight: clampBottomHeight(layout.bottomHeight),
      }),
    );
  } catch {
    // Ignore storage restriction errors in web preview.
  }
}
