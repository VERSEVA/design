// Native platform showcase pages (SwiftPage, ReactNativePage, KotlinPage), each loaded as
// its own route chunk so the studio entry chunk stays under its gzip budget. The pre-render
// primes every page (entry-server.tsx), so each route's HTML ships complete; on a cold load
// the client loads the route's page before hydrating (boot.tsx); on client navigation the
// router waits for the chunk before switching routes (shell/router.ts), with Retry on failure.
// Their CSS stays in the one stylesheet (chapters/page-styles.ts).
import { useEffect, useSyncExternalStore, type ReactElement } from 'react';

export interface NativePageModule { Page: () => ReactElement }
export type NativeSlug = 'swift' | 'react-native' | 'kotlin';

/** slug -> its chunk loader. Exported so tests can stand in a failed network fetch. */
export const NATIVE_BY_SLUG: Record<NativeSlug, () => Promise<NativePageModule>> = {
  swift: () => import('./SwiftPage').then((m) => ({ Page: m.SwiftPage })),
  'react-native': () => import('./ReactNativePage').then((m) => ({ Page: m.ReactNativePage })),
  kotlin: () => import('./KotlinPage').then((m) => ({ Page: m.KotlinPage })),
};

export const NATIVE_SLUGS: ReadonlyArray<NativeSlug> = ['swift', 'react-native', 'kotlin'];

const cache = new Map<string, NativePageModule>();
const inflight = new Map<string, Promise<void>>();
const failed = new Set<string>();
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

/** The pre-render, and the tests: every native page ready before the first render. */
export function primeNativePages(pages: Partial<Record<NativeSlug, NativePageModule>>) {
  for (const [slug, mod] of Object.entries(pages)) {
    if (mod) cache.set(slug, mod);
  }
}

/** Loads one native platform page chunk; resolves at once for a loaded or unknown slug. */
export function loadNativePage(slug: string): Promise<void> {
  if (cache.has(slug) || !Object.hasOwn(NATIVE_BY_SLUG, slug)) return Promise.resolve();
  let p = inflight.get(slug);
  if (!p) {
    p = NATIVE_BY_SLUG[slug as NativeSlug]().then((mod) => {
      cache.set(slug, mod);
      failed.delete(slug);
      inflight.delete(slug);
      notify();
    }, (err: unknown) => {
      failed.add(slug);
      inflight.delete(slug);
      notify();
      throw err;
    });
    inflight.set(slug, p);
  }
  return p;
}

/** The native page chunk a path still waits on (/swift with swift not yet loaded), or null. */
export function nativePagePending(path: string): Promise<void> | null {
  const slug = path.slice(1);
  return path.startsWith('/') && Object.hasOwn(NATIVE_BY_SLUG, slug) && !cache.has(slug) ? loadNativePage(slug) : null;
}

const quiet = (slug: string) => { loadNativePage(slug).catch(() => { /* recorded in failed */ }); };

/** What Retry falls back to. Exported so tests can stand in the reload. */
export const nativeRecover = { reload: () => window.location.reload() };

function retryNativePage(slug: string) {
  failed.delete(slug);
  notify();
  loadNativePage(slug).catch(() => { if (navigator.onLine !== false) nativeRecover.reload(); });
}

export function useNativePage(slug: NativeSlug): { page: NativePageModule | undefined; failed: boolean; retry: () => void } {
  const page = useSyncExternalStore(subscribe, () => cache.get(slug), () => cache.get(slug));
  const isFailed = useSyncExternalStore(subscribe, () => failed.has(slug), () => false);
  useEffect(() => { if (!failed.has(slug)) quiet(slug); }, [slug]);
  return { page, failed: isFailed, retry: () => retryNativePage(slug) };
}
