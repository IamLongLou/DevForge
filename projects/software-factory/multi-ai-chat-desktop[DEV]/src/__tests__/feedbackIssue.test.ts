import { describe, expect, it } from 'vitest';
import { buildFeedbackIssueUrl } from '../ui/feedbackIssue';

describe('buildFeedbackIssueUrl', () => {
  it('creates a GitHub issue draft with only the entered feedback and app version', () => {
    const url = new URL(buildFeedbackIssueUrl(' Button broken ', '  It failed after clicking.  ', '1.9.9'));

    expect(url.origin).toBe('https://github.com');
    expect(url.pathname).toBe('/TED-H-com/multi-ai-chat-desktop/issues/new');
    expect(url.searchParams.get('title')).toBe('[feedback] Button broken');
    expect(url.searchParams.get('body')).toBe('It failed after clicking.\n\n---\nApp version: 1.9.9');
    expect(url.searchParams.get('body')).not.toContain('diagnostic');
  });

  it('rejects empty fields and drafts exceeding the browser URL limit', () => {
    expect(() => buildFeedbackIssueUrl(' ', 'details', '1.0')).toThrow(TypeError);
    expect(() => buildFeedbackIssueUrl('title', 'x'.repeat(8000), '1.0')).toThrow(RangeError);
  });
});