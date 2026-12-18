'use client';
import * as React from 'react';
import { Menu } from './menu';
import type { MenuItemDef } from './menu';
import { badgeCount, displayVersion, isSearchShortcut, safeHref, shortcutLabel, unreadCount, withDefaults } from './console-state';
import { cx } from './cx';
import { hasOpenModal } from './inert';
import { Sheet } from './sheet';
import { CONSOLE_TOPBAR_LABELS } from './console-state';

export interface Crumb { label: string; href?: string }

/** Named NotificationItem so it never shadows the DOM Notification type. */
export interface NotificationItem {
  id: string;
  text: React.ReactNode;
  /** Display time, e.g. "2 min ago". */
  at: string;
  unread: boolean;
  avatar?: React.ReactNode;
}

export interface GuideItem { label: string; onSelect: () => void; icon?: React.ReactNode; kbd?: string }

export interface ConsoleTopbarProps {
  /** The last crumb is the current page. */
  crumbs: Crumb[];
  /** Usually <ConsoleSearch/>. */
  search?: React.ReactNode;
  /** undefined hides the bell. */
  notifications?: NotificationItem[];
  /** Three skeleton rows in the panel. */
  notificationsLoading?: boolean;
  /** Replaces the list with this message (after loading). */
  notificationsError?: React.ReactNode;
  /** "Try again" under the error when given. */
  onNotificationsRetry?: () => void;
  /** Rows become buttons when given. */
  onNotificationOpen?: (id: string) => void;
  /** "Mark all read", disabled at 0 unread. */
  onMarkAllRead?: () => void;
  /** "View all" footer when given. */
  onViewAllNotifications?: () => void;
  /** undefined with no whatsNew hides the guides button. */
  guides?: GuideItem[];
  whatsNew?: { version: string; unread: boolean; onOpen: () => void };
  /** Extra actions before the bell. */
  end?: React.ReactNode;
  /** Content shown inside a bottom <Sheet> below 900px when the sidebar is hidden (org/tenant/account switchers). */
  mobileSwitcher?: React.ReactNode;
  /** Title for the mobile switcher sheet. Default labels.mobileSwitcher. */
  mobileSwitcherTitle?: string;
  /** Custom icon/avatar rendered inside the mobile switcher button. */
  mobileSwitcherTrigger?: React.ReactNode;
  /** Optional custom handler for the <900px mobile switcher trigger (if host renders its own sheet). */
  onMobileSwitcherOpen?: () => void;
  renderLink?: (crumb: Crumb, children: React.ReactNode) => React.ReactNode;
  /** Built-in words; English defaults in CONSOLE_TOPBAR_LABELS. */
  labels?: Partial<ConsoleTopbarLabels>;
  /** Heading level for the notifications panel title. Default 4. */
  headingLevel?: 2 | 3 | 4;
  className?: string;
}

export {
  /** @deprecated Import from './console-state'. Read from this client file, a server component gets a client reference, not the values. */
  CONSOLE_TOPBAR_LABELS,
};
export type ConsoleTopbarLabels = typeof CONSOLE_TOPBAR_LABELS;

export interface ConsoleSearchProps {
  placeholder: string;
  /** aria-label, default "Search". */
  label?: string;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  /** Enter. */
  onSubmit?: (value: string) => void;
  /** Default true: Meta+K / Ctrl+K focuses and selects. */
  shortcut?: boolean;
}

