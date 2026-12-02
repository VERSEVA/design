// Chapter pages are route chunks (src/chapters/pages.ts). A navigation to one waits for its
// chunk with the page on screen untouched, then the URL and the page switch together; back
// and forward hold the page the same way; a chunk that fails shows the route's error and
// Retry, never a blank studio; a cold load whose chunk fails leaves the pre-rendered page as
// it is; and the pages' CSS stays in the one stylesheet.
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, act, fireEvent } from '@testing-library/react';
import fs from 'node:fs';
import path from 'node:path';
import type { PageModule } from '../src/chapters/pages';

/* A fresh module graph, as in a browser that has loaded no page chunk yet (test/setup.ts
   primes every page for the other suites). */
async function studio() {
  vi.resetModules();
  /* The graph's own window and document listeners (the router's popstate, scroll and
     lifecycle ones) go when the test ends, or every earlier graph would answer too. */
  const targets: EventTarget[] = [window, document];
  const real = targets.map((t) => t.addEventListener);
  targets.forEach((t, i) => {
    t.addEventListener = ((type: string, fn: EventListenerOrEventListenerObject, opts?: boolean | AddEventListenerOptions) => {
      graphListeners.push({ type, fn, off: () => t.removeEventListener(type, fn, opts) });
      real[i]!.call(t, type, fn, opts);
    }) as typeof t.addEventListener;
  });
  try {
    const pages = await import('../src/chapters/pages');
    const router = await import('../src/shell/router');
    const { App } = await import('../src/App');
    const boot = await import('../src/boot');
    return { pages, router, App, boot };
  } finally {
    targets.forEach((t, i) => { t.addEventListener = real[i]!; });
  }
}
const graphListeners: Array<{ type: string; fn: EventListenerOrEventListenerObject; off: () => void }> = [];
/* An event for this test's graph alone: test/setup.ts has its own graph (every page primed,
   its router listening on the same window), which must not answer for the one under test. */
function emit(type: string) {
  const e = new Event(type);
  for (const l of graphListeners.filter((x) => x.type === type)) (typeof l.fn === 'function' ? l.fn : l.fn.handleEvent.bind(l.fn))(e);
}

/* Stands in for the network: the chunk lands when release() is called, or never arrives. */
function hold(by: Record<string, () => Promise<PageModule>>, slug: string) {
  const real = by[slug]!;
  let release!: () => Promise<void>;
  const load = vi.fn(() => new Promise<PageModule>((res, rej) => { release = () => real().then(res, rej); }));
  by[slug] = load;
  return { load, release: () => release() };
}
const lost = () => Promise.reject(new Error('Failed to fetch dynamically imported module'));
const tick = () => act(async () => { await new Promise((r) => setTimeout(r, 0)); });
const wait = (fn: () => unknown) => vi.waitFor(() => { if (!fn()) throw new Error('not yet'); }, { timeout: 5000 });
const chapter = (el: Element, slug: string) => el.querySelector(`main [data-chapter="${slug}"]`);
const h1 = (el: Element) => el.querySelector('main h1')?.textContent;

afterEach(() => { graphListeners.splice(0).forEach((l) => l.off()); document.body.innerHTML = ''; localStorage.clear(); vi.restoreAllMocks(); });

