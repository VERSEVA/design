// The gallery in the studio tile language (1.7.0): /gallery is a bento of example tiles
// (header: name and tags as neutral badges; body: a live thumbnail; footer: Live and Code),
// the thumbnails are inert, aria-hidden and lazy (at most MAX_LIVE frames at once), they
// play only while their tile is hovered or focused and motion is neither paused nor
// reduced, and /gallery/<slug> and /code wrap their frame and source in the same tile.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, act, fireEvent } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import fs from 'node:fs';
import path from 'node:path';
import { App } from '../src/App';
import { navigate } from '../src/shell/router';
import { setMotionPaused } from '../src/theme';
import { GALLERY } from '../src/gallery/examples';
import { META, FILTERS } from '../src/gallery/meta';
import { MAX_LIVE, PHONE } from '../src/gallery/Thumb';
import { SKELETON_BLOCKS } from '../src/gallery/skeletons';
import { Page as Gallery, scriptChunk } from '../src/chapters/pages/gallery';
import { GalleryExamplePage } from '../src/gallery/GalleryExamplePage';
import { GalleryCodePage } from '../src/gallery/GalleryCodePage';
import { loadSource } from '../src/gallery/sources';

const repo = path.resolve(__dirname, '../..');
const strip = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, '');
const GALLERY_CSS = strip(fs.readFileSync(path.join(repo, 'studio/src/gallery/gallery.css'), 'utf8'));

