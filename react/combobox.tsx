'use client';
import * as React from 'react';
import {
  COMBOBOX_LABELS, filterComboboxOptions, firstEnabledOption, moveComboboxIndex,
  removeLastComboboxValue, selectedComboboxOptions, toggleComboboxValue,
  type ComboboxLabels, type ComboboxOption,
} from './combobox-state';
import { cx } from './cx';

export type { ComboboxLabels, ComboboxOption } from './combobox-state';
export {
  /** @deprecated Import from './combobox-state'. Read from this client file, a server component gets a client reference, not the values. */
  COMBOBOX_LABELS,
};

export interface ComboboxProps {
  options: readonly ComboboxOption[];
  /** Visible field label. Provide either `label` or `aria-label`. */
  label?: string;
  help?: string;
  error?: string;
  /** Enable multi-select with removable .tchip tags. Default false. */
  multiple?: boolean;
  /** Controlled value (string in single mode, string[] in multiple mode). */
  value?: string | readonly string[];
  /** Uncontrolled initial value. */
  defaultValue?: string | readonly string[];
  onChange?: (value: string | string[]) => void;
  /** Controlled input query (for async/server filtering). */
  inputValue?: string;
  onInputChange?: (query: string) => void;
  /** Built-in client filtering. Pass false when filtering asynchronously on the host. Default true. */
  filter?: boolean;
  loading?: boolean;
  emptyMessage?: string;
  loadError?: string;
  placeholder?: string;
  clearable?: boolean;
  disabled?: boolean;
  labels?: Partial<ComboboxLabels>;
  id?: string;
  'aria-label'?: string;
  className?: string;
}

const CLOSE_ICON = (
  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" />
  </svg>
);

const TAG_REMOVE_ICON = (
  <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" />
  </svg>
);