describe('a navigation to a chapter whose page chunk is not here yet', () => {
  it('keeps the page and the URL until the chunk lands, then switches both', async () => {
    const { pages, router, App } = await studio();
    const motion = hold(pages.BY_SLUG, 'motion');
    window.history.replaceState(null, '', '/foundations');
    const { container } = render(<App />);
    const before = h1(container);
    expect(before).toBeTruthy();
    const scrolled = vi.spyOn(window, 'scrollTo');

    act(() => router.navigate('/motion'));
    await tick();
    expect(motion.load).toHaveBeenCalledTimes(1);
    expect(window.location.pathname).toBe('/foundations');
    expect(h1(container)).toBe(before);
    expect(chapter(container, 'motion')).toBeNull();
    expect(scrolled).not.toHaveBeenCalled();

    await act(async () => { await motion.release(); });
    await wait(() => chapter(container, 'motion'));
    expect(window.location.pathname).toBe('/motion');
    expect(scrolled).toHaveBeenCalledWith(0, 0);
    expect(document.title).toMatch(/Motion/);
  });

  it('gives way to a later navigation', async () => {
    const { pages, router, App } = await studio();
    const motion = hold(pages.BY_SLUG, 'motion');
    window.history.replaceState(null, '', '/foundations');
    const { container } = render(<App />);

    act(() => router.navigate('/motion'));
    act(() => router.navigate('/widgets'));
    expect(window.location.pathname).toBe('/widgets');
    await act(async () => { await motion.release(); });
    await tick();
    expect(window.location.pathname).toBe('/widgets');
    expect(chapter(container, 'motion')).toBeNull();
  });

  it('choosing the page already on screen drops the navigation that was waiting', async () => {
    const { pages, router, App } = await studio();
    const motion = hold(pages.BY_SLUG, 'motion');
    window.history.replaceState(null, '', '/foundations');
    const { container } = render(<App />);
    const before = h1(container);

    act(() => router.navigate('/motion'));
    act(() => router.navigate('/foundations'));
    await act(async () => { await motion.release(); });
    await tick();
    expect(window.location.pathname).toBe('/foundations');
    expect(h1(container)).toBe(before);
  });

  it('a loaded chapter switches at once, in the same pass', async () => {
    const { pages, router, App } = await studio();
    await pages.loadPage('decks');
    window.history.replaceState(null, '', '/foundations');
    const { container } = render(<App />);
    act(() => router.navigate('/decks'));
    expect(window.location.pathname).toBe('/decks');
    expect(chapter(container, 'decks')).not.toBeNull();
  });

  it('back or forward holds the page on screen until the chunk lands', async () => {
    const { pages, App } = await studio();
    const motion = hold(pages.BY_SLUG, 'motion');
    window.history.replaceState(null, '', '/foundations');
    const { container } = render(<App />);
    const before = h1(container);

    /* the browser moves the URL itself, then fires popstate */
    act(() => { window.history.pushState(null, '', '/motion'); window.dispatchEvent(new PopStateEvent('popstate')); });
    await tick();
    expect(window.location.pathname).toBe('/motion');
    expect(h1(container)).toBe(before);
    expect(container.querySelector('main')!.childElementCount).toBeGreaterThan(0);

    await act(async () => { await motion.release(); });
    await wait(() => chapter(container, 'motion'));
  });
});

describe('back or forward to a chapter still loading, then a click on that chapter', () => {
  it('ends on the chapter: the click does not strand the page that was held', async () => {
    const { pages, router, App } = await studio();
    const motion = hold(pages.BY_SLUG, 'motion');
    window.history.replaceState(null, '', '/foundations');
    const { container } = render(<App />);

    act(() => { window.history.pushState(null, '', '/motion'); window.dispatchEvent(new PopStateEvent('popstate')); });
    await tick();
    act(() => router.navigate('/motion'));
    await act(async () => { await motion.release(); });
    await wait(() => chapter(container, 'motion'));
    expect(window.location.pathname).toBe('/motion');
  });
});

describe('two back or forward steps in a row, to two chapters still loading', () => {
  it('the first chunk to land does not release the hold: the page stays until the last route is here', async () => {
    const { pages, App } = await studio();
    const motion = hold(pages.BY_SLUG, 'motion');
    const decks = hold(pages.BY_SLUG, 'decks');
    window.history.replaceState(null, '', '/foundations');
    const { container } = render(<App />);
    const before = h1(container);
    const pop = (to: string) => act(() => { window.history.pushState(null, '', to); window.dispatchEvent(new PopStateEvent('popstate')); });

    pop('/motion');
    await tick();
    pop('/decks');
    await tick();
    await act(async () => { await motion.release(); });
    await tick();
    expect(h1(container)).toBe(before);
    expect(chapter(container, 'motion')).toBeNull();
    expect(container.querySelector('main')!.childElementCount).toBeGreaterThan(0);

    await act(async () => { await decks.release(); });
    await wait(() => chapter(container, 'decks'));
    expect(window.location.pathname).toBe('/decks');
  });
});

/* jsdom has no history.scrollRestoration and never scrolls; the real thing runs in Chrome
   (test/served/page-chunks.test.mjs). Here: what the router records, and when it scrolls. */
