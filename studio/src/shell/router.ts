// History API router: three studio routes, hash anchors within each page.
import { useSyncExternalStore } from 'react';
import { pagePending } from '../chapters/pages';
import { nativePagePending } from '../native/pages';

const routePending = (path: string) => pagePending(path) ?? nativePagePending(path);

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
let settling: ReturnType<typeof setTimeout> | undefined;
const snapshot = () => (shown = held ?? locationPath());

/* Scroll on back and forward. The browser restores an entry's scroll itself, in the same
   task as popstate: onto the held page when a chapter is still loading, which moves the page
   on screen and clamps to its height. So inside this document the router owns that restore.
   An entry is set to manual restoration before it can be come back to, keeps its offset in
   its own history.state, and is scrolled once its page is on screen. A load stays the
   browser's: the entry on screen goes back to auto while the document is hidden (a reload,
   another site, the back/forward cache, a discarded tab) and to manual once it shows again. */
interface EntryState { y?: number }
const entryState = () => window.history.state as EntryState | null;
const restoresItself = () => window.history.scrollRestoration === 'manual';
const setRestore = (mode: ScrollRestoration) => { if ('scrollRestoration' in window.history) window.history.scrollRestoration = mode; };

/* Not while a page is held: the entry in the address bar is not the page on screen. */
function saveScroll() {
  if (held !== null) return;
  const y = Math.round(window.scrollY);
  const state = entryState();
  if (state?.y === y) return;
  try { window.history.replaceState({ ...state, y }, ''); } catch { /* history writes are rate limited: the next one has it */ }
}

/* After the commit a navigation's notify() started: the entry's own offset, else its hash, else the top. */
function restoreScroll() {
  queueMicrotask(() => {
    const y = entryState()?.y;
    if (typeof y === 'number') window.scrollTo(0, y);
    else if (window.location.hash) scrollToHash();
    else window.scrollTo(0, 0);
  });
}

function onPopState() {
  const id = ++latest;
  clearTimeout(settling);
  /* An entry from before this build is still the browser's to restore, this once. */
  const own = restoresItself();
  setRestore('manual');
  const show = () => { held = null; notify(); if (own) restoreScroll(); };
  const wait = routePending(locationPath());
  if (!wait) { show(); return; }
  held ??= shown;
  const done = () => { if (id === latest) show(); };
  wait.then(done, done);
}

const sleep = () => { saveScroll(); setRestore('auto'); };
/* A frame later, so the browser's own restore on a load has landed first. */
const wake = () => requestAnimationFrame(() => setRestore('manual'));
if (typeof window !== 'undefined') {
  window.addEventListener('popstate', onPopState);
  window.addEventListener('scroll', () => { clearTimeout(settling); settling = setTimeout(saveScroll, 120); }, { passive: true });
  window.addEventListener('pagehide', sleep);
  window.addEventListener('pageshow', wake);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') sleep(); else wake(); });
}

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
    /* the way back: this entry's offset, and manual restoration for it and the entry it pushes */
    clearTimeout(settling);
    saveScroll();
    setRestore('manual');
    window.history.pushState(null, '', url.pathname + url.hash);
    held = null;
    notify();
    if (url.hash) requestAnimationFrame(() => jumpTo(document.getElementById(url.hash.slice(1)), 'auto'));
    else window.scrollTo(0, 0);
  };
  const wait = routePending(clean(url.pathname));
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
