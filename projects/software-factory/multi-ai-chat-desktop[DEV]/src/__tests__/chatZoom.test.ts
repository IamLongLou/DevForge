import { describe, expect, it } from 'vitest';
import { adjustChatZoom, CHAT_ZOOM_MAX, CHAT_ZOOM_MIN } from '../ui/chatZoom';

describe('chat zoom controls', () => {
  it('changes zoom in ten-percent increments', () => {
    expect(adjustChatZoom(1, -1)).toBe(0.9);
    expect(adjustChatZoom(1, 1)).toBe(1.1);
  });

  it('keeps zoom within the supported range', () => {
    expect(adjustChatZoom(CHAT_ZOOM_MIN, -1)).toBe(CHAT_ZOOM_MIN);
    expect(adjustChatZoom(CHAT_ZOOM_MAX, 1)).toBe(CHAT_ZOOM_MAX);
  });
});