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
}

export type TenantDockLabels = typeof TENANT_DOCK_LABELS;

export interface TenantDockProps {
  /** Every top-level tenant the signed-in user may switch to, as the host's server decided. */
  tenants: ReadonlyArray<Tenant>;
  /** The active tenant. No match: no tile is marked current (no fallback to the first). */
  currentId: string | null;
  /** Called with a non-current tenant's id. The host switches, routes and picks the company. */
  onSwitch: (id: string) => void;
  /** Built-in words; English defaults in TENANT_DOCK_LABELS. */
  labels?: Partial<TenantDockLabels>;
  className?: string;
}

/**
 * Tenant dock (leading edge of the console shell): one tile per top-level
 * tenant, a logo or two initials, the active one marked. Renders null unless
 * dockTenants(tenants) has two or more entries. Controlled and stateless: it
 * calls onSwitch and nothing else. Presentation only, never access control.
 */
export function TenantDock({ tenants, currentId, onSwitch, labels, className }: TenantDockProps): React.ReactElement | null {
  const list = dockTenants(tenants);
  const shown = list.length > 0;
  const listRef = React.useRef<HTMLUListElement>(null);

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
    if (r.top < b.top) box.scrollTop -= b.top - r.top + (parseFloat(cs.scrollPaddingTop) || 0);
    else if (r.bottom > b.bottom) box.scrollTop += r.bottom - b.bottom + (parseFloat(cs.scrollPaddingBottom) || 0);
  }, [currentId, shown]);

  if (!shown) return null;
  const L = withDefaults(TENANT_DOCK_LABELS, labels);

  return (
    <nav className={cx('cdock', className)} aria-label={L.nav}>
      <ul className="cdock-list" role="list" ref={listRef}>
        {list.map((t) => {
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
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
