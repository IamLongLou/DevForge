import { useEffect, useState } from 'react';
import { DEFAULT_CONVERSATION_SESSION_TITLE, type ConversationSession } from './conversationSessions';

export interface ConversationSidebarLabels {
  toggle: string;
  newConversation: string;
  history: string;
  empty: string;
  deleteConversation: string;
  confirmDeleteConversation: string;
  renameConversation: string;
  saveName: string;
  cancelRename: string;
  defaultTitle?: string;
}

function formatSessionUpdatedAt(updatedAt: number, locale: string): string {
  const timestamp = Number.isFinite(updatedAt) ? updatedAt : Date.now();
  const elapsedSeconds = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  const relativeTime = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
  if (elapsedSeconds < 60) return relativeTime.format(-elapsedSeconds, 'second');
  const elapsedMinutes = Math.floor(elapsedSeconds / 60);
  if (elapsedMinutes < 60) return relativeTime.format(-elapsedMinutes, 'minute');
  const elapsedHours = Math.floor(elapsedMinutes / 60);
  if (elapsedHours < 24) return relativeTime.format(-elapsedHours, 'hour');
  return relativeTime.format(-Math.floor(elapsedHours / 24), 'day');
}

export function ConversationSidebar({
  collapsed,
  width,
  sessions,
  activeSessionId,
  disabled,
  labels,
  locale,
  onToggle,
  onNewConversation,
  onSelectSession,
  onDeleteSession,
  onRenameSession,
  onSwitchSession,
}: {
  collapsed: boolean;
  width: number;
  sessions: readonly ConversationSession[];
  activeSessionId: string;
  disabled: boolean;
  labels: ConversationSidebarLabels;
  locale: string;
  onToggle: () => void;
  onNewConversation: () => void;
  onSelectSession: (session: ConversationSession) => void;
  onDeleteSession: (session: ConversationSession) => void;
  onRenameSession: (session: ConversationSession, title: string) => void;
  onSwitchSession?: () => void;
}) {
  const [pendingDeleteId, setPendingDeleteId] = useState<string | undefined>();
  const [editingSessionId, setEditingSessionId] = useState<string | undefined>();
  const [editingTitle, setEditingTitle] = useState('');
  const activeSession = sessions.find((session) => session.id === activeSessionId);
  const isVi = locale === 'vi';

  useEffect(() => {
    if (
      pendingDeleteId &&
      (collapsed || disabled || !sessions.some((session) => session.id === pendingDeleteId))
    ) {
      setPendingDeleteId(undefined);
    }
    if (editingSessionId && (collapsed || disabled || !sessions.some((session) => session.id === editingSessionId))) {
      setEditingSessionId(undefined);
      setEditingTitle('');
    }
  }, [collapsed, disabled, editingSessionId, pendingDeleteId, sessions]);

  if (collapsed) return null;

  return (
    <nav
      aria-label={labels.history}
      style={{ width: `${width}px` }}
      className="ai-sister-session-sidebar workbench-session-sidebar workbench-left-dock flex h-full min-h-0 shrink-0 flex-col border-r border-[var(--app-line)] bg-[var(--app-surface)]"
    >
      <div className="workbench-session-header">
        <h2 className="min-w-0 truncate text-[15px] font-semibold tracking-tight text-[var(--app-ink)]">
          {isVi ? 'Cuộc trò chuyện' : 'Conversations'}
        </h2>
        <button
          type="button"
          className="workbench-icon-btn workbench-session-toggle"
          aria-label={labels.toggle}
          title={labels.toggle}
          onClick={onToggle}
        >
          <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="m7 9.5 5 5 5-5" />
          </svg>
        </button>
      </div>

      <div className="workbench-session-new-wrap">
        <button
          type="button"
          className="ai-sister-new-chat workbench-session-new-chat"
          onClick={onNewConversation}
          disabled={disabled}
          aria-label={labels.newConversation}
          title={labels.newConversation}
        >
          <svg viewBox="0 0 16 16" className="workbench-session-plus" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M8 3v10M3 8h10" />
          </svg>
          <span className="min-w-0 truncate">{isVi ? 'Cuộc trò chuyện mới' : labels.newConversation}</span>
        </button>
      </div>

      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <div className="workbench-session-section-heading">
          <h3 className="workbench-session-section-label">
            {isVi ? 'Gần đây' : 'Recent'}
          </h3>
          <span className="workbench-session-count">{sessions.length}</span>
        </div>

        <div className="workbench-session-list min-h-0 flex-1 overflow-y-auto">
          {sessions.length === 0 ? (
            <div className="workbench-session-empty">{labels.empty}</div>
          ) : (
            <ol className="workbench-session-items">
              {sessions.map((session) => {
                const isActive = session.id === activeSessionId;
                const sessionTitle = session.title === DEFAULT_CONVERSATION_SESSION_TITLE
                  ? labels.defaultTitle ?? labels.newConversation
                  : session.title;
                return (
                  <li
                    key={session.id}
                    className={`workbench-session-row group${isActive ? ' is-active' : ''}`}
                  >
                    {editingSessionId === session.id ? (
                      <form
                        className="min-w-0 flex-1 space-y-1.5 rounded-xl border border-[var(--app-accent)] bg-[var(--app-page)] p-1.5"
                        onSubmit={(event) => {
                          event.preventDefault();
                          const title = editingTitle.trim().slice(0, 120);
                          if (title) onRenameSession(session, title);
                          setEditingSessionId(undefined);
                        }}
                      >
                        <input
                          autoFocus
                          maxLength={120}
                          value={editingTitle}
                          onChange={(event) => setEditingTitle(event.currentTarget.value)}
                          aria-label={labels.renameConversation}
                          className="min-h-7 w-full min-w-0 rounded-md border border-[var(--app-line)] bg-[var(--app-surface)] px-2 text-xs text-[var(--app-ink)] outline-none focus:border-[var(--app-accent)]"
                        />
                        <div className="flex justify-end gap-1">
                          <button type="button" className="rounded-md px-2 py-0.5 text-[11px] text-[var(--app-muted)] hover:bg-[var(--app-soft)] hover:text-[var(--app-ink)]" onClick={() => setEditingSessionId(undefined)}>
                            {labels.cancelRename}
                          </button>
                          <button type="submit" disabled={!editingTitle.trim()} className="rounded-md bg-[var(--app-accent)] px-2 py-0.5 text-[11px] font-medium text-[var(--app-accent-ink)] disabled:opacity-50">
                            {labels.saveName}
                          </button>
                        </div>
                      </form>
                    ) : (
                      <>
                        <button
                          type="button"
                          className="workbench-session-item"
                          onClick={() => onSelectSession(session)}
                          disabled={disabled}
                          aria-current={isActive ? 'page' : undefined}
                          title={sessionTitle}
                        >
                          <span className="workbench-session-icon" aria-hidden="true">
                            <svg viewBox="0 0 20 20" className="h-4 w-4" aria-hidden="true">
                              <path d="M4 5.2a2.2 2.2 0 0 1 2.2-2.2h7.6A2.2 2.2 0 0 1 16 5.2v5.6a2.2 2.2 0 0 1-2.2 2.2H8l-4 3v-4.1a2.2 2.2 0 0 1-1-1.9V5.2Z" fill="currentColor" />
                              <path d="M7 6.5h6M7 9h4" fill="none" stroke="var(--app-surface)" strokeWidth="1.2" strokeLinecap="round" />
                            </svg>
                          </span>
                          <span className="workbench-session-copy">
                            <span id={`session-${session.id}`} tabIndex={-1} className="workbench-session-title">
                              {sessionTitle}
                            </span>
                            <span className="workbench-session-time">
                              {formatSessionUpdatedAt(session.updatedAt, locale)}
                            </span>
                          </span>
                        </button>
                        <div className={`workbench-session-actions${pendingDeleteId === session.id ? ' is-confirming' : ''}`}>
                          <button
                            type="button"
                            className="flex h-6 w-6 items-center justify-center rounded-md text-[var(--app-muted)] transition-colors hover:bg-[var(--app-soft)] hover:text-[var(--app-ink)] disabled:opacity-50"
                            onClick={() => { setEditingTitle(session.title === DEFAULT_CONVERSATION_SESSION_TITLE ? labels.defaultTitle ?? labels.newConversation : session.title); setEditingSessionId(session.id); setPendingDeleteId(undefined); }}
                            disabled={disabled}
                            aria-label={labels.renameConversation}
                            title={labels.renameConversation}
                          >
                            <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                              <path d="M11.2 2.8a1.4 1.4 0 0 1 2 2L5.5 12.5 2.5 13.5l1-3Z" />
                            </svg>
                          </button>
                          {pendingDeleteId === session.id ? (
                            <button
                              type="button"
                              className="rounded-md border border-[color-mix(in_srgb,var(--app-danger)_50%,transparent)] bg-[var(--app-danger-soft)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--app-danger-ink)] hover:opacity-90 disabled:opacity-50"
                              onClick={() => {
                                setPendingDeleteId(undefined);
                                onDeleteSession(session);
                              }}
                              onBlur={() => setPendingDeleteId(undefined)}
                              disabled={disabled}
                              aria-label={labels.confirmDeleteConversation}
                              title={labels.confirmDeleteConversation}
                              autoFocus
                            >
                              {labels.confirmDeleteConversation}
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="flex h-6 w-6 items-center justify-center rounded-md text-[var(--app-muted)] transition-colors hover:bg-[var(--app-danger-soft)] hover:text-[var(--app-danger)] disabled:opacity-50"
                              onClick={() => setPendingDeleteId(session.id)}
                              disabled={disabled}
                              aria-label={labels.deleteConversation}
                              title={labels.deleteConversation}
                            >
                              <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
                                <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" />
                              </svg>
                            </button>
                          )}
                        </div>
                      </>
                    )}
                  </li>
                );
              })}
            </ol>
          )}
        </div>

        {activeSession ? (
          <div className="workbench-session-footer flex shrink-0 items-center justify-between gap-1 border-t border-[var(--app-line)] px-3 py-2 text-[11px] text-[var(--app-muted)]">
            <button
              type="button"
              className="workbench-btn-quiet !h-6 !px-1.5 text-[11px]"
              disabled={disabled}
              onClick={() => onSwitchSession ? onSwitchSession() : document.getElementById(`session-${activeSessionId}`)?.focus()}
            >
              {isVi ? 'Chuyển phiên' : 'Switch'}
            </button>
            <button
              type="button"
              className="workbench-btn-quiet !h-6 !px-1.5 text-[11px]"
              disabled={disabled}
              onClick={() => {
                setEditingTitle(activeSession.title === DEFAULT_CONVERSATION_SESSION_TITLE ? labels.defaultTitle ?? labels.newConversation : activeSession.title);
                setEditingSessionId(activeSession.id);
                setPendingDeleteId(undefined);
              }}
            >
              {isVi ? 'Đổi tên' : 'Rename'}
            </button>
            <button
              type="button"
              className="workbench-btn-quiet !h-6 !px-1.5 text-[11px] hover:!bg-[var(--app-danger-soft)] hover:!text-[var(--app-danger)]"
              disabled={disabled}
              onClick={() => setPendingDeleteId(activeSession.id)}
            >
              {isVi ? 'Xóa' : 'Delete'}
            </button>
          </div>
        ) : null}
      </div>
    </nav>
  );
}