/* IntersectionObserver by hand: a test says which thumbnails are on screen. */
type Obs = { cb: IntersectionObserverCallback; els: Set<Element> };
let observers: Obs[] = [];
const see = (els: Element[], on: boolean) => act(() => {
  for (const o of observers) {
    const hits = els.filter((e) => o.els.has(e));
    if (hits.length) o.cb(hits.map((target) => ({ target, isIntersecting: on }) as unknown as IntersectionObserverEntry), o as unknown as IntersectionObserver);
  }
});
let phone = false;
let reduced = false;
beforeEach(() => {
  observers = [];
  phone = false;
  reduced = false;
  window.history.replaceState(null, '', '/');
  vi.stubGlobal('IntersectionObserver', class {
    o: Obs;
    constructor(cb: IntersectionObserverCallback) { this.o = { cb, els: new Set() }; observers.push(this.o); }
    observe(el: Element) { this.o.els.add(el); }
    unobserve(el: Element) { this.o.els.delete(el); }
    disconnect() { this.o.els.clear(); }
  });
  vi.spyOn(window, 'matchMedia').mockImplementation((q: string) => ({
    matches: (q === PHONE && phone) || (q.includes('prefers-reduced-motion: reduce') && reduced),
    media: q, onchange: null,
    addEventListener: () => {}, removeEventListener: () => {}, addListener: () => {}, removeListener: () => {}, dispatchEvent: () => false,
  }) as MediaQueryList);
});
afterEach(() => { act(() => setMotionPaused(false)); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

const tiles = (c: ParentNode) => [...c.querySelectorAll<HTMLElement>('#mock-sites ~ .sgrid > .gtile')];
const thumbs = (c: ParentNode) => [...c.querySelectorAll<HTMLElement>('.gthumb')];
const liveFrames = (c: ParentNode) => [...c.querySelectorAll<HTMLIFrameElement>('.gthumb iframe')];

describe('the gallery bento', () => {
  it('has one tile per example, in gallery order, in XL, M and S', () => {
    const { container } = render(<Gallery />);
    const t = tiles(container);
    expect(t.map((x) => x.querySelector('.stile-name')!.textContent)).toEqual(GALLERY.map((g) => g.label));
    expect(t.map((x) => x.dataset.size)).toEqual(GALLERY.map((g) => META[g.slug].size));
    expect(new Set(t.map((x) => x.dataset.size))).toEqual(new Set(['xl', 'm', 's']));
    expect(t.every((x) => x.classList.contains('wtile') && x.classList.contains('stile'))).toBe(true);
  });

  it('heads each tile with its name (h3 under Mock sites) and its tags as neutral badges', () => {
    const { container } = render(<Gallery />);
    for (const [i, t] of tiles(container).entries()) {
      const g = GALLERY[i];
      const hd = t.querySelector(':scope > .wtile-body > .wtile-hd')!;
      expect(hd.querySelector('h3.stile-name')!.textContent, g.slug).toBe(g.label);
      const badges = [...hd.querySelectorAll('.badge')];
      expect(badges.map((b) => b.textContent), g.slug).toEqual(META[g.slug].tags);
      for (const b of badges) expect([...b.classList].sort(), g.slug).toEqual(['badge', 'neutral']);
    }
  });

  it('puts the thumbnail in the body and Live then Code in the footer, both studio routes', () => {
    const { container } = render(<Gallery />);
    for (const [i, t] of tiles(container).entries()) {
      const { slug, label } = GALLERY[i];
      expect(t.querySelector(':scope > .wtile-body > .stile-spec > .gthumb'), slug).not.toBeNull();
      const links = [...t.querySelectorAll<HTMLAnchorElement>('.stile-foot a')];
      expect(links.map((a) => [a.textContent, a.getAttribute('href')]), slug).toEqual([['Live', `/gallery/${slug}`], ['Code', `/gallery/${slug}/code`]]);
      /* each link names its example: the visible word plus the tile name */
      for (const a of links) expect(document.getElementById(a.getAttribute('aria-describedby')!)?.textContent, slug).toBe(label);
    }
  });

  it('opens Live and Code in the shell by clicking', async () => {
    const { container } = render(<App />);
    await act(async () => { navigate('/gallery'); });
    await act(async () => { fireEvent.click(container.querySelector('.gtile a[href="/gallery/pulse"]')!); });
    expect(window.location.pathname).toBe('/gallery/pulse');
    await act(async () => { navigate('/gallery'); });
    await act(async () => { fireEvent.click(container.querySelector('.gtile a[href="/gallery/store/code"]')!); });
    expect(window.location.pathname).toBe('/gallery/store/code');
  });

  it('pre-renders every tile with a placeholder and no frame', () => {
    const doc = new DOMParser().parseFromString(renderToStaticMarkup(<Gallery />), 'text/html');
    expect(tiles(doc).length).toBe(GALLERY.length);
    expect(doc.querySelectorAll('iframe').length).toBe(0);
    expect(doc.querySelectorAll('.gthumb .gthumb-ph').length).toBe(GALLERY.length);
  });
});

describe('thumbnails are inert', () => {
  it('are aria-hidden, inert, and hold no focusable element, live or not', () => {
    const { container } = render(<Gallery />);
    see(thumbs(container).slice(0, 2), true);
    expect(liveFrames(container).length).toBe(2);
    for (const t of thumbs(container)) {
      expect(t.getAttribute('aria-hidden')).toBe('true');
      expect(t.hasAttribute('inert')).toBe(true);
    }
    for (const f of liveFrames(container)) {
      expect(f.getAttribute('tabindex')).toBe('-1');
      expect(f.getAttribute('src')).toMatch(/^\/examples\/[a-z0-9-]+\.html$/);
    }
  });

  it('take no pointer events, so a click or a scroll on one is the tile\'s', () => {
    expect(GALLERY_CSS).toMatch(/\.gthumb\s*\{[^}]*pointer-events:\s*none/);
    expect(GALLERY_CSS).toMatch(/\.gthumb iframe\s*\{[^}]*pointer-events:\s*none/);
  });
});

describe('thumbnails load lazily', () => {
  it('loads none until a thumbnail is on screen, then only the ones on screen', () => {
    const { container } = render(<Gallery />);
    expect(liveFrames(container).length).toBe(0);
    see(thumbs(container).slice(0, 3), true);
    expect(liveFrames(container).map((f) => f.getAttribute('src'))).toEqual(GALLERY.slice(0, 3).map((g) => `/examples/${g.slug}.html`));
  });

  it.each([[false, MAX_LIVE.wide], [true, MAX_LIVE.phone]])('keeps at most N frames live (phone %s: N = %i), however many are on screen', (isPhone, n) => {
    phone = isPhone;
    const { container } = render(<Gallery />);
    see(thumbs(container), true);
    expect(liveFrames(container).length).toBe(n);
    expect(n).toBeLessThan(GALLERY.length);
  });

  it('hands a slot from a thumbnail scrolled away to one scrolled to, never over N', () => {
    phone = true;
    const { container } = render(<Gallery />);
    const t = thumbs(container);
    see(t.slice(0, 3), true);
    let most = liveFrames(container).length;
    for (let i = 3; i < t.length; i++) {
      see([t[i - 3]], false);
      see([t[i]], true);
      most = Math.max(most, liveFrames(container).length);
      expect(t[i].querySelector('iframe'), `thumbnail ${i}`).not.toBeNull();
    }
    expect(most).toBeLessThanOrEqual(MAX_LIVE.phone);
  });

  it('frees its slot on unmount', () => {
    const a = render(<Gallery />);
    see(thumbs(a.container), true);
    a.unmount();
    const b = render(<Gallery />);
    see(thumbs(b.container), true);
    expect(liveFrames(b.container).length).toBe(MAX_LIVE.wide);
  });
});

describe('hover or focus plays a thumbnail', () => {
  /* jsdom loads no subresources: give the frame a document, as the example would. */
  async function liveThumb(c: HTMLElement, i = 1) {
    const box = thumbs(c)[i];
    see([box], true);
    const f = box.querySelector('iframe')!;
    const d = f.contentDocument!;
    if (!d.documentElement) d.append(d.createElement('html'));
    if (!d.head) d.documentElement.append(d.createElement('head'));
    if (!d.body) d.documentElement.append(d.createElement('body'));
    /* The example's animation frames, on the test's timers. */
    const w = f.contentWindow as Window & { requestAnimationFrame: (cb: FrameRequestCallback) => number };
    w.requestAnimationFrame = (cb) => setTimeout(() => cb(0), 0) as unknown as number;
    await act(async () => { f.dispatchEvent(new Event('load')); });
    return { tile: box.closest<HTMLElement>('.gtile')!, box, d };
  }
  const playing = (d: Document) => d.documentElement.dataset.motion !== 'paused';

  it('holds a thumbnail still until its tile is hovered, and stills it again on leave', async () => {
    const { container } = render(<Gallery />);
    const { tile, box, d } = await liveThumb(container);
    expect(d.querySelector('style[data-vsv-pause]')).not.toBeNull();
    expect(playing(d)).toBe(false);
    await act(async () => { fireEvent.pointerEnter(tile); });
    expect([playing(d), box.dataset.playing]).toEqual([true, '']);
    await act(async () => { fireEvent.pointerLeave(tile); });
    expect([playing(d), box.dataset.playing]).toEqual([false, undefined]);
  });

  it('plays while focus is inside its tile, and stops when focus leaves', async () => {
    const { container } = render(<Gallery />);
    const { tile, d } = await liveThumb(container);
    await act(async () => { tile.querySelector<HTMLAnchorElement>('a')!.focus(); });
    expect(playing(d)).toBe(true);
    await act(async () => { tile.querySelectorAll<HTMLAnchorElement>('a')[1].focus(); });
    expect(playing(d)).toBe(true);
    await act(async () => { (document.activeElement as HTMLElement).blur(); });
    expect(playing(d)).toBe(false);
  });

  it('never plays while Pause motion is on, and stops a playing one when it is switched on', async () => {
    const { container } = render(<Gallery />);
    const { tile, d } = await liveThumb(container);
    await act(async () => { fireEvent.pointerEnter(tile); });
    expect(playing(d)).toBe(true);
    await act(async () => { setMotionPaused(true); });
    expect(playing(d)).toBe(false);
    await act(async () => { fireEvent.pointerLeave(tile); fireEvent.pointerEnter(tile); });
    expect(playing(d)).toBe(false);
    await act(async () => { setMotionPaused(false); });
    expect(playing(d)).toBe(true);
  });

  it('never plays under reduced motion', async () => {
    reduced = true;
    const { container } = render(<Gallery />);
    const { tile, d } = await liveThumb(container);
    await act(async () => { fireEvent.pointerEnter(tile); tile.querySelector<HTMLAnchorElement>('a')!.focus(); });
    expect(playing(d)).toBe(false);
  });

  it('holds the example\'s own animation-frame loop while still, and runs it while playing', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const { container } = render(<Gallery />);
    const { tile, box } = await liveThumb(container);
    const w = box.querySelector('iframe')!.contentWindow! as Window & typeof globalThis;
    const raf = vi.fn();
    act(() => { vi.runAllTimers(); });
    w.requestAnimationFrame(raf);
    act(() => { vi.runAllTimers(); });
    expect(raf).not.toHaveBeenCalled();
    await act(async () => { fireEvent.pointerEnter(tile); });
    act(() => { vi.runAllTimers(); });
    expect(raf).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });
});

describe('a thumbnail that does not load', () => {
  /* A missing example is answered with 404.html, the studio shell: the frame holds #studio-root. */
  async function load(c: HTMLElement, i: number, html: string) {
    const box = thumbs(c)[i];
    see([box], true);
    const f = box.querySelector('iframe')!;
    const d = f.contentDocument!;
    if (!d.documentElement) d.append(d.createElement('html'));
    if (!d.body) d.documentElement.append(d.createElement('body'));
    d.body.innerHTML = html;
    await act(async () => { f.dispatchEvent(new Event('load')); });
    return box.closest<HTMLElement>('.gtile') ?? c.querySelectorAll<HTMLElement>('.gtile')[i];
  }

  it('shows the error with Retry in the thumbnail\'s own box, not the studio shell nested in the tile', async () => {
    const { container } = render(<Gallery />);
    const tile = await load(container, 1, '<div id="studio-root"><div class="studio"></div></div>');
    const err = tile.querySelector('.stile-spec > .gthumb-err > .wtile-err[role="alert"]')!;
    expect(err).not.toBeNull();
    expect(err.textContent).toContain('Preview did not load');
    expect(tile.querySelector('iframe')).toBeNull();
    /* The box keeps the thumbnail's size and the footer stays, so a failed frame moves nothing (#245). */
    expect(GALLERY_CSS).toMatch(/\.gthumb, \.gthumb-err\s*\{[^}]*aspect-ratio:\s*var\(--g-ar\)/);
    expect([...tile.querySelectorAll('.stile-foot a')].map((a) => a.textContent)).toEqual(['Live', 'Code']);
    await act(async () => { fireEvent.click(err.querySelector('button')!); });
    expect(tile.querySelector('.wtile-err')).toBeNull();
    expect(tile.querySelector('.gthumb')).not.toBeNull();
  });

  it('keeps an example that loads', async () => {
    const { container } = render(<Gallery />);
    const tile = await load(container, 1, '<main class="wrap"></main>');
    expect(tile.querySelector('.wtile-err')).toBeNull();
    expect(tile.querySelector('.gthumb iframe[data-loaded]')).not.toBeNull();
  });
});

describe('a thumbnail while it loads (#245)', () => {
  /* One rule per block, in the page's own px: [data-skel="<slug>"] > :nth-child(n) { --x --y --w --h }. */
  const W = 1280, H = 1536;
  const rule = (slug: string | null, n: number) => {
    const sel = slug ? `\\.gthumb-ph\\[data-skel="${slug}"\\] > :nth-child\\(${n}\\)` : `\\.gthumb-ph > :nth-child\\(${n}\\)`;
    const m = GALLERY_CSS.match(new RegExp(`(?:^|\\n)${sel} \\{ --x: (\\d+); --y: (\\d+); --w: (\\d+); --h: (\\d+); \\}`));
    return m ? m.slice(1).map(Number) : null;
  };
  const shape = (slug: string) => Array.from({ length: SKELETON_BLOCKS[slug] }, (_, i) => rule(i < 2 ? null : slug, i + 1));

  it('pre-renders each example\'s own page as a skeleton in its box', () => {
    const doc = new DOMParser().parseFromString(renderToStaticMarkup(<Gallery />), 'text/html');
    expect(Object.keys(SKELETON_BLOCKS).sort()).toEqual(GALLERY.map((g) => g.slug).sort());
    for (const [i, t] of thumbs(doc).entries()) {
      const { slug } = GALLERY[i];
      const ph = t.querySelector<HTMLElement>('.gthumb-ph')!;
      expect(ph.dataset.skel, slug).toBe(slug);
      expect(ph.querySelectorAll(':scope > .skel').length, slug).toBe(SKELETON_BLOCKS[slug]);
      expect(SKELETON_BLOCKS[slug], slug).toBeGreaterThanOrEqual(4);
      /* every block the tile renders has its rule, inside the page; no rule is left over for a block it does not render */
      for (const [n, b] of shape(slug).entries()) {
        expect(b, `${slug} block ${n + 1}`).not.toBeNull();
        const [x, y, w, h] = b!;
        expect(w > 0 && h > 0 && x + w <= W && y + h <= H, `${slug} block ${n + 1}`).toBe(true);
      }
      expect(rule(slug, SKELETON_BLOCKS[slug] + 1), `${slug}: a rule past its last block`).toBeNull();
    }
    /* the real-layout rule: one shape per example, not one grey block for all */
    expect(new Set(GALLERY.map((g) => JSON.stringify(shape(g.slug)))).size).toBe(GALLERY.length);
  });

  it('lays the skeleton out on the page\'s own 1280px grid, scaled with the box, and stills it with the package skeleton', () => {
    /* the layer is the page's own grid, as wide as the box; a block's px become shares of it */
    expect(W / H).toBe(5 / 6);
    expect(GALLERY_CSS).toMatch(/\.gthumb-ph\s*\{[^}]*width:\s*100%[^}]*aspect-ratio:\s*5 \/ 6/);
    expect(GALLERY_CSS).toMatch(/\.gthumb-ph > \.skel\s*\{[^}]*position:\s*absolute;\s*left:\s*calc\(var\(--x\) \* 100% \/ 1280\);\s*top:\s*calc\(var\(--y\) \* 100% \/ 1536\);\s*width:\s*calc\(var\(--w\) \* 100% \/ 1280\);\s*height:\s*calc\(var\(--h\) \* 100% \/ 1536\)/);
    /* the shimmer is the package's .skel, which reduced motion already stills; the gallery only ever turns it off */
    const own = [...GALLERY_CSS.matchAll(/animation(?:-name)?:\s*([^;}]+)/g)].map((m) => m[1].trim()).filter((v) => /shimmer/.test(v));
    expect(own).toEqual([]);
    const pkg = strip(fs.readFileSync(path.join(repo, 'components.css'), 'utf8'));
    expect(pkg).toMatch(/prefers-reduced-motion:\s*reduce[\s\S]*\.skel::after\{animation:none\}/);
  });

  it('keeps the skeleton under a live frame until the frame has loaded', async () => {
    const { container } = render(<Gallery />);
    const box = thumbs(container)[1];
    const before = box.querySelector('.gthumb-ph')!.outerHTML;
    see([box], true);
    const f = box.querySelector('iframe')!;
    expect(f.hasAttribute('data-loaded')).toBe(false);
    expect(box.querySelector('.gthumb-ph')!.outerHTML).toBe(before);
    expect(box.querySelectorAll('.gthumb-ph > .skel').length).toBeGreaterThanOrEqual(4);
    await act(async () => { f.dispatchEvent(new Event('load')); });
    expect(f.hasAttribute('data-loaded')).toBe(true);
    /* loaded: the page is on top and the skeleton is out of the picture, by rule and not by a re-layout */
    expect(GALLERY_CSS).toMatch(/\.gthumb:has\(iframe\[data-loaded\]\) \.gthumb-ph\s*\{[^}]*visibility:\s*hidden/);
  });
});

