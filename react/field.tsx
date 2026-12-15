'use client';
import * as React from 'react';
import { cx } from './cx';

export interface FieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  /** Quiet guidance under the input. Remains visible alongside `error`. */
  help?: string;
  /** The error state says what went wrong and how to fix it; no apologies, no vagueness. */
  error?: string;
}

export const Field = React.forwardRef<HTMLInputElement, FieldProps>(
  ({ label, help, error, id, className, 'aria-describedby': describedByProp, ...rest }, ref) => {
    const autoId = React.useId();
    const inputId = id ?? autoId;
    const helpId = `${inputId}-help`;
    const errId = `${inputId}-err`;
    const describedBy = [describedByProp, error ? errId : undefined, help ? helpId : undefined].filter(Boolean).join(' ') || undefined;
    return (
      <div className={cx('field', error && 'error', className)}>
        <label htmlFor={inputId}>{label}</label>
        <input ref={ref} id={inputId} aria-invalid={!!error || undefined} aria-describedby={describedBy} {...rest} />
        {help && <div className="help" id={helpId}>{help}</div>}
        {error && <div className="field-err" id={errId} role="alert">{error}</div>}
      </div>
    );
  }
);
Field.displayName = 'Field';
