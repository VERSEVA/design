import * as React from 'react';
import { cx } from './cx';

type Variant = 'primary' | 'secondary' | 'ghost' | 'destructive';
type Size = 'sm' | 'md' | 'lg';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  /** Accessible status text announced while loading. Default "Loading". */
  loadingLabel?: string;
}

/** Law 8: equal-sized pairs; the fill says which leads. Press sits the control down 1px (contract). */
export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'primary', size = 'md', loading = false, loadingLabel = 'Loading', disabled, className, children, type, ...rest }, ref) => (
    <button
      ref={ref}
      type={type ?? 'button'}
      className={cx('btn', `btn-${variant}`, size !== 'md' && size, className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? (
        <span style={{ display: 'inline-grid', placeItems: 'center' }}>
          <span style={{ gridArea: '1 / 1', visibility: 'hidden', display: 'inline-flex', alignItems: 'center', gap: 'inherit' /* sp-ok: preserve .btn icon+label width */ }} aria-hidden="true">
            {children}
          </span>
          <span className="spinner" style={{ gridArea: '1 / 1' }} aria-hidden="true" />
          <span className="sr-only">{loadingLabel}</span>
        </span>
      ) : children}
    </button>
  )
);
Button.displayName = 'Button';
