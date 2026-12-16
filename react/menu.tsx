'use client';
import * as React from 'react';
import { cx } from './cx';

export type MenuItemRole = 'menuitem' | 'menuitemradio' | 'menuitemcheckbox';

export interface MenuItemDef {
  label: string;
  onSelect: () => void;
  danger?: boolean;
  icon?: React.ReactNode;
  /** Present (true or false) renders role="menuitemradio" (unless role overrides) + aria-checked + a trailing tick. */
  checked?: boolean;
  /** Explicit ARIA item role. Defaults to 'menuitemradio' when checked is provided, else 'menuitem'. */
  role?: MenuItemRole;
  /** Marks the item busy (aria-busy="true") with a trailing spinner and ignores clicks while busy. */
  busy?: boolean;
  /** Trailing slot rendered in <span className="mhint"> (role, kbd, version). */
  hint?: React.ReactNode;
  /** Renders disabled; arrows skip it. */
  disabled?: boolean;
  /** React key when two labels repeat; defaults to label. */
  id?: string;
}

export interface MenuGroupDef {
  group: string;
  items: MenuItemDef[];
}

export type MenuEntry = MenuItemDef | 'separator' | MenuGroupDef;

export interface MenuTriggerProps {
  id: string;
  ref: React.Ref<HTMLButtonElement>;
  type: 'button';
  'aria-haspopup': 'menu';
  'aria-expanded': boolean;
  'aria-controls': string;
  onClick: () => void;
}

export interface MenuProps {
  /** The trigger content; rendered inside a secondary button when renderTrigger is absent. */
  trigger?: React.ReactNode;
  /** Render your own trigger (switcher, capsule, icon button); spread props onto the button. */
  renderTrigger?: (props: MenuTriggerProps, open: boolean) => React.ReactNode;
  items: readonly MenuEntry[];
  className?: string;
  /** aria-label on the role="menu" list. Falls back to aria-labelledby={triggerId} when omitted. */
  label?: string;
  /** Extra classes on .menu-list (e.g. 'full', 'up'). */
  listClassName?: string;
  /** 'end' right-aligns the list. Default 'start'. */
  align?: 'start' | 'end';
  /** Called whenever the open state changes. */
  onOpenChange?: (open: boolean) => void;
}

const TICK = (
  <svg className="tick" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m5 12 5 5 9-10" />
  </svg>
);

const TYPEAHEAD_MS = 500;

function isMenuGroup(entry: MenuEntry): entry is MenuGroupDef {
  return typeof entry === 'object' && entry !== null && 'group' in entry && Array.isArray(entry.items);
}

/**
 * Dropdown menu per the APG pattern: click focuses the checked item (else first enabled),
 * ArrowDown opens on first enabled, ArrowUp opens on last enabled, arrows cycle and skip
 * disabled items, Home/End jump, 500ms printable typeahead matches item labels, Escape
 * closes and returns focus to the trigger, Tab and outside click close.
 */
