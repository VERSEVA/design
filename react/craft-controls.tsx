'use client';
import * as React from 'react';
import { cx } from './cx';
import { isReducedMotion, triggerHaptic } from './haptics';
import { CRAFT_CONTROLS_LABELS, type CraftControlsLabels } from './labels';
import {
  diffMorphChars,
  scorePassword,
  snapMagneticValue,
  splitMiddleTruncate,
  splitOtpPaste,
} from './craft-controls-state';

export { CRAFT_CONTROLS_LABELS, type CraftControlsLabels } from './labels';
export type {
  MagneticSnapResult,
  MiddleTruncateParts,
  MorphCharToken,
  PasswordCheckItem,
  PasswordStrengthResult,
} from './craft-controls-state';

function isMotionHalted(el: Element | null): boolean {
  if (isReducedMotion(el)) return true;
  const g = globalThis as { document?: Document };
  if (g.document?.documentElement?.dataset.motion === 'paused') return true;
  if (el?.closest('[data-motion-sim="reduced"]')) return true;
  return false;
}

/* =========================================================================
   1. OtpInput (.cc-otp): numeric one-time-code tiles with paste + auto-submit
   ========================================================================= */
export type OtpStatus = 'idle' | 'verifying' | 'verified' | 'error';

export interface OtpInputProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onChange'> {
  length?: number;
  status?: OtpStatus;
  errorMessage?: string;
  onComplete?: (code: string) => void;
  onCodeChange?: (code: string) => void;
  labels?: Partial<CraftControlsLabels>;
}

export function OtpInput({
  length = 6,
  status = 'idle',
  errorMessage,
  onComplete,
  onCodeChange,
  labels,
  className,
  'aria-label': ariaLabel,
  ...rest
}: OtpInputProps) {
  const copy = { ...CRAFT_CONTROLS_LABELS, ...labels };
  const size = Math.max(4, Math.min(8, Math.floor(length)));
  const [digits, setDigits] = React.useState<string[]>(() => Array.from({ length: size }, () => ''));
  const inputRefs = React.useRef<Array<HTMLInputElement | null>>([]);

  React.useEffect(() => {
    setDigits((prev) => Array.from({ length: size }, (_, i) => prev[i] ?? ''));
  }, [size]);

  const commit = (next: string[], triggerComplete = true) => {
    setDigits(next);
    const code = next.join('');
    onCodeChange?.(code);
    if (triggerComplete && next.every((d) => d.length === 1)) {
      triggerHaptic('detent');
      onComplete?.(code);
    }
  };

  const onSlotChange = (idx: number, raw: string, selectionStart: number | null) => {
    const clean = raw.replace(/\D/g, '');
    if (clean.length > 2 || (idx === 0 && clean.length >= size)) {
      const pasted = splitOtpPaste(clean, size);
      commit(pasted);
      const focusIdx = Math.min(size - 1, clean.length - 1);
      inputRefs.current[focusIdx]?.focus({ preventScroll: true });
      return;
    }
    let digit = clean;
    if (clean.length === 2) {
      const prev = digits[idx] ?? '';
      if (selectionStart === 1) digit = clean[0] ?? '';
      else if (prev && clean[0] === prev) digit = clean[1] ?? '';
      else if (prev && clean[1] === prev) digit = clean[0] ?? '';
      else digit = clean.slice(-1);
    }
    const next = [...digits];
    next[idx] = digit;
    commit(next);
    if (digit && idx < size - 1) {
      inputRefs.current[idx + 1]?.focus({ preventScroll: true });
    }
  };

  const onSlotPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const text = e.clipboardData?.getData('text') ?? '';
    if (!text) return;
    e.preventDefault();
    const pasted = splitOtpPaste(text, size);
    commit(pasted);
    const filled = pasted.filter(Boolean).length;
    inputRefs.current[Math.min(size - 1, Math.max(0, filled - 1))]?.focus({ preventScroll: true });
  };

  const onSlotKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, idx: number) => {
    if (e.key === 'Backspace' && !digits[idx] && idx > 0) {
      e.preventDefault();
      const next = [...digits];
      next[idx - 1] = '';
      commit(next, false);
      inputRefs.current[idx - 1]?.focus({ preventScroll: true });
    } else if (e.key === 'ArrowLeft' && idx > 0) {
      e.preventDefault();
      inputRefs.current[idx - 1]?.focus({ preventScroll: true });
    } else if (e.key === 'ArrowRight' && idx < size - 1) {
      e.preventDefault();
      inputRefs.current[idx + 1]?.focus({ preventScroll: true });
    }
  };

  return (
    <div {...rest} className={cx('cc-otp', className)} data-status={status}>
      <div className="cc-otp-row" role="group" aria-label={ariaLabel ?? copy.otpLabel}>
        {digits.map((digit, idx) => (
          <React.Fragment key={idx}>
            {size >= 6 && size % 2 === 0 && idx === size / 2 && (
              <span className="cc-otp-sep" aria-hidden="true" />
            )}
            <input
              ref={(node) => { inputRefs.current[idx] = node; }}
              type="text"
              inputMode="numeric"
              autoComplete={idx === 0 ? 'one-time-code' : 'off'}
              maxLength={size}
              className="cc-otp-slot"
              aria-label={copy.otpSlot(idx, size)}
              aria-invalid={status === 'error' ? 'true' : undefined}
              value={digit}
              disabled={status === 'verifying' || status === 'verified'}
              onChange={(e) => onSlotChange(idx, e.target.value, e.target.selectionStart)}
              onPaste={onSlotPaste}
              onKeyDown={(e) => onSlotKeyDown(e, idx)}
            />
          </React.Fragment>
        ))}
      </div>
      {status === 'verified' && (
        <span className="cc-otp-status" role="status" aria-live="polite">
          <svg viewBox="0 0 16 16" width="14" height="14" fill="none" aria-hidden="true">
            <path d="M3.5 8.5 6.5 11.5 12.5 4.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span>{copy.otpVerified}</span>
        </span>
      )}
      {status === 'error' && (
        <span className="cc-otp-err" role="alert">
          {errorMessage ?? copy.otpInvalid}
        </span>
      )}
    </div>
  );
}

