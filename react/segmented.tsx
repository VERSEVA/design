'use client';
import * as React from 'react';
import { cx } from './cx';
import { isRtl } from './inert';

export interface SegmentedProps {
  options: string[];
  value: string;
  onChange: (value: string) => void;
  /** APG container role. Defaults to 'tablist' when panelId is given, else 'radiogroup'. */
  role?: 'radiogroup' | 'tablist';
  /** When controlling tabpanels, wires each tab id (`${panelId}-${opt}-tab`) and aria-controls (`${panelId}-${opt}`). */
  panelId?: string;
  className?: string;
  'aria-label'?: string;
  'aria-labelledby'?: string;
}

/**
 * Segmented control with roving tabindex and Arrow/Home/End keyboard navigation.
 * Defaults to a radiogroup (role="radio" + aria-checked); pass role="tablist" or panelId
 * when the options switch tabpanels (role="tab" + aria-selected).
 */
export function Segmented({ options, value, onChange, role, panelId, className, ...rest }: SegmentedProps) {
  const containerRole = role ?? (panelId ? 'tablist' : 'radiogroup');
  const isTabs = containerRole === 'tablist';
  const refs = React.useRef<(HTMLButtonElement | null)[]>([]);
  const activeIndex = options.indexOf(value);
  const tabStop = activeIndex >= 0 ? activeIndex : 0;

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const n = options.length;
    if (n === 0) return;
    const focused = refs.current.indexOf(document.activeElement as HTMLButtonElement);
    const current = focused >= 0 ? focused : tabStop;
    const rtl = isRtl(e.currentTarget);
    const fwd = rtl ? 'ArrowLeft' : 'ArrowRight';
    const back = rtl ? 'ArrowRight' : 'ArrowLeft';
    let next = -1;
    if (e.key === fwd || (!isTabs && e.key === 'ArrowDown')) next = (current + 1) % n;
    else if (e.key === back || (!isTabs && e.key === 'ArrowUp')) next = (current - 1 + n) % n;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = n - 1;
    if (next === -1) return;
    e.preventDefault();
    e.stopPropagation();
    const opt = options[next];
    if (opt === undefined) return;
    onChange(opt);
    refs.current[next]?.focus();
  };

  return (
    <div className={cx('seg', className)} role={containerRole} onKeyDown={onKeyDown} {...rest}>
      {options.map((opt, i) => (
        <button
          key={opt}
          ref={(el) => { refs.current[i] = el; }}
          type="button"
          role={isTabs ? 'tab' : 'radio'}
          id={isTabs && panelId ? `${panelId}-${opt}-tab` : undefined}
          aria-controls={isTabs && panelId ? `${panelId}-${opt}` : undefined}
          aria-selected={isTabs ? opt === value : undefined}
          aria-checked={isTabs ? undefined : opt === value}
          tabIndex={i === tabStop ? 0 : -1}
          onClick={() => onChange(opt)}
        >
          {opt}
        </button>
      ))}
    </div>
  );
}
