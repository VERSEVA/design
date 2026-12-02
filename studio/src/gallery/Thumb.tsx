// A gallery tile's live thumbnail: the example file in a frame, laid out at 1280px wide and
// scaled to its box. Inert and aria-hidden, no pointer events: the tile's links are the
// controls. Lazy: a frame loads only while its box is near the screen and a slot is free, and at
// most MAX_LIVE frames are live at once (fewer on phones). Never an empty box: the box holds
// the skeleton of that example's page (skeletons.ts) from the pre-render on, and the frame
// takes its place as soon as the example can paint (its markup parsed, its stylesheets in),
// not when its last image has arrived. Still by default: the example's CSS animations sit at
// their end state and its animation-frame loop is held; the thumbnail plays only while its
// tile is hovered or holds focus and its box is on screen, and never while Pause motion is on
// or reduced motion is set. Off screen the loop is held outright, from the frame's first
// script on. Theme and brand follow the studio as on every frame.
import { useEffect, useRef, useState } from 'react';
import { syncFrame } from '../front/frameSync';
import { getTheme, usePauseMotion } from '../theme';
import { SKELETON, SKELETON_H, SKELETON_W } from './skeletons';

export const PHONE = '(max-width: 559.98px)';
export const MAX_LIVE = { wide: 6, phone: 3 } as const;
/* The width an example is laid out at before it is scaled to its box. */
const LAYOUT_W = 1280;
/* After load the example's own loop runs this long, so a count-up or a first 3D frame lands before it is held. */
const SETTLE_MS = 900;

/* ---- the slot pool: at most MAX_LIVE live frames across the page ---- */
interface Slot { visible: boolean; live: boolean; at: number; set: (live: boolean) => void }
const slots = new Set<Slot>();
let clock = 0;
const budget = () => (window.matchMedia?.(PHONE).matches ? MAX_LIVE.phone : MAX_LIVE.wide);

function schedule() {
  const max = budget();
  const all = [...slots];
  const evict = () => {
    const v = all.filter((s) => s.live && !s.visible).sort((a, b) => a.at - b.at)[0];
    if (v) { v.live = false; v.set(false); }
    return !!v;
  };
  while (all.filter((s) => s.live).length > max && evict()) { /* over budget after a resize */ }
  for (const s of all.filter((x) => x.visible && !x.live)) {
    if (all.filter((x) => x.live).length >= max && !evict()) break;
    s.live = true; s.at = ++clock; s.set(true);
  }
}

/* live: the box is near the screen and holds a slot, so its frame may load. seen: the box is on
   the screen itself, so its frame may run. */
function useSlot(box: React.RefObject<HTMLElement | null>): { live: boolean; seen: boolean } {
  const [live, setLive] = useState(false);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const s: Slot = { visible: false, live: false, at: 0, set: setLive };
    slots.add(s);
    const IO = typeof IntersectionObserver === 'undefined' ? null : IntersectionObserver;
    const near = IO && new IO((entries) => {
      for (const e of entries) s.visible = e.isIntersecting;
      schedule();
    }, { rootMargin: '120px 0px' });
    const on = IO && new IO((entries) => { for (const e of entries) setSeen(e.isIntersecting); });
    if (near && on) { near.observe(el); on.observe(el); } else { s.visible = true; setSeen(true); schedule(); }
    /* Unmounted (a filter hides the tile, a route leaves): the slot goes back to the pool. */
    return () => { near?.disconnect(); on?.disconnect(); slots.delete(s); schedule(); };
  }, [box]);
  return { live, seen };
}

/* ---- holding an example's animation-frame loop ---- */
interface Gate { held: boolean; queue: FrameRequestCallback[]; raf: (cb: FrameRequestCallback) => number; wrap: (cb: FrameRequestCallback) => number }
/* The gate on a frame's requestAnimationFrame. Put on once per window; put back on, around
   whatever is there, if the page has since set its own. */