/* =========================================================================
   2. IconSwap (.cc-iswap): dual-slot optical blur + scale icon crossfade
   ========================================================================= */
export interface IconSwapProps extends React.HTMLAttributes<HTMLSpanElement> {
  swapped: boolean;
  activeIcon: React.ReactNode;
  inactiveIcon: React.ReactNode;
}

export function IconSwap({
  swapped,
  activeIcon,
  inactiveIcon,
  className,
  ...rest
}: IconSwapProps) {
  return (
    <span
      {...rest}
      className={cx('cc-iswap', className)}
      data-swapped={swapped ? 'true' : 'false'}
      aria-hidden="true"
    >
      <span className="cc-iswap-slot" data-slot="inactive">
        {inactiveIcon}
      </span>
      <span className="cc-iswap-slot" data-slot="active">
        {activeIcon}
      </span>
    </span>
  );
}

/* =========================================================================
   3. PasswordStrengthField (.cc-pw): reward early, punish late
   ========================================================================= */
export interface PasswordStrengthFieldProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: string;
  showErrors?: boolean;
  labels?: Partial<CraftControlsLabels>;
}

export function PasswordStrengthField({
  label,
  id,
  value: controlledValue,
  defaultValue = '',
  onChange,
  onBlur,
  showErrors = false,
  labels,
  className,
  ...rest
}: PasswordStrengthFieldProps) {
  const copy = { ...CRAFT_CONTROLS_LABELS, ...labels };
  const autoId = React.useId();
  const inputId = id ?? `cc-pw-${autoId}`;
  const errId = `${inputId}-err`;
  const [innerValue, setInnerValue] = React.useState(String(defaultValue));
  const [revealed, setRevealed] = React.useState(false);
  const [touched, setTouched] = React.useState(false);

  const value = controlledValue !== undefined ? String(controlledValue) : innerValue;
  const result = scorePassword(value);
  const shouldPunish = (touched || showErrors) && value.length > 0 && !result.strong;
  const unmet = result.checks.filter((c) => !c.met).map((c) => c.label);

  return (
    <div
      className={cx('cc-pw', className)}
      data-score={String(result.score)}
      data-strong={result.strong ? 'true' : 'false'}
      data-error={shouldPunish ? 'true' : 'false'}
    >
      <div className="cc-pw-hd">
        <label htmlFor={inputId}>{label}</label>
        <span className="cc-pw-tier" aria-live="polite">
          {copy.strengthLevels[result.score]}
        </span>
      </div>

      <div className="cc-pw-wrap">
        <input
          {...rest}
          id={inputId}
          type={revealed ? 'text' : 'password'}
          autoComplete={rest.autoComplete ?? 'new-password'}
          className="cc-pw-input"
          value={value}
          aria-invalid={shouldPunish ? 'true' : undefined}
          aria-describedby={shouldPunish ? errId : undefined}
          onChange={(e) => {
            if (controlledValue === undefined) setInnerValue(e.target.value);
            onChange?.(e);
          }}
          onBlur={(e) => {
            setTouched(true);
            onBlur?.(e);
          }}
        />
        <button
          type="button"
          className="cc-pw-toggle"
          aria-label={revealed ? copy.hidePassword : copy.showPassword}
          aria-pressed={revealed}
          onClick={() => setRevealed((v) => !v)}
        >
          <IconSwap
            swapped={revealed}
            inactiveIcon={(
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z" />
                <circle cx="12" cy="12" r="2.8" />
              </svg>
            )}
            activeIcon={(
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 3l18 18" />
                <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" />
                <path d="M9.9 5.2A10.9 10.9 0 0 1 12 5c6.5 0 10 7 10 7a17.5 17.5 0 0 1-3.2 4.3" />
                <path d="M6.2 6.2A17.7 17.7 0 0 0 2 12s3.5 7 10 7a10.6 10.6 0 0 0 4.3-.9" />
              </svg>
            )}
          />
        </button>
      </div>

      <div className="cc-pw-meter" aria-hidden="true">
        {[0, 1, 2, 3].map((slot) => (
          <span key={slot} className="cc-pw-bar" data-filled={result.score > slot ? 'true' : undefined} />
        ))}
      </div>

      {shouldPunish && (
        <p id={errId} className="cc-pw-err" role="alert">
          Add: {unmet.slice(0, 2).join(', ')}.
        </p>
      )}
    </div>
  );
}