const icon = (d: React.ReactNode) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>
);
const SEARCH = icon(<><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>);
const BELL = icon(<><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" /></>);
const HELP = icon(<><circle cx="12" cy="12" r="9" /><path d="M9.5 9a2.5 2.5 0 0 1 4.9.8c0 1.7-2.4 2.2-2.4 3.7M12 17h.01" /></>);
const SPARKLE = icon(<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6" />);
const SWITCHER = icon(<><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></>);
const MOBILE_QUERY = '(max-width: 899.98px)';

function isApplePlatform(): boolean {
  if (typeof navigator === 'undefined') return false;
  const nav = navigator as Navigator & { userAgentData?: { platform?: string } };
  return /mac|iphone|ipad|ipod/i.test(nav.userAgentData?.platform || nav.platform || '');
}

/** The top bar search: Meta+K / Ctrl+K focuses it from anywhere. The kbd label settles after mount (SSR-stable). */
export function ConsoleSearch({ placeholder, label = 'Search', value, defaultValue, onChange, onSubmit, shortcut = true }: ConsoleSearchProps) {
  const ref = React.useRef<HTMLInputElement>(null);
  const [apple, setApple] = React.useState(false);

  React.useEffect(() => { setApple(isApplePlatform()); }, []);

  React.useEffect(() => {
    if (!shortcut) return;
    const onKey = (e: KeyboardEvent) => {
      if (!isSearchShortcut(e) || hasOpenModal()) return;
      e.preventDefault();
      ref.current?.focus();
      ref.current?.select();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [shortcut]);

  return (
    <div className="searchbox">
      {SEARCH}
      <input
        ref={ref}
        type="search"
        aria-label={label}
        placeholder={placeholder}
        value={value}
        defaultValue={defaultValue}
        aria-keyshortcuts={shortcut ? 'Meta+K Control+K' : undefined}
        onChange={(e) => onChange?.(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && onSubmit) { e.preventDefault(); onSubmit(e.currentTarget.value); }
        }}
      />
      {shortcut && <kbd aria-hidden="true">{shortcutLabel(apple)}</kbd>}
    </div>
  );
}

interface NotificationsProps {
  items: NotificationItem[];
  loading: boolean;
  error?: React.ReactNode;
  onRetry?: () => void;
  onOpen?: (id: string) => void;
  onMarkAllRead?: () => void;
  onViewAll?: () => void;
  headingLevel: 2 | 3 | 4;
  L: ConsoleTopbarLabels;
}

/** Bell + a non-modal dialog panel. Escape returns focus to the bell; Tab out or an outside pointer closes. */
function Notifications({ items, loading, error, onRetry, onOpen, onMarkAllRead, onViewAll, headingLevel, L }: NotificationsProps) {
  const [open, setOpen] = React.useState(false);
  const panelId = React.useId();
  const titleId = React.useId();
  const rootRef = React.useRef<HTMLDivElement>(null);
  const bellRef = React.useRef<HTMLButtonElement>(null);
  const panelRef = React.useRef<HTMLDivElement>(null);
  const unread = unreadCount(items);
  const badge = badgeCount(unread);

  const close = (refocus: boolean) => {
    setOpen(false);
    if (refocus) bellRef.current?.focus();
  };

  React.useEffect(() => {
    if (!open) return;
    const panel = panelRef.current;
    const first = panel?.querySelector<HTMLElement>('.panel-hd button:not(:disabled)')
      ?? panel?.querySelector<HTMLElement>('.notifs button, .notifs a, .panel-empty button');
    (first ?? panel)?.focus();
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener('pointerdown', onDown);
    return () => window.removeEventListener('pointerdown', onDown);
  }, [open]);

  const row = (n: NotificationItem) => {
    const inner = (
      <>
        <span className="avc" aria-hidden="true">{n.avatar ?? BELL}</span>
        <span className="tx">{n.text}{' '}<span className="metaline"><time>{n.at}</time></span></span>
        {n.unread && <>{' '}<span className="sr-only">{L.unread}</span><span className="udot" aria-hidden="true" /></>}
      </>
    );
    const cls = cx('notif', n.unread && 'unread');
    return onOpen
      ? <button type="button" className={cls} onClick={() => { close(true); onOpen(n.id); }}>{inner}</button>
      : <div className={cls}>{inner}</div>;
  };

  return (
    <div
      className="menu end"
      ref={rootRef}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && open) { e.preventDefault(); close(true); }
      }}
      onBlur={(e) => {
        const to = e.relatedTarget;
        if (open && to instanceof Node && !rootRef.current?.contains(to)) setOpen(false);
      }}
    >
      <button
        ref={bellRef}
        type="button"
        className="ibtn"
        aria-label={unread ? L.notificationsUnread(unread) : L.notifications}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen(!open)}
      >
        {BELL}
        {badge && <span className="num" aria-hidden="true">{badge}</span>}
      </button>
      <div className="menu-list panel" id={panelId} role="dialog" aria-labelledby={titleId} tabIndex={-1} hidden={!open} ref={panelRef}>
        <div className="panel-hd">
          {headingLevel === 2
            ? <h2 id={titleId} className="hd-title">{L.notifications}</h2>
            : headingLevel === 3
              ? <h3 id={titleId} className="hd-title">{L.notifications}</h3>
              : <h4 id={titleId} className="hd-title">{L.notifications}</h4>}
          {onMarkAllRead && (
            <button type="button" disabled={unread === 0} onClick={() => { onMarkAllRead(); panelRef.current?.focus(); }}>
              {L.markAllRead}
            </button>
          )}
        </div>
        {loading ? (
          <div className="notifs" aria-busy="true">
            <span className="sr-only">{L.loading}</span>
            {[0, 1, 2].map((i) => <div className="notif" key={i} aria-hidden="true"><span className="skel" /></div>)}
          </div>
        ) : error ? (
          <div className="panel-empty">
            <span>{error}</span>
            {onRetry && <button type="button" className="btn btn-secondary sm" onClick={onRetry}>{L.retry}</button>}
          </div>
        ) : items.length ? (
          /* Plain rows have no tab stop of their own, so the list takes one and the keyboard can scroll it. */
          <ul className="notifs" tabIndex={onOpen ? undefined : 0} aria-label={onOpen ? undefined : L.notifications}>
            {items.map((n) => <li key={n.id}>{row(n)}</li>)}
          </ul>
        ) : (
          <div className="panel-empty">{L.noNotifications}</div>
        )}
        {onViewAll && <button type="button" className="panel-ft" onClick={() => { close(true); onViewAll(); }}>{L.viewAll}</button>}
      </div>
    </div>
  );
}

