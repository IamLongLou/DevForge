import type { AIProvider } from '../../shared/types';

type AdapterSelectors = {
  provider?: AIProvider;
  responseSelectors?: string[];
};

const adapters = import.meta.glob<AdapterSelectors>('../../adapters/*.json', {
  eager: true,
  import: 'default',
});

const responseSelectorsByProvider = Object.values(adapters).reduce<Partial<Record<AIProvider, string[]>>>(
  (result, adapter) => {
    if (adapter.provider && Array.isArray(adapter.responseSelectors)) {
      result[adapter.provider] = adapter.responseSelectors;
    }
    return result;
  },
  {},
);

export type ProviderPageScrollDirection = 'up' | 'down';

export function createProviderPageScrollScript(
  provider: AIProvider,
  direction: ProviderPageScrollDirection,
): string {
  const responseSelectors = JSON.stringify(responseSelectorsByProvider[provider] ?? []);
  const directionMultiplier = direction === 'down' ? 1 : -1;

  return `(() => {
    const responseSelectors = ${responseSelectors};
    const isScrollableMainArea = (element) => {
      const style = window.getComputedStyle(element);
      const rect = element.getBoundingClientRect();
      return element.scrollHeight > element.clientHeight + 8 &&
        /(auto|scroll|overlay|hidden)/.test(style.overflowY) &&
        rect.width >= window.innerWidth * 0.25 &&
        rect.height >= window.innerHeight * 0.25 &&
        rect.bottom > 0 && rect.top < window.innerHeight;
    };
    const area = (element) => element.clientWidth * element.clientHeight;
    const responseAncestors = new Set();
    for (const selector of responseSelectors) {
      try {
        for (const response of document.querySelectorAll(selector)) {
          let ancestor = response.parentElement;
          while (ancestor && ancestor !== document.body && ancestor !== document.documentElement) {
            if (isScrollableMainArea(ancestor)) responseAncestors.add(ancestor);
            if (ancestor.matches('main, [role="main"]')) break;
            ancestor = ancestor.parentElement;
          }
        }
      } catch {
        // A provider can update its DOM before the bundled adapter selectors do.
      }
    }
    const byLargestArea = (left, right) => area(right) - area(left);
    let target = [...responseAncestors].sort(byLargestArea)[0];
    if (!target) {
      const main = document.querySelector('main, [role="main"]') || document.body;
      const candidates = [main, ...main.querySelectorAll('*')].filter(isScrollableMainArea);
      target = candidates.sort(byLargestArea)[0];
    }
    if (!target) {
      const documentScroller = document.scrollingElement;
      if (documentScroller && documentScroller.scrollHeight > documentScroller.clientHeight + 8) {
        target = documentScroller;
      }
    }
    if (!target) return 'unavailable';
    const distance = Math.max(180, Math.round(target.clientHeight * 0.75));
    target.scrollBy({ top: distance * ${directionMultiplier}, behavior: 'smooth' });
    return 'scrolled';
  })()`;
}

export function providerPageScrollSucceeded(rawResult: string): boolean {
  let result: unknown = rawResult;
  for (let attempt = 0; attempt < 2 && typeof result === 'string'; attempt += 1) {
    try {
      result = JSON.parse(result) as unknown;
    } catch {
      break;
    }
  }
  return result === 'scrolled';
}