/* =========================================================================
   4. TextMorph (.cc-tmorph): occurrence-keyed shared-letter label transition
   ========================================================================= */
export interface TextMorphProps extends React.HTMLAttributes<HTMLSpanElement> {
  text: string;
}

export function TextMorph({ text, className, ...rest }: TextMorphProps) {
  const [pair, setPair] = React.useState<{ prev: string; curr: string }>({ prev: text, curr: text });
  if (pair.curr !== text) {
    setPair({ prev: pair.curr, curr: text });
  }
  const tokens = React.useMemo(() => diffMorphChars(pair.prev, pair.curr), [pair.prev, pair.curr]);

  return (
    <span {...rest} className={cx('cc-tmorph', className)}>
      <span className="sr-only">{text}</span>
      <span className="cc-tmorph-visual" aria-hidden="true">
        {tokens.map((tok) => (
          <span
            key={tok.key}
            className="cc-tmorph-ch"
            data-kept={tok.kept ? 'true' : 'false'}
          >
            {tok.char === ' ' ? '\u00A0' : tok.char}
          </span>
        ))}
      </span>
    </span>
  );
}

/* =========================================================================
   5. SearchMorph (.cc-smorph): Clear Crystal button morphs to search field
   ========================================================================= */
export interface SearchMorphProps extends React.HTMLAttributes<HTMLDivElement> {
  value?: string;
  defaultValue?: string;
  placeholder?: string;
  onValueChange?: (next: string) => void;
  onSearchSubmit?: (value: string) => void;
  labels?: Partial<CraftControlsLabels>;
}

