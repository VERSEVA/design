'use client';
import * as React from 'react';
import { cx } from './cx';

export interface TooltipProps {
  /** Keep it short; a tooltip is a label, not a doc. */
  text: string;
  children: React.ReactNode;
  className?: string;
}

/**
 * Hover/focus tooltip on the inverse ground. Never put load-bearing content
 * here. The description merges onto the interactive child (aria-describedby),
 * Escape dismisses while shown even under pointer-only hover (WCAG 1.4.13),
 * and the box stays hoverable.
 */
export function Tooltip({ text, children, className }: TooltipProps) {
  const id = React.useId();
  const [visible, setVisible] = React.useState(false);
  const [dismissed, setDismissed] = React.useState(false);
  const hovered = React.useRef(false);
  const focused = React.useRef(false);

  React.useEffect(() => {
    if (!visible || dismissed) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDismissed(true);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [visible, dismissed]);

  let child = children;
  if (React.isValidElement<{ 'aria-describedby'?: string }>(children)) {
    const existing = children.props['aria-describedby'];
    const merged = existing
      ? existing.split(/\s+/).includes(id) ? existing : `${existing} ${id}`
      : id;
    child = React.cloneElement(children, { 'aria-describedby': merged });
  }

  return (
    <span
      className={cx('tip', className)}
      onMouseEnter={() => {
        hovered.current = true;
        setVisible(true);
        setDismissed(false);
      }}
      onMouseLeave={() => {
        hovered.current = false;
        setDismissed(false);
        if (!focused.current) setVisible(false);
      }}
      onFocus={() => {
        focused.current = true;
        setVisible(true);
        setDismissed(false);
      }}
      onBlur={(e) => {
        if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
        focused.current = false;
        setDismissed(false);
        if (!hovered.current) setVisible(false);
      }}
      onKeyDown={(e) => { if (e.key === 'Escape') setDismissed(true); }}
    >
      {child}
      <span className={cx('tipbox', dismissed && 'tiphide')} role="tooltip" id={id}>{text}</span>
    </span>
  );
}
