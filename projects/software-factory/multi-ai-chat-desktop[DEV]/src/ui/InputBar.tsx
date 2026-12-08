import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import {
  attachmentChipName,
  attachmentChipSize,
  beginAttachmentBatch,
  hasReadingAttachment,
  readAttachmentJobs,
  readyAttachmentFiles,
  removeAttachment,
  removeReadingAttachmentIds,
  settleAttachmentReadResults,
  type AttachmentChip,
} from './fileAttachments';
import { filesFromDataTransfer, isOsFileDrag, markFileDragCopy, preventFileDragDefaults } from './fileDrop';
import { formatInsertedFilesPrompt, TEXT_FILE_EXTENSIONS, type FileLike } from './fileInsert';
import { inputBarTextareaHeight } from './inputBarSizing';
import type { Locale } from '../i18n/resolve';
import { t } from '../i18n/t';

export function InputBar({
  onSend,
  onCancel,
  disabled,
  sendBlocked = false,
  blockedMessage,
  isProcessing,
  preparingSession = false,
  locale = 'en',
}: {
  onSend: (text: string) => boolean | void | Promise<boolean | void>;
  onCancel: () => void;
  disabled: boolean;
  sendBlocked?: boolean;
  blockedMessage?: string;
  isProcessing: boolean;
  preparingSession?: boolean;
  locale?: Locale;
}) {
  const [text, setText] = useState('');
  const [attachmentChips, setAttachmentChips] = useState<AttachmentChip[]>([]);
  const [attachmentError, setAttachmentError] = useState<string | undefined>();
  const [dropActive, setDropActive] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const attachmentChipsRef = useRef<AttachmentChip[]>([]);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const batchGeneration = useRef(0);
  const submittingRef = useRef(false);

  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = 'auto';
    textarea.style.height = `${inputBarTextareaHeight(textarea.scrollHeight, !text.trim())}px`;
  }, [text]);

  const commitAttachmentChips = (chips: AttachmentChip[]) => {
    attachmentChipsRef.current = chips;
    setAttachmentChips(chips);
  };

  const canAddFilesFromRef = () => !disabled && !isProcessing && !submittingRef.current && !hasReadingAttachment(attachmentChipsRef.current);

  const addAttachmentFiles = async (files: readonly FileLike[]) => {
    if (files.length === 0) return;
    if (!canAddFilesFromRef()) return;

    const generation = (batchGeneration.current += 1);
    setAttachmentError(undefined);

    const begun = beginAttachmentBatch(attachmentChipsRef.current, files, undefined, locale);
    commitAttachmentChips(begun.chips);
    if (begun.error) setAttachmentError(begun.error.message);
    if (begun.jobs.length === 0) return;

    const results = await readAttachmentJobs(begun.jobs, locale);
    if (generation !== batchGeneration.current) {
      commitAttachmentChips(removeReadingAttachmentIds(attachmentChipsRef.current, begun.jobs.map((job) => job.id)));
      return;
    }

    const settled = settleAttachmentReadResults(attachmentChipsRef.current, results, locale);
    commitAttachmentChips(settled.chips);
    if (settled.error) setAttachmentError(settled.error.message);
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.currentTarget.files ?? []);
    event.currentTarget.value = '';
    await addAttachmentFiles(files);
  };

  const clearAttachments = () => {
    batchGeneration.current += 1;
    commitAttachmentChips([]);
    setAttachmentError(undefined);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removeAttachmentChip = (id: string) => {
    commitAttachmentChips(removeAttachment(attachmentChipsRef.current, id));
    setAttachmentError(undefined);
  };

  const isReadingFile = hasReadingAttachment(attachmentChips);
  const readyFiles = readyAttachmentFiles(attachmentChips);
  const hasReadyAttachments = readyFiles.length > 0;
  const canAddFiles = !disabled && !isProcessing && !isSubmitting && !isReadingFile;

  const submit = async () => {
    const trimmed = text.trim();
    if ((!trimmed && !hasReadyAttachments) || disabled || sendBlocked || isProcessing || isReadingFile || submittingRef.current) return;
    submittingRef.current = true;
    setIsSubmitting(true);
    setAttachmentError(undefined);
    try {
      const decision = onSend(hasReadyAttachments ? formatInsertedFilesPrompt(readyFiles, trimmed) : trimmed);
      const accepted = decision instanceof Promise ? await decision : decision;
      if (accepted !== false) {
        setText('');
        clearAttachments();
      }
    } catch {
      setAttachmentError(t('input.sendFailed', locale));
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  const handleDragEnter = (event: DragEvent<HTMLDivElement>) => {
    if (!isOsFileDrag(event.dataTransfer)) return;
    const canAcceptFiles = canAddFilesFromRef();
    markFileDragCopy(event, canAcceptFiles);
    setDropActive(canAcceptFiles);
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    if (!isOsFileDrag(event.dataTransfer)) return;
    const canAcceptFiles = canAddFilesFromRef();
    markFileDragCopy(event, canAcceptFiles);
    if (!canAcceptFiles) setDropActive(false);
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    if (!isOsFileDrag(event.dataTransfer)) return;
    preventFileDragDefaults(event);
    if (dragLeaveStayedInside(event.currentTarget, event.relatedTarget)) return;
    setDropActive(false);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    if (!isOsFileDrag(event.dataTransfer)) return;
    const canAcceptFiles = canAddFilesFromRef();
    markFileDragCopy(event, canAcceptFiles);
    setDropActive(false);
    if (!canAcceptFiles) return;
    void addAttachmentFiles(filesFromDataTransfer(event.dataTransfer));
  };

  const placeholder = isProcessing
    ? t('input.workflowRunning', locale)
    : disabled
      ? t('input.connectProvider', locale)
      : sendBlocked
        ? blockedMessage ?? t('input.connectProvider', locale)
        : t('input.messagePlaceholder', locale);
  const sendDisabled = disabled || sendBlocked || isProcessing || isSubmitting || isReadingFile || (!text.trim() && !hasReadyAttachments);
  const insertDisabled = disabled || isProcessing || isSubmitting || isReadingFile;
  const showDropActive = dropActive && canAddFiles;

  const isVi = locale === 'vi';

  const friendlyPlaceholder =
    !disabled && !sendBlocked && !isProcessing
      ? isVi
        ? 'Bạn đang muốn giải quyết vấn đề gì?'
        : t('input.messagePlaceholder', locale)
      : placeholder;

  return (
    <div
      className={`rounded-xl border transition-colors ${
        showDropActive
          ? 'border-[var(--app-success)] bg-[var(--app-success-soft)]'
          : 'border-[var(--app-line)] bg-[var(--app-soft)]/70 dark:bg-[var(--app-soft)] focus-within:border-[var(--app-line-strong)]'
      }`}
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <div className="px-2 pt-1 pb-0">
        <textarea
          ref={textareaRef}
          className="min-h-6 max-h-56 w-full resize-none overflow-y-auto border-0 bg-transparent px-0.5 py-0.5 text-[13px] leading-relaxed text-[var(--app-ink)] placeholder:text-[var(--app-muted)]/80 focus-visible:outline-0 disabled:opacity-50"
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              void submit();
            }
          }}
          placeholder={friendlyPlaceholder}
          aria-label={t('input.messagePlaceholder', locale)}
          disabled={disabled || isSubmitting}
          rows={1}
        />
        <input
          ref={fileInputRef}
          className="hidden"
          type="file"
          accept={TEXT_FILE_EXTENSIONS.join(',')}
          multiple
          onChange={handleFileChange}
        />
      </div>

      {attachmentChips.length > 0 ? (
        <div className="flex flex-wrap gap-1.5 px-2.5 pb-1.5">
          {attachmentChips.map((chip) => (
            <div
              key={chip.id}
              className={`flex max-w-full items-center gap-2 rounded-lg border px-2.5 py-1 text-xs ${
                chip.phase === 'error'
                  ? 'border-[color-mix(in_srgb,var(--app-danger)_40%,var(--app-line))] bg-[var(--app-danger-soft)] text-[var(--app-danger-ink)]'
                  : 'border-[var(--app-line)] bg-[var(--app-surface)] text-[var(--app-ink)]'
              }`}
            >
              <span className="max-w-48 truncate" title={attachmentChipName(chip)}>
                {attachmentChipName(chip)}
              </span>
              <span className="shrink-0 text-[11px] tabular-nums text-[var(--app-muted)]">
                {formatAttachmentSize(attachmentChipSize(chip), locale)}
              </span>
              {chip.phase === 'reading' ? <span className="shrink-0 text-[var(--app-muted)]">{t('input.reading', locale)}</span> : null}
              {chip.phase === 'error' ? (
                <span className="max-w-64 truncate text-[var(--app-danger-ink)]" title={chip.message}>
                  {chip.message}
                </span>
              ) : null}
              <button
                type="button"
                className="shrink-0 text-sm leading-none text-[var(--app-muted)] hover:text-[var(--app-ink)] disabled:cursor-not-allowed disabled:opacity-50"
                onClick={() => removeAttachmentChip(chip.id)}
                disabled={isProcessing}
                aria-label={`${t('input.removeFile', locale)} ${attachmentChipName(chip)}`}
              >
                ×
              </button>
            </div>
          ))}
        </div>
      ) : null}

      {attachmentError ? (
        <div className="mx-2.5 mb-1.5 rounded-lg border border-[color-mix(in_srgb,var(--app-danger)_40%,var(--app-line))] bg-[var(--app-danger-soft)] px-2.5 py-1 text-xs text-[var(--app-danger-ink)]" role="alert">
          {attachmentError}
        </div>
      ) : null}

      <div className="flex items-center justify-between gap-2 px-2 pb-0.5 pt-0">
        <div className="flex min-w-0 items-center gap-2">
          {preparingSession ? (
            <span role="status" className="inline-flex min-w-0 items-center gap-1.5 text-xs text-[var(--app-muted)]">
              <span className="h-3.5 w-3.5 shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden="true" />
              <span className="truncate">{t('input.preparingSession', locale)}</span>
            </span>
          ) : null}
          <button
            type="button"
            className="inline-flex h-7 items-center gap-1 rounded-full border border-[var(--app-line)] bg-[var(--app-surface)] dark:bg-[var(--app-page)]/65 px-2.5 text-[11px] font-medium text-[var(--app-ink)] transition-colors hover:border-[var(--app-line-strong)] hover:bg-[var(--app-soft)] disabled:cursor-not-allowed disabled:opacity-50"
            onClick={() => fileInputRef.current?.click()}
            disabled={insertDisabled}
          >
            <svg viewBox="0 0 16 16" className="h-3 w-3 shrink-0 text-[var(--app-muted)]" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M11.5 5.5 6.8 10.2a1.6 1.6 0 0 1-2.3-2.3l5.2-5.2a2.7 2.7 0 0 1 3.8 3.8l-5.3 5.3a3.8 3.8 0 0 1-5.4-5.4L7.5 2" />
            </svg>
            <span>{isReadingFile ? t('input.reading', locale) : t('input.insertFile', locale)}</span>
          </button>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {isProcessing ? (
            <button
              type="button"
              className="workbench-btn-danger !h-8 !px-2.5 text-[11px]"
              onClick={onCancel}
            >
              {t('input.stop', locale)}
            </button>
          ) : null}
          <button
            type="button"
            className="workbench-btn-primary !h-8 !w-9 !px-0"
            onClick={() => void submit()}
            disabled={sendDisabled}
            aria-label={isSubmitting ? t('input.preparing', locale) : t('input.send', locale)}
            title={isSubmitting ? t('input.preparing', locale) : t('input.send', locale)}
          >
            {isSubmitting ? (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden="true" />
            ) : (
              <>
                <span className="sr-only">{isSubmitting ? t('input.preparing', locale) : t('input.send', locale)}</span>
                <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M8 12.5V3.5M4 7.5 8 3.5l4 4" />
                </svg>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

function dragLeaveStayedInside(currentTarget: HTMLDivElement, relatedTarget: EventTarget | null): boolean {
  if (!relatedTarget || typeof Node === 'undefined' || !(relatedTarget instanceof Node)) return false;
  return currentTarget.contains(relatedTarget);
}

function formatAttachmentSize(bytes: number, locale: Locale): string {
  if (bytes < 1024) return `${bytes} B`;
  const value = bytes / 1024;
  return `${new Intl.NumberFormat(locale, { maximumFractionDigits: value < 10 ? 1 : 0 }).format(value)} KB`;
}
