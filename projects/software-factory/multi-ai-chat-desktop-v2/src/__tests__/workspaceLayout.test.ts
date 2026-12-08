import { afterEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_WORKSPACE_LAYOUT, loadWorkspaceLayout, saveWorkspaceLayout } from '../ui/workspaceLayout';

const STORAGE_KEY = 'mac_four_edge_workbench_layout_v3';

describe('workspace layout', () => {
  let storedValue: string | null = null;

  afterEach(() => {
    vi.unstubAllGlobals();
    storedValue = null;
  });

  it('uses the default split ratio when no layout has been saved', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => storedValue,
      setItem: (_key: string, value: string) => {
        storedValue = value;
      },
    });

    expect(loadWorkspaceLayout().centerSplitRatio).toBe(0.3);
    expect(loadWorkspaceLayout().leftSidebarWidth).toBe(220);
  });

  it('migrates a previously saved default layout to the compact split', () => {
    storedValue = JSON.stringify({
      panelsSwapped: false,
      centerSplitRatio: 0.5,
      chatPaneHeight: 590,
      focusStageHeight: null,
      leftSidebarOpen: true,
      leftSidebarWidth: 240,
      rightTool: null,
      rightPinned: true,
      bottomTool: null,
      bottomHeight: 220,
    });
    vi.stubGlobal('localStorage', {
      getItem: () => storedValue,
      setItem: (_key: string, value: string) => {
        storedValue = value;
      },
    });

    expect(loadWorkspaceLayout().centerSplitRatio).toBe(0.3);
    expect(loadWorkspaceLayout().leftSidebarWidth).toBe(220);
  });

  it('clamps a saved split ratio to its supported range', () => {
    storedValue = JSON.stringify({ centerSplitRatio: 0.9 });
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => (key === STORAGE_KEY ? storedValue : null),
      setItem: (_key: string, value: string) => {
        storedValue = value;
      },
    });

    expect(loadWorkspaceLayout().centerSplitRatio).toBe(0.82);

    storedValue = JSON.stringify({ centerSplitRatio: 0.05 });
    expect(loadWorkspaceLayout().centerSplitRatio).toBe(0.14);
  });

  it('persists the resized split ratio', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => storedValue,
      setItem: (_key: string, value: string) => {
        storedValue = value;
      },
    });

    saveWorkspaceLayout({ ...DEFAULT_WORKSPACE_LAYOUT, centerSplitRatio: 0.62 });

    expect(JSON.parse(storedValue ?? '{}').centerSplitRatio).toBe(0.62);
    expect(loadWorkspaceLayout().centerSplitRatio).toBe(0.62);
  });

  it('persists and clamps the resized left sidebar width', () => {
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => (key === STORAGE_KEY ? storedValue : null),
      setItem: (_key: string, value: string) => {
        storedValue = value;
      },
    });

    saveWorkspaceLayout({ ...DEFAULT_WORKSPACE_LAYOUT, leftSidebarWidth: 310 });

    expect(JSON.parse(storedValue ?? '{}').leftSidebarWidth).toBe(310);
    expect(loadWorkspaceLayout().leftSidebarWidth).toBe(310);

    storedValue = JSON.stringify({ leftSidebarWidth: 900 });
    expect(loadWorkspaceLayout().leftSidebarWidth).toBe(480);

    storedValue = JSON.stringify({ leftSidebarWidth: 80 });
    expect(loadWorkspaceLayout().leftSidebarWidth).toBe(140);
  });
});