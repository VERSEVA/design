'use client';
import * as React from 'react';
import { cx } from './cx';
import { hasOpenModal } from './inert';
import { TOAST_LABELS, type ToastLabels } from './labels';

export type { ToastLabels } from './labels';
export {
  /** @deprecated Import from './labels'. Read from this client file, a server component gets a client reference, not the values. */
  TOAST_LABELS,
};

export type ToastTone = 'ok' | 'err' | 'info';

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface ToastOptions {
  text: string;
  tone?: ToastTone;
  action?: ToastAction;
  /** Auto-dismiss delay in ms. Defaults: 5000 (ok/info), 7000 (with action), Infinity (err). */
  duration?: number;
}

export interface ToastItem {
  id: number;
  text: string;
  tone: ToastTone;
  action?: ToastAction;
  duration: number;
}

export interface ShowToast {
  (text: string, tone?: ToastTone): void;
  (options: ToastOptions): void;
}

export interface ToastProviderProps {
  children: React.ReactNode;
  labels?: Partial<ToastLabels>;
}

const DEFAULT_OK_MS = 5000;
const DEFAULT_ACTION_MS = 7000;

const noop: ShowToast = (() => {}) as ShowToast;
const ToastContext = React.createContext<ShowToast>(noop);

function defaultDuration(tone: ToastTone, hasAction: boolean): number {
  if (tone === 'err') return Number.POSITIVE_INFINITY;
  return hasAction ? DEFAULT_ACTION_MS : DEFAULT_OK_MS;
}

/**
 * Queued toast provider with persistent polite/alert live regions: ok/info default to 5s,
 * actionable toasts (e.g. Undo) default to 7s, and err toasts persist until dismissed.
 * Timers pause on hover or focus, resume on leave/blur, and Escape dismisses the active toast.
 */
export function ToastProvider({ children, labels }: ToastProviderProps) {
  const L: ToastLabels = { ...TOAST_LABELS, ...labels };
  const [queue, setQueue] = React.useState<ToastItem[]>([]);
  const nextId = React.useRef(0);
  const timer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const remaining = React.useRef<number>(0);
  const startedAt = React.useRef<number | null>(null);
  const hovered = React.useRef(false);
  const focused = React.useRef(false);

  const toast = queue[0] ?? null;

  const clearTimer = React.useCallback(() => {
    if (timer.current !== undefined) {
      clearTimeout(timer.current);
      timer.current = undefined;
    }
  }, []);

  const dismiss = React.useCallback(() => {
    clearTimer();
    startedAt.current = null;
    hovered.current = false;
    focused.current = false;
    setQueue((prev) => (prev.length ? prev.slice(1) : prev));
  }, [clearTimer]);

  const startTimer = React.useCallback((ms: number) => {
    clearTimer();
    if (!Number.isFinite(ms)) {
      startedAt.current = null;
      return;
    }
    const wait = Math.max(0, ms);
    startedAt.current = Date.now();
    timer.current = setTimeout(() => {
      dismiss();
    }, wait);
  }, [clearTimer, dismiss]);

  const pause = React.useCallback(() => {
    if (startedAt.current !== null && Number.isFinite(remaining.current)) {
      remaining.current = Math.max(0, remaining.current - (Date.now() - startedAt.current));
      startedAt.current = null;
    }
    clearTimer();
  }, [clearTimer]);

  const resume = React.useCallback(() => {
    if (hovered.current || focused.current) return;
    if (!Number.isFinite(remaining.current)) return;
    startTimer(remaining.current);
  }, [startTimer]);

  React.useEffect(() => {
    clearTimer();
    hovered.current = false;
    focused.current = false;
    if (!toast) {
      remaining.current = 0;
      startedAt.current = null;
      return;
    }
    remaining.current = toast.duration;
    startTimer(toast.duration);
    return clearTimer;
  }, [toast?.id, toast?.duration, clearTimer, startTimer]);

  React.useEffect(() => {
    if (!toast) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented && !hasOpenModal()) {
        dismiss();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [toast, dismiss]);

  const show = React.useCallback(((textOrOpts: string | ToastOptions, maybeTone?: ToastTone) => {
    const opts: ToastOptions = typeof textOrOpts === 'string'
      ? { text: textOrOpts, tone: maybeTone }
      : textOrOpts;
    const tone: ToastTone = opts.tone ?? 'ok';
    const duration = opts.duration ?? defaultDuration(tone, Boolean(opts.action));
    const item: ToastItem = {
      id: ++nextId.current,
      text: opts.text,
      tone,
      action: opts.action,
      duration,
    };
    setQueue((prev) => [...prev, item]);
  }) as ShowToast, []);

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div className="toastwrap">
        {toast && (
          <div
            key={toast.id}
            className={cx('toast', toast.tone)}
            onPointerEnter={() => { hovered.current = true; pause(); }}
            onPointerLeave={() => { hovered.current = false; resume(); }}
            onFocus={() => { focused.current = true; pause(); }}
            onBlur={(e) => {
              if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
              focused.current = false;
              resume();
            }}
          >
            <span className="dot" aria-hidden="true" />
            <span>{toast.text}</span>
            {toast.action && (
              <button
                type="button"
                className="toast-act"
                onClick={() => {
                  const act = toast.action;
                  dismiss();
                  act?.onClick();
                }}
              >
                {toast.action.label}
              </button>
            )}
            <button type="button" aria-label={L.dismiss} onClick={dismiss}>×</button>
          </div>
        )}
      </div>
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {toast && toast.tone !== 'err' ? <span key={toast.id}>{toast.text}</span> : null}
      </div>
      <div className="sr-only" role="alert" aria-atomic="true">
        {toast?.tone === 'err' ? <span key={toast.id}>{toast.text}</span> : null}
      </div>
    </ToastContext.Provider>
  );
}

/** const toast = useToast(); toast('Quote issued.'); toast({ text: 'Removed.', action: { label: 'Undo', onClick } }); */
export function useToast(): ShowToast {
  return React.useContext(ToastContext);
}