export function SearchMorph({
  value: controlledValue,
  defaultValue = '',
  placeholder,
  onValueChange,
  onSearchSubmit,
  labels,
  className,
  ...rest
}: SearchMorphProps) {
  const copy = { ...CRAFT_CONTROLS_LABELS, ...labels };
  const [open, setOpen] = React.useState(false);
  const [innerVal, setInnerVal] = React.useState(defaultValue);
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);

  const val = controlledValue !== undefined ? controlledValue : innerVal;

  React.useEffect(() => {
    if (open) {
      inputRef.current?.focus({ preventScroll: true });
    }
  }, [open]);

  const collapse = (restoreFocus: boolean) => {
    setOpen(false);
    if (restoreFocus) triggerRef.current?.focus({ preventScroll: true });
  };

  const handleBlur = (e: React.FocusEvent<HTMLDivElement>) => {
    rest.onBlur?.(e);
    if (open && !val && e.relatedTarget instanceof Node && !e.currentTarget.contains(e.relatedTarget)) {
      collapse(false);
    }
  };

  return (
    <div
      {...rest}
      className={cx('cc-smorph', className)}
      data-open={open ? 'true' : 'false'}
      onBlur={handleBlur}
    >
      <button
        ref={triggerRef}
        type="button"
        className="cmd-pill cc-smorph-btn"
        aria-label={copy.searchOpen}
        aria-expanded={open}
        aria-hidden={open || undefined}
        tabIndex={open ? -1 : undefined}
        onClick={() => setOpen(true)}
      >
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true">
          <circle cx="11" cy="11" r="6.5" />
          <path d="m16 16 4 4" />
        </svg>
      </button>

      {open && (
        <div className="cc-smorph-panel">
          <input
            ref={inputRef}
            type="search"
            enterKeyHint="search"
            className="cc-smorph-input"
            aria-label={copy.searchOpen}
            placeholder={placeholder ?? copy.searchPlaceholder}
            value={val}
            onChange={(e) => {
              if (controlledValue === undefined) setInnerVal(e.target.value);
              onValueChange?.(e.target.value);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.preventDefault();
                collapse(true);
              } else if (e.key === 'Enter') {
                onSearchSubmit?.(val);
              }
            }}
          />
          <button
            type="button"
            className="btn btn-ghost sm icon"
            aria-label={copy.searchClose}
            onClick={() => collapse(true)}
          >
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>
      )}
    </div>
  );
}

/* =========================================================================
   6. MagneticSlider (.cc-mslider): snap stops, rubber-band, hold/dblclick edit
   ========================================================================= */
export interface MagneticSliderProps extends React.HTMLAttributes<HTMLDivElement> {
  label: string;
  min?: number;
  max?: number;
  step?: number;
  stops?: ReadonlyArray<number>;
  value?: number;
  defaultValue?: number;
  unit?: string;
  onValueChange?: (next: number) => void;
  labels?: Partial<CraftControlsLabels>;
}

