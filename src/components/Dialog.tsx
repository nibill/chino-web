import { useEffect, useId, useRef, type KeyboardEvent, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { closesFromBeside, questionMove } from '../lib/contributionActions';
import { DIALOG_WORDS } from '../lib/chromeWords';

// The design system's dialog: a square panel over the dimmed page, its title
// in the mono face with the close button in its corner, then its body, then
// its buttons at its foot. An addon's question (addons/AddonActions.tsx) and
// the watchlist's create list (docs/chino, watchlist 8.7.1) are drawn with it.

const FOCUSABLE = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

/** While a dialog shows the page doesn't scroll under it: the document's and
 *  the frame's scrolling stand still, and are given back as they were. */
function useStillPage(): void {
  useEffect(() => {
    const still = [document.body, document.querySelector<HTMLElement>('main')].filter((el): el is HTMLElement => !!el);
    const before = still.map((el) => el.style.overflow);
    still.forEach((el) => {
      el.style.overflow = 'hidden';
    });
    return () => still.forEach((el, i) => {
      el.style.overflow = before[i];
    });
  }, []);
}

/**
 * The focus starts on `initialFocus`, else on the dialog's first control, the
 * close button; Tab stays inside it; Escape, the close button or a click
 * beside it close it - one that started beside it, not the second click of a
 * double click that opened it - and the focus returns to `returnTo`. It
 * takes its keys itself; the page under it doesn't scroll.
 */
export function Dialog({
  title,
  describedBy,
  returnTo,
  initialFocus,
  onCancel,
  children,
  footer,
}: {
  title: ReactNode;
  /** The id of what describes it, where something does. */
  describedBy?: string;
  returnTo: HTMLElement | null;
  initialFocus?: RefObject<HTMLElement | null>;
  onCancel: () => void;
  children: ReactNode;
  footer: ReactNode;
}) {
  const titleId = useId();
  const dialog = useRef<HTMLDivElement>(null);
  const pressedBeside = useRef(false);
  useStillPage();

  useEffect(() => {
    const node = dialog.current;
    (initialFocus?.current ?? node?.querySelector<HTMLElement>(FOCUSABLE) ?? node)?.focus();
    return () => {
      if (returnTo?.isConnected) returnTo.focus();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const node = dialog.current;
    if (!node) return;
    const items = Array.from(node.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => !el.hasAttribute('disabled'));
    const move = questionMove(e.key, e.shiftKey, items.indexOf(document.activeElement as HTMLElement), items.length);
    if (!move) return;
    e.preventDefault();
    e.stopPropagation();
    if ('cancel' in move) onCancel();
    else (items[move.focus] ?? node).focus();
  };

  return createPortal(
    <div role="presentation" onKeyDown={onKeyDown} className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div
        aria-hidden
        className="absolute inset-0 bg-[rgba(11,15,25,0.72)]"
        onMouseDown={(e) => {
          // The focus stays in the dialog, where its keys are taken.
          e.preventDefault();
          pressedBeside.current = true;
        }}
        onClick={(e) => {
          const beside = pressedBeside.current;
          pressedBeside.current = false;
          if (closesFromBeside(beside, e.detail)) onCancel();
        }}
      />
      <div
        ref={dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={describedBy}
        tabIndex={-1}
        className="relative w-full max-w-[30rem] max-h-[calc(100vh-3rem)] flex flex-col bg-chino-surface border border-chino-border-2 text-chino-text outline-none"
      >
        <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-chino-border">
          <h2 id={titleId} className="m-0 min-w-0 font-mono font-semibold text-[0.9375rem] text-chino-fg break-words">
            {title}
          </h2>
          <button
            type="button"
            aria-label={DIALOG_WORDS.close}
            onClick={onCancel}
            className="relative shrink-0 w-[1.625rem] h-[1.625rem] inline-flex items-center justify-center border border-transparent text-chino-muted hover:bg-chino-surface-2 hover:text-chino-fg focus:outline-none focus-visible:ring-2 focus-visible:ring-chino-cyan after:absolute after:content-[''] after:w-12 after:h-12 after:left-1/2 after:top-1/2 after:-translate-x-1/2 after:-translate-y-1/2"
          >
            <svg viewBox="0 0 14 14" width="0.875rem" height="0.875rem" fill="none" aria-hidden focusable={false}>
              <path d="M3 3 L11 11 M11 3 L3 11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </button>
        </div>
        <div className="p-4 overflow-y-auto">{children}</div>
        <div className="flex flex-wrap items-center justify-end gap-2 px-4 py-3 border-t border-chino-border">{footer}</div>
      </div>
    </div>,
    document.body,
  );
}
