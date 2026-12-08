import { Children, isValidElement, type ReactElement, type ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { ALL_AI_PROVIDERS } from '../../shared/constants';
import type { AIProvider, ProviderState } from '../../shared/types';
import { RightToolWindow } from '../ui/RightToolWindow';
import { defaultSettings } from '../ui/settingsModel';

vi.mock('react', async (importOriginal) => {
  const react = await importOriginal<typeof import('react')>();
  return {
    ...react,
    useMemo: (factory: () => unknown) => factory(),
    useState: vi.fn((initial: unknown) => [typeof initial === 'function' ? (initial as () => unknown)() : initial, vi.fn()]),
  };
});

interface ControlProps {
  children?: ReactNode;
  'aria-label'?: string;
  disabled?: boolean;
  onClick?: () => void;
}

function allControls(node: ReactNode): ReactElement<ControlProps>[] {
  if (!isValidElement<ControlProps>(node)) return [];
  return [node, ...Children.toArray(node.props.children).flatMap(allControls)];
}

function providerState(provider: AIProvider): ProviderState {
  return { provider, webview: 'loaded', dom: 'ready', login: 'logged_in', thinking: false, lastStatusAt: 1 };
}

describe('RightToolWindow temporary workflow seats', () => {
  it('adds a Consult seat from selected providers without changing the target list', () => {
    const settings = defaultSettings();
    settings.modeRoles.consult = { first: 'meta', second: 'chatgpt', reviewer: 'claude', summary: 'gemini' };
    const onTargetsChange = vi.fn();
    const onRunSeatAssignmentsChange = vi.fn();
    const targetProviders: AIProvider[] = ['meta', 'chatgpt', 'claude', 'gemini', 'deepseek'];
    const states = Object.fromEntries(ALL_AI_PROVIDERS.map((provider) => [provider, providerState(provider)])) as Record<AIProvider, ProviderState>;
    const tree = RightToolWindow({
      activeTool: 'inspector',
      pinned: true,
      onSelectTool: vi.fn(),
      onTogglePinned: vi.fn(),
      onClose: vi.fn(),
      locale: 'vi',
      settings,
      settingsLoaded: true,
      isProcessing: false,
      states,
      activeProviders: targetProviders,
      targets: targetProviders,
      mode: 'consult',
      presetId: 'consult',
      onTargetsChange,
      onEnabledChange: vi.fn(async () => undefined),
      onStandbyChange: vi.fn(async () => undefined),
      onModeRolesChange: vi.fn(async () => undefined),
      onRunSeatAssignmentsChange,
      runSeatAssignments: {},
      onActivateProvider: vi.fn(async () => undefined),
      onOpenLogin: vi.fn(async () => undefined),
    } as never);
    const buttons = allControls(tree).filter((element) => element.type === 'button');
    const addInitialAnswer = buttons.find((element) => element.props['aria-label'] === 'Thêm câu trả lời ban đầu');

    expect(buttons.filter((element) => element.props['aria-label']?.startsWith('Thêm AI')).length).toBeGreaterThanOrEqual(1);
    expect(addInitialAnswer).toBeDefined();
    addInitialAnswer?.props.onClick?.();

    expect(onRunSeatAssignmentsChange).toHaveBeenCalledWith({ initial3: 'deepseek' });
    expect(onTargetsChange).not.toHaveBeenCalled();
  });
});