describe('a thumbnail off screen (#245)', () => {
  async function liveThumb(c: HTMLElement, i = 0, opts: { load?: boolean } = {}) {
    const box = thumbs(c)[i];
    see([box], true);
    const f = box.querySelector('iframe')!;
    const d = f.contentDocument!;
    if (!d.documentElement) d.append(d.createElement('html'));
    if (!d.head) d.documentElement.append(d.createElement('head'));
    if (!d.body) d.documentElement.append(d.createElement('body'));
    const w = f.contentWindow as Window & { requestAnimationFrame: (cb: FrameRequestCallback) => number };
    w.requestAnimationFrame = (cb) => setTimeout(() => cb(0), 0) as unknown as number;
    if (opts.load !== false) await act(async () => { f.dispatchEvent(new Event('load')); });
    return { tile: box.closest<HTMLElement>('.gtile')!, box, f, w: f.contentWindow! as Window & typeof globalThis };
  }

  it('holds the loop the moment the box leaves the screen, inside the settle window too', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const { container } = render(<Gallery />);
    const { box, w } = await liveThumb(container);
    /* just loaded and on screen: the loop runs, so a first 3D frame lands */
    const first = vi.fn();
    w.requestAnimationFrame(first);
    act(() => { vi.advanceTimersByTime(10); });
    expect(first).toHaveBeenCalledTimes(1);
    see([box], false);
    const raf = vi.fn();
    w.requestAnimationFrame(raf);
    act(() => { vi.advanceTimersByTime(10); });
    expect(raf).not.toHaveBeenCalled();
    /* back on screen: the held frame runs */
    see([box], true);
    act(() => { vi.advanceTimersByTime(10); });
    expect(raf).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });

  it('does not start the loop of a frame that finishes loading off screen', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const { container } = render(<Gallery />);
    const { box, f, w } = await liveThumb(container, 0, { load: false });
    see([box], false);
    expect(box.querySelector('iframe')).toBe(f);
    await act(async () => { f.dispatchEvent(new Event('load')); });
    const raf = vi.fn();
    w.requestAnimationFrame(raf);
    act(() => { vi.advanceTimersByTime(2000); });
    expect(raf).not.toHaveBeenCalled();
    see([box], true);
    act(() => { vi.advanceTimersByTime(10); });
    expect(raf).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });

  it('gates the loop before the frame has loaded, so a first script off screen gets no frame', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const { container } = render(<Gallery />);
    const { box, w } = await liveThumb(container, 0, { load: false });
    see([box], false);
    const raf = vi.fn();
    w.requestAnimationFrame(raf);
    act(() => { vi.advanceTimersByTime(2000); });
    expect(raf).not.toHaveBeenCalled();
    see([box], true);
    act(() => { vi.advanceTimersByTime(10); });
    expect(raf).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });

  it('stops playing when the box scrolls away while its tile keeps focus', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const { container } = render(<Gallery />);
    const { tile, box, f, w } = await liveThumb(container);
    await act(async () => { tile.querySelector<HTMLAnchorElement>('a')!.focus(); });
    expect(box.dataset.playing).toBe('');
    see([box], false);
    expect(tile.contains(document.activeElement)).toBe(true);
    expect(box.dataset.playing).toBeUndefined();
    expect(f.contentDocument!.documentElement.dataset.motion).toBe('paused');
    const raf = vi.fn();
    w.requestAnimationFrame(raf);
    act(() => { vi.advanceTimersByTime(2000); });
    expect(raf).not.toHaveBeenCalled();
    vi.useRealTimers();
  });
});

