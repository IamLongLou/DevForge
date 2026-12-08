import { isValidElement, type ReactElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import {
  AI_PROVIDERS,
  DEFAULT_CODING_ROLES,
  DEFAULT_CONSULT_ROLES,
  DEFAULT_DEBATE_ROLES,
  DEFAULT_FREE_TARGET_PROVIDERS,
  DEFAULT_ROUNDTABLE_ROLES,
} from '../../shared/constants';
import type { AIProvider, BridgeMessage, ProviderState } from '../../shared/types';
import { formatI18n, t } from '../i18n/t';
import { PresetCatalog } from '../ui/PresetCatalog';
import { ProcessTrace } from '../ui/ProcessTrace';
import { createProcessTrace, reduceProcessTraceEvent } from '../ui/processTraceModel';
import { defaultRolesForPreset, PRESET_CATALOG } from '../ui/presetCatalogData';

vi.mock('react', async (importOriginal) => {
  const react = await importOriginal<typeof import('react')>();
  return {
    ...react,
    useEffect: vi.fn(),
    useId: vi.fn(() => 'preset-role-help'),
    useRef: vi.fn((current: unknown) => ({ current })),
    useState: vi.fn((initial: unknown) => [initial, vi.fn()]),
  };
});

interface ElementProps {
  children?: ReactNode;
  className?: string;
  id?: string;
  hidden?: boolean;
  onClick?: () => void;
  role?: string;
  title?: string;
  'aria-describedby'?: string;
  'aria-label'?: string;
  open?: boolean;
  'aria-pressed'?: boolean;
}

function propsOf(element: ReactElement): ElementProps {
  return element.props as ElementProps;
}

function textOf(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(textOf).join('');
  if (isValidElement(node)) return textOf(propsOf(node).children);
  return '';
}

function findAllElements(node: ReactNode, predicate: (element: ReactElement) => boolean): ReactElement[] {
  if (Array.isArray(node)) return node.flatMap((child) => findAllElements(child, predicate));
  if (!isValidElement(node)) return [];

  const matches = predicate(node) ? [node] : [];
  return [...matches, ...findAllElements(propsOf(node).children, predicate)];
}

function firstElement(node: ReactNode, predicate: (element: ReactElement) => boolean): ReactElement {
  const match = findAllElements(node, predicate)[0];
  if (!match) throw new Error('Expected element was not found');
  return match;
}

function status(text: string): BridgeMessage {
  return { v: 1, action: 'WORKFLOW_STATUS', payload: text, transport: 'local' };
}

function role(provider: AIProvider, roleName: string, label: string, turn: number): BridgeMessage {
  return { v: 1, action: 'ROLE_ASSIGNMENT', provider, payload: { role: roleName, label, turn }, transport: 'local' };
}

function response(provider: AIProvider, action: 'RESPONSE_CHUNK' | 'RESPONSE_DONE'): BridgeMessage {
  return { v: 1, action, provider, payload: `${provider} response`, transport: 'pull' };
}

function readinessStates(overrides: Partial<Record<AIProvider, Partial<ProviderState>>> = {}): Record<AIProvider, ProviderState> {
  return Object.fromEntries((Object.keys(AI_PROVIDERS) as AIProvider[]).map((provider) => [
    provider,
    {
      provider,
      webview: 'none',
      dom: 'unknown',
      login: 'unknown',
      thinking: false,
      lastStatusAt: 0,
      ...overrides[provider],
    } as ProviderState,
  ])) as Record<AIProvider, ProviderState>;
}

describe('N4 preset catalog', () => {
  it.each(['en', 'vi'] as const)('renders the six built-in cards with %s time meta only', (locale) => {
    const tree = PresetCatalog({
      mode: 'free',
      onSelectPreset: vi.fn(),
      locale,
      layout: 'compact',
      selectedProviders: [...DEFAULT_FREE_TARGET_PROVIDERS],
    });
    const cardButtons = findAllElements(
      tree,
      (element) => element.type === 'button' && PRESET_CATALOG.some((preset) => textOf(element).includes(t(preset.displayNameKey, locale))),
    );

    expect(PRESET_CATALOG).toHaveLength(6);
    expect(cardButtons).toHaveLength(6);
    for (const preset of PRESET_CATALOG) {
      const card = cardButtons.find((button) => textOf(button).includes(t(preset.displayNameKey, locale)));
      expect(card).toBeTruthy();
      if (!preset.metaKey) throw new Error(`Missing meta key for ${preset.id}`);
      const estimatedMinutes = Math.ceil(preset.estMinutes * DEFAULT_FREE_TARGET_PROVIDERS.length / 4);
      const eta = preset.id === 'free'
        ? locale === 'vi' ? '<1p' : '<1m'
        : preset.id === 'brainstorm'
          ? `~${estimatedMinutes}-${estimatedMinutes * 2}${locale === 'vi' ? 'p' : 'm'}`
          : `~${estimatedMinutes}${locale === 'vi' ? 'p' : 'm'}`;
      expect(propsOf(card!).title).toContain(`(${eta})`);
      expect(textOf(card)).not.toContain(t(preset.descriptionKey, locale));
      expect(textOf(card)).not.toContain(t(preset.costLabelKey, locale));
      expect(textOf(card)).not.toContain('RAM');
    }
    expect(PRESET_CATALOG.filter((preset) => preset.graphId !== 'free').map((preset) => preset.requiredProviders)).toEqual(
      Array.from({ length: 4 }, () => [...DEFAULT_FREE_TARGET_PROVIDERS]),
    );
  });

  it('exposes localized descriptions to assistive technology while wrapping card labels', () => {
    const tree = PresetCatalog({ mode: 'free', onSelectPreset: vi.fn(), locale: 'vi' });
    const cards = findAllElements(tree, (element) => element.type === 'button' && propsOf(element)['aria-pressed'] !== undefined);

    expect(t('mode.free.name', 'vi')).toBe('Hỏi nhanh');
    expect(t('mode.consult.name', 'vi')).toBe('Xin Ý kiến');
    expect(t('mode.debate.name', 'vi')).toBe('Tranh Luận');
    expect(t('mode.coding.name', 'vi')).toBe('Viết Code');
    expect(t('mode.roundtable.name', 'vi')).toBe('Bàn tròn');
    expect(t('preset.brainstorm.displayName', 'vi')).toBe('Lên ý tưởng');
    expect(cards).toHaveLength(PRESET_CATALOG.length);

    for (const preset of PRESET_CATALOG) {
      const displayName = t(preset.displayNameKey, 'vi');
      const card = cards.find((button) => textOf(button).includes(displayName));
      const accessibleName = propsOf(card!)['aria-label'] ?? '';
      const descriptionSnippet = t(preset.descriptionKey, 'vi').replace(/\{[^}]+\}/g, '').trim().split(/\s+/).slice(0, 3).join(' ');

      expect(card).toBeTruthy();
      expect(accessibleName).toContain(displayName);
      expect(accessibleName).toContain(descriptionSnippet);
      const wrappedLabel = findAllElements(card, (element) => element.type === 'span' && Boolean(propsOf(element).className?.includes('whitespace-normal')))[0];
      expect(wrappedLabel).toBeTruthy();
      expect(propsOf(wrappedLabel!).className).toContain('break-words');
    }
    expect(renderToStaticMarkup(tree)).toContain('whitespace-normal');
  });

  it('defaults the standalone preset catalog to Vietnamese', () => {
    const tree = PresetCatalog({ mode: 'free', onSelectPreset: vi.fn() });
    const freeCard = firstElement(tree, (element) => element.type === 'button' && textOf(element).includes('Hỏi nhanh'));

    expect(textOf(freeCard)).toContain('Hỏi nhanh');
  });

  it.each([
    ['selected AIs are unavailable', readinessStates({
      chatgpt: { webview: 'loaded', dom: 'ready', login: 'logged_in' },
    })],
    ['enough selected AIs are ready', readinessStates({
      chatgpt: { webview: 'loaded', dom: 'ready', login: 'logged_in' },
      claude: { webview: 'loaded', dom: 'ready', login: 'logged_in' },
    })],
  ] as const)('does not display the readiness checklist when %s', (_scenario, states) => {
    const tree = PresetCatalog({
      mode: 'debate',
      selectedPresetId: 'debate',
      onSelectPreset: vi.fn(),
      locale: 'en',
      layout: 'compact',
      states,
      activeProviders: ['chatgpt', 'claude'],
      selectedProviders: ['chatgpt', 'claude'],
    });

    expect(findAllElements(tree, (element) => propsOf(element).role === 'status')).toHaveLength(0);
  });

  it('selects the clicked mode and exposes default roles for preset selection', () => {
    const onSelectPreset = vi.fn();
    const tree = PresetCatalog({
      mode: 'free',
      onSelectPreset,
      locale: 'en',
    });
    const debateCard = firstElement(tree, (element) => element.type === 'button' && textOf(element).includes(t('preset.debate.displayName', 'en')));

    propsOf(debateCard).onClick?.();

    expect(onSelectPreset).toHaveBeenCalledWith('debate');
    expect(defaultRolesForPreset('debate')).toEqual(DEFAULT_DEBATE_ROLES);
    expect(defaultRolesForPreset('consult')).toEqual(DEFAULT_CONSULT_ROLES);
    expect(defaultRolesForPreset('coding')).toEqual(DEFAULT_CODING_ROLES);
    expect(defaultRolesForPreset('roundtable')).toEqual(DEFAULT_ROUNDTABLE_ROLES);
    expect(defaultRolesForPreset('free')).toBeUndefined();
    expect(defaultRolesForPreset('free', 'brainstorm')).toEqual(DEFAULT_ROUNDTABLE_ROLES);
  });

  it('keeps brainstorm visually distinct while routing it through the free graph', () => {
    const onSelectPreset = vi.fn();
    const tree = PresetCatalog({
      mode: 'free',
      selectedPresetId: 'brainstorm',
      onSelectPreset,
      locale: 'en',
    });
    const brainstormCard = firstElement(
      tree,
      (element) => element.type === 'button' && textOf(element).includes(t('preset.brainstorm.displayName', 'en')),
    );

    expect(propsOf(brainstormCard)['aria-pressed']).toBe(true);
    propsOf(brainstormCard).onClick?.();
    expect(onSelectPreset).toHaveBeenCalledWith('brainstorm');
    expect(PRESET_CATALOG.find((preset) => preset.id === 'brainstorm')).toMatchObject({
      graphId: 'free',
      requiredProviders: [...DEFAULT_FREE_TARGET_PROVIDERS],
    });
  });

  it('renders the catalog as cards only without an advanced raw-controls drawer', () => {
    const tree = PresetCatalog({
      mode: 'free',
      onSelectPreset: vi.fn(),
      locale: 'en',
    });

    expect(findAllElements(tree, (element) => propsOf(element).id === 'advanced-workflow-controls')).toEqual([]);
    expect(findAllElements(tree, (element) => element.type === 'button' && propsOf(element)['aria-pressed'] !== undefined)).toHaveLength(PRESET_CATALOG.length);
    expect(renderToStaticMarkup(tree)).not.toContain('More');
    expect(renderToStaticMarkup(tree)).not.toContain('raw controls');
  });

  it('uses a two-column compact layout inside the workflow sidebar', () => {
    const html = renderToStaticMarkup(
      <PresetCatalog mode="free" onSelectPreset={vi.fn()} locale="en" layout="sidebar" />,
    );

    expect(html).toContain('grid-cols-2');
    expect(html).toContain('min-h-[4.25rem]');
  });

  it.each(['en', 'vi'] as const)('shows the Consult participant minimum in %s', (locale) => {
    const states = Object.fromEntries(
      DEFAULT_FREE_TARGET_PROVIDERS.map((provider) => [
        provider,
        { provider, webview: 'loaded', dom: 'ready', login: 'logged_in', thinking: false, lastStatusAt: 1 } satisfies ProviderState,
      ]),
    ) as Record<AIProvider, ProviderState>;
    const html = renderToStaticMarkup(
      <PresetCatalog
        mode="free"
        selectedPresetId="consult"
        onSelectPreset={vi.fn()}
        locale={locale}
        states={states}
        selectedProviders={['meta']}
      />,
    );

    expect(html).toContain(formatI18n(t('input.modeNotReady', locale), { remaining: 1 }));
  });

  it('shows live readiness before the user selects a workflow', () => {
    const providers: AIProvider[] = ['meta', 'chatgpt', 'gemini', 'grok'];
    const states = Object.fromEntries(
      providers.map((provider, index) => [
        provider,
        {
          provider,
          webview: index < 2 ? 'loaded' : 'none',
          dom: index < 2 ? 'ready' : 'unknown',
          login: index < 2 ? 'logged_in' : 'unknown',
          thinking: false,
          lastStatusAt: 1,
        } satisfies ProviderState,
      ]),
    ) as Record<AIProvider, ProviderState>;

    const html = renderToStaticMarkup(
      <PresetCatalog mode="free" onSelectPreset={vi.fn()} locale="en" states={states} />,
    );

    expect(html).toContain('2 connected');
    expect(new Set(Object.values(DEFAULT_DEBATE_ROLES)).size).toBe(4);
    expect(html).toContain('2/4 ready');
  });
});

