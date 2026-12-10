const ISSUE_URL = 'https://github.com/TED-H-com/multi-ai-chat-desktop/issues/new';
const MAX_ISSUE_URL_LENGTH = 7500;

export function buildFeedbackIssueUrl(title: string, message: string, appVersion: string): string {
  const cleanTitle = title.trim();
  const cleanMessage = message.trim();
  if (!cleanTitle || !cleanMessage) throw new TypeError('feedback title and message are required');

  const url = new URL(ISSUE_URL);
  url.searchParams.set('title', `[feedback] ${cleanTitle}`);
  url.searchParams.set('body', `${cleanMessage}\n\n---\nApp version: ${appVersion}`);
  const result = url.toString();
  if (result.length > MAX_ISSUE_URL_LENGTH) throw new RangeError('feedback issue draft is too long');
  return result;
}