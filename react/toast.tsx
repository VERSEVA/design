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

export type ToastTone = 'ok' | 'err' | 'info' | 'pending';

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface ToastOptions {
  text: string;
  tone?: ToastTone;
  action?: ToastAction;
  /** Auto-dismiss delay in ms. Defaults: 5000 (ok/info), 7000 (with action), Infinity (err/pending). */
  duration?: number;
}

export interface ToastPromiseMessages<T> {
  loading: string;
  success: string | ((value: T) => string);
  error: string | ((err: unknown) => string);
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
  promise<T>(
    work: Promise<T> | (() => Promise<T>),
    messages: ToastPromiseMessages<T>,
  ): Promise<T>;
}

export interface ToastProviderProps {
  children: React.ReactNode;
  labels?: Partial<ToastLabels>;
}

const DEFAULT_OK_MS = 5000;
const DEFAULT_ACTION_MS = 7000;
const MAX_VISIBLE_TOASTS = 3;

const CHECK_ICON = (
  <svg
    className="tactile-check"
    width="15"
    height="15"
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    <path d="M3.2 8.5 6.6 11.8 12.8 4.6" />
  </svg>
);

const noop: ShowToast = Object.assign(
  ((_textOrOpts: string | ToastOptions, _maybeTone?: ToastTone) => {}) as ShowToast,
  {
    promise<T>(work: Promise<T> | (() => Promise<T>)): Promise<T> {
      try {
        return Promise.resolve(typeof work === 'function' ? work() : work);
      } catch (err) {
        return Promise.reject(err);
      }
    },
  },
);

const ToastContext = React.createContext<ShowToast>(noop);

function defaultDuration(tone: ToastTone, hasAction: boolean): number {
  if (tone === 'err' || tone === 'pending') return Number.POSITIVE_INFINITY;
  return hasAction ? DEFAULT_ACTION_MS : DEFAULT_OK_MS;
}

