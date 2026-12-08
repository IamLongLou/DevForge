import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { I18nProvider } from '../i18n/context';
import { MacInstallHelp } from '../ui/MacInstallHelp';

function renderHelp(language: 'en' | 'vi') {
  return renderToStaticMarkup(
    <I18nProvider language={language}>
      <MacInstallHelp />
    </I18nProvider>,
  );
}

describe('macOS installation help', () => {
  it('explains installation, first-launch security, and supported Macs in English', () => {
    const markup = renderHelp('en');

    expect(markup).toContain('macOS installation and first-launch help');
    expect(markup).toContain('Apple Silicon Macs (M1 or later), not Intel Macs');
    expect(markup).toContain('System Settings → Privacy &amp; Security → Open Anyway');
    expect(markup).toContain('Do not bypass that warning');
  });

  it('explains installation, first-launch security, and supported Macs in Vietnamese', () => {
    const markup = renderHelp('vi');

    expect(markup).toContain('Hướng dẫn cài đặt và mở lần đầu trên macOS');
    expect(markup).toContain('không hỗ trợ Mac Intel');
    expect(markup).toContain('Quyền riêng tư &amp; Bảo mật → Vẫn mở');
    expect(markup).toContain('Không bỏ qua cảnh báo đó');
  });
});