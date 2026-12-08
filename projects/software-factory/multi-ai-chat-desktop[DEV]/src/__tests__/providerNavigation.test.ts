import { describe, expect, it } from 'vitest';
import { AI_PROVIDERS } from '../../shared/constants';
import type { AIProvider } from '../../shared/types';
import { getProviderFitCount, getProviderPage, getProviderPageCount, getProvidersForPage, PROVIDERS_PER_PAGE } from '../ui/providerStrip';
import { createProviderPageScrollScript, providerPageScrollSucceeded } from '../ui/providerPageScroll';
import {
  adjustProviderWebviewZoom,
  PROVIDER_WEBVIEW_ZOOM_MAX,
  PROVIDER_WEBVIEW_ZOOM_MIN,
} from '../ui/providerWebviewZoom';

const providers = Object.keys(AI_PROVIDERS) as AIProvider[];

describe('provider strip paging', () => {
  it('limits each page to four providers and calculates the last page', () => {
    expect(PROVIDERS_PER_PAGE).toBe(4);
    expect(getProviderPageCount(0)).toBe(1);
    expect(getProviderPageCount(4)).toBe(1);
    expect(getProviderPageCount(5)).toBe(2);
    expect(getProviderPageCount(9)).toBe(3);
    expect(getProvidersForPage(providers, 0)).toEqual(providers.slice(0, 4));
    expect(getProvidersForPage(providers, 1)).toEqual(providers.slice(4, 8));
    expect(getProvidersForPage(providers, 99)).toEqual(
      getProvidersForPage(providers, getProviderPageCount(providers.length) - 1),
    );
  });

  it('adapts page size to the available provider strip width', () => {
    expect(getProviderPageCount(providers.length, providers.length)).toBe(1);
    expect(getProvidersForPage(providers, 0, providers.length)).toEqual(providers);
    expect(getProviderPage(providers, providers.at(-1), providers.length)).toBe(0);
    expect(getProviderPageCount(providers.length, 3)).toBe(Math.ceil(providers.length / 3));
  });

  it('calculates how many measured provider chips fit without wrapping', () => {
    expect(getProviderFitCount([80, 90, 70], 250, 8)).toBe(2);
    expect(getProviderFitCount([80, 90, 70], 256, 8)).toBe(3);
    expect(getProviderFitCount([80], 0, 8)).toBe(1);
  });

  it('moves to the page containing the focused provider', () => {
    expect(getProviderPage(providers, providers[3])).toBe(0);
    expect(getProviderPage(providers, providers[4])).toBe(1);
    expect(getProviderPage(providers, providers.at(-1))).toBe(Math.floor((providers.length - 1) / PROVIDERS_PER_PAGE));
    expect(getProviderPage(providers, undefined)).toBe(0);
    expect(getProviderPage(providers, 'unknown' as AIProvider)).toBe(0);
  });
});

describe('provider webview zoom', () => {
  it('adjusts zoom by ten-percent steps and respects the limits', () => {
    expect(adjustProviderWebviewZoom(1, -1)).toBe(0.9);
    expect(adjustProviderWebviewZoom(1, 1)).toBe(1.1);
    expect(adjustProviderWebviewZoom(PROVIDER_WEBVIEW_ZOOM_MIN, -1)).toBe(PROVIDER_WEBVIEW_ZOOM_MIN);
    expect(adjustProviderWebviewZoom(PROVIDER_WEBVIEW_ZOOM_MAX, 1)).toBe(PROVIDER_WEBVIEW_ZOOM_MAX);
  });
});

describe('provider page scrolling', () => {
  it('uses the selected provider response selectors and has a main-area fallback', () => {
    const script = createProviderPageScrollScript('grok', 'down');

    expect(script).toContain('assistant-message');
    expect(script).toContain('document.querySelector(\'main, [role="main"]\')');
    expect(script).toContain('document.scrollingElement');
    expect(script).toContain('distance * 1');
  });

  it('uses a negative distance for upward scrolling and recognizes callback results', () => {
    const script = createProviderPageScrollScript('chatgpt', 'up');

    expect(script).toContain('data-message-author-role');
    expect(script).toContain('distance * -1');
    expect(providerPageScrollSucceeded('"scrolled"')).toBe(true);
    expect(providerPageScrollSucceeded('scrolled')).toBe(true);
    expect(providerPageScrollSucceeded('"unavailable"')).toBe(false);
  });
});