describe('the inspiration shots (#245)', () => {
  const LIMIT = 250_000;
  const site = (url: string) => path.join(repo, 'site', url);

  it('are WebP at the size they are shown, with a 2x source, their size set, and lazy', () => {
    const { container } = render(<Gallery />);
    const imgs = [...container.querySelectorAll<HTMLImageElement>('img.grender')];
    expect(imgs.length).toBe(4);
    for (const img of imgs) {
      const src = img.getAttribute('src')!;
      expect(src).toMatch(/^\/examples\/renders\/[a-z-]+-1176\.webp$/);
      const set = img.getAttribute('srcset')!.split(', ').map((c) => c.split(' '));
      expect(set.map(([, w]) => w)).toEqual(['784w', '1176w', '1764w', '2352w']);
      expect(set.every(([u]) => /^\/examples\/renders\/[a-z-]+-\d+\.webp$/.test(u))).toBe(true);
      expect(img.getAttribute('sizes')).toBeTruthy();
      /* the intrinsic size of the 1x file, so the box is known before a byte of it arrives */
      expect([img.getAttribute('width'), img.getAttribute('height')]).toEqual(['1176', '672']);
      expect([img.getAttribute('loading'), img.getAttribute('decoding')]).toEqual(['lazy', 'async']);
      expect(img.getAttribute('alt')).toMatch(/^Concept render: /);
      for (const u of [src, ...set.map(([x]) => x)]) {
        expect(fs.existsSync(site(u)), u).toBe(true);
        expect(fs.statSync(site(u)).size, u).toBeLessThanOrEqual(LIMIT);
      }
    }
  });

  it('hold a preview in the reserved box, and fade the shot in when it has loaded', async () => {
    const { container } = render(<Gallery />);
    const img = container.querySelector<HTMLImageElement>('img.grender')!;
    const box = img.parentElement!;
    expect(box.classList.contains('grender-box')).toBe(true);
    const css = strip(fs.readFileSync(path.join(repo, 'studio/src/chapters/pages/gallery.css'), 'utf8'));
    expect(css).toMatch(/\.grender-box\s*\{[^}]*aspect-ratio:\s*16 \/ 10/);
    /* each shot's preview is in the stylesheet, by name: a tiny WebP, there before any request is made */
    const shots = [...container.querySelectorAll<HTMLElement>('.grender-box')].map((b) => b.dataset.shot!);
    expect(shots.length).toBe(4);
    for (const shot of shots) {
      const m = css.match(new RegExp(`\\.grender-box\\[data-shot="${shot}"\\] \\{ background-image: url\\("data:image/webp;base64,([A-Za-z0-9+/=]+)"\\); \\}`));
      expect(m, shot).not.toBeNull();
      expect(m![1].length, shot).toBeLessThan(400);
    }
    expect(img.hasAttribute('data-pending')).toBe(true);
    await act(async () => { fireEvent.load(img); });
    expect(img.hasAttribute('data-pending')).toBe(false);
  });

  it('pre-renders the shot visible: only a mounted page may hold it back', () => {
    const doc = new DOMParser().parseFromString(renderToStaticMarkup(<Gallery />), 'text/html');
    expect(doc.querySelectorAll('img.grender').length).toBe(4);
    expect(doc.querySelectorAll('img.grender[data-pending]').length).toBe(0);
  });

  it('no image an example page shows is over 250 KB', () => {
    const dir = path.join(repo, 'site/examples');
    const shown = fs.readdirSync(dir).filter((f) => f.endsWith('.html')).flatMap((f) => [...fs.readFileSync(path.join(dir, f), 'utf8').matchAll(/<img[^>]*\ssrc="([^"]+)"/g)].map((m) => m[1]));
    expect(shown.length).toBeGreaterThanOrEqual(5);
    for (const src of shown) expect(fs.statSync(path.join(dir, src)).size, src).toBeLessThanOrEqual(LIMIT);
  });
});

describe('the Skeleton to loaded demo (#245)', () => {
  it('holds its row at the loaded row\'s height, so the swap moves nothing below it', async () => {
    await scriptChunk.get();
    /* jsdom lays nothing out: give the loaded row a height, as the browser would. */
    const height = vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (this: HTMLElement) { return this.parentElement?.id === 'skelrow' ? 67 : 0; });
    const { container } = render(<Gallery />);
    const row = container.querySelector<HTMLElement>('#skelrow > .lrow')!;
    expect(row.querySelectorAll('.skel').length).toBe(2);
    expect(row.style.minHeight).toBe('67px');
    height.mockRestore();
  });
});

