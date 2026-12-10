export const PROVIDER_WEBVIEW_ZOOM_MIN = 0.8;
export const PROVIDER_WEBVIEW_ZOOM_MAX = 1.4;
const PROVIDER_WEBVIEW_ZOOM_STEP = 0.1;

export function adjustProviderWebviewZoom(current: number, direction: -1 | 1): number {
  const next = Math.round((current + direction * PROVIDER_WEBVIEW_ZOOM_STEP) * 100) / 100;
  return Math.min(PROVIDER_WEBVIEW_ZOOM_MAX, Math.max(PROVIDER_WEBVIEW_ZOOM_MIN, next));
}