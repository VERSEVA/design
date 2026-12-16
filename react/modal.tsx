'use client';
import * as React from 'react';
import { cx } from './cx';

export type ModalHeadingLevel = 2 | 3 | 4;

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  /** Footer actions; Cancel first, primary or destructive last. */
  footer?: React.ReactNode;
  /** Optional inline-start footer slot (.ft-start) for 3-button, wizard, or danger+pair footers. */
  footerStart?: React.ReactNode;
  /** Destructive confirmation dialogs announce as role="alertdialog". */
  destructive?: boolean;
  /** Element focused when the dialog opens (e.g. Cancel on destructive dialogs). */
  initialFocusRef?: React.RefObject<HTMLElement | null>;
  /** Accessible name for the top-right close button. Default "Close". */
  closeLabel?: string;
  /** Heading level for the title. Default 2. */
  headingLevel?: ModalHeadingLevel;
  /** Marks the dialog as holding unsaved changes (data-dirty); pair with onBeforeClose to intercept dismissal with an in-system ConfirmDialog. */
  dirty?: boolean;
  /** Called before closing via Escape, scrim click or Close. Return false to stay open. */
  onBeforeClose?: () => boolean;
  /** Optional id of the element describing the dialog body (wired to aria-describedby). */
  describedBy?: string;
  className?: string;
}

const CLOSE = (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" />
  </svg>
);

function isOutsideRect(e: React.MouseEvent<HTMLDialogElement>): boolean {
  const r = e.currentTarget.getBoundingClientRect();
  if (r.width === 0 && r.height === 0) return true;
  return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
}

function isNativeModal(d: HTMLDialogElement): boolean {
  try {
    return typeof d.matches === 'function' && d.matches(':modal');
  } catch {
    return false;
  }
}

/**
 * Native <dialog> modal at --r-lg (law 7): top-layer focus trap, ::backdrop scrim,
 * inert page, aria-labelledby title, 44px top-right Close button, and explicit focus
 * restoration on close. Escape and scrim clicks close cleanly (respecting onBeforeClose).
 */
export function Modal({
  open, onClose, title, children, footer, footerStart, destructive = false, initialFocusRef,
  closeLabel = 'Close', headingLevel = 2, dirty = false, onBeforeClose, describedBy, className,
}: ModalProps) {
  const titleId = React.useId();
  const dialogRef = React.useRef<HTMLDialogElement>(null);
  const returnTo = React.useRef<HTMLElement | null>(null);
  const startedInside = React.useRef(false);
  const closingInternally = React.useRef(false);
  const openRef = React.useRef(open);
  const onCloseRef = React.useRef(onClose);
  const onBeforeCloseRef = React.useRef(onBeforeClose);
  openRef.current = open;
  onCloseRef.current = onClose;
  onBeforeCloseRef.current = onBeforeClose;

  const requestClose = React.useCallback(() => {
    const guard = onBeforeCloseRef.current;
    if (guard && !guard()) return;
    onCloseRef.current();
  }, []);

  React.useEffect(() => {
    if (!open) return;
    const d = dialogRef.current;
    if (!d) return;

    const prev = document.activeElement;
    returnTo.current = prev instanceof HTMLElement && prev !== document.body && !d.contains(prev) ? prev : null;

    const hasNativeModal = typeof d.showModal === 'function';
    closingInternally.current = false;
    if (hasNativeModal) {
      if (!isNativeModal(d)) {
        if (d.open || d.hasAttribute('open')) {
          closingInternally.current = true;
          if (typeof d.close === 'function') d.close();
          else d.removeAttribute('open');
          closingInternally.current = false;
        }
        d.showModal();
      }
    } else if (!d.open && !d.hasAttribute('open')) {
      d.setAttribute('open', '');
    }

    if (initialFocusRef?.current) {
      initialFocusRef.current.focus();
    } else if (!d.contains(document.activeElement)) {
      d.focus();
    }

    let onKey: ((e: KeyboardEvent) => void) | null = null;
    if (!hasNativeModal) {
      onKey = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          requestClose();
        }
      };
      window.addEventListener('keydown', onKey);
    }

    return () => {
      if (onKey) window.removeEventListener('keydown', onKey);
      if (d.open || d.hasAttribute('open')) {
        closingInternally.current = true;
        if (typeof d.close === 'function') d.close();
        else d.removeAttribute('open');
      }
      const back = returnTo.current;
      returnTo.current = null;
      if (back && back.isConnected) back.focus();
    };
  }, [open, initialFocusRef, requestClose]);

  if (!open) return null;

  const HeadingTag: 'h2' | 'h3' | 'h4' = headingLevel === 2 ? 'h2' : headingLevel === 3 ? 'h3' : 'h4';

  return (
    <dialog
      ref={dialogRef}
      className={cx('modal', className)}
      role={destructive ? 'alertdialog' : undefined}
      data-dirty={dirty ? '' : undefined}
      aria-labelledby={titleId}
      aria-describedby={describedBy}
      tabIndex={-1}
      onCancel={(e) => {
        e.preventDefault();
        requestClose();
      }}
      onClose={() => {
        if (closingInternally.current) {
          closingInternally.current = false;
          return;
        }
        if (openRef.current) onCloseRef.current();
      }}
      onMouseDown={(e) => {
        startedInside.current = e.target !== e.currentTarget || !isOutsideRect(e);
      }}
      onClick={(e) => {
        if (startedInside.current) {
          startedInside.current = false;
          return;
        }
        if (e.target !== e.currentTarget) return;
        if (isOutsideRect(e)) requestClose();
      }}
    >
      <div className="hd">
        <HeadingTag id={titleId} className="hd-title">{title}</HeadingTag>
        <button type="button" className="btn btn-ghost icon" aria-label={closeLabel} onClick={requestClose}>
          {CLOSE}
        </button>
      </div>
      <div className="bd">
        {children}
      </div>
      {(footerStart || footer) && (
        <div className="ft">
          {footerStart && <div className="ft-start">{footerStart}</div>}
          {footer && (footerStart ? <div className="ft-end">{footer}</div> : footer)}
        </div>
      )}
    </dialog>
  );
}
