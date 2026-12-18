'use client';
import * as React from 'react';
import { cx } from './cx';
import { stampOpticalContact, triggerHaptic, type TactileWeight } from './haptics';
import { HOLD_BUTTON_LABELS, type HoldButtonLabels } from './labels';

export type { HoldButtonLabels } from './labels';

export interface HoldButtonProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'onClick'> {
  /** Hold duration in ms required to confirm. Default 900. */
  duration?: number;
  /** Called once hold progress reaches 100%. May return a Promise. */
  onConfirm: () => void | Promise<unknown>;
  /** Button tone variant. Default 'destructive'. */
  variant?: 'destructive' | 'primary' | 'secondary';
  size?: 'sm' | 'md' | 'lg';
  /** Optional label displayed while holding. */
  holdingLabel?: string;
  /** Polite prompt shown and announced when released early. Default "Hold longer". */
  shortHoldLabel?: string;
  /** Label shown and announced after confirmation. Default "Confirmed". */
  confirmedLabel?: string;
  /** Emit escalating tactile haptics at start, 25/50/75%, and commit. Default true. */
  haptic?: boolean;
  /** Opt-in Web Audio synthesized micro-ticks. Default false. */
  sound?: boolean;
  /** Optional tactile weight profile for synthesized audio. */
  weight?: TactileWeight;
  /** Built-in label overrides. */
  labels?: Partial<HoldButtonLabels>;
  disabled?: boolean;
  className?: string;
  children: React.ReactNode;
}

type HoldStatus = 'idle' | 'holding' | 'short' | 'confirmed';

const MILESTONES = [25, 50, 75] as const;
const SHORT_HOLD_RESET_MS = 1500;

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

/**
 * Pointer + keyboard Hold-to-Confirm destructive control (.hold-btn):
 * drives `--hold-p` (0..1) via requestAnimationFrame without per-frame re-renders,
 * fires escalating `tick` haptics at 25/50/75%, commits `onConfirm()` + `success`
 * haptic at 100%, resets smoothly with polite feedback on early release, and
 * honors `prefers-reduced-motion` while preserving the safety hold duration.
 */
