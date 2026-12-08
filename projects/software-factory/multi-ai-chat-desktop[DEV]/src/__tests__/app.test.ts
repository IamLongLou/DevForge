import { describe, expect, it, vi } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { AI_PROVIDERS } from '../../shared/constants';
import type { AIProvider, ProviderState } from '../../shared/types';

vi.mock('@tauri-apps/api/app', () => ({
  getVersion: vi.fn(),
}));

vi.mock('@tauri-apps/api/core', () => ({
  invoke: vi.fn(),
}));

vi.mock('@tauri-apps/api/event', () => ({
  listen: vi.fn(),
}));

import { bubbleAuthorLabel } from '../bubbleAuthorLabel';
import App, { ChatArea, ChatMessage, presentationHiddenProvidersForCenterSurface, presentationHost } from '../App';
import { host } from '../host';
import { I18nProvider } from '../i18n/context';
import { applyCenterHiddenCommands } from '../ui/presentationCommands';
import { defaultPresentation, setProviderPresentation } from '../ui/presentation';

function state(provider: AIProvider, thinking = false): ProviderState {
  return {
    provider,
    webview: 'loaded',
    dom: 'ready',
    login: 'logged_in',
    thinking,
    lastStatusAt: 1,
  };
}

function states(overrides: Partial<Record<AIProvider, ProviderState>> = {}): Record<AIProvider, ProviderState> {
  return Object.fromEntries(
    (Object.keys(AI_PROVIDERS) as AIProvider[]).map((provider) => [provider, overrides[provider] ?? state(provider)]),
  ) as Record<AIProvider, ProviderState>;
}

describe('App bubble author labels', () => {
  it('is total for users, catalog providers, system, unknown, and missing providers', () => {
    expect(bubbleAuthorLabel({ role: 'user' })).toBe('You');

    for (const provider of Object.keys(AI_PROVIDERS) as AIProvider[]) {
      expect(bubbleAuthorLabel({ role: 'ai', provider })).toBe(AI_PROVIDERS[provider].name);
    }

    expect(() => bubbleAuthorLabel({ role: 'ai', provider: 'system' })).not.toThrow();
    expect(() => bubbleAuthorLabel({ role: 'ai', provider: 'unknown-provider' })).not.toThrow();
    expect(() => bubbleAuthorLabel({ role: 'ai' })).not.toThrow();
    expect(bubbleAuthorLabel({ role: 'ai', provider: 'system' })).toBe('System');
    expect(bubbleAuthorLabel({ role: 'ai', provider: 'unknown-provider' })).toBe('System');
    expect(bubbleAuthorLabel({ role: 'ai' })).toBe('System');
    expect(bubbleAuthorLabel({ role: 'ai', provider: 'chatgpt', authorLabel: ' Reviewer ' })).toBe('Reviewer');
  });
});

describe('App workflow controls', () => {
  it('does not expose the legacy ask-before-each-step toggle', () => {
    const html = renderToStaticMarkup(createElement(I18nProvider, { language: 'en', children: createElement(App) }));

    expect(html).not.toContain('Ask me before each step');
    expect(html).not.toContain('每步先問我再送出');
  });

  it('places workflow controls above the active workspace', () => {
    const html = renderToStaticMarkup(createElement(I18nProvider, { language: 'en', children: createElement(App) }));

    expect(html).toContain('id="workflow-control-shelf"');
    expect(html.indexOf('id="workflow-control-shelf"')).toBeLessThan(html.indexOf('workbench-center-grid'));
  });

  it('shows the reference branding and conversation sidebar heading', () => {
    const html = renderToStaticMarkup(createElement(I18nProvider, { language: 'vi', children: createElement(App) }));

    expect(html).toContain('MultiAIChat');
    expect(html).toContain('LongHaiVuong Corporation™');
    expect(html).toContain('<h2 class="min-w-0 truncate text-[15px] font-semibold tracking-tight text-[var(--app-ink)]">Cuộc trò chuyện</h2>');
    expect(html.match(/w-\[48px\]/g)).toHaveLength(2);
    expect(html).not.toContain('w-[68px]');
    expect(html).toContain('h-[52px]');
    expect(html).toContain('h-[32px]');
    expect(html).toContain('role="group" aria-label="Phóng to hoặc thu nhỏ hội thoại"');
    expect(html).toContain('100%');
  });

  it('uses the supplied app mark without rendering the removed commemorative theme', () => {
    const html = renderToStaticMarkup(createElement(I18nProvider, { language: 'en', children: createElement(App) }));

    expect(html).toContain('data-app-brand="true"');
    expect(html).not.toContain('AI-Sister Commemorative Edition');
    expect(html).toContain('app-shell');
  });

  it('provides an accessible fullscreen control for the AI Chat panel', () => {
    const html = renderToStaticMarkup(createElement(I18nProvider, { language: 'en', children: createElement(App) }));

    expect(html).toContain('aria-label="Expand AI Chat"');
    expect(html).toContain('id="messages"');
  });

  it('shows the beta marquee and app version without updater controls in dev', () => {
    const html = renderToStaticMarkup(createElement(I18nProvider, { language: 'vi', children: createElement(App) }));
    const statusBar = html.match(/<footer[^>]*workbench-status-bar[\s\S]*?<\/footer>/)?.[0];

    expect(html).toContain('aria-label="Bản thử nghiệm"');
    expect(html).toContain('workbench-experiment-track');
    expect(html).toContain('workbench-search-trigger flex h-9');
    expect(html).toContain('max-w-md');
    expect(html).toContain('text-[10px] font-medium tabular-nums');
    expect(statusBar).not.toContain('workbench-update-button');
    expect(statusBar).toContain('BETA');
    expect(statusBar).toContain('Phiên bản thử nghiệm beta');
  });
});

