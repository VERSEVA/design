'use client';
import * as React from 'react';
import { cx } from './cx';
import { COPY_BUTTON_LABELS, type CopyButtonLabels } from './labels';

export type { CopyButtonLabels } from './labels';
export {
  /** @deprecated Import from './labels'. Read from this client file, a server component gets a client reference, not the values. */
  COPY_BUTTON_LABELS,
};

export interface CopyButtonProps {
  /** Text written to the clipboard when pressed. */
  value: string;
  label?: string;
  copiedLabel?: string;
  failedLabel?: string;
  /** Reset delay in ms after a copy attempt. Default 2000. */
  timeout?: number;
  onCopy?: (ok: boolean) => void;
  disabled?: boolean;
  labels?: Partial<CopyButtonLabels>;
  'aria-label'?: string;
  className?: string;
}

const COPY_ICON = (
  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <rect x="5.5" y="5.5" width="8" height="8" rx="1.5" />
    <path d="M10.5 5.5V3.5A1.5 1.5 0 0 0 9 2H3.5A1.5 1.5 0 0 0 2 3.5V9a1.5 1.5 0 0 0 1.5 1.5h2" />
  </svg>
);

const CHECK_ICON = (
  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

async function writeClipboard(text: string, container?: HTMLElement | null): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch { /* fall back to execCommand */ }
  }
  if (typeof document === 'undefined' || typeof document.execCommand !== 'function') return false;
  const host = container ?? document.body;
  if (!host) return false;
  const prevFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  const area = document.createElement('textarea');
  area.value = text;
  area.setAttribute('readonly', '');
  area.style.position = 'fixed';
  area.style.opacity = '0';
  area.style.pointerEvents = 'none';
  host.appendChild(area);
  try {
    area.focus({ preventScroll: true });
    area.select();
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    if (area.parentNode === host) host.removeChild(area);
    if (prevFocus && prevFocus.isConnected && document.activeElement !== prevFocus) {
      prevFocus.focus({ preventScroll: true });
    }
  }
}

/**
 * Inline copy button (.copy-btn): writes via navigator.clipboard with an execCommand
 * fallback, handles denied permissions gracefully, toggles data-copied="true" with
 * icon + word swap, and announces the result in a polite live region.
 */
export function CopyButton({
  value, label, copiedLabel, failedLabel, timeout = 2000, onCopy,
  disabled = false, labels, 'aria-label': ariaLabel, className,
}: CopyButtonProps) {
  const L: CopyButtonLabels = { ...COPY_BUTTON_LABELS, ...labels };
  const idleText = label ?? L.copy;
  const doneText = copiedLabel ?? L.copied;
  const errText = failedLabel ?? L.failed;
  const [status, setStatus] = React.useState<'idle' | 'copied' | 'failed'>('idle');
  const btnRef = React.useRef<HTMLButtonElement>(null);
  const timer = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  React.useEffect(() => () => {
    if (timer.current !== null) clearTimeout(timer.current);
  }, []);

  const handleClick = async () => {
    if (disabled) return;
    if (timer.current !== null) clearTimeout(timer.current);
    const host = btnRef.current?.closest('dialog') ?? document.body;
    const ok = await writeClipboard(value, host);
    setStatus(ok ? 'copied' : 'failed');
    onCopy?.(ok);
    if (timeout > 0) {
      timer.current = setTimeout(() => {
        timer.current = null;
        setStatus('idle');
      }, timeout);
    }
  };

  const text = status === 'copied' ? doneText : status === 'failed' ? errText : idleText;
  const announcement = status === 'copied' ? doneText : status === 'failed' ? errText : '';

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        className={cx('copy-btn', className)}
        data-copied={status === 'copied' ? 'true' : undefined}
        aria-label={ariaLabel}
        disabled={disabled}
        onClick={() => { void handleClick(); }}
      >
        {status === 'copied' ? CHECK_ICON : COPY_ICON}
        <span>{text}</span>
      </button>
      <span className="sr-only" role="status" aria-live="polite">{announcement}</span>
    </>
  );
}
