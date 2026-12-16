'use client';
import * as React from 'react';
import { cx } from './cx';

export type StateViewKind = 'empty' | 'filtered' | 'error' | 'denied' | 'offline';
export type StateViewHeadingLevel = 2 | 3 | 4;

export interface StateViewProps extends Omit<React.HTMLAttributes<HTMLElement>, 'title'> {
  /** One of the five canonical system state types. */
  kind: StateViewKind;
  title: string;
  description?: React.ReactNode;
  /** Optional custom icon; defaults to a semantic glyph per kind. */
  icon?: React.ReactNode;
  primaryAction?: React.ReactNode;
  secondaryAction?: React.ReactNode;
  headingLevel?: StateViewHeadingLevel;
}

function defaultIcon(kind: StateViewKind): React.ReactNode {
  const wrap = (d: React.ReactNode) => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {d}
    </svg>
  );
  if (kind === 'empty') return wrap(<><rect x="4" y="5" width="16" height="14" rx="2" /><path d="M4 13h4l2 3h4l2-3h4" /></>);
  if (kind === 'filtered') return wrap(<><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5M8 11h6" /></>);
  if (kind === 'error') return wrap(<><circle cx="12" cy="12" r="9" /><path d="M12 8v5M12 16h.01" /></>);
  if (kind === 'denied') return wrap(<><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></>);
  return wrap(<><path d="M2 8.5a15 15 0 0 1 20 0M5.5 12a10 10 0 0 1 13 0M9 15.5a5 5 0 0 1 6 0" /><path d="M3 3l18 18" /></>);
}

/**
 * Structured five-type state view (.state-view): empty, filtered, error, denied, offline.
 * Pairs semantic iconography, a clear heading, concise explanation, and honest recovery
 * actions so users never face a blank void or dead end.
 */
export function StateView({
  kind, title, description, icon, primaryAction, secondaryAction,
  headingLevel = 3, role, className, ...rest
}: StateViewProps) {
  const titleId = React.useId();
  const HeadingTag: 'h2' | 'h3' | 'h4' = headingLevel === 2 ? 'h2' : headingLevel === 3 ? 'h3' : 'h4';
  const computedRole = role ?? (kind === 'error' ? 'alert' : undefined);

  return (
    <section
      className={cx('state-view', className)}
      data-kind={kind}
      role={computedRole}
      aria-labelledby={titleId}
      {...rest}
    >
      <span className="state-view-icon" aria-hidden="true">
        {icon ?? defaultIcon(kind)}
      </span>
      <HeadingTag id={titleId} className="state-view-title">{title}</HeadingTag>
      {description && <p className="state-view-desc">{description}</p>}
      {(primaryAction || secondaryAction) && (
        <div className="state-view-acts">
          {primaryAction}
          {secondaryAction}
        </div>
      )}
    </section>
  );
}
