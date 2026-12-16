'use client';
import * as React from 'react';
import { cx } from './cx';
import { hasOpenModal, inertSiblings } from './inert';
import { OVERLAY_LABELS } from './labels';

export interface PopoverTriggerProps {
  ref: React.RefCallback<HTMLButtonElement>;
  id: string;
  type: 'button';
  'aria-haspopup': 'dialog';
  'aria-expanded': boolean;
  'aria-controls': string;
  onClick: () => void;
}

export interface PopoverProps {
  /** Built-in secondary button label when `renderTrigger` is omitted. */
  trigger?: React.ReactNode;
  /** Custom trigger element receiving wired dialog ARIA props. */
  renderTrigger?: (props: PopoverTriggerProps) => React.ReactNode;
  /** Optional header title; renders .popover-hd with a close button. */
  title?: string;
  children: React.ReactNode;
  /** Footer actions; Cancel first, primary or destructive last. */
  footer?: React.ReactNode;
  /** Optional inline-start footer slot (.ft-start) for 3-button or multi-action footers. */
  footerStart?: React.ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Horizontal anchor edge. Default 'start'. */
  align?: 'start' | 'end';
  /** Whisper-Glass material (.popover.glass) for floating chrome popovers. Default false (matte surface-3). */
  glass?: boolean;
  /** Optional modal focus trap + inertSiblings while open. Default false (non-modal anchored dialog). */
  modal?: boolean;
  headingLevel?: 2 | 3 | 4;
  closeLabel?: string;
  'aria-label'?: string;
  className?: string;
  panelClassName?: string;
}

const FOCUSABLE = 'a[href],button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),[tabindex]:not([tabindex="-1"])';

const CLOSE_ICON = (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" />
  </svg>
);

/**
 * Anchored popover (.popover) over surface-3 (or optional .popover.glass), with
 * aria-haspopup="dialog", Escape and outside-click dismissal, optional modal focus trap,
 * and automatic bottom-sheet presentation under 560px via components.css.
 */
export function Popover({
  trigger, renderTrigger, title, children, footer, footerStart, open, defaultOpen = false, onOpenChange,
  align = 'start', glass = false, modal = false, headingLevel = 3,
  closeLabel = OVERLAY_LABELS.close, 'aria-label': ariaLabel, className, panelClassName,
}: PopoverProps) {
  const [innerOpen, setInnerOpen] = React.useState(defaultOpen);
  const isOpen = open ?? innerOpen;
  const uid = React.useId();
  const triggerId = `${uid}-trigger`;
  const panelId = `${uid}-panel`;
  const titleId = `${uid}-title`;
  const rootRef = React.useRef<HTMLDivElement>(null);
  const triggerEl = React.useRef<HTMLButtonElement | null>(null);
  const panelRef = React.useRef<HTMLDivElement>(null);
  const refocusPending = React.useRef(false);

  const setTriggerRef = React.useCallback((el: HTMLButtonElement | null) => {
    triggerEl.current = el;
  }, []);

  const setOpen = React.useCallback((next: boolean) => {
    if (open === undefined) setInnerOpen(next);
    onOpenChange?.(next);
  }, [open, onOpenChange]);

  const close = React.useCallback((refocus: boolean) => {
    refocusPending.current = refocus;
    setOpen(false);
  }, [setOpen]);

  React.useEffect(() => {
    if (!isOpen) return;
    refocusPending.current = false;
    const panel = panelRef.current;
    const releaseInert = modal ? inertSiblings(panel) : () => {};
    const first = panel?.querySelector<HTMLElement>(FOCUSABLE);
    (first ?? panel)?.focus();

    const hasNestedModal = () => Boolean(
      hasOpenModal(panel) || panel?.querySelector('dialog[open], [aria-modal="true"]:not([hidden])'),
    );

    const onDown = (e: PointerEvent) => {
      if (hasNestedModal()) return;
      if (!rootRef.current?.contains(e.target as Node)) close(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (e.defaultPrevented || hasNestedModal()) return;
        e.preventDefault();
        close(true);
        return;
      }
      if (!modal || e.key !== 'Tab' || !panel) return;
      const nodes = [...panel.querySelectorAll<HTMLElement>(FOCUSABLE)];
      const head = nodes[0];
      const tail = nodes[nodes.length - 1];
      if (!head || !tail) { e.preventDefault(); return; }
      if (!panel.contains(document.activeElement)) { e.preventDefault(); head.focus(); }
      else if (e.shiftKey && document.activeElement === head) { e.preventDefault(); tail.focus(); }
      else if (!e.shiftKey && document.activeElement === tail) { e.preventDefault(); head.focus(); }
    };

    window.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
      releaseInert();
      if (refocusPending.current) {
        refocusPending.current = false;
        if (triggerEl.current?.isConnected) triggerEl.current.focus();
      }
    };
  }, [isOpen, modal, close]);

  const triggerProps: PopoverTriggerProps = {
    ref: setTriggerRef,
    id: triggerId,
    type: 'button',
    'aria-haspopup': 'dialog',
    'aria-expanded': isOpen,
    'aria-controls': panelId,
    onClick: () => setOpen(!isOpen),
  };

  const HeadingTag: 'h2' | 'h3' | 'h4' = headingLevel === 2 ? 'h2' : headingLevel === 3 ? 'h3' : 'h4';

  return (
    <div className={cx('menu', className)} ref={rootRef}>
      {renderTrigger ? renderTrigger(triggerProps) : (
        <button {...triggerProps} className="btn btn-secondary">
          {trigger}
        </button>
      )}
      <div
        ref={panelRef}
        id={panelId}
        className={cx('popover', glass && 'glass', panelClassName)}
        role="dialog"
        aria-modal={modal || undefined}
        aria-labelledby={title ? titleId : undefined}
        aria-label={title ? undefined : (ariaLabel ?? 'Popover')}
        data-align={align === 'end' ? 'end' : undefined}
        tabIndex={-1}
        hidden={!isOpen}
      >
        {(title || modal) && (
          <div className="popover-hd">
            {title ? <HeadingTag id={titleId} className="hd-title">{title}</HeadingTag> : <span />}
            <button type="button" className="btn btn-ghost sm icon" aria-label={closeLabel} onClick={() => close(true)}>
              {CLOSE_ICON}
            </button>
          </div>
        )}
        <div className="popover-bd">{children}</div>
        {(footerStart || footer) && (
          <div className="popover-ft">
            {footerStart && <div className="ft-start">{footerStart}</div>}
            {footer && (footerStart ? <div className="ft-end">{footer}</div> : footer)}
          </div>
        )}
      </div>
    </div>
  );
}
