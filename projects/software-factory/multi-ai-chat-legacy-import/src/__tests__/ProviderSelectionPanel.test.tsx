import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { AI_PROVIDERS, ALL_AI_PROVIDERS } from '../../shared/constants';
import { ProviderSelectionPanel } from '../ui/ProviderSelectionPanel';
import { defaultSettings } from '../ui/settingsModel';

vi.mock('../i18n/context', () => ({
  useI18n: () => ({
    t: (key: string) => ({
      'settings.providers': 'AI providers',
      'settings.providersDescription': 'Choose services and standby.',
      'settings.providersSelect': 'Standby provider',
      'settings.providersDefault': 'Default standby',
      'settings.providerActive': 'Active',
      'settings.providerStandby': 'Standby',
      'settings.saveFailed': 'Could not save settings.',
      'input.workflowRunning': 'Workflow is running.',
    })[key] ?? key,
  }),
}));

describe('ProviderSelectionPanel', () => {
  it('exposes provider checkboxes and standby selection from the toolbar panel', () => {
    const settings = defaultSettings();
    const html = renderToStaticMarkup(
      <ProviderSelectionPanel
        settings={settings}
        disabled={false}
        workflowRunning={false}
        onEnabledChange={vi.fn(async () => undefined)}
        onStandbyChange={vi.fn(async () => undefined)}
      />,
    );

    expect(html).toContain('<details');
    expect(html).toContain('AI providers');
    expect(html).toContain('Standby provider');
    expect(html.match(/type="checkbox"/g)).toHaveLength(ALL_AI_PROVIDERS.length);
    expect(html.match(/checked=""/g)).toHaveLength(settings.enabledProviders.length);
    expect(html).toContain(`aria-label="${AI_PROVIDERS.deepseek.name} AI providers"`);
  });
});