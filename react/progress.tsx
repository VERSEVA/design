'use client';
import * as React from 'react';
import { cx } from './cx';

export interface ProgressProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Current numeric value (0..max). Omit or pass `indeterminate` for unknown duration. */
  value?: number;
  /** Maximum value. Default 100. */
  max?: number;
  /** Indeterminate bar when duration is unknown (sets data-indeterminate). */
  indeterminate?: boolean;
  /** Visible text label paired with the bar (never color-alone, law 10). */
  label: string;
  /** Custom formatted readout (e.g. "42 of 100 files"). Defaults to percentage when determinate. */
  valueText?: string;
  /** Optional locale for formatting the default percentage readout. */
  locale?: string;
}

function formatPercent(ratio: number, locale?: string): string {
  const pct = Math.round(ratio * 100);
  if (!locale) return `${pct}%`;
  try {
    return new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 0 }).format(ratio);
  } catch {
    return `${pct}%`;
  }
}

/**
 * Progress bar (.progress): GPU-composited scaleX(--progress) fill, optional
 * indeterminate shimmer (disabled under reduced motion), always paired with a
 * visible label and formatted numeric value.
 */
export function Progress({
  value, max = 100, indeterminate = false, label, valueText, locale, className, ...rest
}: ProgressProps) {
  const labelId = React.useId();
  const safeMax = Number.isFinite(max) && max > 0 ? max : 100;
  const isIndeterminate = indeterminate || value === undefined || !Number.isFinite(value);
  const clamped = isIndeterminate ? 0 : Math.min(safeMax, Math.max(0, value as number));
  const ratio = isIndeterminate ? 0 : clamped / safeMax;
  const readout = isIndeterminate ? undefined : (valueText ?? formatPercent(ratio, locale));

  return (
    <div className={cx('field', className)} {...rest}>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
        <span id={labelId} className="metaline">{label}</span>
        {readout !== undefined && (
          <span className="metaline" style={{ fontVariantNumeric: 'tabular-nums' }}>
            {readout}
          </span>
        )}
      </div>
      <div
        className="progress"
        role="progressbar"
        aria-labelledby={labelId}
        aria-valuemin={0}
        aria-valuemax={safeMax}
        aria-valuenow={isIndeterminate ? undefined : clamped}
        aria-valuetext={readout}
        data-indeterminate={isIndeterminate ? '' : undefined}
      >
        <div
          className="fill"
          style={isIndeterminate ? undefined : ({ '--progress': ratio } as React.CSSProperties)}
        />
      </div>
    </div>
  );
}
