'use client';
import * as React from 'react';
import type { ButtonProps } from './button';
import { cx } from './cx';
import { stampOpticalContact, triggerHaptic, type TactileWeight } from './haptics';
import { ACTION_BUTTON_LABELS, type ActionButtonLabels } from './labels';

export type { ActionButtonLabels } from './labels';
export type ActionState = 'idle' | 'pending' | 'success' | 'error';

export interface ActionButtonProps extends Omit<ButtonProps, 'onClick'> {
  /** Click handler. Returning a Promise drives pending -> success/error automatically when uncontrolled. */
  onClick?: (event: React.MouseEvent<HTMLButtonElement>) => void | Promise<unknown>;
  /** Controlled state override. */
  state?: ActionState;
  /** Visible and announced label while pending. Default "Working...". */
  pendingLabel?: string;
  /** Visible and announced label after resolving. Default "Saved". */
  successLabel?: string;
  /** Visible and announced label after rejecting. Default "Failed · Retry". */
  errorLabel?: string;
  /** Auto-reset delay in ms after success before returning to idle. Default 1400. Pass 0 to stay settled. */
  resetMs?: number;
  /** Emit tactile haptics on press and settlement. Default true. */
  haptic?: boolean;
  /** Opt-in Web Audio synthesized micro-ticks. Default false. */
  sound?: boolean;
  /** Optional tactile weight profile for synthesized audio. */
  weight?: TactileWeight;
  /** Built-in label overrides. */
  labels?: Partial<ActionButtonLabels>;
  /** Notified whenever the state machine transitions. */
  onStateChange?: (state: ActionState) => void;
}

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

const ERROR_ICON = (
  <svg
    className="tactile-err"
    width="15"
    height="15"
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    <circle cx="8" cy="8" r="6" />
    <path d="M8 5v3.5M8 11.2h.01" />
  </svg>
);

/**
 * Width-locked morphing async ActionButton (.action-btn): drives idle -> pending ->
 * success/error automatically when `onClick` returns a Promise, stamps pointer-origin
 * optical contact caustics, fires tactile haptics, preserves button width via 1/1 CSS grid
 * overlap, and announces outcomes in separated polite/assertive live regions.
 */
