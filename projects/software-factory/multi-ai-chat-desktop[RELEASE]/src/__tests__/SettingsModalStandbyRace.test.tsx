import { Children, isValidElement, useRef, useState, type ReactElement, type ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AI_PROVIDERS, ALL_AI_PROVIDERS } from '../../shared/constants';
import type { AIProvider, ProviderState } from '../../shared/types';
import { host } from '../host';
import { t } from '../i18n/t';
import { SettingsModal } from '../ui/SettingsModal';
import { defaultSettings, type AppSettings } from '../ui/settingsModel';
import { createSettingsPersistence } from '../ui/settingsPersistence';

vi.mock('react', async (importOriginal) => {
  const react = await importOriginal<typeof import('react')>();
  return { ...react, useEffect: vi.fn(), useState: vi.fn(react.useState), useRef: vi.fn(react.useRef) };
});
vi.mock('../i18n/context', () => ({
  useI18n: () => ({ t: (key: Parameters<typeof t>[0]) => t(key, 'en'), setLanguage: vi.fn(), locale: 'en' }),
}));

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

interface ControlProps {
  children?: ReactNode;
  type?: string;
  value?: string;
  checked?: boolean;
  'aria-label'?: string;
  onChange?: (event: { target: { value: string; checked?: boolean } }) => void;
  onClick?: () => void;
}

function control(node: ReactNode, matches: (element: ReactElement<ControlProps>) => boolean): ReactElement<ControlProps> | undefined {
  if (!isValidElement<ControlProps>(node)) return undefined;
  if (matches(node)) return node;
  for (const child of Children.toArray(node.props.children)) {
    const found = control(child, matches);
    if (found) return found;
  }
}

function allControls(node: ReactNode, matches: (element: ReactElement<ControlProps>) => boolean): ReactElement<ControlProps>[] {
  if (!isValidElement<ControlProps>(node)) return [];
  const found = matches(node) ? [node] : [];
  return [...found, ...Children.toArray(node.props.children).flatMap((child) => allControls(child, matches))];
}

function textContent(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (!isValidElement<ControlProps>(node)) return '';
  return Children.toArray(node.props.children).map(textContent).join('');
}

function harness(initial: AppSettings) {
  const states: unknown[] = [initial];
  const refs: { current: unknown }[] = [];
  const persistence = createSettingsPersistence(host.settings);
  persistence.replaceCurrent(initial);
  refs[1] = { current: persistence };
  const onSaved = vi.fn();
  const onResetWorkspaceLayout = vi.fn();
  const onClose = vi.fn();
  const render = () => {
    let stateIndex = 0;
    let refIndex = 0;
    vi.mocked(useState).mockImplementation((initialValue?: unknown) => {
      const index = stateIndex++;
      if (!(index in states)) states[index] = typeof initialValue === 'function' ? initialValue() : initialValue;
      return [states[index], (next: unknown) => {
        states[index] = typeof next === 'function' ? next(states[index]) : next;
      }] as [unknown, (next: unknown) => void];
    });
    vi.mocked(useRef).mockImplementation((initialValue) => refs[refIndex++] ?? (refs[refIndex - 1] = { current: initialValue }));
    return SettingsModal({
      open: true,
      openProviders: initial.openProviders,
      focusPaneWidth: initial.focusPaneWidth,
      presentation: initial.presentation,
      providerStates: {} as Record<AIProvider, ProviderState>,
      sessions: [],
      onRestoreSessions: () => undefined,
      onResetWorkspaceLayout,
      onClose,
      onSaved,
    });
  };
  return { render, onSaved, onClose, onResetWorkspaceLayout };
}