/**
 * Stacked queued toast provider with persistent polite/alert live regions:
 * renders up to 3 active toasts with `data-stack="0".."2"`, supports `toast.promise()`
 * in-place morphing (pending spinner -> ok check / err) and countdown drain.
 * ok/info default to 5s, actionable toasts (e.g. Undo) default to 7s, and err/pending
 * persist until resolved or dismissed. Timers pause on hover or focus, resume on
 * leave/blur, and Escape dismisses the front toast.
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
  const prevFrontId = React.useRef<number | null>(null);
  const mounted = React.useRef(true);

  const toast = queue[0] ?? null;
  const visible = queue.slice(0, MAX_VISIBLE_TOASTS);

  const clearTimer = React.useCallback(() => {
    if (timer.current !== undefined) {
      clearTimeout(timer.current);
      timer.current = undefined;
    }
  }, []);

  React.useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      clearTimer();
    };
  }, [clearTimer]);

  const dismiss = React.useCallback(() => {
    clearTimer();
    startedAt.current = null;
    hovered.current = false;
    focused.current = false;
    setQueue((prev) => (prev.length ? prev.slice(1) : prev));
  }, [clearTimer]);

  const dismissById = React.useCallback((id: number) => {
    setQueue((prev) => {
      if (!prev.length) return prev;
      if (prev[0]?.id === id) {
        clearTimer();
        startedAt.current = null;
        hovered.current = false;
        focused.current = false;
      }
      return prev.filter((item) => item.id !== id);
    });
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
    const id = toast?.id ?? null;
    if (id !== prevFrontId.current) {
      hovered.current = false;
      focused.current = false;
      prevFrontId.current = id;
    }
    if (!toast) {
      remaining.current = 0;
      startedAt.current = null;
      return;
    }
    remaining.current = toast.duration;
    if (!hovered.current && !focused.current) {
      startTimer(toast.duration);
    }
    return clearTimer;
  }, [toast?.id, toast?.duration, toast?.tone, clearTimer, startTimer]);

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

  const show = React.useMemo<ShowToast>(() => {
    const push = ((textOrOpts: string | ToastOptions, maybeTone?: ToastTone) => {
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
    }) as ShowToast;

    push.promise = function promiseToast<T>(
      work: Promise<T> | (() => Promise<T>),
      messages: ToastPromiseMessages<T>,
    ): Promise<T> {
      const id = ++nextId.current;
      const pendingItem: ToastItem = {
        id,
        text: messages.loading,
        tone: 'pending',
        duration: Number.POSITIVE_INFINITY,
      };
      setQueue((prev) => [...prev, pendingItem]);

      let run: Promise<T>;
      try {
        run = Promise.resolve(typeof work === 'function' ? work() : work);
      } catch (err) {
        run = Promise.reject(err);
      }

      return run.then(
        (value) => {
          const text = typeof messages.success === 'function' ? messages.success(value) : messages.success;
          if (mounted.current) {
            setQueue((prev) =>
              prev.map((item) =>
                item.id === id
                  ? { ...item, text, tone: 'ok', duration: DEFAULT_OK_MS }
                  : item,
              ),
            );
          }
          return value;
        },
        (err) => {
          const text = typeof messages.error === 'function' ? messages.error(err) : messages.error;
          if (mounted.current) {
            setQueue((prev) =>
              prev.map((item) =>
                item.id === id
                  ? { ...item, text, tone: 'err', duration: Number.POSITIVE_INFINITY }
                  : item,
              ),
            );
          }
          throw err;
        },
      );
    };

    return push;
  }, []);

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div className="toastwrap">
        {visible.map((item, index) => {
          const hasDrain = index === 0 && Number.isFinite(item.duration) && item.duration > 0;
          return (
            <div
              key={item.id}
              className={cx('toast', item.tone)}
              data-stack={String(index)}
              data-toast-id={item.id}
              onPointerEnter={() => { hovered.current = true; pause(); }}
              onPointerLeave={(e) => {
                const wrap = e.currentTarget.closest('.toastwrap');
                if (wrap && e.relatedTarget instanceof Node && wrap.contains(e.relatedTarget)) return;
                hovered.current = false;
                resume();
              }}
              onFocus={() => { focused.current = true; pause(); }}
              onBlur={(e) => {
                const wrap = e.currentTarget.closest('.toastwrap');
                if (wrap && e.relatedTarget instanceof Node && wrap.contains(e.relatedTarget)) return;
                focused.current = false;
                resume();
              }}
            >
              {item.tone === 'pending' ? (
                <span className="spinner" aria-hidden="true" />
              ) : item.tone === 'ok' ? (
                CHECK_ICON
              ) : (
                <span className="dot" aria-hidden="true" />
              )}
              <span>{item.text}</span>
              {item.action && (
                <button
                  type="button"
                  className="toast-act"
                  onClick={() => {
                    const act = item.action;
                    dismissById(item.id);
                    act?.onClick();
                  }}
                >
                  {item.action.label}
                </button>
              )}
              <button type="button" aria-label={L.dismiss} onClick={() => dismissById(item.id)}>×</button>
              {hasDrain && (
                <span
                  className="toast-drain"
                  style={{ '--toast-dur': `${item.duration}ms` } as React.CSSProperties}
                  aria-hidden="true"
                />
              )}
            </div>
          );
        })}
      </div>
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {toast && toast.tone !== 'err' ? <span key={`${toast.id}-${toast.tone}`}>{toast.text}</span> : null}
      </div>
      <div className="sr-only" role="alert" aria-atomic="true">
        {toast?.tone === 'err' ? <span key={`${toast.id}-${toast.tone}`}>{toast.text}</span> : null}
      </div>
    </ToastContext.Provider>
  );
}

/** const toast = useToast(); toast('Quote issued.'); toast.promise(save(), { loading: 'Saving...', success: 'Saved', error: 'Failed' }); */
export function useToast(): ShowToast {
  return React.useContext(ToastContext);
}
