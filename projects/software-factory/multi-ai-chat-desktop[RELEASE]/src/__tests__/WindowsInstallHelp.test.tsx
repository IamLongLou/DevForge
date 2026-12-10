import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { I18nProvider } from '../i18n/context';
import { WindowsInstallHelp } from '../ui/WindowsInstallHelp';

function renderHelp(language: 'en' | 'vi') {
  return renderToStaticMarkup(
    <I18nProvider language={language}>
      <WindowsInstallHelp />
    </I18nProvider>,
  );
}

describe('Windows installation help', () => {
  it('explains SmartScreen, antivirus, and WebView2 in English', () => {
    const markup = renderHelp('en');

    expect(markup).toContain('Windows installation and first-launch help');
    expect(markup).toContain('More info, then Run anyway');
    expect(markup).toContain('Do not turn off antivirus protection');
    expect(markup).toContain('Microsoft Edge WebView2');
  });

  it('explains SmartScreen, antivirus, and WebView2 in Vietnamese', () => {
    const markup = renderHelp('vi');

    expect(markup).toContain('Hướng dẫn cài đặt và mở lần đầu trên Windows');
    expect(markup).toContain('Thông tin khác, rồi chọn Vẫn chạy');
    expect(markup).toContain('Không tắt phần mềm bảo vệ');
    expect(markup).toContain('Microsoft Edge WebView2');
  });
});