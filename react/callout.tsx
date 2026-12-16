'use client';
import * as React from 'react';
import { cx } from './cx';
import { CALLOUT_LABELS } from './labels';

export type CalloutTone = 'ok' | 'warn' | 'err' | 'info' | 'neutral';

export interface CalloutProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
  tone?: CalloutTone;
  /** Lead-in title rendered bold before the body. */
  title?: string;
  children: React.ReactNode;
  icon?: React.ReactNode;
  /** Trailing action button or link. */
  action?: React.ReactNode;
  /** Renders a dismiss button when provided. */
  onDismiss?: () => void;
  dismissLabel?: string;
}

const CLOSE_ICON = (
  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" />
  </svg>
);

/**
 * Inline status callout (.callout): words lead on a contrast-verified tint (law 10).
 * Supports ok, warn, err, info and neutral tones, optional lead title, trailing action,
 * and dismiss button.
 */
export function Callout({
  tone = 'neutral', title, children, icon, action, onDismiss,
  dismissLabel = CALLOUT_LABELS.dismiss, role, className, ...rest
}: CalloutProps) {
  const computedRole = role ?? (tone === 'err' ? 'alert' : tone === 'warn' ? 'status' : undefined);
  return (
    <div
      className={cx('callout', tone !== 'neutral' && tone, className)}
      role={computedRole}
      {...rest}
    >
      {icon && <span aria-hidden="true">{icon}</span>}
      <div className="banner-tx">
        {title && <b>{title} </b>}
        {children}
      </div>
      {(action || onDismiss) && (
        <div className="banner-acts">
          {action}
          {onDismiss && (
            <button type="button" className="btn btn-ghost sm icon" aria-label={dismissLabel} onClick={onDismiss}>
              {CLOSE_ICON}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
