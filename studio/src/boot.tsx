// Client start: hydrate a pre-rendered root, or render into an empty one (vite dev).
import { StrictMode } from 'react';
import { createRoot, hydrateRoot, type HydrationOptions } from 'react-dom/client';
import { App } from './App';
import { initTheme } from './theme';
import { codeSlugOf, primeSource } from './gallery/sources';
import { pagePending } from './chapters/pages';
import { nativePagePending } from './native/pages';
import { locationPath } from './shell/router';

const routePending = (path: string) => pagePending(path) ?? nativePagePending(path);

/* Before hydrating: a pre-rendered code page seeds its source from the text it already
   shows, so hydration renders the same text (no mismatch, no chunk round trip, nothing a
   failed chunk can erase). */
export function ready(el: HTMLElement): void {
  const slug = codeSlugOf(el.dataset.path ?? window.location.pathname);
  const code = slug ? el.querySelector('#srccode') : null;
  if (slug && code?.textContent) primeSource(slug, code.textContent);
}

export function boot(el: HTMLElement, opts: Pick<HydrationOptions, 'onRecoverableError'> = {}): () => void {
  initTheme();
  const app = <StrictMode><App /></StrictMode>;
  if (el.hasChildNodes()) {
    ready(el);
    const root = hydrateRoot(el, app, opts);
    return () => root.unmount();
  }
  const root = createRoot(el, opts);
  root.render(app);
  return () => root.unmount();
}

/* main.tsx's start. A chapter page is its own chunk (chapters/pages.ts): the route's page
   loads first, so hydration renders the page the HTML already holds; any other route boots
   at once. If the chunk fails, a pre-rendered page stays exactly as rendered (hydrating it
   without its page would replace it), and an empty root boots anyway and shows the route's
   error and Retry. Resolves with the unmount, or null when it left the page as rendered. */
export function start(el: HTMLElement, opts: Pick<HydrationOptions, 'onRecoverableError'> = {}): Promise<(() => void) | null> {
  const waits = [...new Set([el.dataset.path ?? locationPath(), locationPath()])].flatMap((p) => routePending(p) ?? []);
  if (!waits.length) return Promise.resolve(boot(el, opts));
  return Promise.all(waits).then(() => boot(el, opts), () => (el.hasChildNodes() ? null : boot(el, opts)));
}