export function Menu({ trigger, renderTrigger, items, className, label, listClassName, align = 'start', onOpenChange }: MenuProps) {
  const [open, setOpen] = React.useState(false);
  const triggerId = React.useId();
  const listId = React.useId();
  const rootRef = React.useRef<HTMLDivElement>(null);
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const listRef = React.useRef<HTMLDivElement>(null);
  const openAt = React.useRef<'checked' | 'first' | 'last'>('checked');
  const notified = React.useRef(open);
  const typeahead = React.useRef<{ buf: string; timer: ReturnType<typeof setTimeout> | null }>({ buf: '', timer: null });

  const clearTypeahead = React.useCallback(() => {
    if (typeahead.current.timer !== null) {
      clearTimeout(typeahead.current.timer);
      typeahead.current.timer = null;
    }
    typeahead.current.buf = '';
  }, []);

  const enabled = () => [...(listRef.current?.querySelectorAll<HTMLButtonElement>('.menu-item:not(:disabled)') ?? [])];

  const focusItem = (dir: 1 | -1) => {
    const nodes = enabled();
    if (!nodes.length) return;
    const at = nodes.indexOf(document.activeElement as HTMLButtonElement);
    const next = at === -1 ? (dir === -1 ? nodes.length - 1 : 0) : (at + dir + nodes.length) % nodes.length;
    nodes[next]?.focus();
  };

  const focusEdge = (last: boolean) => {
    const nodes = enabled();
    nodes[last ? nodes.length - 1 : 0]?.focus();
  };

  const focusTypeahead = (char: string) => {
    const nodes = enabled();
    if (!nodes.length) return false;
    const key = char.toLowerCase();
    const prev = typeahead.current.buf;
    const nextBuf = prev + key;
    if (typeahead.current.timer !== null) clearTimeout(typeahead.current.timer);
    typeahead.current.buf = nextBuf;
    typeahead.current.timer = setTimeout(() => {
      typeahead.current.buf = '';
      typeahead.current.timer = null;
    }, TYPEAHEAD_MS);

    const at = nodes.indexOf(document.activeElement as HTMLButtonElement);
    const findMatch = (prefix: string, start: number): HTMLButtonElement | undefined => {
      for (let step = 0; step < nodes.length; step++) {
        const node = nodes[(start + step) % nodes.length];
        if (!node) continue;
        const text = (node.textContent ?? '').trim().toLowerCase();
        if (text.startsWith(prefix)) return node;
      }
      return undefined;
    };

    const start = nextBuf.length === 1 ? (at >= 0 ? (at + 1) % nodes.length : 0) : (at >= 0 ? at : 0);
    let match = findMatch(nextBuf, start);
    if (!match && nextBuf.length > 1 && [...nextBuf].every((c) => c === key)) {
      typeahead.current.buf = key;
      match = findMatch(key, at >= 0 ? (at + 1) % nodes.length : 0);
    }
    if (!match) return false;
    match.focus();
    return true;
  };

  const close = (refocus: boolean) => {
    clearTypeahead();
    setOpen(false);
    if (refocus) triggerRef.current?.focus();
  };

  React.useEffect(() => clearTypeahead, [clearTypeahead]);

  React.useEffect(() => {
    if (notified.current === open) return;
    notified.current = open;
    onOpenChange?.(open);
  }, [open, onOpenChange]);

  React.useEffect(() => {
    if (!open) {
      clearTypeahead();
      return;
    }
    if (openAt.current === 'last') {
      focusEdge(true);
    } else if (openAt.current === 'first') {
      focusEdge(false);
    } else {
      const checked = listRef.current?.querySelector<HTMLButtonElement>('.menu-item[aria-checked="true"]:not(:disabled)');
      if (checked) checked.focus();
      else focusEdge(false);
    }
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener('pointerdown', onDown);
    return () => window.removeEventListener('pointerdown', onDown);
  }, [open, clearTypeahead]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!open) {
      if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && e.target === triggerRef.current) {
        e.preventDefault();
        openAt.current = e.key === 'ArrowUp' ? 'last' : 'first';
        setOpen(true);
      }
      return;
    }
    if (e.key === 'Escape') { e.preventDefault(); close(true); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); focusItem(1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); focusItem(-1); }
    else if (e.key === 'Home') { e.preventDefault(); focusEdge(false); }
    else if (e.key === 'End') { e.preventDefault(); focusEdge(true); }
    else if (e.key === 'Tab') { clearTypeahead(); setOpen(false); }
    else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      if (e.key === ' ' && typeahead.current.buf === '') return;
      const matched = focusTypeahead(e.key);
      if (matched || e.key === ' ') e.preventDefault();
    }
  };

  const triggerProps: MenuTriggerProps = {
    id: triggerId,
    ref: triggerRef,
    type: 'button',
    'aria-haspopup': 'menu',
    'aria-expanded': open,
    'aria-controls': listId,
    onClick: () => {
      openAt.current = 'checked';
      setOpen(!open);
    },
  };

  const renderItem = (item: MenuItemDef) => {
    const itemRole: MenuItemRole = item.role ?? (item.checked === undefined ? 'menuitem' : 'menuitemradio');
    return (
      <button
        key={item.id ?? item.label}
        type="button"
        role={itemRole}
        aria-checked={item.checked}
        aria-busy={item.busy || undefined}
        tabIndex={-1}
        disabled={item.disabled}
        className={cx('menu-item', item.danger && 'danger')}
        onClick={() => {
          if (item.busy) return;
          close(true);
          item.onSelect();
        }}
      >
        {item.icon}
        {item.label}
        {item.hint ? <>{' '}<span className="mhint">{item.hint}</span></> : null}
        {item.busy ? <span className="spinner" aria-hidden="true" /> : item.checked !== undefined && TICK}
      </button>
    );
  };

  return (
    <div className={cx('menu', align === 'end' && 'end', className)} ref={rootRef} onKeyDown={onKeyDown}>
      {renderTrigger ? renderTrigger(triggerProps, open) : (
        <button {...triggerProps} className="btn btn-secondary sm">
          {trigger}
        </button>
      )}
      <div
        className={cx('menu-list', listClassName)}
        id={listId}
        role="menu"
        aria-label={label}
        aria-labelledby={label ? undefined : triggerId}
        hidden={!open}
        ref={listRef}
      >
        {items.map((entry, i) => {
          if (entry === 'separator') {
            return <div className="menu-sep" key={`sep-${i}`} role="separator" />;
          }
          if (isMenuGroup(entry)) {
            const groupId = `${listId}-g${i}`;
            return (
              <div key={`grp-${i}-${entry.group}`} role="group" aria-labelledby={groupId}>
                <div className="grouplabel" id={groupId}>{entry.group}</div>
                {entry.items.map(renderItem)}
              </div>
            );
          }
          return renderItem(entry);
        })}
      </div>
    </div>
  );
}
