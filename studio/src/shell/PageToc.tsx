// On this page: the right rail on chapter and Foundations pages at wide viewports. Scroll-spy
// marks the section under the sticky chrome with aria-current; a click scrolls and moves focus
// (router.navigate: jumpTo, focusTarget, and the --studio-scroll-pad scroll margin).
// When sections carry icons or child tiles (Foundations, Widgets, and chapters), renders the
// Tree-Rail Section Navigator: icon-prefixed category pills expanding the active group onto a
// 1px vertical rail with a 2px high-contrast active indicator bar.
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { navigate, onNavigate } from './router';
import type { Route } from './routes';

/** Pages that carry the rail: any route with more than one section (Foundations, Assets, Widgets, and chapters). */
export const hasToc = (r: Route) => r.sections.length > 1;

const ICON_PROPS = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
};

function SectionIcon({ name }: { name?: string }): ReactNode {
  switch (name) {
    case 'spatial':
      return <svg {...ICON_PROPS}><rect x="3" y="4" width="18" height="16" rx="4" /><path d="M8 9h8M8 14h5" /></svg>;
    case 'controls':
      return <svg {...ICON_PROPS}><path d="M4 7h10M18 7h2M4 17h4M12 17h8" /><circle cx="16" cy="7" r="2" /><circle cx="10" cy="17" r="2" /></svg>;
    case 'forms':
      return <svg {...ICON_PROPS}><rect x="3" y="5" width="18" height="14" rx="2.5" /><path d="M7 10h6M7 14h10" /></svg>;
    case 'navigation':
      return <svg {...ICON_PROPS}><path d="M4 6h16M4 12h10M4 18h6" /></svg>;
    case 'overlays':
      return <svg {...ICON_PROPS}><rect x="3" y="4" width="14" height="12" rx="2.5" /><path d="M7 16v2a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V10a2 2 0 0 0-2-2h-2" /></svg>;
    case 'data':
      return <svg {...ICON_PROPS}><path d="M4 19h16" /><path d="M7 16v-5M12 16V7M17 16v-8" /></svg>;
    case 'feedback':
      return <svg {...ICON_PROPS}><circle cx="12" cy="12" r="9" /><path d="m8.5 12.5 2.2 2.2 4.8-5.2" /></svg>;
    case 'console':
      return <svg {...ICON_PROPS}><rect x="3" y="4" width="18" height="16" rx="3" /><path d="M9 4v16" /></svg>;
    case 'dv-framing':
      return <svg {...ICON_PROPS}><rect x="3" y="4" width="18" height="16" rx="2.5" /><path d="M7 14l3-3 3 2 4-5" /></svg>;
    case 'dv-charts':
      return <svg {...ICON_PROPS}><path d="M4 19h16" /><path d="M7 16v-4M12 16V7M17 16v-7" /></svg>;
    case 'dv-honesty':
      return <svg {...ICON_PROPS}><path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3Z" /><path d="m9 12 2 2 4-4" /></svg>;
    case 'dv-selection':
      return <svg {...ICON_PROPS}><circle cx="6" cy="6" r="2.5" /><circle cx="18" cy="6" r="2.5" /><circle cx="18" cy="18" r="2.5" /><path d="M8.5 6h7M6 8.5V14a4 4 0 0 0 4 4h5.5" /></svg>;
    case 'mo-physics':
      return <svg {...ICON_PROPS}><path d="M4 18C9 18 9 6 20 6" /><circle cx="4" cy="18" r="1.5" /><circle cx="20" cy="6" r="1.5" /></svg>;
    case 'mo-surfaces':
      return <svg {...ICON_PROPS}><rect x="3" y="4" width="14" height="12" rx="2.5" /><path d="M7 16v2a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V10a2 2 0 0 0-2-2h-2" /></svg>;
    case 'mo-controls':
      return <svg {...ICON_PROPS}><rect x="3" y="7" width="18" height="10" rx="5" /><circle cx="15" cy="12" r="2.5" /></svg>;
    case 'mo-transitions':
      return <svg {...ICON_PROPS}><path d="M5 12h14" /><path d="m14 7 5 5-5 5" /><path d="M5 7v10" /></svg>;
    case 'mo-tactile':
      return <svg {...ICON_PROPS}><circle cx="12" cy="12" r="3" /><path d="M6.3 6.3a8 8 0 0 0 0 11.4M17.7 6.3a8 8 0 0 1 0 11.4" /></svg>;
    case 'mo-high-craft':
      return <svg {...ICON_PROPS}><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1" /></svg>;
    case 'mo-ai-ux':
      return <svg {...ICON_PROPS}><rect x="4" y="4" width="16" height="16" rx="4" /><path d="M9 10h6M9 14h4" /></svg>;
    case 'mo-craft-controls':
      return <svg {...ICON_PROPS}><rect x="3" y="6" width="18" height="12" rx="6" /><circle cx="9" cy="12" r="2.2" /><path d="M14 12h4" /></svg>;
    case 'dist-install':
      return <svg {...ICON_PROPS}><rect x="3" y="4" width="18" height="16" rx="3" /><path d="m7 9 3 3-3 3M13 15h4" /></svg>;
    case 'dist-govern':
      return <svg {...ICON_PROPS}><path d="M12 3 5 6v6c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6z" /><path d="m9 12 2 2 4-4" /></svg>;
    case 'dist-ai':
      return <svg {...ICON_PROPS}><circle cx="6" cy="12" r="2.5" /><circle cx="18" cy="7" r="2.5" /><circle cx="18" cy="17" r="2.5" /><path d="m8.3 11 7.4-3M8.3 13l7.4 3" /></svg>;
    case 'fd-color':
      return <svg {...ICON_PROPS}><circle cx="10" cy="10" r="5" /><circle cx="15" cy="15" r="5" /></svg>;
    case 'fd-material':
      return <svg {...ICON_PROPS}><path d="m12 4 8 4-8 4-8-4z" /><path d="m4 12 8 4 8-4M4 16l8 4 8-4" /></svg>;
    case 'fd-scale':
      return <svg {...ICON_PROPS}><path d="M5 6h14M12 6v13M8 19h8" /></svg>;
    case 'fd-contrast':
      return <svg {...ICON_PROPS}><circle cx="12" cy="12" r="8" /><path d="M12 4v16" /><path d="M12 7a5 5 0 0 1 0 10" /></svg>;
    case 'wu-system':
      return <svg {...ICON_PROPS}><rect x="4" y="5" width="16" height="14" rx="2.5" /><path d="M4 10h16M10 10v9" /></svg>;
    case 'wu-specimens':
      return <svg {...ICON_PROPS}><rect x="3" y="4" width="18" height="16" rx="3" /><path d="M7 9h4M7 14h10" /><circle cx="16" cy="9" r="1.5" /></svg>;
    case 'dk-stage-sec':
      return <svg {...ICON_PROPS}><rect x="3" y="5" width="18" height="12" rx="2" /><path d="M12 17v3M8 20h8" /></svg>;
    case 'dk-ops-sec':
      return <svg {...ICON_PROPS}><path d="M4 7h4M11 7h9M4 12h4M11 12h9M4 17h4M11 17h9" /></svg>;
    case 'dp-anatomy':
      return <svg {...ICON_PROPS}><path d="M7 3h7l4 4v14H7z" /><path d="M14 3v4h4M10 12h5M10 16h5" /></svg>;
    case 'dp-templates':
      return <svg {...ICON_PROPS}><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m4 7 8 6 8-6" /></svg>;
    case 'wg-console':
      return <svg {...ICON_PROPS}><rect x="3" y="3" width="7" height="9" rx="1.5" /><rect x="14" y="3" width="7" height="5" rx="1.5" /><rect x="14" y="12" width="7" height="9" rx="1.5" /><rect x="3" y="16" width="7" height="5" rx="1.5" /></svg>;
    case 'wg-sizes':
      return <svg {...ICON_PROPS}><path d="M15 4h5v5M9 20H4v-5M20 4l-6 6M4 20l6-6" /></svg>;
    case 'wg-container':
      return <svg {...ICON_PROPS}><rect x="3" y="4" width="18" height="16" rx="3" /><path d="M9 4v16M13 9h4M13 14h4" /></svg>;
    case 'wg-states':
      return <svg {...ICON_PROPS}><path d="M3 12h4l3-7 4 14 3-7h4" /></svg>;
    case 'gal-sites':
      return <svg {...ICON_PROPS}><rect x="3" y="4" width="18" height="16" rx="2.5" /><path d="M3 9h18M7 6.5h.01M10 6.5h.01" /></svg>;
    case 'gal-details':
      return <svg {...ICON_PROPS}><path d="M12 3v4M12 17v4M3 12h4M17 12h4" /><circle cx="12" cy="12" r="3" /></svg>;
    case 'nat-play':
      return <svg {...ICON_PROPS}><rect x="6" y="2.5" width="12" height="19" rx="2.5" /><path d="M10 18h4" /></svg>;
    case 'nat-surfaces':
      return <svg {...ICON_PROPS}><path d="m12 4 8 4-8 4-8-4z" /><path d="m4 12 8 4 8-4M4 16l8 4 8-4" /></svg>;
    case 'nat-tactile':
      return <svg {...ICON_PROPS}><circle cx="12" cy="12" r="3" /><path d="M6.3 6.3a8 8 0 0 0 0 11.4M17.7 6.3a8 8 0 0 1 0 11.4" /></svg>;
    case 'nat-tokens':
      return <svg {...ICON_PROPS}><circle cx="8.5" cy="9" r="3.5" /><circle cx="15.5" cy="9" r="3.5" /><circle cx="12" cy="15.5" r="3.5" /></svg>;
    case 'nat-install':
      return <svg {...ICON_PROPS}><rect x="3" y="4" width="18" height="16" rx="3" /><path d="m7 9 3 3-3 3M13 15h4" /></svg>;
    default:
      return <svg {...ICON_PROPS}><rect x="4" y="4" width="7" height="7" rx="1.5" /><rect x="13" y="4" width="7" height="7" rx="1.5" /><rect x="4" y="13" width="7" height="7" rx="1.5" /><rect x="13" y="13" width="7" height="7" rx="1.5" /></svg>;
  }
}

