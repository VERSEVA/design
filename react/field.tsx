'use client';
import * as React from 'react';
import { cx } from './cx';
import { FORM_ERROR_SUMMARY_LABELS, type FormErrorSummaryLabels } from './labels';
import { Select, type SelectEntry, type SelectOption } from './select';

export type { FormErrorSummaryLabels } from './labels';
export type { SelectEntry, SelectGroup, SelectLabels, SelectOption } from './select';
export {
  /** @deprecated Import from './labels'. Read from this client file, a server component gets a client reference, not the values. */
  FORM_ERROR_SUMMARY_LABELS,
};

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

export interface SelectFieldProps extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'onChange' | 'value' | 'defaultValue'> {
  label: string;
  /** Convenience option/group list; omit to pass `<option>` / `<optgroup>` children directly. */
  options?: readonly SelectEntry[];
  value?: string;
  defaultValue?: string;
  onChange?: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  /** Direct string value callback for custom Select consumers. */
  onValueChange?: (value: string) => void;
  placeholder?: string;
  loading?: boolean;
  emptyMessage?: string;
  loadError?: string;
  onRetry?: () => void;
  /** Opt out to the native OS <select> element when explicitly needed. Default false. */
  native?: boolean;
  help?: string;
  error?: string;
}

function parseOptionChildren(children: React.ReactNode): SelectEntry[] {
  const entries: SelectEntry[] = [];
  React.Children.forEach(children, (child) => {
    if (!React.isValidElement(child)) return;
    const props = child.props as { value?: string | number; disabled?: boolean; label?: string; children?: React.ReactNode };
    if (child.type === 'optgroup') {
      const items: SelectOption[] = [];
      React.Children.forEach(props.children, (sub) => {
        if (!React.isValidElement(sub) || sub.type !== 'option') return;
        const sp = sub.props as { value?: string | number; disabled?: boolean; children?: React.ReactNode };
        const text = typeof sp.children === 'string' || typeof sp.children === 'number' ? String(sp.children) : '';
        items.push({ value: sp.value !== undefined ? String(sp.value) : text, label: text, disabled: Boolean(sp.disabled) });
      });
      entries.push({ group: String(props.label ?? ''), items });
    } else if (child.type === 'option') {
      const text = typeof props.children === 'string' || typeof props.children === 'number' ? String(props.children) : '';
      entries.push({ value: props.value !== undefined ? String(props.value) : text, label: text, disabled: Boolean(props.disabled) });
    }
  });
  return entries;
}

export const SelectField = React.forwardRef<HTMLSelectElement, SelectFieldProps>(
  ({
    label, options, help, error, id, className, children, value, defaultValue,
    onChange, onValueChange, placeholder, loading, emptyMessage, loadError, onRetry,
    native = false, name, disabled, required, 'aria-describedby': describedByProp, ...rest
  }, ref) => {
    const autoId = React.useId();
    const selectId = id ?? autoId;
    const labelId = `${selectId}-lbl`;
    const helpId = `${selectId}-help`;
    const errId = `${selectId}-err`;
    const describedBy = [describedByProp, error ? errId : undefined, help ? helpId : undefined].filter(Boolean).join(' ') || undefined;

    if (native) {
      return (
        <div className={cx('field', error && 'error', className)}>
          <label htmlFor={selectId}>{label}</label>
          <select
            ref={ref}
            id={selectId}
            name={name}
            value={value}
            defaultValue={defaultValue}
            disabled={disabled}
            required={required}
            aria-invalid={!!error || undefined}
            aria-describedby={describedBy}
            onChange={(e) => {
              onChange?.(e);
              onValueChange?.(e.currentTarget.value);
            }}
            {...rest}
          >
            {options ? options.map((o) => {
              if ('group' in o) {
                return (
                  <optgroup key={o.group} label={o.group}>
                    {o.items.map((item) => (
                      <option key={item.value} value={item.value} disabled={item.disabled}>{item.label}</option>
                    ))}
                  </optgroup>
                );
              }
              return <option key={o.value} value={o.value} disabled={o.disabled}>{o.label}</option>;
            }) : children}
          </select>
          {help && <div className="help" id={helpId}>{help}</div>}
          {error && <div className="field-err" id={errId} role="alert">{error}</div>}
        </div>
      );
    }

    const entries = options ?? parseOptionChildren(children);
    const firstEnabled = (() => {
      for (const e of entries) {
        if ('group' in e) {
          const hit = e.items.find((i) => !i.disabled);
          if (hit) return hit.value;
        } else if (!e.disabled) return e.value;
      }
      return '';
    })();
    const resolvedDefault = defaultValue ?? (placeholder ? '' : firstEnabled);

    return (
      <div className={cx('field', error && 'error', className)}>
        <label id={labelId} htmlFor={selectId}>{label}</label>
        <Select
          id={selectId}
          name={name}
          options={entries}
          value={value}
          defaultValue={resolvedDefault}
          placeholder={placeholder}
          title={label}
          disabled={disabled}
          required={required}
          loading={loading}
          emptyMessage={emptyMessage}
          loadError={loadError}
          onRetry={onRetry}
          aria-labelledby={labelId}
          aria-invalid={!!error || undefined}
          aria-describedby={describedBy}
          onChange={(nextVal) => {
            onValueChange?.(nextVal);
            if (onChange) {
              const synth = {
                target: { value: nextVal, name: name ?? '' },
                currentTarget: { value: nextVal, name: name ?? '' },
              } as React.ChangeEvent<HTMLSelectElement>;
              onChange(synth);
            }
          }}
        />
        {help && <div className="help" id={helpId}>{help}</div>}
        {error && <div className="field-err" id={errId} role="alert">{error}</div>}
      </div>
    );
  }
);
SelectField.displayName = 'SelectField';