export function MagneticSlider({
  label,
  min = 0,
  max = 100,
  step = 1,
  stops = [],
  value: controlledValue,
  defaultValue = 50,
  unit = '',
  onValueChange,
  labels,
  className,
  ...rest
}: MagneticSliderProps) {
  const copy = { ...CRAFT_CONTROLS_LABELS, ...labels };
  const trackRef = React.useRef<HTMLDivElement>(null);
  const thumbRef = React.useRef<HTMLButtonElement>(null);
  const editRef = React.useRef<HTMLInputElement>(null);
  const draggingRef = React.useRef(false);
  const holdTimerRef = React.useRef<number>(0);

  const [innerVal, setInnerVal] = React.useState(defaultValue);
  const [pullPx, setPullPx] = React.useState(0);
  const [editing, setEditing] = React.useState(false);
  const [draft, setDraft] = React.useState('');

  const safeStep = step > 0 ? step : 1;
  const current = Math.max(min, Math.min(max, controlledValue ?? innerVal));
  const lastCommittedRef = React.useRef(current);
  lastCommittedRef.current = current;
  const pct = max > min ? ((current - min) / (max - min)) * 100 : 0;

  React.useEffect(() => {
    if (editing) editRef.current?.focus({ preventScroll: true });
  }, [editing]);

  React.useEffect(() => () => {
    window.clearTimeout(holdTimerRef.current);
  }, []);

  const commit = (nextRaw: number, allowSnap = true) => {
    const snap = allowSnap
      ? snapMagneticValue(nextRaw, min, max, stops, Math.max(2, (max - min) * 0.03), 12)
      : { value: Math.max(min, Math.min(max, nextRaw)), snapped: false, pullPx: 0 };
    const rounded = Number((Math.round(snap.value / safeStep) * safeStep).toFixed(4));
    const clamped = Math.max(min, Math.min(max, rounded));
    setPullPx(trackRef.current && isMotionHalted(trackRef.current) ? 0 : snap.pullPx);
    if (controlledValue === undefined) setInnerVal(clamped);
    if (snap.snapped && clamped !== lastCommittedRef.current && snap.pullPx === 0) triggerHaptic('detent');
    lastCommittedRef.current = clamped;
    onValueChange?.(clamped);
  };

  const valueFromClientX = (clientX: number) => {
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0 || !Number.isFinite(clientX)) return current;
    const rawRatio = (clientX - rect.left) / rect.width;
    return min + rawRatio * (max - min);
  };

  const openExactEdit = () => {
    setDraft(String(current));
    setEditing(true);
  };

  const closeExactEdit = (save: boolean) => {
    if (save) {
      const parsed = Number.parseFloat(draft);
      if (Number.isFinite(parsed)) commit(parsed, false);
    }
    setEditing(false);
    setPullPx(0);
    thumbRef.current?.focus({ preventScroll: true });
  };

  return (
    <div
      {...rest}
      className={cx('cc-mslider', className)}
      style={{
        ...rest.style,
        ['--cc-slider-p' as string]: `${pct.toFixed(2)}%`,
        ['--cc-slider-pull' as string]: `${pullPx.toFixed(2)}px`,
      }}
    >
      <div className="cc-mslider-hd">
        <span className="cc-mslider-label">{label}</span>
        {editing ? (
          <input
            ref={editRef}
            type="text"
            inputMode="decimal"
            className="cc-mslider-edit"
            aria-label={`${label} exact value`}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={() => closeExactEdit(true)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') { e.preventDefault(); closeExactEdit(true); }
              else if (e.key === 'Escape') { e.preventDefault(); closeExactEdit(false); }
            }}
          />
        ) : (
          <span className="cc-mslider-val">
            {current}{unit}
          </span>
        )}
      </div>

      <div
        ref={trackRef}
        className="cc-mslider-track"
        onDoubleClick={openExactEdit}
        onPointerDown={(e) => {
          draggingRef.current = true;
          e.currentTarget.setPointerCapture?.(e.pointerId);
          commit(valueFromClientX(e.clientX));
          holdTimerRef.current = window.setTimeout(() => {
            draggingRef.current = false;
            openExactEdit();
          }, 800);
        }}
        onPointerMove={(e) => {
          if (!draggingRef.current) return;
          window.clearTimeout(holdTimerRef.current);
          commit(valueFromClientX(e.clientX));
        }}
        onPointerUp={(e) => {
          window.clearTimeout(holdTimerRef.current);
          if (!draggingRef.current) return;
          draggingRef.current = false;
          setPullPx(0);
          e.currentTarget.releasePointerCapture?.(e.pointerId);
        }}
        onPointerCancel={() => {
          window.clearTimeout(holdTimerRef.current);
          draggingRef.current = false;
          setPullPx(0);
        }}
      >
        <span className="cc-mslider-rail" aria-hidden="true">
          <span className="cc-mslider-fill" />
          {stops.map((stop) => {
            const sp = max > min ? ((stop - min) / (max - min)) * 100 : 0;
            return (
              <span
                key={stop}
                className="cc-mslider-stop"
                style={{ insetInlineStart: `${sp.toFixed(2)}%` }}
              />
            );
          })}
        </span>

        <button
          ref={thumbRef}
          type="button"
          role="slider"
          className="cc-mslider-thumb"
          aria-label={label}
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuenow={current}
          aria-valuetext={unit ? `${current}${unit}` : undefined}
          title={copy.sliderEditHint}
          onKeyDown={(e) => {
            const big = Math.max(safeStep * 5, (max - min) * 0.1);
            if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); commit(current + safeStep, false); }
            else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); commit(current - safeStep, false); }
            else if (e.key === 'PageUp') { e.preventDefault(); commit(current + big, false); }
            else if (e.key === 'PageDown') { e.preventDefault(); commit(current - big, false); }
            else if (e.key === 'Home') { e.preventDefault(); commit(min, false); }
            else if (e.key === 'End') { e.preventDefault(); commit(max, false); }
          }}
        />
      </div>
    </div>
  );
}

