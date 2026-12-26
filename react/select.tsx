'use client';
import * as React from 'react';
import { cx } from './cx';
import { CheckIcon, ChevronDownIcon, CloseIcon } from './icons';
import {
  SELECT_LABELS,
  findSelectedOption,
  firstEnabledSelectIndex,
  flattenSelectOptions,
  isSelectGroup,
  lastEnabledSelectIndex,
  matchSelectTypeahead,
  moveSelectIndex,
  type SelectEntry,
  type SelectGroup,
  type SelectLabels,
  type SelectOption,
} from './select-state';

export type { SelectEntry, SelectGroup, SelectLabels, SelectOption };
export { SELECT_LABELS };

export interface SelectProps {
  /** Mixed options and groups (`{ group, items }`). */
  options: readonly SelectEntry[];
  /** Controlled selected value. */
  value?: string;
  /** Uncontrolled initial value. */
  defaultValue?: string;
  /** Fires when the user commits a selection. */
  onChange?: (value: string) => void;
  /** Optional hidden input name for native HTML form submission. */
  name?: string;
  /** Visible field id (wired to the trigger button). */
  id?: string;
  /** Accessible name when not paired with a `<label htmlFor>`. */
  'aria-label'?: string;
  'aria-labelledby'?: string;
  'aria-describedby'?: string;
  'aria-invalid'?: boolean;
  /** Required form constraint flag. */
  required?: boolean;
  placeholder?: string;
  /** Title shown inside the <560px mobile bottom sheet header. */
  title?: string;
  disabled?: boolean;
  loading?: boolean;
  emptyMessage?: string;
  loadError?: string;
  onRetry?: () => void;
  /** Minimum popup width matching trigger or wider. Default true. */
  matchTriggerWidth?: boolean;
  labels?: Partial<SelectLabels>;
  className?: string;
  triggerClassName?: string;
  listClassName?: string;
}

const TYPEAHEAD_MS = 500;
const MOBILE_QUERY = '(max-width: 559.98px)';
const VIEWPORT_PAD = 12;
const POPUP_GAP = 6;
const MAX_POPUP_H = 340;

/**
 * Custom VERSEVA Spatial Glass Z2 Select listbox (.select).
 * Replaces raw OS <select> popups with a body-root portal, automatic viewport flip-up,
 * transparent group headers, Law 3 neutral selection, quiet 2px inline-start keyboard
 * focus rail, 500ms typeahead, hidden input form sync, and a <560px bottom sheet.
 */
