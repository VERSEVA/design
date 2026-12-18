'use client';
import * as React from 'react';
import { cx } from './cx';
import { FEEDBACK_PILL_LABELS, type FeedbackPillLabels } from './labels';

export type { FeedbackPillLabels } from './labels';
export type FeedbackPillState = 'idle' | 'pending' | 'success' | 'error';

export interface FeedbackPillProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Lifecycle phase rendered by the pill. */
  state: FeedbackPillState;
  /** Short acknowledgement message. */
  label?: string;
  /** Explicit visibility toggle. Defaults to `state !== 'idle'`. */
  visible?: boolean;
  /** Optional dismiss handler; renders a compact close button when supplied. */
  onDismiss?: () => void;
  /** Built-in label overrides. */
  labels?: Partial<FeedbackPillLabels>;
}

export interface FeedbackPillController {
  state: FeedbackPillState;
  label: string;
  pending: (label: string) => void;
  success: (label: string, hideAfterMs?: number) => void;
  error: (label: string, hideAfterMs?: number) => void;
  clear: () => void;
  props: {
    state: FeedbackPillState;
    label: string;
    visible: boolean;
    onDismiss: () => void;
  };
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

const WARN_ICON = (
  <svg
    className="tactile-warn"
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
    <path d="M8 2.4 14 13H2L8 2.4Z" />
    <path d="M8 6.4v3M8 11.2h.01" />
  </svg>
);

/**
 * Top-center Dynamic Spatial Glass Acknowledgement Pill (.fpill):
 * renders a floating Z2 Spatial Glass pill alongside permanently mounted separated
 * polite (`role="status"`) and assertive (`role="alert"`) visually hidden live regions,
 * with inline `.spinner`, animated `.tactile-check`, or warning glyph.
 */
export const FeedbackPill = React.forwardRef<HTMLDivElement, FeedbackPillProps>(
  ({ state, label, visible, onDismiss, labels, className, ...rest }, ref) => {
    const L: FeedbackPillLabels = { ...FEEDBACK_PILL_LABELS, ...labels };
    const isVisible = visible ?? state !== 'idle';
    const isError = state === 'error';
    const politeText = isVisible && !isError && label ? label : '';
    const assertiveText = isVisible && isError && label ? label : '';

    return (
      <>
        <div
          ref={ref}
          className={cx('fpill', className)}
          data-state={state}
          hidden={!isVisible}
          {...rest}
        >
          {state === 'pending' && <span className="spinner" aria-hidden="true" />}
          {state === 'success' && CHECK_ICON}
          {state === 'error' && WARN_ICON}
          {label ? <span className="fpill-label">{label}</span> : null}
          {onDismiss && isVisible ? (
            <button
              type="button"
              className="fpill-dismiss"
              aria-label={L.dismiss}
              onClick={onDismiss}
            >
              ×
            </button>
          ) : null}
        </div>
        <span className="sr-only" role="status" aria-live="polite" aria-atomic="true">
          {politeText}
        </span>
        <span className="sr-only" role="alert" aria-atomic="true">
          {assertiveText}
        </span>
      </>
    );
  },
);
FeedbackPill.displayName = 'FeedbackPill';

/**
 * Stateful controller hook for `<FeedbackPill>`:
 * `const pill = useFeedbackPill(); pill.pending('Saving...'); pill.success('Saved');`
 * Spread `pill.props` directly onto `<FeedbackPill {...pill.props} />`.
 */
export function useFeedbackPill(autoHideMs = 1800): FeedbackPillController {
  const [state, setState] = React.useState<FeedbackPillState>('idle');
  const [label, setLabel] = React.useState('');
  const timerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimer = React.useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  React.useEffect(() => clearTimer, [clearTimer]);

  const clear = React.useCallback(() => {
    clearTimer();
    setState('idle');
    setLabel('');
  }, [clearTimer]);

  const pending = React.useCallback(
    (nextLabel: string) => {
      clearTimer();
      setState('pending');
      setLabel(nextLabel);
    },
    [clearTimer],
  );

  const success = React.useCallback(
    (nextLabel: string, hideAfterMs?: number) => {
      clearTimer();
      setState('success');
      setLabel(nextLabel);
      const delay = hideAfterMs ?? autoHideMs;
      if (delay > 0 && Number.isFinite(delay)) {
        timerRef.current = setTimeout(() => {
          timerRef.current = null;
          setState('idle');
          setLabel('');
        }, delay);
      }
    },
    [clearTimer, autoHideMs],
  );

  const error = React.useCallback(
    (nextLabel: string, hideAfterMs?: number) => {
      clearTimer();
      setState('error');
      setLabel(nextLabel);
      if (hideAfterMs !== undefined && hideAfterMs > 0 && Number.isFinite(hideAfterMs)) {
        timerRef.current = setTimeout(() => {
          timerRef.current = null;
          setState('idle');
          setLabel('');
        }, hideAfterMs);
      }
    },
    [clearTimer],
  );

  const props = React.useMemo(
    () => ({
      state,
      label,
      visible: state !== 'idle',
      onDismiss: clear,
    }),
    [state, label, clear],
  );

  return { state, label, pending, success, error, clear, props };
}