describe('the tag filter', () => {
  it('shows only the tiles with the chip\'s tag, as neutral selection with a count on every chip', () => {
    const { container } = render(<Gallery />);
    const chips = [...container.querySelectorAll<HTMLButtonElement>('#gfilter .fchip')];
    expect(chips.map((c) => c.dataset.f)).toEqual(['all', ...FILTERS.map(([f]) => f)]);
    for (const c of chips) {
      const f = c.dataset.f!;
      const n = f === 'all' ? GALLERY.length : GALLERY.filter((g) => META[g.slug].filters.includes(f)).length;
      expect(c.querySelector('.cnt')!.textContent, f).toBe(String(n));
    }
    /* A filtered-out tile is not rendered: no class to lose to the package's .wtile display. */
    const shown = () => tiles(container).map((t) => t.querySelector('.stile-name')!.textContent);
    expect(shown().length).toBe(GALLERY.length);
    fireEvent.click(container.querySelector('#gfilter [data-f="light"]')!);
    expect(shown()).toEqual(['Redline Supply · storefront', 'Ledgerline · landing', 'Northwind Cloud · pricing', 'Fieldwork · system states']);
    expect(chips.filter((c) => c.getAttribute('aria-pressed') === 'true').map((c) => c.dataset.f)).toEqual(['light']);
    fireEvent.click(container.querySelector('#gfilter [data-f="3d"]')!);
    expect(shown()).toEqual(['Signal Foundry · 3D hero']);
    fireEvent.click(container.querySelector('#gfilter [data-f="all"]')!);
    expect(shown().length).toBe(GALLERY.length);
  });

  it('announces the result politely, and nothing before a chip is pressed', () => {
    const { container } = render(<Gallery />);
    const status = container.querySelector('#gfilter-status')!;
    expect([status.getAttribute('aria-live'), status.classList.contains('sr-only'), status.textContent]).toEqual(['polite', true, '']);
    fireEvent.click(container.querySelector('#gfilter [data-f="light"]')!);
    expect(status.textContent).toBe('4 examples');
    fireEvent.click(container.querySelector('#gfilter [data-f="3d"]')!);
    expect(status.textContent).toBe('1 example');
    fireEvent.click(container.querySelector('#gfilter [data-f="all"]')!);
    expect(status.textContent).toBe(`${GALLERY.length} examples`);
  });

  it('frees the slot of a thumbnail the filter hides', () => {
    phone = true;
    const { container } = render(<Gallery />);
    see(thumbs(container), true);
    fireEvent.click(container.querySelector('#gfilter [data-f="light"]')!);
    const live = liveFrames(container).map((f) => f.getAttribute('src'));
    expect(live.sort()).toEqual(['/examples/landing.html', '/examples/pricing.html', '/examples/store.html']);
  });
});