/* rAF position watcher (IntersectionObserver pauses in hidden panes; see learnings). The last
   section counts as current once the page is scrolled to its end. Sections that are tiles in one
   bento row share a top: the first in the row holds, a later one wins only from >=1px lower, and
   the location.hash target wins inside its row (and at the page end, or before any section reaches
   the line, while it is on screen). */
const hashId = () => {
  const raw = window.location.hash.slice(1);
  try { return decodeURIComponent(raw); } catch { return raw; }
};

export function useActiveAnchor(ids: ReadonlyArray<string>): string | null {
  const [active, setActive] = useState<string | null>(ids[0] ?? null);
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      raf = 0;
      const pad = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--studio-head-h')) || 66;
      const line = pad + 48;
      let cur: string | null = ids[0] ?? null;
      let curTop = -Infinity;
      const tops = new Map<string, number>();
      for (const id of ids) {
        const el = document.getElementById(id);
        if (!el) continue;
        const top = el.getBoundingClientRect().top;
        tops.set(id, top);
        if (top <= line && top >= curTop + 1) { cur = id; curTop = top; }
      }
      const hash = hashId();
      const hashTop = tops.get(hash);
      if (hashTop !== undefined && (Math.abs(hashTop - curTop) < 1 || (hashTop >= 0 && hashTop <= line))) cur = hash;
      /* Nothing has reached the line yet (a page too short to scroll): the hash target on screen wins. */
      if (hashTop !== undefined && curTop === -Infinity && hashTop < window.innerHeight) cur = hash;
      const end = document.documentElement.scrollHeight > window.innerHeight && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      if (end && ids.length) cur = hashTop !== undefined && hashTop >= 0 && hashTop < window.innerHeight ? hash : ids[ids.length - 1];
      setActive((p) => (p === cur ? p : cur));
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(tick); };
    window.addEventListener('scroll', on, { passive: true });
    window.addEventListener('resize', on);
    /* A click on a tile in the row already in view changes the hash without a scroll. */
    const off = onNavigate(on);
    on();
    return () => { window.removeEventListener('scroll', on); window.removeEventListener('resize', on); off(); if (raf) cancelAnimationFrame(raf); };
  }, [ids]);
  return active;
}