const TICK_ICON = (
  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

function toList(v: string | readonly string[] | undefined): string[] {
  if (v === undefined) return [];
  return Array.isArray(v) ? [...v] : v ? [String(v)] : [];
}

/**
 * Searchable single- or multi-select combobox (.combo). Uses aria-activedescendant
 * over a listbox, removable .tchip tags in multi mode, Backspace tag removal when empty,
 * Escape close, and explicit loading / empty / error states.
 */
export function Combobox({
  options, label, help, error, multiple = false, value, defaultValue, onChange,
  inputValue, onInputChange, filter = true, loading = false, emptyMessage, loadError,
  placeholder, clearable = true, disabled = false, labels, id, 'aria-label': ariaLabel, className,
}: ComboboxProps) {
  const L: ComboboxLabels = { ...COMBOBOX_LABELS, ...labels };
  const autoId = React.useId();
  const inputId = id ?? autoId;
  const listId = `${inputId}-list`;
  const helpId = `${inputId}-help`;
  const errId = `${inputId}-err`;

  const isControlled = value !== undefined;
  const [ownValues, setOwnValues] = React.useState<string[]>(() => toList(defaultValue));
  const selectedValues = isControlled ? toList(value) : ownValues;
  const selectedSet = React.useMemo(() => new Set(selectedValues), [selectedValues]);
  const selectedOpts = React.useMemo(() => selectedComboboxOptions(options, selectedValues), [options, selectedValues]);

  const isQueryControlled = inputValue !== undefined;
  const [ownQuery, setOwnQuery] = React.useState<string>(() => {
    if (multiple) return '';
    const initial = toList(value ?? defaultValue)[0];
    return options.find((o) => o.value === initial)?.label ?? '';
  });
  const query = isQueryControlled ? inputValue : ownQuery;

  const [open, setOpen] = React.useState(false);
  const [activeIdx, setActiveIdx] = React.useState(-1);
  const rootRef = React.useRef<HTMLDivElement>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const listRef = React.useRef<HTMLUListElement>(null);

  const visible = React.useMemo(
    () => (filter ? filterComboboxOptions(options, query) : options.slice()),
    [options, query, filter],
  );

  // Sync single-mode input display when controlled value changes while closed.
  const prevSingle = React.useRef<string | undefined>(multiple ? undefined : selectedValues[0]);
  React.useEffect(() => {
    if (multiple || isQueryControlled) return;
    const cur = selectedValues[0];
    if (cur !== prevSingle.current) {
      prevSingle.current = cur;
      if (!open) setOwnQuery(options.find((o) => o.value === cur)?.label ?? '');
    }
  }, [multiple, isQueryControlled, selectedValues, options, open]);

  // Keep active index valid against visible options.
  React.useEffect(() => {
    if (!open) { setActiveIdx(-1); return; }
    setActiveIdx((prev) => {
      if (prev >= 0 && prev < visible.length && !visible[prev]?.disabled) return prev;
      return firstEnabledOption(visible);
    });
  }, [open, visible]);

  // Scroll active option into view.
  React.useEffect(() => {
    if (!open || activeIdx < 0) return;
    const el = listRef.current?.querySelector<HTMLElement>(`[data-i="${activeIdx}"]`);
    el?.scrollIntoView?.({ block: 'nearest' });
  }, [open, activeIdx]);

  // Outside pointer closes listbox.
  React.useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener('pointerdown', onDown);
    return () => window.removeEventListener('pointerdown', onDown);
  }, [open]);

  const setQuery = (next: string) => {
    if (!isQueryControlled) setOwnQuery(next);
    onInputChange?.(next);
  };

  const commitValues = (next: string[]) => {
    if (!isControlled) setOwnValues(next);
    onChange?.(multiple ? next : (next[0] ?? ''));
  };

  const selectOption = (opt: ComboboxOption) => {
    if (opt.disabled || disabled) return;
    if (multiple) {
      commitValues(toggleComboboxValue(selectedValues, opt.value));
      setQuery('');
      inputRef.current?.focus();
    } else {
      commitValues([opt.value]);
      setQuery(opt.label);
      setOpen(false);
      inputRef.current?.focus();
    }
  };

  const clearAll = () => {
    if (disabled) return;
    commitValues([]);
    setQuery('');
    setOpen(false);
    inputRef.current?.focus();
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (disabled) return;
    if (e.nativeEvent.isComposing || e.keyCode === 229) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        setActiveIdx(firstEnabledOption(visible));
      } else {
        setActiveIdx(moveComboboxIndex(activeIdx, 1, visible));
      }
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        setActiveIdx(moveComboboxIndex(-1, -1, visible));
      } else {
        setActiveIdx(moveComboboxIndex(activeIdx, -1, visible));
      }
      return;
    }
    if (e.key === 'Home' && open) {
      e.preventDefault();
      setActiveIdx(firstEnabledOption(visible));
      return;
    }
    if (e.key === 'End' && open) {
      e.preventDefault();
      setActiveIdx(moveComboboxIndex(-1, -1, visible));
      return;
    }
    if (e.key === 'Enter' && open) {
      const hit = visible[activeIdx];
      if (hit && !hit.disabled) {
        e.preventDefault();
        selectOption(hit);
      }
      return;
    }
    if (e.key === 'Escape') {
      if (open) {
        e.preventDefault();
        setOpen(false);
      } else if (query) {
        e.preventDefault();
        setQuery('');
      }
      return;
    }
    if (e.key === 'Backspace' && multiple && query === '' && selectedValues.length > 0) {
      e.preventDefault();
      commitValues(removeLastComboboxValue(selectedValues));
    }
  };

  const optId = (i: number) => `${inputId}-opt-${i}`;
  const describedBy = [error ? errId : undefined, help ? helpId : undefined].filter(Boolean).join(' ') || undefined;
  const showClear = clearable && !disabled && (selectedValues.length > 0 || query.length > 0);
  const statusText = open && !loading && !loadError ? L.count(visible.length) : '';

  return (
    <div className={cx('field', error && 'error', className)} ref={rootRef}>
      {label && <label htmlFor={inputId}>{label}</label>}
      <div className="combo">
        <div className="combo-box">
          {multiple && selectedOpts.length > 0 && (
            <div className="combo-tags">
              {selectedOpts.map((opt) => (
                <span key={opt.value} className="tchip on">
                  <span>{opt.label}</span>
                  <button
                    type="button"
                    className="combo-clear"
                    aria-label={L.removeTag(opt.label)}
                    disabled={disabled}
                    onClick={() => {
                      commitValues(toggleComboboxValue(selectedValues, opt.value));
                      inputRef.current?.focus();
                    }}
                  >
                    {TAG_REMOVE_ICON}
                  </button>
                </span>
              ))}
            </div>
          )}
          <input
            ref={inputRef}
            id={inputId}
            type="text"
            className="combo-input"
            role="combobox"
            aria-label={label ? undefined : (ariaLabel ?? L.listbox)}
            aria-expanded={open}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={open && activeIdx >= 0 ? optId(activeIdx) : undefined}
            aria-invalid={!!error || undefined}
            aria-describedby={describedBy}
            autoComplete="off"
            spellCheck={false}
            placeholder={placeholder}
            value={query}
            disabled={disabled}
            onFocus={() => { if (!disabled) setOpen(true); }}
            onChange={(e) => {
              setQuery(e.currentTarget.value);
              if (!open) setOpen(true);
            }}
            onKeyDown={onKeyDown}
          />
          {showClear && (
            <button type="button" className="combo-clear" aria-label={L.clear} onClick={clearAll}>
              {CLOSE_ICON}
            </button>
          )}
        </div>
        <ul
          ref={listRef}
          id={listId}
          className="combo-list"
          role="listbox"
          aria-multiselectable={multiple || undefined}
          aria-label={label ?? ariaLabel ?? L.listbox}
          hidden={!open}
        >
          {loading ? (
            <li className="combo-empty" role="status">{L.loading}</li>
          ) : loadError ? (
            <li className="combo-empty" role="alert">{loadError || L.error}</li>
          ) : visible.length === 0 ? (
            <li className="combo-empty" role="status">{emptyMessage ?? L.empty}</li>
          ) : visible.map((opt, i) => {
            const selected = selectedSet.has(opt.value);
            return (
              <li
                key={opt.value}
                id={optId(i)}
                data-i={i}
                role="option"
                className="combo-opt"
                data-active={i === activeIdx ? 'true' : undefined}
                aria-selected={selected}
                aria-disabled={opt.disabled || undefined}
                onMouseDown={(e) => e.preventDefault()}
                onPointerMove={() => { if (!opt.disabled && i !== activeIdx) setActiveIdx(i); }}
                onClick={() => selectOption(opt)}
              >
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span>{opt.label}</span>
                  {opt.description && <span className="metaline" style={{ display: 'block' }}>{opt.description}</span>}
                </span>
                {selected && TICK_ICON}
              </li>
            );
          })}
        </ul>
      </div>
      <span className="sr-only" role="status" aria-live="polite">{statusText}</span>
      {help && <div className="help" id={helpId}>{help}</div>}
      {error && <div className="field-err" id={errId} role="alert">{error}</div>}
    </div>
  );
}
