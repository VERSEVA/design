// History API router: three studio routes, hash anchors within each page.
import { useSyncExternalStore } from 'react';
import { pagePending } from '../chapters/pages';

const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

/* A direct hit on a pre-rendered file (/foundations/index.html) is that route. */
const clean = (p: string) => p.replace(/\/index\.html$/, '') || '/';
/** The route the address bar names. */
export const locationPath = () => clean(window.location.pathname);

/* A chapter page is its own chunk (chapters/pages.ts), so a navigation to one waits for it.
   The page on screen stays as it is, then the URL, the scroll and the page switch together;
   a chunk that fails switches too, and the route shows its error and Retry. Back and forward
   move the URL themselves, so the path on screen is held until the page is here. */
let latest = 0;
let held: string | null = null;
let shown: string | null = null;
const snapshot = () => (shown = held ?? locationPath());

function onPopState() {
  const id = ++latest;
  const wait = pagePending(locationPath());
  if (!wait) { held = null; notify(); return; }
  held ??= shown;
  const done = () => { if (id !== latest) return; held = null; notify(); };
  wait.then(done, done);
}
if (typeof window !== 'undefined') window.addEventListener('popstate', onPopState);

/** Runs l after every studio navigation (a pushState within the page included). */
export function onNavigate(l: () => void): () => void {
  listeners.add(l);
  return () => { listeners.delete(l); };
}

export function navigate(href: string) {
  const url = new URL(href, window.location.href);
  if (url.pathname + url.hash === window.location.pathname + window.location.hash) {
    /* The latest intent wins: choosing the page already on screen drops a navigation still
       waiting. Not while back or forward holds a page: the URL is already the page it waits
       for, and dropping that wait would leave the held page under it. */
    if (held === null) latest++;
    return;
  }
  const id = ++latest;
  const go = () => {
    if (id !== latest) return;
    window.history.pushState(null, '', url.pathname + url.hash);
    held = null;
    notify();
    if (url.hash) requestAnimationFrame(() => jumpTo(document.getElementById(url.hash.slice(1)), 'auto'));
    else window.scrollTo(0, 0);
  };
  const wait = pagePending(clean(url.pathname));
  if (wait) wait.then(go, go);
  else go();
}

/* A cold deep link (/foundations#motion) lands once the page has rendered. A malformed
   escape (#%) must not throw out of an effect and unmount the studio: use the raw id. */
export function scrollToHash() {
  const raw = window.location.hash.slice(1);
  if (!raw) return;
  let id = raw;
  try { id = decodeURIComponent(raw); } catch { /* keep raw */ }
  document.getElementById(id)?.scrollIntoView();
}

/* vercel.json's /code.html?f= redirects pass their query through, so a gallery landing can
   arrive as /gallery/<slug>/code?f=...: drop the stray f in place (no history entry). */
export function dropStrayF() {
  const url = new URL(window.location.href);
  if (!/^\/gallery(\/|$)/.test(url.pathname) || !url.searchParams.has('f')) return;
  url.searchParams.delete('f');
  window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash);
}

/* An in-page jump scrolls AND moves focus (WCAG 2.4.1: a skip link must land the
   keyboard there too). A target that is not focusable gets tabindex=-1 first. */
const FOCUSABLE = 'a[href],button,input,select,textarea,summary,[contenteditable]';
export function focusTarget(el: HTMLElement | null) {
  if (!el) return;
  if (!el.hasAttribute('tabindex') && !el.matches(FOCUSABLE)) el.setAttribute('tabindex', '-1');
  el.focus({ preventScroll: true });
}
export function jumpTo(el: HTMLElement | null, behavior: ScrollBehavior = 'smooth') {
  if (!el) return;
  el.scrollIntoView({ behavior });
  focusTarget(el);
}

/* The path a page was pre-rendered for: set by the pre-render on the server, read from
   #studio-root[data-path] in the browser, so hydration renders the same route as the HTML. */
let renderPath = '/';
export function setServerPath(path: string) { renderPath = path; }
export function serverSnapshot(): string {
  if (typeof document === 'undefined') return renderPath;
  return document.getElementById('studio-root')?.dataset.path ?? locationPath();
}

export function usePath(): string {
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, snapshot, serverSnapshot);
}

/* Click handler for in-studio links: keeps modified clicks native. */
export function onStudioLink(e: React.MouseEvent<HTMLAnchorElement>) {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const href = e.currentTarget.getAttribute('href');
  if (!href || !href.startsWith('/') || href.includes('.html')) return;
  e.preventDefault();
  navigate(href);
}