export const Select = React.forwardRef<HTMLButtonElement, SelectProps>(function Select(
  {
    options,
    value,
    defaultValue = '',
    onChange,
    name,
    id,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
    'aria-describedby': ariaDescribedBy,
    'aria-invalid': ariaInvalid,
    required,
    placeholder,
    title,
    disabled = false,
    loading = false,
    emptyMessage,
    loadError,
    onRetry,
    matchTriggerWidth = true,
    labels,
    className,
    triggerClassName,
    listClassName,
  },
  forwardedRef,
) {
  const L: SelectLabels = { ...SELECT_LABELS, ...labels };
  const autoId = React.useId();
  const triggerId = id ?? autoId;
  const listId = `${triggerId}-list`;
  const sheetTitleId = `${triggerId}-sheet-title`;

  const isControlled = value !== undefined;
  const [innerValue, setInnerValue] = React.useState(defaultValue);
  const currentValue = isControlled ? value : innerValue;

  const flat = React.useMemo(() => flattenSelectOptions(options), [options]);
  const selected = React.useMemo(() => findSelectedOption(flat, currentValue), [flat, currentValue]);

  const [open, setOpen] = React.useState(false);
  const [isSheet, setIsSheet] = React.useState(false);
  const [kbActiveIdx, setKbActiveIdx] = React.useState(-1);
  const [popupStyle, setPopupStyle] = React.useState<React.CSSProperties>({});
  const [placement, setPlacement] = React.useState<'bottom' | 'top'>('bottom');

  const triggerRef = React.useRef<HTMLButtonElement | null>(null);
  const popupRef = React.useRef<HTMLDivElement | null>(null);
  const scrollRef = React.useRef<HTMLDivElement | null>(null);
  const activeIdxRef = React.useRef(-1);
  const openedByKbRef = React.useRef(false);
  const typeaheadRef = React.useRef<{ buf: string; timer: ReturnType<typeof setTimeout> | null }>({ buf: '', timer: null });

  const setMergedRef = React.useCallback((el: HTMLButtonElement | null) => {
    triggerRef.current = el;
    if (typeof forwardedRef === 'function') forwardedRef(el);
    else if (forwardedRef) forwardedRef.current = el;
  }, [forwardedRef]);

  const clearTypeahead = React.useCallback(() => {
    if (typeaheadRef.current.timer !== null) {
      clearTimeout(typeaheadRef.current.timer);
      typeaheadRef.current.timer = null;
    }
    typeaheadRef.current.buf = '';
  }, []);

  React.useEffect(() => clearTypeahead, [clearTypeahead]);

  const reposition = React.useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const sheet = typeof window !== 'undefined' && window.matchMedia(MOBILE_QUERY).matches;
    setIsSheet(sheet);
    if (sheet) {
      setPlacement('bottom');
      setPopupStyle({});
      return;
    }
    const r = trigger.getBoundingClientRect();
    const vh = window.innerHeight;
    const vw = window.innerWidth;
    const spaceBelow = vh - r.bottom - VIEWPORT_PAD - POPUP_GAP;
    const spaceAbove = r.top - VIEWPORT_PAD - POPUP_GAP;
    const flipUp = spaceBelow < 220 && spaceAbove > spaceBelow;
    const maxH = Math.max(120, Math.min(MAX_POPUP_H, flipUp ? spaceAbove : spaceBelow));
    const width = matchTriggerWidth ? Math.min(Math.max(r.width, 200), vw - VIEWPORT_PAD * 2) : Math.min(280, vw - VIEWPORT_PAD * 2);
    const maxLeft = Math.max(VIEWPORT_PAD, vw - VIEWPORT_PAD - width);
    const left = Math.min(Math.max(VIEWPORT_PAD, r.left), maxLeft);
    setPlacement(flipUp ? 'top' : 'bottom');
    setPopupStyle({
      left: `${Math.round(left)}px`,
      width: `${Math.round(width)}px`,
      maxHeight: `${Math.round(maxH)}px`,
      ...(flipUp
        ? { bottom: `${Math.round(vh - r.top + POPUP_GAP)}px`, top: 'auto' }
        : { top: `${Math.round(r.bottom + POPUP_GAP)}px`, bottom: 'auto' }),
    });
  }, [matchTriggerWidth]);

  const close = React.useCallback((refocus: boolean) => {
    clearTypeahead();
    setOpen(false);
    setKbActiveIdx(-1);
    activeIdxRef.current = -1;
    if (refocus) triggerRef.current?.focus({ preventScroll: true });
  }, [clearTypeahead]);

  const openList = React.useCallback((byKeyboard: boolean, initialEdge?: 'first' | 'last') => {
    if (disabled) return;
    openedByKbRef.current = byKeyboard;
    reposition();
    setOpen(true);
    const selIdx = flat.findIndex((o) => o.value === currentValue && !o.disabled);
    const nextIdx = initialEdge === 'last'
      ? lastEnabledSelectIndex(flat)
      : initialEdge === 'first'
        ? firstEnabledSelectIndex(flat)
        : (selIdx >= 0 ? selIdx : firstEnabledSelectIndex(flat));
    activeIdxRef.current = nextIdx;
    // Calm click-open: never render loud keyboard rail until keyboard navigation starts
    setKbActiveIdx(byKeyboard ? nextIdx : -1);
  }, [disabled, reposition, flat, currentValue]);

  const commit = React.useCallback((opt: SelectOption) => {
    if (opt.disabled || disabled) return;
    if (!isControlled) setInnerValue(opt.value);
    onChange?.(opt.value);
    close(true);
  }, [disabled, isControlled, onChange, close]);

  React.useEffect(() => {
    const el = popupRef.current as (HTMLDivElement & { showPopover?: () => void; hidePopover?: () => void; matches?: (s: string) => boolean }) | null;
    if (!el || typeof el.showPopover !== 'function' || typeof el.hidePopover !== 'function') return;
    try {
      if (open && !el.matches?.(':popover-open')) el.showPopover();
      else if (!open && el.matches?.(':popover-open')) el.hidePopover();
    } catch { /* fallback to fixed z-index positioning */ }
  }, [open]);

  React.useEffect(() => {
    if (!open) return;
    reposition();
    const onResize = () => reposition();
    const onScroll = (e: Event) => {
      if (popupRef.current?.contains(e.target as Node)) return;
      reposition();
    };
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (triggerRef.current?.contains(target) || popupRef.current?.contains(target)) return;
      close(false);
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('pointerdown', onPointerDown);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('pointerdown', onPointerDown);
    };
  }, [open, reposition, close]);

  React.useEffect(() => {
    if (!open || kbActiveIdx < 0) return;
    const el = scrollRef.current?.querySelector<HTMLElement>(`[data-opt-idx="${kbActiveIdx}"]`);
    el?.scrollIntoView?.({ block: 'nearest' });
  }, [open, kbActiveIdx]);

  const runTypeahead = (ch: string) => {
    const key = ch.toLowerCase();
    if (typeaheadRef.current.timer !== null) clearTimeout(typeaheadRef.current.timer);
    const nextBuf = typeaheadRef.current.buf + key;
    typeaheadRef.current.buf = nextBuf;
    typeaheadRef.current.timer = setTimeout(() => {
      typeaheadRef.current.buf = '';
      typeaheadRef.current.timer = null;
    }, TYPEAHEAD_MS);

    let match = matchSelectTypeahead(flat, nextBuf, activeIdxRef.current);
    if (match === -1 && nextBuf.length > 1 && [...nextBuf].every((c) => c === key)) {
      typeaheadRef.current.buf = key;
      match = matchSelectTypeahead(flat, key, activeIdxRef.current);
    }
    if (match >= 0) {
      activeIdxRef.current = match;
      setKbActiveIdx(match);
    }
  };

  const onTriggerKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;
    if (!open) {
      if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openList(true, e.key === 'ArrowDown' ? 'first' : undefined);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        openList(true, 'last');
      } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey && e.key !== ' ') {
        const hit = matchSelectTypeahead(flat, e.key, flat.findIndex((o) => o.value === currentValue));
        if (hit >= 0 && flat[hit]) {
          e.preventDefault();
          commit(flat[hit]);
        }
      }
      return;
    }

    if (e.key === 'Escape') {
      e.preventDefault();
      close(true);
    } else if (e.key === 'Tab') {
      close(false);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      const next = moveSelectIndex(activeIdxRef.current, 1, flat);
      activeIdxRef.current = next;
      setKbActiveIdx(next);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      const next = moveSelectIndex(activeIdxRef.current, -1, flat);
      activeIdxRef.current = next;
      setKbActiveIdx(next);
    } else if (e.key === 'Home') {
      e.preventDefault();
      const next = firstEnabledSelectIndex(flat);
      activeIdxRef.current = next;
      setKbActiveIdx(next);
    } else if (e.key === 'End') {
      e.preventDefault();
      const next = lastEnabledSelectIndex(flat);
      activeIdxRef.current = next;
      setKbActiveIdx(next);
    } else if (e.key === 'Enter' || (e.key === ' ' && typeaheadRef.current.buf === '')) {
      e.preventDefault();
      const idx = kbActiveIdx >= 0 ? kbActiveIdx : activeIdxRef.current;
      const opt = flat[idx];
      if (opt && !opt.disabled) commit(opt);
    } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      runTypeahead(e.key);
    }
  };

  const optId = (idx: number) => `${triggerId}-opt-${idx}`;
  let runningIdx = -1;

  const renderOption = (opt: SelectOption) => {
    runningIdx += 1;
    const idx = runningIdx;
    const isSelected = opt.value === currentValue;
    const isKbActive = kbActiveIdx === idx;
    return (
      <button
        key={opt.value}
        type="button"
        id={optId(idx)}
        data-opt-idx={idx}
        data-kb-active={isKbActive ? 'true' : undefined}
        role="option"
        tabIndex={-1}
        aria-selected={isSelected}
        aria-disabled={opt.disabled || undefined}
        disabled={opt.disabled}
        className="select-opt"
        onPointerEnter={() => {
          if (opt.disabled) return;
          activeIdxRef.current = idx;
          setKbActiveIdx(-1);
        }}
        onPointerDown={(e) => e.preventDefault()}
        onClick={() => commit(opt)}
      >
        {opt.tone && <span className={cx('select-dot', opt.tone)} aria-hidden="true" />}
        {opt.icon ? <span className="select-opt-lead" aria-hidden="true">{opt.icon as React.ReactNode}</span> : null}
        <span className="select-opt-copy">
          <span className="select-opt-label">{opt.label}</span>
          {opt.description && <span className="select-opt-desc">{opt.description}</span>}
        </span>
        {opt.hint && <span className="select-opt-hint">{opt.hint}</span>}
        <CheckIcon size={15} className="select-tick" aria-hidden="true" />
      </button>
    );
  };

  const listNode = (
    <>
      {isSheet && open && (
        // craft-ok: scrim click dismisses mobile bottom sheet; Escape and Close button provide keyboard parity
        <div
          className="select-scrim"
          aria-hidden="true"
          onClick={() => close(true)}
        />
      )}
      <div
        ref={popupRef}
        id={listId}
        {...({ popover: 'manual' } as React.HTMLAttributes<HTMLDivElement>)}
        className={cx('select-list', listClassName)}
        data-placement={placement}
        data-sheet={isSheet ? 'true' : undefined}
        style={popupStyle}
        hidden={!open}
      >
        {isSheet && (
          <div className="select-sheet-hd">
            <span className="select-sheet-grab" aria-hidden="true" />
            <span className="select-sheet-title" id={sheetTitleId}>{title ?? ariaLabel ?? L.listbox}</span>
            <button
              type="button"
              className="btn btn-ghost sm icon select-sheet-close"
              aria-label={L.close}
              onClick={() => close(true)}
            >
              <CloseIcon size={16} aria-hidden="true" />
            </button>
          </div>
        )}
        <div
          ref={scrollRef}
          className="select-scroll"
          role="listbox"
          aria-label={title ?? ariaLabel ?? L.listbox}
          aria-labelledby={!ariaLabel && !title ? ariaLabelledBy : undefined}
          aria-busy={loading || undefined}
        >
          {loading ? (
            <div className="select-empty" role="status">
              <span className="spinner" aria-hidden="true" />
              <span>{L.loading}</span>
            </div>
          ) : loadError ? (
            <div className="select-empty" role="alert">
              <span>{loadError || L.error}</span>
              {onRetry && (
                <button type="button" className="btn btn-secondary sm" onClick={onRetry}>
                  {L.retry}
                </button>
              )}
            </div>
          ) : flat.length === 0 ? (
            <div className="select-empty" role="status">{emptyMessage ?? L.empty}</div>
          ) : (
            options.map((entry, gi) => {
              if (isSelectGroup(entry)) {
                return (
                  <React.Fragment key={`grp-${gi}-${entry.group}`}>
                    <div className="select-group-label" role="presentation">{entry.group}</div>
                    {entry.items.map(renderOption)}
                  </React.Fragment>
                );
              }
              return renderOption(entry);
            })
          )}
        </div>
      </div>
    </>
  );

  return (
    <div className={cx('select', className)} data-open={open ? 'true' : undefined}>
      {name && (
        <input
          type="hidden"
          name={name}
          value={currentValue}
          disabled={disabled}
          required={required}
        />
      )}
      <button
        ref={setMergedRef}
        id={triggerId}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open && kbActiveIdx >= 0 ? optId(kbActiveIdx) : undefined}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        aria-describedby={ariaDescribedBy}
        aria-invalid={ariaInvalid || undefined}
        aria-required={required || undefined}
        disabled={disabled}
        className={cx('select-trigger', triggerClassName)}
        onClick={() => (open ? close(true) : openList(false))}
        onKeyDown={onTriggerKeyDown}
      >
        {selected?.tone && <span className={cx('select-dot', selected.tone)} aria-hidden="true" />}
        {selected?.icon ? <span className="select-opt-lead" aria-hidden="true">{selected.icon as React.ReactNode}</span> : null}
        <span className={cx('select-value', !selected && 'is-placeholder')}>
          <span className="select-value-label">{selected ? selected.label : (placeholder ?? L.placeholder)}</span>
          {selected?.description && <span className="select-value-desc">{selected.description}</span>}
        </span>
        {selected?.hint && <span className="select-opt-hint">{selected.hint}</span>}
        <ChevronDownIcon size={16} className="select-chev" aria-hidden="true" />
      </button>
      {listNode}
    </div>
  );
});
Select.displayName = 'Select';