/* =========================================================================
   7. OptimisticLike (.cc-like): immediate count roll + accent-only when liked
   ========================================================================= */
export interface OptimisticLikeProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'onToggle'> {
  count: number;
  liked?: boolean;
  defaultLiked?: boolean;
  onToggle?: (nextLiked: boolean) => void | Promise<void>;
  labels?: Partial<CraftControlsLabels>;
}

export function OptimisticLike({
  count,
  liked: controlledLiked,
  defaultLiked = false,
  onToggle,
  labels,
  className,
  ...rest
}: OptimisticLikeProps) {
  const copy = { ...CRAFT_CONTROLS_LABELS, ...labels };
  const mountedRef = React.useRef(true);
  const reqIdRef = React.useRef(0);
  const popTimerRef = React.useRef<number>(0);
  const [innerLiked, setInnerLiked] = React.useState(defaultLiked);
  const [delta, setDelta] = React.useState(0);
  const [errorMsg, setErrorMsg] = React.useState('');
  const [popping, setPopping] = React.useState(false);

  React.useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      window.clearTimeout(popTimerRef.current);
    };
  }, []);

  React.useEffect(() => {
    setDelta(0);
  }, [count]);

  const isLiked = controlledLiked ?? innerLiked;
  const displayCount = Math.max(0, count + delta);

  const handleClick = async () => {
    const reqId = ++reqIdRef.current;
    setErrorMsg('');
    const prevLiked = isLiked;
    const prevDelta = delta;
    const nextLiked = !prevLiked;

    if (controlledLiked === undefined) setInnerLiked(nextLiked);
    setDelta(prevDelta + (nextLiked ? 1 : -1));
    if (nextLiked) {
      triggerHaptic('detent');
      window.clearTimeout(popTimerRef.current);
      setPopping(true);
      popTimerRef.current = window.setTimeout(() => {
        if (mountedRef.current) setPopping(false);
      }, 320);
    }

    try {
      await onToggle?.(nextLiked);
    } catch {
      if (!mountedRef.current || reqIdRef.current !== reqId) return;
      if (controlledLiked === undefined) setInnerLiked(prevLiked);
      setDelta(prevDelta);
      setErrorMsg(copy.likeFailed);
    }
  };

  return (
    <span className="cc-like-wrap">
      <button
        {...rest}
        type="button"
        aria-pressed={isLiked}
        aria-label={isLiked ? copy.unlike : copy.like}
        data-liked={isLiked ? 'true' : 'false'}
        data-pop={popping ? 'true' : undefined}
        className={cx('cc-like', className)}
        onClick={() => void handleClick()}
      >
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" className="cc-like-heart">
          <path
            d="M12 20.5s-7-4.4-9-8.5C1.3 8.5 3.6 5 7.2 5c2 0 3.6 1.1 4.8 2.7C13.2 6.1 14.8 5 16.8 5c3.6 0 5.9 3.5 4.2 7-2 4.1-9 8.5-9 8.5Z"
            fill={isLiked ? 'currentColor' : 'none'}
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        </svg>
        <span key={displayCount} className="cc-like-count">
          {displayCount}
        </span>
      </button>
      {errorMsg && (
        <span className="cc-like-err" role="alert">
          {errorMsg}
        </span>
      )}
    </span>
  );
}

/* =========================================================================
   8. TravelingTooltipGroup (.cc-ttip): single shared tooltip gliding anchors
   ========================================================================= */
interface TooltipContextValue {
  show: (label: string, anchor: HTMLElement, immediate: boolean) => void;
  hide: () => void;
}

const TooltipGroupContext = React.createContext<TooltipContextValue | null>(null);

export interface TravelingTooltipGroupProps extends React.HTMLAttributes<HTMLDivElement> {
  delayMs?: number;
}

