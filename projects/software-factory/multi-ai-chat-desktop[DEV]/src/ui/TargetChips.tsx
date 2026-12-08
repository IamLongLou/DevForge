import { useRef, type MouseEvent, type PointerEvent } from 'react';
import { AI_PROVIDERS } from '../../shared/constants';
import type { AIProvider, ProviderState } from '../../shared/types';
import type { Locale } from '../i18n/resolve';
import { t } from '../i18n/t';
import { isSendable } from '../workflow';
import { ProviderIcon } from './ProviderIcon';
import { toggleTarget } from './targets';

export function TargetChips({
  providers,
  states,
  selected,
  onChange,
  disabled = false,
  locale = 'en',
}: {
  providers: AIProvider[];
  states: Record<AIProvider, ProviderState>;
  selected: AIProvider[];
  onChange: (selected: AIProvider[]) => void;
  disabled?: boolean;
  locale?: Locale;
}) {
  const dragRef = useRef<{ pointerId: number; startX: number; startScrollLeft: number; moved: boolean; captured: boolean }>();
  const suppressClickRef = useRef(false);

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'touch' || event.button !== 0) return;
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startScrollLeft: event.currentTarget.scrollLeft,
      moved: false,
      captured: false,
    };
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const delta = event.clientX - drag.startX;
    if (Math.abs(delta) < 5 && !drag.moved) return;

    drag.moved = true;
    event.currentTarget.classList.add('is-dragging');
    if (!drag.captured) {
      event.currentTarget.setPointerCapture(event.pointerId);
      drag.captured = true;
    }
    event.currentTarget.scrollLeft = drag.startScrollLeft - delta;
    event.preventDefault();
  };

  const finishDrag = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    if (drag.captured && event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    if (drag.moved) {
      suppressClickRef.current = true;
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 0);
    }
    dragRef.current = undefined;
    event.currentTarget.classList.remove('is-dragging');
  };

  const handleClickCapture = (event: MouseEvent<HTMLDivElement>) => {
    if (!suppressClickRef.current) return;
    event.preventDefault();
    event.stopPropagation();
    suppressClickRef.current = false;
  };

  return (
    <div
      className="ai-sister-target-strip flex min-w-0 max-w-full flex-1 items-center gap-1.5 overflow-x-auto overflow-y-hidden overscroll-x-contain px-0.5 py-0.5 touch-pan-x select-none"
      role="group"
      aria-label={t('input.sendSelectedProviders', locale)}
      tabIndex={0}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishDrag}
      onPointerCancel={finishDrag}
      onClickCapture={handleClickCapture}
    >
      {providers.map((provider) => {
        const sendable = isSendable(states[provider]);
        const active = selected.includes(provider);
        const statusText = sendable
          ? active
            ? t('connection.readySelected', locale)
            : t('connection.readyOff', locale)
          : states[provider].login === 'logged_out'
            ? t('connection.needsLogin', locale)
            : t('connection.notReady', locale);
        const fullLabel = `${AI_PROVIDERS[provider].name}: ${statusText}`;
        return (
          <button
            key={provider}
            type="button"
            disabled={!sendable || disabled}
            onClick={() => onChange(toggleTarget(selected, provider))}
            title={fullLabel}
            aria-label={fullLabel}
            aria-pressed={active && sendable}
            className={`ai-sister-target-chip inline-flex h-7 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors ${
              active && sendable
                ? 'border-[color-mix(in_srgb,var(--app-accent)_48%,var(--app-line))] bg-[var(--app-accent-soft)] text-[var(--app-ink)]'
                : 'border-[var(--app-line)] bg-[var(--app-surface)] dark:bg-[var(--app-soft)] text-[var(--app-muted)] hover:border-[var(--app-line-strong)] hover:text-[var(--app-ink)] disabled:cursor-not-allowed disabled:opacity-50'
            }`}
          >
            <ProviderIcon provider={provider} size="xs" active={states[provider].thinking} />
            <span className="truncate">{AI_PROVIDERS[provider].name}</span>
          </button>
        );
      })}
    </div>
  );
}