describe('scroll on back and forward', () => {
  const withRestore = (mode: string) => Object.defineProperty(window.history, 'scrollRestoration', { value: mode, writable: true, configurable: true });
  afterEach(() => { delete (window.history as unknown as Record<string, unknown>).scrollRestoration; Object.defineProperty(window, 'scrollY', { value: 0, configurable: true }); });

  it('a link navigation records the offset it leaves in that entry, and sets manual restoration, before it pushes', async () => {
    const { router, App } = await studio();
    withRestore('auto');
    window.history.replaceState(null, '', '/foundations');
    render(<App />);
    Object.defineProperty(window, 'scrollY', { value: 640, configurable: true });
    const calls: string[] = [];
    const replace = vi.spyOn(window.history, 'replaceState').mockImplementation((state) => { calls.push(`replace ${JSON.stringify(state)} ${window.history.scrollRestoration}`); });
    const push = vi.spyOn(window.history, 'pushState').mockImplementation(() => { calls.push(`push ${window.history.scrollRestoration}`); });
    act(() => router.navigate('/widgets'));
    expect(calls).toEqual(['replace {"y":640} auto', 'push manual']);
    replace.mockRestore(); push.mockRestore();
  });

  it('back to a chapter still loading: no scroll while the page is held, then the entry\'s own offset once the chapter is on screen', async () => {
    const { pages, App } = await studio();
    const motion = hold(pages.BY_SLUG, 'motion');
    withRestore('manual');
    window.history.replaceState(null, '', '/foundations');
    const { container } = render(<App />);
    const scrolled = vi.spyOn(window, 'scrollTo');
    const replaced = vi.spyOn(window.history, 'replaceState');

    /* the entry the browser lands on carries the offset it was left at */
    act(() => { window.history.pushState({ y: 4000 }, '', '/motion'); emit('popstate'); });
    /* a scroll on the held page must not be written into the chapter's entry */
    Object.defineProperty(window, 'scrollY', { value: 88, configurable: true });
    act(() => { emit('scroll'); });
    await act(async () => { await new Promise((r) => setTimeout(r, 200)); });
    expect(scrolled).not.toHaveBeenCalled();
    expect(replaced).not.toHaveBeenCalled();
    expect(window.history.state).toEqual({ y: 4000 });

    let onScreen = false;
    scrolled.mockImplementation(() => { onScreen = !!chapter(container, 'motion'); });
    await act(async () => { await motion.release(); });
    await wait(() => chapter(container, 'motion'));
    expect(scrolled).toHaveBeenCalledTimes(1);
    expect(scrolled).toHaveBeenCalledWith(0, 4000);
    expect(onScreen, 'the scroll ran after the chapter was on screen').toBe(true);
  });

  it('an entry from before this build (auto) is left to the browser, and is manual from then on', async () => {
    const { App } = await studio();
    withRestore('auto');
    window.history.replaceState(null, '', '/foundations');
    render(<App />);
    const scrolled = vi.spyOn(window, 'scrollTo');
    act(() => { window.history.pushState({ y: 700 }, '', '/widgets'); emit('popstate'); });
    await tick();
    expect(scrolled).not.toHaveBeenCalled();
    expect(window.history.scrollRestoration).toBe('manual');
  });

  it('hidden: the entry records its offset and goes back to the browser (auto); shown again: manual', async () => {
    const { App } = await studio();
    withRestore('manual');
    window.history.replaceState(null, '', '/foundations');
    render(<App />);
    Object.defineProperty(window, 'scrollY', { value: 1200, configurable: true });
    emit('pagehide');
    expect(window.history.state).toEqual({ y: 1200 });
    expect(window.history.scrollRestoration).toBe('auto');
    emit('pageshow');
    await wait(() => window.history.scrollRestoration === 'manual');
  });
});