export interface TextareaFieldProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  help?: string;
  error?: string;
}

export const TextareaField = React.forwardRef<HTMLTextAreaElement, TextareaFieldProps>(
  ({ label, help, error, id, className, 'aria-describedby': describedByProp, ...rest }, ref) => {
    const autoId = React.useId();
    const areaId = id ?? autoId;
    const helpId = `${areaId}-help`;
    const errId = `${areaId}-err`;
    const describedBy = [describedByProp, error ? errId : undefined, help ? helpId : undefined].filter(Boolean).join(' ') || undefined;
    return (
      <div className={cx('field', error && 'error', className)}>
        <label htmlFor={areaId}>{label}</label>
        <textarea ref={ref} id={areaId} aria-invalid={!!error || undefined} aria-describedby={describedBy} {...rest} />
        {help && <div className="help" id={helpId}>{help}</div>}
        {error && <div className="field-err" id={errId} role="alert">{error}</div>}
      </div>
    );
  }
);
TextareaField.displayName = 'TextareaField';

export interface FieldsetProps extends React.FieldsetHTMLAttributes<HTMLFieldSetElement> {
  legend: string;
  description?: string;
  children: React.ReactNode;
}

/** Grouped form controls with a semantic <fieldset>/<legend> and optional description. */
export function Fieldset({ legend, description, children, id, className, 'aria-describedby': describedByProp, ...rest }: FieldsetProps) {
  const autoId = React.useId();
  const baseId = id ?? autoId;
  const descId = `${baseId}-desc`;
  const describedBy = [describedByProp, description ? descId : undefined].filter(Boolean).join(' ') || undefined;
  return (
    <fieldset
      id={baseId}
      className={cx('field', className)}
      aria-describedby={describedBy}
      style={{ border: 0, margin: 0, padding: 0 }} /* sp-ok: resets UA fieldset chrome */
      {...rest}
    >
      <legend style={{ fontWeight: 600, fontSize: '0.9375rem', color: 'var(--text-1)' }}>{legend}</legend>
      {description && <p className="help" id={descId}>{description}</p>}
      {children}
    </fieldset>
  );
}

export interface FormErrorItem {
  fieldId: string;
  message: string;
  label?: string;
}

export interface FormErrorSummaryProps extends React.HTMLAttributes<HTMLDivElement> {
  errors: readonly FormErrorItem[];
  title?: string;
  /** Increment on submit attempts to move focus back to the summary box. */
  focusKey?: number | string;
  /** Automatically focuses the summary when errors appear or focusKey changes. Default true. */
  autoFocus?: boolean;
  labels?: Partial<FormErrorSummaryLabels>;
}

/**
 * Form error summary (.field-summary): renders at the top of a form on failed submit,
 * receives focus, and links directly to each invalid control by id.
 */
export function FormErrorSummary({
  errors, title, focusKey, autoFocus = true, labels, className, ...rest
}: FormErrorSummaryProps) {
  const L: FormErrorSummaryLabels = { ...FORM_ERROR_SUMMARY_LABELS, ...labels };
  const titleId = React.useId();
  const ref = React.useRef<HTMLDivElement>(null);
  const count = errors.length;

  React.useEffect(() => {
    if (!autoFocus || count === 0) return;
    ref.current?.focus();
  }, [autoFocus, count, focusKey]);

  if (count === 0) return null;

  return (
    <div
      ref={ref}
      className={cx('field-summary', className)}
      role="alert"
      aria-labelledby={titleId}
      tabIndex={-1}
      {...rest}
    >
      <div id={titleId} className="field-summary-title">{title ?? L.title(count)}</div>
      <ul className="field-summary-list">
        {errors.map((err) => (
          <li key={`${err.fieldId}:${err.message}`}>
            <a
              href={`#${err.fieldId}`}
              onClick={(e) => {
                const target = document.getElementById(err.fieldId);
                if (target) {
                  e.preventDefault();
                  target.focus();
                  target.scrollIntoView?.({ block: 'nearest' });
                }
              }}
            >
              {err.label ? `${err.label}: ${err.message}` : err.message}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