describe('the example and code routes in the tile language', () => {
  it('/gallery/<slug>: the frame in a tile, with the file and tags in the header and Code in the footer', () => {
    const { container } = render(<GalleryExamplePage slug="pulse" />);
    const t = container.querySelector<HTMLElement>('.gex section.stile.gex-tile')!;
    expect(t.querySelector('.wtile-hd .stile-name')!.textContent).toBe('examples/pulse.html');
    expect([...t.querySelectorAll('.wtile-hd .badge.neutral')].map((b) => b.textContent)).toEqual(META.pulse.tags);
    expect(t.querySelector('.stile-spec .gex-stage iframe.gex-frame')!.getAttribute('src')).toBe('/examples/pulse.html');
    expect([...t.querySelectorAll('.stile-foot a')].map((a) => [a.textContent, a.getAttribute('href')])).toEqual([['Code', '/gallery/pulse/code']]);
    expect(container.querySelectorAll('h1').length).toBe(1);
  });

  it('/gallery/<slug>/code: the source in a tile, with Open live and Copy in the footer', async () => {
    await loadSource('landing');
    const { container } = render(<GalleryCodePage slug="landing" />);
    const t = container.querySelector<HTMLElement>('[data-chapter="code"] section.stile.gsrc-tile')!;
    expect(t.querySelector('.wtile-hd .stile-name')!.textContent).toBe('site/examples/landing.html');
    expect(t.querySelector('.stile-spec pre code#srccode')!.textContent!.startsWith('<!DOCTYPE html>')).toBe(true);
    expect([...t.querySelectorAll('.stile-foot a, .stile-foot button')].map((a) => a.id)).toEqual(['openlive', 'copysrc']);
    expect(container.querySelectorAll('h1').length).toBe(1);
  });
});
