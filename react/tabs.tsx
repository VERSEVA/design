'use client';
import * as React from 'react';
import { cx } from './cx';
import { isRtl } from './inert';

export interface TabItem {
  value: string;
  label: string;
}

export interface TabsProps {
  items: TabItem[];
  value: string;
  onChange: (value: string) => void;
  /**
   * id of the panel each tab controls, as `${panelId}-${value}`; wire your panels with
   * role="tabpanel" and aria-labelledby `${panelId}-${value}-tab` (the tab's id).
   */
  panelId?: string;
  /** 'automatic' (default): arrows move focus and select. 'manual': arrows move focus only; Enter/Space activates. */
  activation?: 'automatic' | 'manual';
  className?: string;
  'aria-label'?: string;
}

/**
 * In-page section tabs. The active underline is the accent, never a hairline
 * (law 11). Keyboard per the APG tabs pattern: roving tabindex (index 0 fallback
 * when unmatched), arrows wrap, Home/End jump, automatic or manual activation.
 */
export function Tabs({ items, value, onChange, panelId, activation = 'automatic', className, ...rest }: TabsProps) {
  const refs = React.useRef<(HTMLButtonElement | null)[]>([]);
  const activeIndex = items.findIndex((i) => i.value === value);
  const tabStop = activeIndex >= 0 ? activeIndex : 0;

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const n = items.length;
    if (n === 0) return;
    const focused = refs.current.indexOf(document.activeElement as HTMLButtonElement);
    const current = focused >= 0 ? focused : tabStop;
    const rtl = isRtl(e.currentTarget);
    const fwd = rtl ? 'ArrowLeft' : 'ArrowRight';
    const back = rtl ? 'ArrowRight' : 'ArrowLeft';
    let next = -1;
    if (e.key === fwd) next = (current + 1) % n;
    else if (e.key === back) next = (current - 1 + n) % n;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = n - 1;
    if (next === -1) return;
    e.preventDefault();
    const item = items[next];
    if (!item) return;
    if (activation === 'automatic') onChange(item.value);
    refs.current[next]?.focus();
  };

  return (
    <div className={cx('tabbar', className)} role="tablist" onKeyDown={onKeyDown} {...rest}>
      {items.map((item, i) => (
        <button
          key={item.value}
          ref={(el) => { refs.current[i] = el; }}
          type="button"
          role="tab"
          id={panelId ? `${panelId}-${item.value}-tab` : undefined}
          aria-selected={item.value === value}
          aria-controls={panelId ? `${panelId}-${item.value}` : undefined}
          tabIndex={i === tabStop ? 0 : -1}
          onClick={() => onChange(item.value)}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}
