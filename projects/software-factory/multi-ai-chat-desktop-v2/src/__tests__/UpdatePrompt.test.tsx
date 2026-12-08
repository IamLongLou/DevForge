import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '../i18n/context';
import { UpdatePrompt } from '../ui/UpdatePrompt';

function renderPrompt(language: 'en' | 'vi', status: 'available' | 'install-error' = 'available') {
  return renderToStaticMarkup(
    <I18nProvider language={language}>
      <UpdatePrompt
        open
        status={status}
        version="1.9.9-beta.2"
        currentVersion="1.9.9-beta.1"
        notes="Update notes"
        onUpdateNow={vi.fn()}
        onCheckAgain={vi.fn()}
        onLater={vi.fn()}
      />
    </I18nProvider>,
  );
}

describe('UpdatePrompt', () => {
  it('offers install now or later in English and displays release notes', () => {
    const markup = renderPrompt('en');

    expect(markup).toContain('New version 1.9.9-beta.2 available');
    expect(markup).toContain('Update now');
    expect(markup).toContain('Later');
    expect(markup).toContain('Update notes');
  });

  it('offers install now or later in Vietnamese', () => {
    const markup = renderPrompt('vi');

    expect(markup).toContain('Có phiên bản mới 1.9.9-beta.2');
    expect(markup).toContain('Cập nhật ngay');
    expect(markup).toContain('Để sau');
  });

  it('reports an installation failure and offers a retry', () => {
    const markup = renderPrompt('en', 'install-error');

    expect(markup).toContain('The update could not be installed');
    expect(markup).toContain('Try again');
  });
});