'use client';
import * as React from 'react';
import { safeHref } from './console-state';

export interface NavItem {
  label: string;
  href: string;
  icon?: React.ReactNode;
  count?: number;
  hot?: boolean;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

export interface ConsoleNavProps {
  groups: NavGroup[];
  /** The current location; one item is active by exact or prefix match. */
  activeHref: string;
  /** false = the flat variant (grouped rows, non-interactive eyebrows). */
  accordion?: boolean;
  /** Persisted SHUT-group labels (shut, not open: later-added groups default open). */
  storageKey?: string;
  /** Swap in your router's Link; defaults to a plain anchor. */
  renderLink?: (item: NavItem, children: React.ReactNode, active: boolean) => React.ReactNode;
  /** Rail rendering: no accordion heads, every group open, items without an icon get a one-letter .ni. Default false. */
  collapsed?: boolean;
  /** false hides item icons in the expanded state; the rail always shows them. Default true. */
  icons?: boolean;
  /** Accessible name for the wrapping <nav> landmark. Default "Navigation". */
  label?: string;
}

const letter = (label: string) => (Array.from(label.trim())[0] ?? '').toUpperCase();

/**
 * Console navigation, both variants (law 12). Accordion mechanics ported from
 * the Fieldwork rail: collapse is the HTML hidden attribute (never a height
 * animation), the only motion is the chevron, and the group holding the
 * active item always refuses to collapse. collapsed renders the 72px rail
 * rows: every group open, labels kept in .nl for the visually hidden name.
 */
export function ConsoleNav({ groups, activeHref, accordion = false, storageKey = 'verseva.nav.shut', renderLink, collapsed = false, icons = true, label = 'Navigation' }: ConsoleNavProps) {
  const baseId = React.useId();
  const [shut, setShut] = React.useState<ReadonlySet<string>>(() => new Set());

  React.useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      setShut(raw ? new Set(JSON.parse(raw) as string[]) : new Set());
    } catch {
      setShut(new Set());
    }
  }, [storageKey]);

  const matches = (href: string) => activeHref === href || activeHref.startsWith(`${href}/`);
  const best = groups
    .flatMap((g) => g.items.map((i) => i.href))
    .filter(matches)
    .sort((a, b) => b.length - a.length)[0];
  const holdsActive = (g: NavGroup) => g.items.some((i) => i.href === best);

  const toggle = (label: string) => {
    const next = new Set(shut);
    if (next.has(label)) next.delete(label);
    else next.add(label);
    setShut(next);
    try { localStorage.setItem(storageKey, JSON.stringify([...next])); } catch { /* session-only */ }
  };

  const link = (item: NavItem) => {
    const active = item.href === best;
    const glyph = collapsed
      ? (item.icon ?? <span className="ni" aria-hidden="true">{letter(item.label)}</span>)
      : icons ? item.icon : null;
    const children = (
      <>
        {glyph}
        <span className="nl">{item.label}</span>
        {item.count !== undefined && <>{' '}<span className={item.hot ? 'cnt hot' : 'cnt'}>{item.count}</span></>}
      </>
    );
    if (renderLink) return <React.Fragment key={item.href}>{renderLink(item, children, active)}</React.Fragment>;
    return (
      <a key={item.href} href={safeHref(item.href)} className={active ? 'active' : undefined} aria-current={active ? 'page' : undefined}>
        {children}
      </a>
    );
  };

  const heads = accordion && !collapsed;

  return (
    <nav aria-label={label}>
      {groups.map((g, gi) => {
        const open = !heads || !shut.has(g.label) || holdsActive(g);
        const id = `${baseId}-g${gi}`;
        const labelId = `${id}-label`;
        return (
          <div className="sgroup" key={g.label} data-open={open}>
            {heads ? (
              <button type="button" className="sgroup-head" aria-expanded={open} aria-controls={id} onClick={() => toggle(g.label)}>
                <span className="grouplabel" id={labelId}>{g.label}</span>
                <svg className="sgroup-chev" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </button>
            ) : (
              <div className="grouplabel" id={labelId}>{g.label}</div>
            )}
            <div className="snav" role="group" id={id} aria-labelledby={labelId} hidden={!open}>
              {g.items.map(link)}
            </div>
          </div>
        );
      })}
    </nav>
  );
}
