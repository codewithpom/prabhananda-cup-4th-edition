import React, { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import Button from './Button';

export interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children?: React.ReactNode;
  footer?: React.ReactNode;
  className?: string; // applied to the panel, e.g. "sm:max-w-3xl"
}

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),iframe,[tabindex]:not([tabindex="-1"])';

// Open dialogs, newest last: only the top one reacts to keys, and scroll unlocks when none remain.
const stack: HTMLElement[] = [];
let previousOverflow = '';

export default function Dialog({ open, onClose, title, children, footer, className = '' }: DialogProps) {
  const panel = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  const titleId = useId();

  useEffect(() => {
    const node = panel.current;
    if (!open || !node) return;
    const opener = document.activeElement as HTMLElement | null;
    if (!stack.length) {
      previousOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
    }
    stack.push(node);
    node.focus();

    const onKey = (e: KeyboardEvent) => {
      if (stack[stack.length - 1] !== node) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        close.current();
        return;
      }
      if (e.key !== 'Tab') return;
      const items = [...node.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(el => el.getClientRects().length);
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      const outside = active === node || !node.contains(active);
      if (!first) e.preventDefault();
      else if (e.shiftKey && (outside || active === first)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (active === last || !node.contains(active))) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey);

    return () => {
      document.removeEventListener('keydown', onKey);
      stack.splice(stack.indexOf(node), 1);
      if (!stack.length) document.body.style.overflow = previousOverflow;
      opener?.focus?.();
    };
  }, [open]);

  if (!open) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-stretch justify-center bg-black/80 sm:items-center sm:p-6 short:p-0"
      onMouseDown={e => { if (e.target === e.currentTarget) close.current(); }}
    >
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={`flex h-dvh w-full min-w-0 flex-col overflow-hidden bg-raised text-text outline-none focus-visible:outline-none short:!h-dvh short:!max-h-dvh sm:h-auto sm:max-h-[90dvh] sm:max-w-2xl sm:rounded-lg sm:border sm:border-line ${className}`}
      >
        <header className="pt-safe border-b border-line">
          <div className="px-safe flex items-center justify-between gap-3 py-2 short:py-0">
            <h2 id={titleId} className="min-w-0 break-words font-display text-lg font-semibold">{title}</h2>
            <Button variant="ghost" className="shrink-0 !px-0" aria-label="Close" onClick={() => close.current()}>
              <X aria-hidden="true" size={20} />
            </Button>
          </div>
        </header>
        <div className="px-safe min-h-0 min-w-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain break-words pt-4 pb-safe">
          {children}
        </div>
        {footer && <footer className="px-safe flex flex-wrap justify-end gap-2 border-t border-line pt-3 pb-safe short:pt-1 short:pb-1">{footer}</footer>}
      </div>
    </div>,
    document.body,
  );
}