describe('a chapter page chunk that fails to load', () => {
  it('on navigation: the studio stays, the route shows its error and Retry, and Retry loads the page', async () => {
    const { pages, router, App } = await studio();
    const real = pages.BY_SLUG.motion!;
    const load = vi.fn(lost);
    pages.BY_SLUG.motion = load;
    window.history.replaceState(null, '', '/foundations');
    const { container } = render(<App />);

    act(() => router.navigate('/motion'));
    await wait(() => container.querySelector('main .chunkerr'));
    expect(window.location.pathname).toBe('/motion');
    expect(container.querySelector('.studio-head')).not.toBeNull();
    expect(container.querySelector('.snav-page [aria-current="page"]')?.getAttribute('href')).toBe('/motion');
    expect(container.querySelector('main')!.textContent).toBe('Page did not loadRetry');
    const retry = container.querySelector<HTMLButtonElement>('main .chunkerr button')!;
    expect(document.activeElement).toBe(retry);
    expect(load).toHaveBeenCalledTimes(1);

    pages.BY_SLUG.motion = real;
    await act(async () => { fireEvent.click(retry); });
    await wait(() => chapter(container, 'motion'));
    expect(container.querySelector('main .chunkerr')).toBeNull();
  });

  it('Retry that fails again reloads the route (a chunk a new deploy replaced never comes back), but not while offline', async () => {
    const { pages, router, App } = await studio();
    const load = vi.fn(lost);
    pages.BY_SLUG.motion = load;
    const reload = vi.fn();
    pages.recover.reload = reload;
    window.history.replaceState(null, '', '/foundations');
    const { container } = render(<App />);
    act(() => router.navigate('/motion'));
    await wait(() => container.querySelector('main .chunkerr'));

    const online = vi.spyOn(window.navigator, 'onLine', 'get').mockReturnValue(false);
    await act(async () => { fireEvent.click(container.querySelector<HTMLButtonElement>('main .chunkerr button')!); });
    await wait(() => load.mock.calls.length === 2 && container.querySelector('main .chunkerr'));
    expect(reload).not.toHaveBeenCalled();

    online.mockReturnValue(true);
    await act(async () => { fireEvent.click(container.querySelector<HTMLButtonElement>('main .chunkerr button')!); });
    await wait(() => reload.mock.calls.length === 1);
    expect(load).toHaveBeenCalledTimes(3);
  });

  it('on a cold load: the pre-rendered page stays exactly as rendered', async () => {
    const { pages, boot } = await studio();
    pages.BY_SLUG.motion = vi.fn(lost);
    window.history.replaceState(null, '', '/motion');
    document.body.innerHTML = '<div id="studio-root" data-path="/motion"><main><h1>Motion</h1></main></div>';
    const el = document.getElementById('studio-root')!;
    const html = el.innerHTML;
    const node = el.firstElementChild;
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {});

    let unmount: (() => void) | null = () => {};
    await act(async () => { unmount = await boot.start(el); });
    expect(unmount).toBeNull();
    expect(el.innerHTML).toBe(html);
    expect(el.firstElementChild).toBe(node);
    expect(errors).not.toHaveBeenCalled();
    expect(pages.BY_SLUG.motion).toHaveBeenCalledTimes(1);
  });

  it('in an empty root (vite dev): the studio renders, with the error and Retry', async () => {
    const { pages, boot } = await studio();
    pages.BY_SLUG.motion = vi.fn(lost);
    window.history.replaceState(null, '', '/motion');
    document.body.innerHTML = '<div id="studio-root"></div>';
    const el = document.getElementById('studio-root')!;
    let unmount: (() => void) | null = null;
    await act(async () => { unmount = await boot.start(el); });
    await wait(() => el.querySelector('main .chunkerr'));
    expect(el.querySelector('.studio-head')).not.toBeNull();
    act(() => unmount!());
  });
});

describe('a cold load of a chapter route', () => {
  it('loads the page chunk before it renders, so the first render is the page', async () => {
    const { pages, boot } = await studio();
    const motion = hold(pages.BY_SLUG, 'motion');
    window.history.replaceState(null, '', '/motion');
    document.body.innerHTML = '<div id="studio-root"></div>';
    const el = document.getElementById('studio-root')!;
    let unmount: (() => void) | null = null;
    let done = false;
    const started = boot.start(el).then((u) => { unmount = u; done = true; });
    await tick();
    expect(done).toBe(false);
    expect(el.childElementCount).toBe(0);
    await act(async () => { await motion.release(); await started; });
    expect(chapter(el, 'motion')).not.toBeNull();
    act(() => unmount!());
  });

  it('a route with no page chunk boots at once', async () => {
    const { boot } = await studio();
    window.history.replaceState(null, '', '/foundations');
    document.body.innerHTML = '<div id="studio-root"></div>';
    const el = document.getElementById('studio-root')!;
    let unmount: (() => void) | null = null;
    await act(async () => { unmount = await boot.start(el); });
    expect(el.querySelector('main h1')).not.toBeNull();
    act(() => unmount!());
  });
});

describe('the chapter pages and the one stylesheet', () => {
  const dir = path.resolve(__dirname, '../src/chapters');
  const styles = fs.readFileSync(path.join(dir, 'page-styles.ts'), 'utf8');

  it('every pages/<slug>.css is imported by page-styles.ts, so none splits off with its page chunk', () => {
    const css = fs.readdirSync(path.join(dir, 'pages')).filter((f) => f.endsWith('.css')).sort();
    expect(css.length).toBeGreaterThan(0);
    for (const f of css) expect(styles, f).toContain(`import './pages/${f}';`);
  });

  it('every chapter page has a loader, and only the pre-render and the tests import pages eagerly', async () => {
    const { pages } = await studio();
    const files = fs.readdirSync(path.join(dir, 'pages')).filter((f) => f.endsWith('.tsx')).map((f) => f.replace(/\.tsx$/, '')).sort();
    expect([...pages.PAGE_SLUGS]).toEqual(files);
    const src = path.resolve(__dirname, '../src');
    const walk = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : /\.tsx?$/.test(e.name) ? [path.join(d, e.name)] : []));
    const eager = walk(src).filter((f) => /chapters\/pages\/(\*|[\w-]+)(\.tsx)?['"]/.test(fs.readFileSync(f, 'utf8').replace(/import\.meta\.glob<[^>]*>\('\.\/pages\/\*\.tsx'\)/g, '')));
    expect(eager.map((f) => path.relative(src, f))).toEqual(['entry-server.tsx']);
  });
});