export const ActionButton = React.forwardRef<HTMLButtonElement, ActionButtonProps>(
  (
    {
      variant = 'primary',
      size = 'md',
      loading = false,
      loadingLabel,
      state,
      pendingLabel,
      successLabel,
      errorLabel,
      resetMs = 1400,
      haptic = true,
      sound = false,
      weight,
      labels,
      onStateChange,
      onClick,
      onPointerDown,
      disabled,
      className,
      children,
      type,
      ...rest
    },
    ref,
  ) => {
    const L: ActionButtonLabels = { ...ACTION_BUTTON_LABELS, ...labels };
    const pendingText = pendingLabel ?? loadingLabel ?? L.pending;
    const successText = successLabel ?? L.success;
    const errorText = errorLabel ?? L.error;

    const isControlled = state !== undefined;
    const [internalState, setInternalState] = React.useState<ActionState>('idle');
    const activeState: ActionState = isControlled ? state : (loading ? 'pending' : internalState);

    const mountedRef = React.useRef(true);
    const runIdRef = React.useRef(0);
    const resetTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
    const prevControlledRef = React.useRef<ActionState | undefined>(state);

    const clearResetTimer = React.useCallback(() => {
      if (resetTimerRef.current !== null) {
        clearTimeout(resetTimerRef.current);
        resetTimerRef.current = null;
      }
    }, []);

    React.useEffect(() => {
      mountedRef.current = true;
      return () => {
        mountedRef.current = false;
        clearResetTimer();
      };
    }, [clearResetTimer]);

    React.useEffect(() => {
      if (!isControlled) {
        prevControlledRef.current = undefined;
        return;
      }
      const prev = prevControlledRef.current;
      prevControlledRef.current = state;
      if (prev === state || prev === undefined) return;
      if (haptic) {
        if (state === 'success') triggerHaptic('success', { sound, weight });
        else if (state === 'error') triggerHaptic('error', { sound, weight });
      }
      onStateChange?.(state);
    }, [isControlled, state, haptic, sound, weight, onStateChange]);

    const transition = React.useCallback(
      (next: ActionState) => {
        if (!isControlled) setInternalState(next);
        onStateChange?.(next);
      },
      [isControlled, onStateChange],
    );

    const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
      onPointerDown?.(e);
      if (e.defaultPrevented || disabled || activeState === 'pending') return;
      stampOpticalContact(e.currentTarget, e.clientX, e.clientY);
    };

    const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
      if (disabled || activeState === 'pending') {
        e.preventDefault();
        return;
      }
      clearResetTimer();
      if (e.detail === 0) {
        stampOpticalContact(e.currentTarget);
      }
      if (haptic) {
        triggerHaptic('tap', { sound, weight });
      }
      if (!onClick) return;

      let result: void | Promise<unknown>;
      try {
        result = onClick(e);
      } catch (err) {
        if (!isControlled) {
          transition('error');
          if (haptic) triggerHaptic('error', { sound, weight });
          return;
        }
        throw err;
      }

      if (result && typeof (result as PromiseLike<unknown>).then === 'function') {
        if (isControlled) return;
        const myRun = ++runIdRef.current;
        transition('pending');
        Promise.resolve(result).then(
          () => {
            if (!mountedRef.current || runIdRef.current !== myRun) return;
            transition('success');
            if (haptic) triggerHaptic('success', { sound, weight });
            if (resetMs > 0 && Number.isFinite(resetMs)) {
              resetTimerRef.current = setTimeout(() => {
                resetTimerRef.current = null;
                if (mountedRef.current && runIdRef.current === myRun) {
                  transition('idle');
                }
              }, resetMs);
            }
          },
          () => {
            if (!mountedRef.current || runIdRef.current !== myRun) return;
            transition('error');
            if (haptic) triggerHaptic('error', { sound, weight });
          },
        );
      }
    };

    const activeLabel =
      activeState === 'pending'
        ? pendingText
        : activeState === 'success'
          ? successText
          : errorText;

    const politeAnnouncement =
      activeState === 'pending'
        ? pendingText
        : activeState === 'success'
          ? successText
          : '';
    const assertiveAnnouncement = activeState === 'error' ? errorText : '';

    return (
      <>
        <button
          ref={ref}
          type={type ?? 'button'}
          className={cx('btn', `btn-${variant}`, size !== 'md' && size, 'action-btn', className)}
          disabled={disabled}
          aria-busy={activeState === 'pending' || undefined}
          aria-disabled={activeState === 'pending' || undefined}
          data-state={activeState}
          onPointerDown={handlePointerDown}
          onClick={handleClick}
          {...rest}
        >
          <span className="action-btn-grid" style={{ display: 'inline-grid', placeItems: 'center' }}>
            <span
              className="action-btn-slot"
              style={{
                gridArea: '1 / 1',
                visibility: activeState === 'idle' ? 'visible' : 'hidden',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 'inherit', /* sp-ok: preserve .btn icon+label width */
              }}
              aria-hidden={activeState !== 'idle' || undefined}
            >
              {children}
            </span>
            {activeState !== 'idle' && (
              <span
                className="action-btn-slot"
                style={{
                  gridArea: '1 / 1',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 'inherit', /* sp-ok: preserve .btn icon+label gap */
                }}
              >
                {activeState === 'pending' && <span className="spinner" aria-hidden="true" />}
                {activeState === 'success' && CHECK_ICON}
                {activeState === 'error' && ERROR_ICON}
                <span>{activeLabel}</span>
              </span>
            )}
          </span>
        </button>
        <span className="sr-only" role="status" aria-live="polite" aria-atomic="true">
          {politeAnnouncement}
        </span>
        <span className="sr-only" role="alert" aria-atomic="true">
          {assertiveAnnouncement}
        </span>
      </>
    );
  },
);
ActionButton.displayName = 'ActionButton';
