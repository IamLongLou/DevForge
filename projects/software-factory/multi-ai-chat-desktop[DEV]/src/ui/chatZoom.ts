export const CHAT_ZOOM_MIN = 0.8;
export const CHAT_ZOOM_MAX = 1.4;
const CHAT_ZOOM_STEP = 0.1;

export function adjustChatZoom(current: number, direction: -1 | 1): number {
  const next = Math.round((current + direction * CHAT_ZOOM_STEP) * 100) / 100;
  return Math.min(CHAT_ZOOM_MAX, Math.max(CHAT_ZOOM_MIN, next));
}