/**
 * Console top bar: breadcrumb, a search slot, notifications with an unread
 * count, and the guides menu (What's new with the version and an unread dot,
 * then your guide links). Data comes in as props; nothing is fetched here.
 */
export function ConsoleTopbar({
  crumbs, search, notifications, notificationsLoading = false, notificationsError, onNotificationsRetry, onNotificationOpen, onMarkAllRead,
  onViewAllNotifications, guides, whatsNew, end, mobileSwitcher, mobileSwitcherTitle, mobileSwitcherTrigger, onMobileSwitcherOpen,
  renderLink, labels, headingLevel = 4, className,
}: ConsoleTopbarProps) {
  const L = withDefaults(CONSOLE_TOPBAR_LABELS, labels);
  const last = crumbs.length - 1;
  const hasMobileSwitcher = Boolean(mobileSwitcher || onMobileSwitcherOpen);
  const headerRef = React.useRef<HTMLElement>(null);
  const [narrow, setNarrow] = React.useState(false);
  const [switcherOpen, setSwitcherOpen] = React.useState(false);
  const [scrolled, setScrolled] = React.useState(false);

  React.useEffect(() => {
    if (typeof window === 'undefined') return;
    let scroller: HTMLElement | null = headerRef.current?.parentElement ?? null;
    while (scroller && scroller !== document.body && scroller !== document.documentElement) {
      const ov = getComputedStyle(scroller).overflowY;
      if (ov === 'auto' || ov === 'scroll') break;
      scroller = scroller.parentElement;
    }
    const target: EventTarget = scroller && scroller !== document.body && scroller !== document.documentElement ? scroller : window;
    const readTop = () => (target === window ? window.scrollY : (target as HTMLElement).scrollTop);
    const sync = () => setScrolled(readTop() > 4);
    sync();
    target.addEventListener('scroll', sync, { passive: true });
    return () => target.removeEventListener('scroll', sync);
  }, []);

  React.useEffect(() => {
    if (!hasMobileSwitcher || typeof matchMedia !== 'function') return;
    const mq = matchMedia(MOBILE_QUERY);
    const sync = () => setNarrow(mq.matches);
    sync();
    mq.addEventListener?.('change', sync);
    return () => mq.removeEventListener?.('change', sync);
  }, [hasMobileSwitcher]);

  const guideItems: (MenuItemDef | 'separator')[] = [];
  if (whatsNew) {
    guideItems.push({
      id: 'whats-new',
      label: L.whatsNew,
      icon: SPARKLE,
      hint: (
        <>
          <span className="ver">{displayVersion(whatsNew.version)}</span>
          {whatsNew.unread && <><span className="newdot" aria-hidden="true" />{' '}<span className="sr-only">{L.unread}</span></>}
        </>
      ),
      onSelect: whatsNew.onOpen,
    });
    if (guides?.length) guideItems.push('separator');
  }
  for (const g of guides ?? []) {
    guideItems.push({ id: `guide:${g.label}`, label: g.label, icon: g.icon, hint: g.kbd ? <kbd>{g.kbd}</kbd> : undefined, onSelect: g.onSelect });
  }

  return (
    <header ref={headerRef} className={cx('tbar', className)} data-scrolled={scrolled ? '' : undefined}>
      <nav className="crumbs" aria-label={L.breadcrumb}>
        {crumbs.map((c, i) => (
          <React.Fragment key={`${i}:${c.label}`}>
            {i > 0 && <span className="sep" aria-hidden="true">/</span>}
            {i === last || !c.href
              ? <span aria-current={i === last ? 'page' : undefined}>{c.label}</span>
              : renderLink ? renderLink(c, c.label) : <a href={safeHref(c.href)}>{c.label}</a>}
          </React.Fragment>
        ))}
      </nav>
      {search}
      <div className="tbar-end">
        {hasMobileSwitcher && narrow && (
          <button
            type="button"
            className="ibtn"
            data-mobile-switcher=""
            aria-label={mobileSwitcherTitle ?? L.mobileSwitcher}
            aria-haspopup="dialog"
            aria-expanded={mobileSwitcher ? switcherOpen : undefined}
            onClick={() => {
              if (onMobileSwitcherOpen) onMobileSwitcherOpen();
              if (mobileSwitcher) setSwitcherOpen(true);
            }}
          >
            {mobileSwitcherTrigger ?? SWITCHER}
          </button>
        )}
        {end}
        {notifications && (
          <Notifications
            items={notifications}
            loading={notificationsLoading}
            error={notificationsError}
            onRetry={onNotificationsRetry}
            L={L}
            headingLevel={headingLevel}
            onOpen={onNotificationOpen}
            onMarkAllRead={onMarkAllRead}
            onViewAll={onViewAllNotifications}
          />
        )}
        {guideItems.length > 0 && (
          <Menu
            label={L.guides}
            align="end"
            items={guideItems}
            renderTrigger={(p) => (
              <button {...p} className="ibtn" aria-label={whatsNew?.unread ? L.guidesUnread : L.guides}>
                {HELP}
                {whatsNew?.unread && <span className="dot" aria-hidden="true" />}
              </button>
            )}
          />
        )}
      </div>
      {mobileSwitcher && (
        <Sheet
          open={switcherOpen}
          onClose={() => setSwitcherOpen(false)}
          title={mobileSwitcherTitle ?? L.mobileSwitcher}
          headingLevel={headingLevel}
        >
          {mobileSwitcher}
        </Sheet>
      )}
    </header>
  );
}
