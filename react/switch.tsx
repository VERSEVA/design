'use client';
import * as React from 'react';
import { cx } from './cx';

export interface SwitchProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  /** The word carries the state; the color only agrees with it (law 10). */
  label: string;
}

export interface CheckboxProps extends SwitchProps {
  /** Sets the native input's indeterminate property (e.g. partial bulk selection). */
  indeterminate?: boolean;
  /** Optional secondary line under the label (.sel.two-line). */
  description?: string;
}

export interface RadioOption {
  value: string;
  label: string;
  description?: string;
  disabled?: boolean;
}

export interface RadioGroupProps {
  options: readonly RadioOption[];
  name?: string;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  /** Accessible group name (or pass aria-label / aria-labelledby). */
  label?: string;
  'aria-label'?: string;
  'aria-labelledby'?: string;
  disabled?: boolean;
  className?: string;
}

export const Switch = React.forwardRef<HTMLInputElement, SwitchProps>(
  ({ label, className, ...rest }, ref) => (
    <label className={cx('sel', 'switch-wrap', className)}>
      <input ref={ref} className="sw" type="checkbox" role="switch" {...rest} />
      <span className="switch" aria-hidden="true" />
      {label}
    </label>
  )
);
Switch.displayName = 'Switch';

export const Checkbox = React.forwardRef<HTMLInputElement, CheckboxProps>(
  ({ label, indeterminate = false, description, className, ...rest }, forwardedRef) => {
    const innerRef = React.useRef<HTMLInputElement | null>(null);

    React.useEffect(() => {
      if (innerRef.current) innerRef.current.indeterminate = indeterminate;
    }, [indeterminate]);

    const setRef = React.useCallback((el: HTMLInputElement | null) => {
      innerRef.current = el;
      if (typeof forwardedRef === 'function') forwardedRef(el);
      else if (forwardedRef) forwardedRef.current = el;
    }, [forwardedRef]);

    return (
      <label className={cx('sel', description && 'two-line', className)}>
        <input ref={setRef} type="checkbox" {...rest} />
        {description ? (
          <span className="tx">
            <span>{label}</span>
            <span className="metaline">{description}</span>
          </span>
        ) : label}
      </label>
    );
  }
);
Checkbox.displayName = 'Checkbox';

/** Native radio group (role="radiogroup") supporting single-line and two-line (.sel.two-line) choices. */
export function RadioGroup({
  options, name, value, defaultValue, onChange, label,
  'aria-label': ariaLabel, 'aria-labelledby': ariaLabelledBy, disabled = false, className,
}: RadioGroupProps) {
  const autoName = React.useId();
  const groupName = name ?? autoName;
  const isControlled = value !== undefined;
  const [ownValue, setOwnValue] = React.useState(defaultValue ?? '');
  const current = isControlled ? value : ownValue;

  const select = (next: string) => {
    if (!isControlled) setOwnValue(next);
    onChange?.(next);
  };

  return (
    <div
      className={cx('field', className)}
      role="radiogroup"
      aria-label={ariaLabelledBy ? undefined : (ariaLabel ?? label)}
      aria-labelledby={ariaLabelledBy}
    >
      {options.map((opt) => (
        <label key={opt.value} className={cx('sel', opt.description && 'two-line')}>
          <input
            type="radio"
            name={groupName}
            value={opt.value}
            checked={current === opt.value}
            disabled={disabled || opt.disabled}
            onChange={() => select(opt.value)}
          />
          {opt.description ? (
            <span className="tx">
              <span>{opt.label}</span>
              <span className="metaline">{opt.description}</span>
            </span>
          ) : opt.label}
        </label>
      ))}
    </div>
  );
}
