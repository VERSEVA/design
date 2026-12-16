// Studio theme state: brand preset + mode, on <html>, persisted, broadcast.
// Shares the 'verseva-theme' key with the legacy site so a choice carries over.
import { useEffect, useState, useSyncExternalStore } from 'react';

export type Brand = '' | 'cobalt' | 'forest' | 'slate' | 'violet' | 'custom';
export type Mode = 'light' | 'dark' | 'system';
export interface ThemeState { brand: Brand; mode: Mode }

export const BRANDS: ReadonlyArray<{ value: Brand; label: string }> = [
  { value: '', label: 'Signature' },
  { value: 'cobalt', label: 'Cobalt' },
  { value: 'forest', label: 'Forest' },
  { value: 'slate', label: 'Slate' },
  { value: 'violet', label: 'Violet' },
];
export const MODES: ReadonlyArray<{ value: Mode; label: string }> = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'System' },
];
/** The mode button's cycle: light, dark, system, light. */
export const NEXT_MODE: Readonly<Record<Mode, Mode>> = { light: 'dark', dark: 'system', system: 'light' };

const BRAND_KEY = 'verseva-brand';
const MODE_KEY = 'verseva-theme';
const isPreset = (v: unknown): v is Brand => BRANDS.some((b) => b.value === v);

const read = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const write = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* storage blocked */ } };

export function readStored(): ThemeState {
  const b = read(BRAND_KEY);
  const m = read(MODE_KEY);
  const mode: Mode = m === 'light' || m === 'system' ? m : m === 'dark' || m === '' ? 'dark' : 'system';
  /* Custom stands only when the head script validated the stored values and wrote their style. */
  const custom = b === 'custom' && typeof document !== 'undefined' && document.documentElement.dataset.brand === 'custom';
  const brand: Brand = custom ? 'custom' : b !== 'custom' && isPreset(b) ? b : '';
  return { brand, mode };
}

export function resolveMode(mode: Mode): 'light' | 'dark' {
  if (mode !== 'system') return mode;
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return 'dark';
  return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
}

let current: ThemeState = { brand: '', mode: 'system' };
const listeners = new Set<() => void>();

export function setAttrs(el: HTMLElement, state: ThemeState = current) {
  el.dataset.mode = state.mode;
  if (state.brand) el.dataset.brand = state.brand; else delete el.dataset.brand;
  if (resolveMode(state.mode) === 'light') el.dataset.theme = 'light'; else delete el.dataset.theme;
}

export function applyTheme(next: ThemeState) {
  current = next;
  setAttrs(document.documentElement, next);
  write(BRAND_KEY, next.brand);
  write(MODE_KEY, next.mode);
  listeners.forEach((l) => l());
  window.dispatchEvent(new Event('vsv-theme'));
}

export function getTheme() { return current; }

export function initTheme() {
  current = readStored();
  setAttrs(document.documentElement, current);
  prefs = {
    density: read(DENSITY_KEY) === 'compact' ? 'compact' : 'default',
    reducedTransparency: read(TRANSP_KEY) === 'reduce',
    highContrast: read(CONTRAST_KEY) === 'more',
    gazeOff: read(GAZE_KEY) === 'off',
  };
  setSurfaceAttrs(document.documentElement, prefs);
  const mq = window.matchMedia('(prefers-color-scheme: light)');
  mq.addEventListener?.('change', () => { if (current.mode === 'system') applyTheme(current); });
  const rm = window.matchMedia('(prefers-reduced-motion: reduce)');
  rm.addEventListener?.('change', () => {
    pauseListeners.forEach((l) => l());
    window.dispatchEvent(new Event('vsv-motion'));
  });
}

const subscribe = (l: () => void) => { listeners.add(l); return () => listeners.delete(l); };
/* The pre-render has no stored theme: hydration starts from this default, then re-renders
   with the visitor's choice (the head script already set it on <html> before first paint). */
const SERVER_THEME: ThemeState = { brand: '', mode: 'system' };
const serverTheme = () => SERVER_THEME;
export function useTheme(): ThemeState {
  return useSyncExternalStore(subscribe, getTheme, serverTheme);
}

/** False on the server and through hydration, true after: gates values read from the live page. */
const noSubscribe = () => () => {};
export function useHydrated(): boolean {
  return useSyncExternalStore(noSubscribe, () => true, () => false);
}

