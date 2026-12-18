'use client';
import * as React from 'react';
import { TENANT_DOCK_LABELS, dockTenants, initials, withDefaults } from './console-state';
import { cx } from './cx';

export interface Tenant {
  id: string;
  /** Accessible name of the tile and its tip. */
  name: string;
  /** Square mark inside .otile; initials when absent. */
  logo?: React.ReactNode;
  /** Where the tile sits: 'top' tiles first, a short divider, then 'main' tiles (the default), then 'bottom' tiles pinned to the foot of the dock. */
  section?: 'top' | 'main' | 'bottom';
  /** Optional tabular count displayed beside the name when the dock blooms open. */
  count?: number;
}

export type TenantDockLabels = typeof TENANT_DOCK_LABELS & {
  pin?: string;
  unpin?: string;
};

export interface TenantDockProps {
  /** Every top-level tenant the signed-in user may switch to, as the host's server decided. */
  tenants: ReadonlyArray<Tenant>;
  /** The active tenant. No match: no tile is marked current (no fallback to the first). */
  currentId: string | null;
  /** Called with a non-current tenant's id. The host switches, routes and picks the company. */
  onSwitch: (id: string) => void;
  /** Built-in words; English defaults in TENANT_DOCK_LABELS. */
  labels?: Partial<TenantDockLabels>;
  /** Renders a compact Pin toggle button inside the foot capsule to lock the dock open. */
  pinnable?: boolean;
  /** Controlled pinned state. */
  pinned?: boolean;
  /** Initial pinned state when uncontrolled. Default false. */
  defaultPinned?: boolean;
  /** Called when the user toggles the Pin button. */
  onPinnedChange?: (pinned: boolean) => void;
  className?: string;
}

const PIN_ICON = (
  <svg
    width="14"
    height="14"
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.6"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    <path d="M5.5 2.5h5l-.8 4 2.3 2.2v1.3H8.7V13.5L8 14.5l-.7-1V10H4V8.7l2.3-2.2-.8-4Z" />
  </svg>
);

/**
 * Tenant dock (leading edge of the console shell): Floating Morph-Capsule rail with
 * one tile per top-level tenant, inline hidden-until-bloom name and optional count,
 * and an optional Pin toggle in the foot. Renders null unless dockTenants(tenants)
 * has two or more entries so 0/1-tenant shells stay byte-for-byte identical to 1.8.0.
 * Sections: 'top' tiles, then a divider when 'main' tiles follow, then 'main', all in the one
 * scroll list; 'bottom' tiles and the optional pin toggle sit in the foot capsule.
 */
export function TenantDock({
  tenants,
  currentId,
  onSwitch,
  labels,
  pinnable = false,
  pinned,
  defaultPinned = false,
  onPinnedChange,
  className,
}: TenantDockProps): React.ReactElement | null {
  const list = dockTenants(tenants);
  const shown = list.length > 0;
  const listRef = React.useRef<HTMLUListElement>(null);
  const [uncontrolledPinned, setUncontrolledPinned] = React.useState(defaultPinned);
  const isPinned = pinned !== undefined ? pinned : uncontrolledPinned;

  /* An active tile outside the scroll box comes into view, on mount and when the active tenant
     changes. Only the list moves: scrollIntoView would also scroll the page and every other
     scroll container around the dock. The list's scroll padding keeps the focus ring whole. */
  React.useEffect(() => {
    const box = listRef.current;
    const tile = box?.querySelector<HTMLElement>('[aria-current="true"]');
    if (!box || !tile) return;
    const b = box.getBoundingClientRect();
    const r = tile.getBoundingClientRect();
    const cs = getComputedStyle(box);
    const topEdge = b.top + (parseFloat(cs.borderTopWidth) || 0);
    const botEdge = b.bottom - (parseFloat(cs.borderBottomWidth) || 0);
    if (r.top < topEdge) box.scrollTop -= topEdge - r.top + (parseFloat(cs.scrollPaddingTop) || 0);
    else if (r.bottom > botEdge) box.scrollTop += r.bottom - botEdge + (parseFloat(cs.scrollPaddingBottom) || 0);
  }, [currentId, shown]);

  if (!shown) return null;
  const L = withDefaults(TENANT_DOCK_LABELS, labels);
  const pinLabel = labels?.pin ?? 'Pin dock';
  const unpinLabel = labels?.unpin ?? 'Unpin dock';

  const togglePinned = () => {
    const next = !isPinned;
    if (pinned === undefined) setUncontrolledPinned(next);
    onPinnedChange?.(next);
  };

  const tile = (t: Tenant) => {
    const current = t.id === currentId;
    return (
      <li key={t.id}>
        <button
          type="button"
          className="cdock-tile"
          aria-label={t.name}
          aria-current={current ? 'true' : undefined}
          data-tip={t.name}
          onClick={current ? undefined : () => onSwitch(t.id)}
        >
          {t.logo
            ? <span className="otile" aria-hidden="true">{t.logo}</span>
            : <span className="otile init" aria-hidden="true">{initials(t.name)}</span>}
          <span className="cdock-name" aria-hidden="true">{t.name}</span>
          {typeof t.count === 'number' && <span className="cdock-cnt" aria-hidden="true">{t.count}</span>}
        </button>
      </li>
    );
  };
  const top = list.filter((t) => t.section === 'top');
  const main = list.filter((t) => t.section !== 'top' && t.section !== 'bottom');
  const end = list.filter((t) => t.section === 'bottom');
  const hasFoot = end.length > 0 || pinnable;

  return (
    <nav
      className={cx('cdock', className)}
      aria-label={L.nav}
      data-pinned={isPinned ? 'true' : undefined}
    >
      <ul className="cdock-list" role="list" ref={listRef}>
        {top.map(tile)}
        {top.length > 0 && main.length > 0 && <li className="cdock-sep" aria-hidden="true" />}
        {main.map(tile)}
      </ul>
      {hasFoot && (
        <ul className="cdock-end" role="list">
          {end.map(tile)}
          {pinnable && (
            <li className="cdock-pin-item">
              <button
                type="button"
                className="cdock-pin"
                aria-pressed={isPinned}
                aria-label={isPinned ? unpinLabel : pinLabel}
                onClick={togglePinned}
              >
                {PIN_ICON}
                <span className="cdock-pin-label" aria-hidden="true">{isPinned ? unpinLabel : pinLabel}</span>
              </button>
            </li>
          )}
        </ul>
      )}
    </nav>
  );
}
