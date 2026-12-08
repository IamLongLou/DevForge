import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ALL_AI_PROVIDERS } from '../../shared/constants';
import { ProviderIcon } from '../ui/ProviderIcon';

describe('ProviderIcon', () => {
  it('renders a local icon for every provider in the catalog', () => {
    for (const provider of ALL_AI_PROVIDERS) {
      const html = renderToStaticMarkup(<ProviderIcon provider={provider} />);

      expect(html).toContain(`data-provider="${provider}"`);
      expect(html).toContain('<svg');
      expect(html).not.toContain('<img');
    }
  });

  it('marks a provider icon active without changing its accessible decoration status', () => {
    const html = renderToStaticMarkup(<ProviderIcon provider="gemini" active size="lg" />);

    expect(html).toContain('data-active="true"');
    expect(html).toContain('h-8 w-8');
    expect(html).toContain('aria-hidden="true"');
  });
});