describe('SettingsModal standby save ordering', () => {
  it('exposes a workspace layout reset action', () => {
    const ui = harness(defaultSettings());
    const resetButton = control(ui.render(), (element) =>
      element.type === 'button' && element.props.children === t('settings.resetWorkspaceLayout', 'en'),
    );

    resetButton?.props.onClick?.();

    expect(ui.onResetWorkspaceLayout).toHaveBeenCalledTimes(1);
  });

  it('keeps provider selection outside the settings modal', () => {
    const ui = harness(defaultSettings());
    const providerCheckboxes = allControls(ui.render(), (element) =>
      element.type === 'input' && element.props.type === 'checkbox' &&
      ALL_AI_PROVIDERS.some((provider) => element.props['aria-label']?.startsWith(AI_PROVIDERS[provider].name)),
    );
    expect(providerCheckboxes).toHaveLength(0);
  });

  it('shows the requested credits in the settings footer', () => {
    const ui = harness(defaultSettings());
    const content = textContent(ui.render());

    expect(content).toContain(t('settings.builtByLongLou', 'en'));
    expect(content).toContain('KeMongMo@Junwduwa');
  });

  it('coalesces Save clicks and keeps the modal open while a settings save is in flight', async () => {
    vi.stubGlobal('window', { setTimeout: vi.fn(), clearTimeout: vi.fn() });
    const ui = harness(defaultSettings());
    let finishSave!: () => void;
    const write = vi.spyOn(host.settings, 'set').mockReturnValue(new Promise<void>((resolve) => { finishSave = resolve; }));
    control(ui.render(), (element) => element.type === 'select' && element.props.value === 'auto')!
      .props.onChange!({ target: { value: 'en' } });
    const tree = ui.render();
    const save = control(tree, (element) => element.type === 'button' && element.props.children === t('settings.save', 'en'))!
      .props.onClick!;
    save();
    save();
    await control(tree, (element) => element.type === 'button' && element.props.children === t('settings.close', 'en'))!
      .props.onClick!();
    expect(ui.onClose).not.toHaveBeenCalled();
    expect(write).toHaveBeenCalledTimes(1);
    finishSave();
    await vi.waitFor(() => expect(ui.onSaved).toHaveBeenCalledTimes(1));
    expect(write).toHaveBeenCalledTimes(1);
    await control(ui.render(), (element) => element.type === 'button' && element.props.children === t('settings.close', 'en'))!
      .props.onClick!();
    expect(ui.onClose).toHaveBeenCalledTimes(1);
  });

  it('keeps queued response-language updates when the parent renders', async () => {
    vi.stubGlobal('window', { setTimeout: vi.fn(), clearTimeout: vi.fn() });
    let finishSwap!: () => void;
    const swap = new Promise<void>((resolve) => { finishSwap = resolve; });
    const write = vi.spyOn(host.settings, 'set').mockResolvedValue(undefined).mockReturnValueOnce(swap);
    const ui = harness(defaultSettings());

    control(ui.render(), (element) => element.type === 'select' && element.props.value === 'auto')!
      .props.onChange!({ target: { value: 'en' } });
    const tree = ui.render();
    control(tree, (element) => element.type === 'button' && element.props.children === t('settings.save', 'en'))!
      .props.onClick!();
    control(tree, (element) => element.type === 'select' && element.props.value === 'vi')!
      .props.onChange!({ target: { value: 'en' } });

    await vi.waitFor(() => expect(write).toHaveBeenCalledTimes(1));
    finishSwap();
    await vi.waitFor(() => expect(ui.onSaved).toHaveBeenCalledTimes(2));
    const persisted = write.mock.calls.map(([settings]) => settings as AppSettings);
    expect(persisted.map((settings) => settings.standbyProvider)).toEqual(['claude', 'claude']);
    expect(persisted.map((settings) => settings.presentation.meta)).toEqual(['side', 'side']);
    expect(persisted.map((settings) => settings.responseLanguage)).toEqual(['en', 'en']);
    expect(persisted[1].language).toBe('en');
  });

  it('does not finish closing if Save starts while the font-size flush is pending', async () => {
    vi.stubGlobal('window', { setTimeout: vi.fn(), clearTimeout: vi.fn() });
    let finishFont!: () => void;
    let finishSwap!: () => void;
    const font = new Promise<void>((resolve) => { finishFont = resolve; });
    const swap = new Promise<void>((resolve) => { finishSwap = resolve; });
    const write = vi.spyOn(host.settings, 'set').mockReturnValueOnce(font).mockReturnValueOnce(swap);
    const ui = harness(defaultSettings());
    control(ui.render(), (element) => element.type === 'select' && element.props.value === 'auto')!
      .props.onChange!({ target: { value: 'en' } });
    control(ui.render(), (element) => element.type === 'input' && element.props.value === '16')!
      .props.onChange!({ target: { value: '18' } });
    const tree = ui.render();
    const close = control(tree, (element) => element.type === 'button' && element.props.children === t('settings.close', 'en'))!
      .props.onClick!();
    control(tree, (element) => element.type === 'button' && element.props.children === t('settings.save', 'en'))!
      .props.onClick!();
    await vi.waitFor(() => expect(write).toHaveBeenCalledTimes(1));
    finishFont();
    await close;
    expect(ui.onClose).not.toHaveBeenCalled();
    finishSwap();
    await vi.waitFor(() => expect(ui.onSaved).toHaveBeenCalledTimes(2));
  });
});