describe('ChatArea thinking indicator', () => {
  it('renders the empty chat illustration with layered chat bubbles and soft gradients', () => {
    const html = renderToStaticMarkup(
      createElement(ChatArea, {
        locale: 'en',
        states: states(),
        messages: [],
      }),
    );

    expect(html).toContain('<radialGradient');
    expect(html).toContain('<linearGradient');
    expect(html).toContain('M35 20h46');
    expect(html).toContain('M67 36h41');
  });

  it('hides streamed partial content while a non-final provider bubble is thinking', () => {
    const html = renderToStaticMarkup(
      createElement(ChatArea, {
        locale: 'en',
        states: states({ chatgpt: state('chatgpt', true) }),
        messages: [{ id: 'ai-chatgpt-1', role: 'ai', provider: 'chatgpt', content: 'provider reasoning scrape', final: false }],
      }),
    );

    expect(html).toContain('Thinking…');
    expect(html).toContain('data-provider="chatgpt"');
    expect(html).toContain('data-active="true"');
    expect(html).not.toContain('provider reasoning scrape');
    expect(html).not.toContain('streaming');
  });

  it('renders content for non-thinking and finalized bubbles', () => {
    const html = renderToStaticMarkup(
      createElement(ChatArea, {
        locale: 'en',
        states: states({ chatgpt: state('chatgpt', true), claude: state('claude', false) }),
        messages: [
          { id: 'ai-chatgpt-1', role: 'ai', provider: 'chatgpt', content: 'final answer', final: true },
          { id: 'ai-claude-1', role: 'ai', provider: 'claude', content: 'streaming answer', final: false },
          { id: 'ai-system-1', role: 'ai', provider: 'system', content: 'system content', final: false },
        ],
      }),
    );

    expect(html).toContain('final answer');
    expect(html).toContain('streaming answer');
    expect(html).toContain('system content');
    expect(html).toContain('streaming');
    expect(html).not.toContain('Thinking…');
  });
});

describe('text center presentation hidden set', () => {
  it('hides native provider WebViews instead of parking and showing them', async () => {
    const hide = vi.spyOn(host.provider, 'hide').mockResolvedValue(undefined);
    const park = vi.spyOn(host.provider, 'park').mockResolvedValue(undefined);
    const snapshot = states();
    const presentation = setProviderPresentation(defaultPresentation(), 'deepseek', 'center');

    await applyCenterHiddenCommands({
      host: { hide: presentationHost.hide, show: presentationHost.show },
      previousHidden: new Set(),
      nextHidden: new Set(['deepseek']),
      snapshot: () => ({
        states: snapshot,
        presentation,
        userHidden: new Set(),
        overlayGuardOpen: false,
      }),
    });

    expect(hide).toHaveBeenCalledWith('deepseek');
    expect(park).not.toHaveBeenCalled();
  });

  it('keeps a provider hidden after demoting it from text center to side', async () => {
    const providers = Object.keys(AI_PROVIDERS) as AIProvider[];
    const snapshot = states();
    const userHidden = new Set<AIProvider>();
    const host = {
      hide: vi.fn().mockResolvedValue(undefined),
      show: vi.fn().mockResolvedValue(undefined),
    };
    const previousPresentation = setProviderPresentation(defaultPresentation(), 'chatgpt', 'center');
    const nextPresentation = setProviderPresentation(previousPresentation, 'claude', 'center');

    const previousHidden = presentationHiddenProvidersForCenterSurface({
      centerSurface: 'text',
      presentation: previousPresentation,
      states: snapshot,
      userHidden,
      providers,
    });
    const nextHidden = presentationHiddenProvidersForCenterSurface({
      centerSurface: 'text',
      presentation: nextPresentation,
      states: snapshot,
      userHidden,
      providers,
    });

    expect(previousHidden.has('chatgpt')).toBe(true);
    expect(nextHidden.has('chatgpt')).toBe(false);
    expect(nextHidden.has('claude')).toBe(true);

    await applyCenterHiddenCommands({
      host,
      previousHidden,
      nextHidden,
      snapshot: () => ({
        states: snapshot,
        presentation: nextPresentation,
        userHidden,
        overlayGuardOpen: false,
      }),
    });

    expect(host.show).not.toHaveBeenCalled();
    expect(host.hide).toHaveBeenCalledWith('claude');
  });
});






describe('ChatArea and ChatMessage memoization', () => {
  it('are wrapped in React.memo', () => {
    // Assert memoization wrapper exists
    expect(ChatArea['$$typeof']).toBe(Symbol.for('react.memo'));
    expect(ChatMessage['$$typeof']).toBe(Symbol.for('react.memo'));
  });
});