export function PageToc({ route }: { route: Route }) {
  const hasTree = route.sections.some((s) => Boolean(s.icon) || (s.children && s.children.length > 0));
  const allIds = useMemo(
    () => (hasTree ? route.sections.flatMap((s) => [s.id, ...(s.children ?? []).map((c) => c.id)]) : route.sections.map((s) => s.id)),
    [route.sections, hasTree],
  );
  const active = useActiveAnchor(allIds);
  const [clickedGroup, setClickedGroup] = useState<string | null>(null);
  useEffect(() => { setClickedGroup(null); }, [active, route.path]);

  const activeGroupId = useMemo(() => {
    if (!hasTree) return null;
    if (clickedGroup) return clickedGroup;
    const match = route.sections.find((s) => s.id === active || s.children?.some((c) => c.id === active));
    return match?.id ?? route.sections[0]?.id ?? null;
  }, [hasTree, clickedGroup, route.sections, active]);

  if (!hasTree) {
    return (
      <nav className="pagetoc" aria-label="On this page">
        <span className="grouplabel">On this page</span>
        <div className="toc">
          {route.sections.map((s) => {
            const href = `${route.path}#${s.id}`;
            return (
              <a key={s.id} href={href} className={active === s.id ? 'on' : undefined} aria-current={active === s.id ? 'location' : undefined}
                onClick={(e) => {
                  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                  e.preventDefault();
                  navigate(href);
                }}>
                {s.label}
              </a>
            );
          })}
        </div>
      </nav>
    );
  }

  return (
    <nav className="pagetoc" aria-label="On this page">
      <span className="grouplabel">On this page</span>
      <div className="toc cwb-tree-nav">
        {route.sections.map((s) => {
          const kids = s.children ?? [];
          const expanded = activeGroupId === s.id;
          const isSectionCurrent = active === s.id;
          const href = `${route.path}#${s.id}`;
          return (
            <div key={s.id} className="cwb-tree-group" data-expanded={expanded ? 'true' : undefined}>
              <a
                href={href}
                className={`cwb-tree-head${expanded ? ' is-open' : ''}${isSectionCurrent ? ' on' : ''}`}
                aria-current={isSectionCurrent ? 'location' : undefined}
                aria-expanded={kids.length ? expanded : undefined}
                onClick={(e) => {
                  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                  e.preventDefault();
                  setClickedGroup(s.id);
                  navigate(href);
                }}
              >
                <SectionIcon name={s.icon} />
                <span className="cwb-tree-lbl">{s.label}</span>
              </a>
              {kids.length > 0 && expanded && (
                <div className="cwb-tree-rail">
                  {kids.map((c) => {
                    const chref = `${route.path}#${c.id}`;
                    const isChildCurrent = active === c.id;
                    return (
                      <a
                        key={c.id}
                        href={chref}
                        className={`cwb-tree-child${isChildCurrent ? ' on' : ''}`}
                        aria-current={isChildCurrent ? 'location' : undefined}
                        onClick={(e) => {
                          if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                          e.preventDefault();
                          setClickedGroup(s.id);
                          navigate(chref);
                        }}
                      >
                        {c.label}
                      </a>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </nav>
  );
}