/* The View Transition circle wipe (site/theme.js, ratified 09-01); reduced motion flips instantly. */
export function wipe(e: { clientX?: number; clientY?: number } | null, fn: () => void, durationMs = 480) {
  const doc = document as Document & { startViewTransition?: (cb: () => void) => { ready: Promise<void> } };
  if (!doc.startViewTransition || isMotionPaused() || durationMs <= 0) { fn(); return; }
  const x = e?.clientX || innerWidth / 2;
  const y = e?.clientY || 40;
  const t = doc.startViewTransition(fn);
  t.ready.then(() => {
    const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    document.documentElement.animate(
      { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${far}px at ${x}px ${y}px)`] },
      { duration: durationMs, easing: 'cubic-bezier(.16,1,.3,1)', pseudoElement: '::view-transition-new(root)' },
    );
  }).catch(() => {});
}

/* Studio-wide surface preferences: density (compact) and assistive simulation overrides
   (reduced transparency, high contrast) wired to tokens.css hooks. */
export type Density = 'default' | 'compact';
export interface SurfacePrefs { density: Density; reducedTransparency: boolean; highContrast: boolean; gazeOff?: boolean }
const DENSITY_KEY = 'verseva-density';
const TRANSP_KEY = 'verseva-sim-transparency';
const CONTRAST_KEY = 'verseva-sim-contrast';
const GAZE_KEY = 'verseva-gaze';
let prefs: SurfacePrefs = { density: 'default', reducedTransparency: false, highContrast: false, gazeOff: false };
const prefListeners = new Set<() => void>();
const SERVER_PREFS: SurfacePrefs = { density: 'default', reducedTransparency: false, highContrast: false, gazeOff: false };

export function setSurfaceAttrs(el: HTMLElement, next: SurfacePrefs = prefs) {
  if (next.density === 'compact') el.dataset.density = 'compact'; else delete el.dataset.density;
  if (next.reducedTransparency) {
    el.dataset.simTransparency = 'reduce';
    el.dataset.reducedTransparency = 'true';
  } else {
    delete el.dataset.simTransparency;
    delete el.dataset.reducedTransparency;
  }
  if (next.highContrast) el.dataset.simContrast = 'more'; else delete el.dataset.simContrast;
  if (next.gazeOff) el.dataset.gaze = 'off'; else delete el.dataset.gaze;
}

export function getSurfacePrefs(): SurfacePrefs { return prefs; }

export function applySurfacePrefs(patch: Partial<SurfacePrefs>) {
  prefs = { ...prefs, ...patch };
  if (typeof document !== 'undefined') setSurfaceAttrs(document.documentElement, prefs);
  write(DENSITY_KEY, prefs.density === 'compact' ? 'compact' : '');
  write(TRANSP_KEY, prefs.reducedTransparency ? 'reduce' : '');
  write(CONTRAST_KEY, prefs.highContrast ? 'more' : '');
  write(GAZE_KEY, prefs.gazeOff ? 'off' : '');
  prefListeners.forEach((l) => l());
  if (typeof window !== 'undefined') window.dispatchEvent(new Event('vsv-theme'));
}

export function useSurfacePrefs(): SurfacePrefs {
  return useSyncExternalStore(
    (l) => { prefListeners.add(l); return () => { prefListeners.delete(l); }; },
    getSurfacePrefs,
    () => SERVER_PREFS,
  );
}

/* Page-level motion pause (WCAG 2.2.2); reduced motion starts it paused.
   The control stops every auto-moving element: JS loops read isMotionPaused, and
   every CSS animation on the page and in same-origin example frames runs to its end
   state at once under data-motion="paused" on the root plus one injected sheet.
   Not animation:none (resume would restart one-shot entrances) and not
   play-state:paused (a route mounted while paused would hold rise at opacity 0). */
let paused = false;
const pauseListeners = new Set<() => void>();
const PAUSE_CSS = ':root[data-motion="paused"] *, :root[data-motion="paused"] *::before, :root[data-motion="paused"] *::after { animation-duration: 0.01ms !important; animation-iteration-count: 1 !important; animation-delay: 0s !important; transition-duration: 0.01ms !important; transition-delay: 0s !important; }';
export function applyMotionPause(d: Document) {
  if (!d.querySelector('style[data-vsv-pause]')) {
    const st = d.createElement('style');
    st.dataset.vsvPause = '';
    st.textContent = PAUSE_CSS;
    (d.head ?? d.documentElement).appendChild(st);
  }
  if (paused) d.documentElement.dataset.motion = 'paused';
  else delete d.documentElement.dataset.motion;
}
export function setMotionPaused(v: boolean) {
  paused = v;
  if (typeof document !== 'undefined') applyMotionPause(document);
  pauseListeners.forEach((l) => l());
  if (typeof window !== 'undefined') window.dispatchEvent(new Event('vsv-motion'));
}
export function isMotionPaused() {
  return paused || (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
}
export function usePauseMotion(): boolean {
  return useSyncExternalStore(
    (l) => {
      pauseListeners.add(l);
      const rm = typeof window !== 'undefined' ? window.matchMedia?.('(prefers-reduced-motion: reduce)') : null;
      const onChange = () => { l(); window.dispatchEvent(new Event('vsv-motion')); };
      rm?.addEventListener?.('change', onChange);
      return () => {
        pauseListeners.delete(l);
        rm?.removeEventListener?.('change', onChange);
      };
    },
    () => isMotionPaused(),
    () => false,
  );
}

/* Re-render on every theme flip (for values read from computed style). */
export function useThemeTick(): number {
  const [n, setN] = useState(0);
  useEffect(() => {
    const on = () => requestAnimationFrame(() => setN((v) => v + 1));
    window.addEventListener('vsv-theme', on);
    return () => window.removeEventListener('vsv-theme', on);
  }, []);
  return n;
}