function gateOf(w: Window): Gate | null {
  const k = w as Window & { __vsvGate?: Gate };
  if (typeof w.requestAnimationFrame !== 'function') return null;
  const had = k.__vsvGate;
  if (had && w.requestAnimationFrame === had.wrap) return had;
  const g: Gate = had ?? { held: false, queue: [], raf: () => 0, wrap: () => 0 };
  g.raf = w.requestAnimationFrame.bind(w);
  g.wrap = (cb) => { if (g.held) { g.queue.push(cb); return 0; } return g.raf(cb); };
  w.requestAnimationFrame = g.wrap;
  return (k.__vsvGate = g);
}

/* A missing example is answered with 404.html, the studio shell; a frame that cannot be read failed too. */
function failed(f: HTMLIFrameElement): boolean {
  try { return !f.contentDocument || !!f.contentDocument.getElementById('studio-root'); } catch { return true; }
}

/* The example's own document (not the blank one a frame starts on), or null. */
function exampleDoc(f: HTMLIFrameElement): Document | null {
  try {
    const d = f.contentDocument;
    return d?.documentElement && f.contentWindow?.location.href !== 'about:blank' ? d : null;
  } catch { return null; }
}

/* The example can paint: parsed, with every stylesheet of its own loaded. The theme sheets the
   studio adds are not the example's and are waited for apart (the active brand's only). */
function paintable(d: Document): boolean {
  if (d.readyState === 'loading' || !d.body) return false;
  return [...d.querySelectorAll<HTMLLinkElement>('link[rel~="stylesheet"]')].every((l) => l.sheet || l.dataset.vsvTheme !== undefined);
}

/* The loop: held or let run, and what was held handed back when it runs again. */
function hold(f: HTMLIFrameElement, held: boolean) {
  try {
    const g = f.contentWindow ? gateOf(f.contentWindow) : null;
    if (!g) return;
    g.held = held;
    if (!g.held) g.queue.splice(0).forEach((cb) => g.raf(cb));
  } catch { /* cross-origin frame: leave it alone */ }
}

/* Still: every CSS animation at its end state (the studio's pause sheet) and the loop held. */
function apply(f: HTMLIFrameElement, play: boolean, held: boolean) {
  try {
    const d = f.contentDocument;
    if (!d?.documentElement) return;
    syncFrame(f);
    if (play) delete d.documentElement.dataset.motion;
    else d.documentElement.dataset.motion = 'paused';
  } catch { /* cross-origin frame: leave it alone */ }
  hold(f, held);
}

const pc = (n: number, of: number) => `${Math.round((n / of) * 10000) / 100}%`;

