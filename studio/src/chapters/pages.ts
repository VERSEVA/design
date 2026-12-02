// The ported chapter pages (chapters/pages/<slug>.tsx), each its own chunk, so the entry
// chunk every visitor downloads carries none of them. The pre-render primes every page
// (entry-server.tsx), so each route's HTML holds its full page; on a cold load the client
// loads the route's page before it hydrates (boot.tsx); on a client visit the router shows
// the route once its page is here (shell/router.ts), with a Retry if the chunk fails.
// Their CSS stays in the one stylesheet (page-styles.ts).
import { useEffect, useSyncExternalStore, type ReactElement } from 'react';

/** A chapter module: Page, and FROZEN while the chapter is still a port (NativeChapter.tsx). */
export interface PageModule { Page: () => ReactElement; FROZEN?: string }

const LOADERS = import.meta.glob<PageModule>('./pages/*.tsx');
const slugOf = (file: string) => file.replace(/^.*\/|\.tsx$/g, '');
/** slug -> its chunk loader. Exported so tests can stand in a failed network fetch. */
export const BY_SLUG: Record<string, () => Promise<PageModule>> = Object.fromEntries(Object.entries(LOADERS).map(([f, load]) => [slugOf(f), load]));

/** Every chapter slug with a page, in name order. */
export const PAGE_SLUGS: ReadonlyArray<string> = Object.keys(BY_SLUG).sort();

const cache = new Map<string, PageModule>();
const inflight = new Map<string, Promise<void>>();
const failed = new Set<string>();
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

/** The pre-render, and the tests: every page, keyed by its file path, ready before the first render. */
export function primePages(files: Record<string, PageModule>) {
  for (const [f, mod] of Object.entries(files)) cache.set(slugOf(f), mod);
}

/** Loads one chapter's page chunk; resolves at once for a loaded or unknown slug. A failed
    load rejects, is marked failed, and is forgotten, so the next call fetches again. */
export function loadPage(slug: string): Promise<void> {
  if (cache.has(slug) || !Object.hasOwn(BY_SLUG, slug)) return Promise.resolve();
  let p = inflight.get(slug);
  if (!p) {
    p = BY_SLUG[slug]!().then((mod) => {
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

/** The page chunk a path still waits on (/motion with motion not yet loaded), or null when
    there is nothing to wait for: not a chapter route, or its page is already here. */
export function pagePending(path: string): Promise<void> | null {
  const slug = path.slice(1);
  return path.startsWith('/') && Object.hasOwn(BY_SLUG, slug) && !cache.has(slug) ? loadPage(slug) : null;
}

const quiet = (slug: string) => { loadPage(slug).catch(() => { /* recorded in failed */ }); };

/** What Retry falls back to. Exported so tests can stand in the reload. */
export const recover = { reload: () => window.location.reload() };

/* A chunk that fails a second time, on Retry, is most likely gone for good: a new deploy
   replaced it, and this tab still names the old file. Loading the route afresh gets the
   current build. Offline that would trade the studio for the browser's error page, so the
   error and Retry stay. */
function retryPage(slug: string) {
  failed.delete(slug);
  notify();
  loadPage(slug).catch(() => { if (navigator.onLine !== false) recover.reload(); });
}

/** The page for a slug: undefined until its chunk has loaded (the router and boot load it
    before the route shows; a route shown without it starts the load on mount); failed when
    the chunk did not load, with retry to fetch it again. */
export function usePage(slug: string): { page: PageModule | undefined; failed: boolean; retry: () => void } {
  const page = useSyncExternalStore(subscribe, () => cache.get(slug), () => cache.get(slug));
  const isFailed = useSyncExternalStore(subscribe, () => failed.has(slug), () => false);
  useEffect(() => { if (!failed.has(slug)) quiet(slug); }, [slug]);
  return { page, failed: isFailed, retry: () => retryPage(slug) };
}
