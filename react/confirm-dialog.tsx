'use client';
import * as React from 'react';
import { Button } from './button';
import { cx } from './cx';
import { Modal } from './modal';
import type { ModalHeadingLevel } from './modal';

export interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  /** Verb + object title in sentence case, e.g. "Delete project?". Never vague prompts like "Confirm". */
  title: string;
  /** Consequence in one or two lines, e.g. "This cannot be undone. 12 files go with it." */
  body: React.ReactNode;
  /** Primary button label repeating the title's verb, e.g. "Delete project". */
  confirmLabel: string;
  /** Secondary dismiss label. Default "Cancel". */
  cancelLabel?: string;
  /** Destructive confirmations use role="alertdialog", danger fill, and focus Cancel by default. */
  destructive?: boolean;
  /** Locks width on the confirm button and prevents dismissing while the action runs. */
  loading?: boolean;
  /** Optional inline error shown inside .callout.err for retryable failures. */
  error?: React.ReactNode;
  /** Accessible name for the top-right close button. Default "Close". */
  closeLabel?: string;
  /** Heading level for the title. Default 2. */
  headingLevel?: ModalHeadingLevel;
  className?: string;
}

/**
 * Standing confirmation dialog: verb + object title, consequence body, left-aligned layout,
 * 44px top-right Close, Cancel first and verb-repeating action trailing. Destructive dialogs
 * render as role="alertdialog" and place initial focus on Cancel.
 */
export function ConfirmDialog({
  open, onClose, onConfirm, title, body, confirmLabel, cancelLabel = 'Cancel',
  destructive = false, loading = false, error, closeLabel = 'Close', headingLevel = 2, className,
}: ConfirmDialogProps) {
  const bodyId = React.useId();
  const cancelRef = React.useRef<HTMLButtonElement>(null);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      destructive={destructive}
      initialFocusRef={destructive ? cancelRef : undefined}
      closeLabel={closeLabel}
      headingLevel={headingLevel}
      describedBy={bodyId}
      onBeforeClose={() => !loading}
      className={className}
      footer={
        <>
          <Button ref={cancelRef} variant="secondary" disabled={loading} onClick={onClose}>
            {cancelLabel}
          </Button>
          <Button
            variant={destructive ? 'destructive' : 'primary'}
            loading={loading}
            onClick={() => { void onConfirm(); }}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      {typeof body === 'string' ? <p id={bodyId}>{body}</p> : <div id={bodyId}>{body}</div>}
      {error && <div className="callout err" role="alert">{error}</div>}
    </Modal>
  );
}

export interface EraseDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  /** Verb + object title in sentence case, e.g. "Delete workspace?". */
  title: string;
  /** Irreversible consequence in one or two lines. */
  body: React.ReactNode;
  /** Exact phrase the user must type to arm the destructive button. */
  confirmPhrase: string;
  /** Verb-repeating confirm label, e.g. "Delete workspace". */
  confirmLabel: string;
  /** Optional custom prompt above the confirmation input. */
  inputLabel?: React.ReactNode;
  /** Secondary dismiss label. Default "Cancel". */
  cancelLabel?: string;
  /** Accessible name for the top-right close button. Default "Close". */
  closeLabel?: string;
  /** Locks width on the confirm button and prevents dismissing while the erase runs. */
  loading?: boolean;
  /** Error slot rendered as .callout.err when the erase fails. */
  error?: React.ReactNode;
  /** Heading level for the title. Default 2. */
  headingLevel?: ModalHeadingLevel;
  className?: string;
}

/**
 * Tier-3 typed confirmation dialog (.modal.erase): the erase button stays disabled until the
 * exact `confirmPhrase` is typed, then arms as a solid danger fill. Cancel holds default focus.
 */
export function EraseDialog({
  open, onClose, onConfirm, title, body, confirmPhrase, confirmLabel, inputLabel,
  cancelLabel = 'Cancel', closeLabel = 'Close', loading = false, error, headingLevel = 2, className,
}: EraseDialogProps) {
  const bodyId = React.useId();
  const inputId = React.useId();
  const cancelRef = React.useRef<HTMLButtonElement>(null);
  const [typed, setTyped] = React.useState('');

  React.useEffect(() => {
    if (!open) setTyped('');
  }, [open]);

  const armed = confirmPhrase.length > 0 && typed === confirmPhrase;

  const triggerConfirm = () => {
    if (!armed || loading) return;
    void onConfirm();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      destructive
      initialFocusRef={cancelRef}
      closeLabel={closeLabel}
      headingLevel={headingLevel}
      describedBy={bodyId}
      onBeforeClose={() => !loading}
      className={cx('erase', className)}
      footer={
        <>
          <Button ref={cancelRef} variant="secondary" disabled={loading} onClick={onClose}>
            {cancelLabel}
          </Button>
          <Button
            variant="destructive"
            disabled={!armed || loading}
            loading={loading}
            onClick={triggerConfirm}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      {typeof body === 'string' ? <p id={bodyId}>{body}</p> : <div id={bodyId}>{body}</div>}
      <div className="field">
        <label htmlFor={inputId}>
          {inputLabel ?? (
            <>Type <span className="phrase">{confirmPhrase}</span> to confirm</>
          )}
        </label>
        <input
          id={inputId}
          type="text"
          value={typed}
          disabled={loading}
          autoComplete="off"
          spellCheck={false}
          onChange={(e) => setTyped(e.currentTarget.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && armed && !loading) {
              e.preventDefault();
              triggerConfirm();
            }
          }}
        />
      </div>
      {error && <div className="callout err" role="alert">{error}</div>}
    </Modal>
  );
}