export function Thumb({ slug, title, onFail }: { slug: string; title: string; onFail?: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const { live, seen } = useSlot(box);
  const fail = useRef(onFail);
  fail.current = onFail;
  const paused = usePauseMotion();
  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(false);
  const play = live && seen && (hover || focus) && !paused;
  /* loaded: the frame's load event has fired. settled: its loop has had SETTLE_MS on screen since. */
  const state = useRef({ play, seen, loaded: false, settled: false });
  state.current.play = play;
  state.current.seen = seen;
  const ctl = useRef<{ sync: () => void; settle: () => void } | null>(null);

  /* Hover and focus are the tile's, not the thumbnail's (it takes no pointer events). */
  useEffect(() => {
    const tile = box.current?.closest<HTMLElement>('.wtile');
    if (!tile) return;
    const ac = new AbortController();
    const o = { signal: ac.signal };
    tile.addEventListener('pointerenter', () => setHover(true), o);
    tile.addEventListener('pointerleave', () => setHover(false), o);
    tile.addEventListener('focusin', () => setFocus(true), o);
    tile.addEventListener('focusout', (e) => { if (!tile.contains(e.relatedTarget as Node | null)) setFocus(false); }, o);
    return () => ac.abort();
  }, []);

  /* A live frame: its loop gated from its first script, shown themed and still as soon as it can
     paint, scaled to its box, re-themed on every flip. */
  useEffect(() => {
    const f = frame.current;
    const b = box.current;
    if (!live || !f || !b) return;
    const st = state.current;
    st.loaded = false;
    st.settled = false;
    const ac = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    let poll = 0;
    let gated: Document | null = null;
    let shown = false;
    /* The loop runs while playing, and for its first SETTLE_MS on screen; off screen it never does. */
    const held = () => !st.play && (st.settled || !st.seen);
    /* Before the example is shown only its loop is touched: theme sheets added to the blank
       document a frame starts on are fetched for nothing. */
    const sync = () => { if (shown) apply(f, st.play, held()); else hold(f, held()); };
    const settle = () => {
      clearTimeout(timer);
      if (!st.loaded || st.settled || !st.seen) return;
      timer = setTimeout(() => { st.settled = true; sync(); }, SETTLE_MS);
    };
    const show = () => { f.dataset.loaded = ''; };
    /* Shown once: themed first, and under a brand only when that brand's sheet is in, so the
       page never shows in the wrong colours. */
    const reveal = () => {
      if (shown) return;
      shown = true;
      if (failed(f)) { fail.current?.(); return; }
      sync();
      const brand = getTheme().brand;
      let sheet: HTMLLinkElement | null = null;
      try { sheet = brand ? f.contentDocument!.querySelector<HTMLLinkElement>(`link[data-vsv-theme="${brand}"]`) : null; } catch { /* unreadable: show it */ }
      if (!sheet || sheet.sheet) { show(); return; }
      sheet.addEventListener('load', show, { once: true, signal: ac.signal });
      sheet.addEventListener('error', show, { once: true, signal: ac.signal });
    };
    /* Until the frame is shown, each animation frame: gate the example's loop the moment its
       document exists (before its scripts run), and show it the moment it can paint. */
    const watch = () => {
      poll = 0;
      if (shown) return;
      const d = exampleDoc(f);
      if (d && d !== gated) { gated = d; sync(); }
      if (d && paintable(d)) { reveal(); return; }
      poll = requestAnimationFrame(watch);
    };
    const onLoad = () => {
      reveal();
      if (failed(f)) return;
      st.loaded = true;
      st.settled = false;
      sync();
      settle();
    };
    const fit = () => {
      const w = b.clientWidth;
      const h = b.clientHeight;
      if (!w) return;
      f.style.height = `${Math.round((LAYOUT_W * h) / w)}px`;
      f.style.transform = `scale(${w / LAYOUT_W})`;
    };
    ctl.current = { sync, settle };
    /* The gate goes on now, on the blank window the frame starts with: a frame's first document
       from its own origin keeps that window, so the example's first script already meets it.
       (Where a browser hands the example a new window instead, watch gates that one.) */
    sync();
    f.addEventListener('load', onLoad);
    window.addEventListener('vsv-theme', sync);
    window.addEventListener('vsv-motion', sync);
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(fit);
    ro?.observe(b);
    fit();
    if (typeof requestAnimationFrame === 'function') poll = requestAnimationFrame(watch);
    return () => {
      ctl.current = null;
      ac.abort();
      clearTimeout(timer);
      if (poll) cancelAnimationFrame(poll);
      f.removeEventListener('load', onLoad);
      window.removeEventListener('vsv-theme', sync);
      window.removeEventListener('vsv-motion', sync);
      ro?.disconnect();
    };
  }, [live]);

  /* Playing, or on and off the screen: the loop follows at once, and the settle window is on-screen time. */
  useEffect(() => { ctl.current?.sync(); ctl.current?.settle(); }, [play, seen]);

  return (
    <div ref={box} className="gthumb" aria-hidden="true" inert data-playing={play ? '' : undefined}>
      <span className="gthumb-ph">
        {(SKELETON[slug] ?? []).map(([x, y, w, h], i) => (
          <span key={i} className="skel" style={{ left: pc(x, SKELETON_W), top: pc(y, SKELETON_H), width: pc(w, SKELETON_W), height: pc(h, SKELETON_H) }} />
        ))}
      </span>
      {live && <iframe ref={frame} src={`/examples/${slug}.html`} title={title} tabIndex={-1} />}
    </div>
  );
}