export function TravelingTooltipGroup({
  delayMs = 240,
  className,
  children,
  ...rest
}: TravelingTooltipGroupProps) {
  const hostRef = React.useRef<HTMLDivElement>(null);
  const timerRef = React.useRef<number>(0);
  const [state, setState] = React.useState<{ label: string; x: number; y: number } | null>(null);
  const stateRef = React.useRef(state);
  stateRef.current = state;

  const positionFor = (anchor: HTMLElement) => {
    const host = hostRef.current;
    if (!host) return { x: 0, y: 0 };
    const hr = host.getBoundingClientRect();
    const ar = anchor.getBoundingClientRect();
    const g = globalThis as { getComputedStyle?: typeof getComputedStyle };
    const rtl = typeof g.getComputedStyle === 'function' && g.getComputedStyle(host).direction === 'rtl';
    return {
      x: rtl
        ? Math.round((hr.right - ar.right) + ar.width / 2)
        : Math.round((ar.left - hr.left) + ar.width / 2),
      y: Math.max(0, Math.round(ar.top - hr.top)),
    };
  };

  const show = React.useCallback((label: string, anchor: HTMLElement, immediate: boolean) => {
    window.clearTimeout(timerRef.current);
    const apply = () => {
      const pos = positionFor(anchor);
      setState({ label, x: pos.x, y: pos.y });
    };
    if (immediate || stateRef.current !== null || delayMs <= 0) {
      apply();
    } else {
      timerRef.current = window.setTimeout(apply, delayMs);
    }
  }, [delayMs]);

  const hide = React.useCallback(() => {
    window.clearTimeout(timerRef.current);
    setState(null);
  }, []);

  React.useEffect(() => () => {
    window.clearTimeout(timerRef.current);
  }, []);

  return (
    <TooltipGroupContext.Provider value={{ show, hide }}>
      <div
        {...rest}
        ref={hostRef}
        className={cx('cc-ttip', className)}
        onKeyDown={(e) => {
          rest.onKeyDown?.(e);
          if (e.key === 'Escape') hide();
        }}
      >
        {children}
        {state && (
          <span
            role="tooltip"
            className="cc-ttip-box"
            style={{
              ['--cc-ttip-x' as string]: `${state.x}px`,
              ['--cc-ttip-y' as string]: `${state.y}px`,
            }}
          >
            {state.label}
          </span>
        )}
      </div>
    </TooltipGroupContext.Provider>
  );
}

export interface TravelingTooltipItemProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
}

export function TravelingTooltipItem({
  label,
  className,
  children,
  onFocus,
  onBlur,
  onPointerEnter,
  onPointerLeave,
  ...rest
}: TravelingTooltipItemProps) {
  const ctx = React.useContext(TooltipGroupContext);

  return (
    <button
      {...rest}
      type="button"
      aria-label={rest['aria-label'] ?? label}
      className={cx('btn btn-secondary sm icon cc-ttip-trigger', className)}
      onFocus={(e) => {
        onFocus?.(e);
        ctx?.show(label, e.currentTarget, false);
      }}
      onBlur={(e) => {
        onBlur?.(e);
        ctx?.hide();
      }}
      onPointerEnter={(e) => {
        onPointerEnter?.(e);
        if (e.pointerType !== 'touch') ctx?.show(label, e.currentTarget, false);
      }}
      onPointerLeave={(e) => {
        onPointerLeave?.(e);
        ctx?.hide();
      }}
    >
      {children}
    </button>
  );
}

/* =========================================================================
   9. MiddleTruncate (.trunc-mid): keeps file extensions & ID suffixes visible
   ========================================================================= */
export interface MiddleTruncateProps extends React.HTMLAttributes<HTMLSpanElement> {
  value: string;
  tailChars?: number;
}

export function MiddleTruncate({
  value,
  tailChars = 10,
  className,
  ...rest
}: MiddleTruncateProps) {
  const parts = splitMiddleTruncate(value, tailChars);
  return (
    <span {...rest} className={cx('trunc-mid', className)} title={rest.title ?? value}>
      <span className="trunc-mid-head">{parts.head}</span>
      {parts.tail && <span className="trunc-mid-tail">{parts.tail}</span>}
    </span>
  );
}
