import * as React from 'react';

type InertElement = Element & { inert?: boolean };

const inertCounts = new WeakMap<Element, number>();
const uninertCounts = new WeakMap<Element, number>();
const SKIP_INERT_TAGS = new Set(['SCRIPT', 'STYLE', 'LINK', 'TEMPLATE', 'NOSCRIPT']);

function getDocument(): Document | undefined {
  return (globalThis as { document?: Document }).document;
}

/**
 * True when `el` (or `document.documentElement`) resolves to right-to-left direction.
 * Checks computed `direction` first, falling back to ancestor `dir` attributes so
 * lightweight DOM environments work reliably. SSR-safe.
 */
export function isRtl(el?: Element | null): boolean {
  const doc = getDocument();
  const target = el ?? doc?.documentElement ?? null;
  if (!target) return false;
  const gcs = (globalThis as { getComputedStyle?: (node: Element) => CSSStyleDeclaration }).getComputedStyle;
  if (typeof gcs === 'function') {
    try {
      const dir = gcs(target).direction;
      if (dir === 'rtl') return true;
      if (dir === 'ltr') return false;
    } catch { /* fall back to dir attribute */ }
  }
  let cur: Element | null = target;
  while (cur) {
    const attr = (cur.getAttribute?.('dir') ?? (cur as Element & { dir?: string }).dir ?? '').toLowerCase();
    if (attr === 'rtl') return true;
    if (attr === 'ltr') return false;
    cur = cur.parentElement;
  }
  return false;
}

/**
 * Reads a CSS duration custom property (e.g. '--dur-4') in milliseconds, falling back
 * to `fallbackMs` on SSR or when unresolvable. Handles both `ms` and `s` units.
 */
export function readMotionToken(name: string, fallbackMs: number, el?: Element | null): number {
  const doc = getDocument();
  const target = el ?? doc?.documentElement ?? null;
  const gcs = (globalThis as { getComputedStyle?: (node: Element) => CSSStyleDeclaration }).getComputedStyle;
  if (!target || typeof gcs !== 'function') return fallbackMs;
  const prop = name.startsWith('--') ? name : `--${name}`;
  try {
    const raw = gcs(target).getPropertyValue(prop).trim();
    if (!raw) return fallbackMs;
    const n = Number.parseFloat(raw);
    if (!Number.isFinite(n)) return fallbackMs;
    if (raw.endsWith('ms')) return n;
    if (raw.endsWith('s')) return n * 1000;
    return n;
  } catch {
    return fallbackMs;
  }
}

/**
 * Props that make an element inert, the same on React 18 and React 19.
 * React 19 knows `inert` as a boolean and drops an empty string; React 18 does not know it,
 * drops a boolean, and only renders it from a string. Spread the result: `<div {...inert(hidden)}>`.
 */
export function inertFor(version: string, on: boolean): Record<string, unknown> {
  if (!on) return {};
  return { inert: Number.parseInt(version, 10) < 19 ? '' : true };
}

export function inert(on: boolean): Record<string, unknown> {
  return inertFor(React.version, on);
}

/**
 * True when any native `<dialog open>` or visible `[aria-modal="true"]` overlay is open.
 * Pass `exclude` to ignore a specific modal container (such as the caller's own dialog).
 * SSR-safe.
 */
export function hasOpenModal(exclude?: Element | null): boolean {
  const doc = getDocument();
  if (!doc || typeof doc.querySelectorAll !== 'function') return false;
  const open = doc.querySelectorAll('dialog[open], [aria-modal="true"]:not([hidden])');
  for (let i = 0; i < open.length; i++) {
    const el = open[i];
    if (!el) continue;
    if (exclude && (el === exclude || el.contains(exclude) || exclude.contains(el))) continue;
    return true;
  }
  return false;
}

/**
 * Marks sibling branches of `el` up to `body` as `inert` while a non-native overlay is open,
 * and returns a cleanup function that restores their prior `inert` state.
 * Pass `alsoKeep` (e.g. a sibling scrim element) to leave companion overlay nodes interactive.
 */
export function inertSiblings(
  el: HTMLElement | null,
  alsoKeep?: HTMLElement | null | ReadonlyArray<HTMLElement | null>,
): () => void {
  const doc = getDocument();
  if (!el || !doc) return () => {};

  const keep = new Set<Element>([el]);
  if (alsoKeep) {
    if (Array.isArray(alsoKeep)) {
      for (const k of alsoKeep) if (k) keep.add(k);
    } else {
      keep.add(alsoKeep as HTMLElement);
    }
  }

  const containsKept = (node: Element): boolean => {
    for (const k of keep) {
      if (node === k || node.contains(k)) return true;
    }
    return false;
  };

  const touched: InertElement[] = [];
  const uninerted: { el: InertElement; external: boolean }[] = [];
  const seenUninert = new Set<Element>();
  const body = doc.body;

  // Temporarily clear inert on any ancestor of el (or companion elements) if nested inside a previously inerted branch.
  for (const start of keep) {
    let anc: HTMLElement | null = start as HTMLElement;
    while (anc && anc !== body) {
      if (!seenUninert.has(anc)) {
        const ie = anc as InertElement;
        const uc = uninertCounts.get(ie) ?? 0;
        if (uc > 0) {
          seenUninert.add(ie);
          uninertCounts.set(ie, uc + 1);
          uninerted.push({ el: ie, external: false });
        } else if (ie.inert === true || ie.hasAttribute('inert')) {
          seenUninert.add(ie);
          const external = (inertCounts.get(ie) ?? 0) === 0;
          uninertCounts.set(ie, 1);
          ie.inert = false;
          ie.removeAttribute('inert');
          uninerted.push({ el: ie, external });
        }
      }
      anc = anc.parentElement;
    }
  }

  let cur: HTMLElement | null = el;

  while (cur && cur !== body) {
    const parent: HTMLElement | null = cur.parentElement;
    if (!parent) break;
    const kids = parent.children;
    for (let i = 0; i < kids.length; i++) {
      const child = kids[i] as InertElement | undefined;
      if (!child || child === cur || SKIP_INERT_TAGS.has(child.tagName)) continue;
      if (containsKept(child)) continue;
      const count = inertCounts.get(child) ?? 0;
      if (count === 0) {
        if (child.inert === true || child.hasAttribute('inert')) continue;
        inertCounts.set(child, 1);
        if ((uninertCounts.get(child) ?? 0) === 0) {
          child.inert = true;
          if (!child.hasAttribute('inert')) child.setAttribute('inert', '');
        }
      } else {
        inertCounts.set(child, count + 1);
      }
      touched.push(child);
    }
    cur = parent;
  }

  let released = false;
  return () => {
    if (released) return;
    released = true;
    for (const child of touched) {
      const next = (inertCounts.get(child) ?? 1) - 1;
      if (next <= 0) {
        inertCounts.delete(child);
        if ((uninertCounts.get(child) ?? 0) === 0) {
          child.inert = false;
          child.removeAttribute('inert');
        }
      } else {
        inertCounts.set(child, next);
      }
    }
    for (const { el: anc, external } of uninerted) {
      const next = (uninertCounts.get(anc) ?? 1) - 1;
      if (next <= 0) {
        uninertCounts.delete(anc);
        if (external || (inertCounts.get(anc) ?? 0) > 0) {
          anc.inert = true;
          if (!anc.hasAttribute('inert')) anc.setAttribute('inert', '');
        }
      } else {
        uninertCounts.set(anc, next);
      }
    }
  };
}