describe('N4 process trace', () => {
  it.each(['en', 'vi'] as const)('reduces role assignments, workflow status, and responses into ordered %s step rows', (locale) => {
    let trace = createProcessTrace('debate', [], locale);
    trace = reduceProcessTraceEvent(trace, status('Debate: pro'), locale);
    trace = reduceProcessTraceEvent(trace, role('meta', 'pro', 'Pro', 1), locale);
    trace = reduceProcessTraceEvent(trace, response('meta', 'RESPONSE_DONE'), locale);
    trace = reduceProcessTraceEvent(trace, status('Debate: con'), locale);
    trace = reduceProcessTraceEvent(trace, role('chatgpt', 'con', 'Con', 2), locale);

    expect(trace.currentStatus).toBe('Debate: con');
    expect(trace.steps.map((step) => [step.label, step.status])).toEqual([
      ['Pro · Meta AI', 'done'],
      ['Con · ChatGPT', 'active'],
    ]);

    const html = renderToStaticMarkup(<ProcessTrace trace={trace} locale={locale} />);
    expect(html).toContain(t('processTrace.title', locale));
    expect(html).toContain('Debate: con');
    expect(html).toContain('Pro · Meta AI');
    expect(html).toContain(t('processTrace.done', locale));
    expect(html).toContain(t('processTrace.active', locale));
  });

  it.each(['en', 'vi'] as const)('renders %s free fan-out as an aggregate row plus one response row per selected provider', (locale) => {
    let trace = createProcessTrace('free', ['chatgpt', 'gemini'], locale);

    expect(trace.steps.map((step) => [step.label, step.status])).toEqual([
      [t('processTrace.fanout', locale), 'active'],
      [`ChatGPT ${t('processTrace.response', locale)}`, 'pending'],
      [`Gemini ${t('processTrace.response', locale)}`, 'pending'],
    ]);

    trace = reduceProcessTraceEvent(trace, response('chatgpt', 'RESPONSE_CHUNK'), locale);
    trace = reduceProcessTraceEvent(trace, response('chatgpt', 'RESPONSE_DONE'), locale);
    trace = reduceProcessTraceEvent(trace, response('gemini', 'RESPONSE_DONE'), locale);

    expect(trace.steps.map((step) => [step.label, step.status])).toEqual([
      [t('processTrace.fanout', locale), 'done'],
      [`ChatGPT ${t('processTrace.response', locale)}`, 'done'],
      [`Gemini ${t('processTrace.response', locale)}`, 'done'],
    ]);

    const html = renderToStaticMarkup(<ProcessTrace trace={trace} locale={locale} />);
    expect(html).toContain(t('processTrace.fanout', locale));
    expect(html).toContain(`ChatGPT ${t('processTrace.response', locale)}`);
    expect(html).toContain(`Gemini ${t('processTrace.response', locale)}`);
  });

  it('starts Brainstorm with serial role rows instead of a misleading free fan-out row', () => {
    let trace = createProcessTrace('free', [...DEFAULT_FREE_TARGET_PROVIDERS], 'en', 'brainstorm');

    expect(trace.steps).toEqual([]);
    trace = reduceProcessTraceEvent(trace, role('meta', 'B1', 'Brainstorm round 1', 1), 'en');
    expect(trace.steps.map((step) => [step.label, step.status])).toEqual([['Brainstorm round 1 · Meta AI', 'active']]);
  });
});