export const HoldButton = React.forwardRef<HTMLButtonElement, HoldButtonProps>(
  (
    {
      duration = 900,
      onConfirm,
      variant = 'destructive',
      size = 'md',
      holdingLabel,
      shortHoldLabel,
      confirmedLabel,
      haptic = true,
      sound = false,
      weight,
      labels,
      disabled = false,
      className,
      children,
      type,
      onPointerDown,
      onPointerUp,
      onPointerLeave,
      onPointerCancel,
      onKeyDown,
      onKeyUp,
      onBlur,
      ...rest
    },
    forwardedRef,
  ) => {
    const L: HoldButtonLabels = { ...HOLD_BUTTON_LABELS, ...labels };
    const shortText = shortHoldLabel ?? L.shortHold;
    const confirmedText = confirmedLabel ?? L.confirmed;

    const [status, setStatus] = React.useState<HoldStatus>('idle');
    const [announcement, setAnnouncement] = React.useState('');

    const btnRef = React.useRef<HTMLButtonElement | null>(null);
    const disabledRef = React.useRef(disabled);
    disabledRef.current = disabled;
    const holdingRef = React.useRef(false);
    const confirmedRef = React.useRef(false);
    const rafRef = React.useRef<number | null>(null);
    const startTimeRef = React.useRef(0);
    const milestonesRef = React.useRef<Set<number>>(new Set());
    const shortTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
    const onConfirmRef = React.useRef(onConfirm);
    onConfirmRef.current = onConfirm;

    const setRef = React.useCallback(
      (node: HTMLButtonElement | null) => {
        btnRef.current = node;
        if (typeof forwardedRef === 'function') forwardedRef(node);
        else if (forwardedRef) forwardedRef.current = node;
      },
      [forwardedRef],
    );

    const setProgress = React.useCallback((p: number) => {
      const el = btnRef.current;
      if (!el) return;
      el.style.setProperty('--hold-p', p === 0 ? '0' : p === 1 ? '1' : p.toFixed(4));
    }, []);

    const cancelFrame = React.useCallback(() => {
      if (rafRef.current !== null && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(rafRef.current);
      }
      rafRef.current = null;
    }, []);

    const clearShortTimer = React.useCallback(() => {
      if (shortTimerRef.current !== null) {
        clearTimeout(shortTimerRef.current);
        shortTimerRef.current = null;
      }
    }, []);

    React.useEffect(() => {
      setProgress(0);
      return () => {
        holdingRef.current = false;
        cancelFrame();
        clearShortTimer();
      };
    }, [setProgress, cancelFrame, clearShortTimer]);

    React.useEffect(() => {
      if (disabled && holdingRef.current) {
        holdingRef.current = false;
        cancelFrame();
        setProgress(0);
        setStatus('idle');
        setAnnouncement('');
      }
    }, [disabled, cancelFrame, setProgress]);

    const commitHold = React.useCallback(() => {
      holdingRef.current = false;
      cancelFrame();
      confirmedRef.current = true;
      setProgress(1);
      setStatus('confirmed');
      setAnnouncement(confirmedText);
      if (haptic) {
        triggerHaptic('success', { sound, weight });
      }
      const res = onConfirmRef.current();
      if (res && typeof (res as PromiseLike<unknown>).then === 'function') {
        Promise.resolve(res).catch(() => {});
      }
    }, [cancelFrame, setProgress, confirmedText, haptic, sound, weight]);

    const startHold = React.useCallback(() => {
      if (disabled || holdingRef.current || confirmedRef.current) return;
      clearShortTimer();
      holdingRef.current = true;
      milestonesRef.current = new Set();
      const targetMs = Math.max(50, duration);
      startTimeRef.current = typeof performance !== 'undefined' ? performance.now() : Date.now();
      setProgress(0);
      setAnnouncement('');
      setStatus('holding');
      if (haptic) {
        triggerHaptic('tap', { sound, weight });
      }

      const step = (frameTs: number) => {
        if (!holdingRef.current || disabledRef.current) {
          holdingRef.current = false;
          cancelFrame();
          return;
        }
        const now = typeof performance !== 'undefined' ? performance.now() : frameTs;
        const elapsed = Math.max(0, now - startTimeRef.current);
        const p = Math.min(1, elapsed / targetMs);
        setProgress(p);
        const pct = Math.round(p * 100);

        for (let i = 0; i < MILESTONES.length; i++) {
          const m = MILESTONES[i]!;
          if (pct >= m && !milestonesRef.current.has(m)) {
            milestonesRef.current.add(m);
            if (haptic) {
              triggerHaptic('tick', { sound, weight, pitchBoost: i * 320 });
            }
          }
        }

        if (p >= 1) {
          commitHold();
        } else if (typeof requestAnimationFrame === 'function') {
          rafRef.current = requestAnimationFrame(step);
        }
      };

      if (typeof requestAnimationFrame === 'function') {
        rafRef.current = requestAnimationFrame(step);
      }
    }, [disabled, clearShortTimer, duration, setProgress, haptic, sound, weight, commitHold]);

    const cancelHold = React.useCallback(() => {
      if (!holdingRef.current) return;
      holdingRef.current = false;
      cancelFrame();
      setProgress(0);
      setStatus('short');
      setAnnouncement(shortText);
      clearShortTimer();
      shortTimerRef.current = setTimeout(() => {
        shortTimerRef.current = null;
        if (!holdingRef.current && !confirmedRef.current) {
          setStatus('idle');
          setAnnouncement('');
        }
      }, SHORT_HOLD_RESET_MS);
    }, [cancelFrame, setProgress, shortText, clearShortTimer]);

    const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
      onPointerDown?.(e);
      if (e.defaultPrevented || disabled) return;
      if (typeof e.button === 'number' && e.button !== 0) return;
      stampOpticalContact(e.currentTarget, e.clientX, e.clientY);
      startHold();
    };

    const handlePointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
      onPointerUp?.(e);
      cancelHold();
    };

    const handlePointerLeave = (e: React.PointerEvent<HTMLButtonElement>) => {
      onPointerLeave?.(e);
      cancelHold();
    };

    const handlePointerCancel = (e: React.PointerEvent<HTMLButtonElement>) => {
      onPointerCancel?.(e);
      cancelHold();
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
      onKeyDown?.(e);
      if (e.defaultPrevented || disabled) return;
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        if (!e.repeat) {
          stampOpticalContact(e.currentTarget);
          startHold();
        }
      }
    };

    const handleKeyUp = (e: React.KeyboardEvent<HTMLButtonElement>) => {
      onKeyUp?.(e);
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        cancelHold();
      }
    };

    const handleBlur = (e: React.FocusEvent<HTMLButtonElement>) => {
      onBlur?.(e);
      cancelHold();
    };

    return (
      <>
        <button
          ref={setRef}
          type={type ?? 'button'}
          className={cx('btn', `btn-${variant}`, size !== 'md' && size, 'hold-btn', className)}
          disabled={disabled}
          data-holding={status === 'holding' ? 'true' : 'false'}
          data-state={status}
          data-confirmed={status === 'confirmed' ? 'true' : undefined}
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerLeave}
          onPointerCancel={handlePointerCancel}
          onKeyDown={handleKeyDown}
          onKeyUp={handleKeyUp}
          onBlur={handleBlur}
          {...rest}
        >
          <span className="hold-fill" aria-hidden="true" />
          <span className="hold-label">
            {status === 'confirmed' ? (
              <>
                {CHECK_ICON}
                <span>{confirmedText}</span>
              </>
            ) : status === 'holding' && holdingLabel ? (
              <span>{holdingLabel}</span>
            ) : status === 'short' ? (
              <span>{shortText}</span>
            ) : (
              children
            )}
          </span>
        </button>
        <span className="sr-only" role="status" aria-live="polite" aria-atomic="true">
          {announcement}
        </span>
      </>
    );
  },
);
HoldButton.displayName = 'HoldButton';
