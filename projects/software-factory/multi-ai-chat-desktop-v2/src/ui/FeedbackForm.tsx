import { useEffect, useRef, useState } from 'react';
import { useI18n } from '../i18n/context';
import { host } from '../host';
import { buildFeedbackIssueUrl } from './feedbackIssue';

type FeedbackStatus = 'idle' | 'opening' | 'opened' | 'error' | 'too-long';

export function FeedbackForm({ onCancel }: { onCancel: () => void }) {
  const { t } = useI18n();
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<FeedbackStatus>('idle');
  const inFlight = useRef(false);
  const generation = useRef(0);

  useEffect(() => () => { generation.current += 1; }, []);

  const openIssueDraft = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (inFlight.current) return;
    inFlight.current = true;
    const request = ++generation.current;
    setStatus('opening');
    try {
      const version = await host.app.version();
      const url = buildFeedbackIssueUrl(title, message, version);
      await host.app.openExternal(url);
      if (request === generation.current) setStatus('opened');
    } catch (reason) {
      if (request === generation.current) {
        setStatus(reason instanceof RangeError ? 'too-long' : 'error');
      }
    } finally {
      inFlight.current = false;
    }
  };

  const clearStatus = () => setStatus('idle');
  const opening = status === 'opening';

  return (
    <form
      className="space-y-3 rounded border border-zinc-200 bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-zinc-900"
      onSubmit={(event) => void openIssueDraft(event)}
    >
      <div>
        <h4 className="text-sm font-medium text-zinc-800 dark:text-zinc-200">{t('feedback.title')}</h4>
        <p className="mt-1 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">{t('feedback.description')}</p>
        <p className="mt-1 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">{t('feedback.privacy')}</p>
      </div>
      <label className="block text-xs text-zinc-600 dark:text-zinc-400">
        <span className="mb-1 block font-medium text-zinc-700 dark:text-zinc-300">{t('feedback.issueTitle')}</span>
        <input
          value={title}
          maxLength={160}
          required
          onChange={(event) => { setTitle(event.target.value); clearStatus(); }}
          className="w-full border border-zinc-300 bg-white px-2 py-1.5 text-sm text-zinc-900 outline-none focus:border-sky-500 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:focus:border-sky-600"
        />
      </label>
      <label className="block text-xs text-zinc-600 dark:text-zinc-400">
        <span className="mb-1 block font-medium text-zinc-700 dark:text-zinc-300">{t('feedback.message')}</span>
        <textarea
          value={message}
          rows={5}
          required
          placeholder={t('feedback.messagePlaceholder')}
          onChange={(event) => { setMessage(event.target.value); clearStatus(); }}
          className="w-full resize-y border border-zinc-300 bg-white px-2 py-1.5 text-sm text-zinc-900 outline-none focus:border-sky-500 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:focus:border-sky-600"
        />
      </label>
      {status === 'opened' ? <p className="text-xs text-green-700 dark:text-green-300" role="status">{t('feedback.draftOpened')}</p> : null}
      {status === 'too-long' ? <p className="text-xs text-red-700 dark:text-red-300" role="alert">{t('feedback.tooLong')}</p> : null}
      {status === 'error' ? <p className="text-xs text-red-700 dark:text-red-300" role="alert">{t('feedback.openFailed')}</p> : null}
      <div className="flex flex-wrap justify-end gap-2">
        <button
          type="button"
          className="px-3 py-1.5 text-xs text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 disabled:opacity-50"
          onClick={onCancel}
          disabled={opening}
        >
          {t('feedback.cancel')}
        </button>
        <button
          type="submit"
          className="border border-zinc-300 px-3 py-1.5 text-xs text-zinc-800 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800 disabled:cursor-wait disabled:opacity-50"
          disabled={opening}
        >
          {opening ? t('feedback.opening') : t('feedback.send')}
        </button>
      </div>
    </form>
  );
}