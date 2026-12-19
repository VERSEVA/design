import type { PageModule } from '../src/chapters/pages';

// Node 25 ships a global localStorage that shadows jsdom's; give tests a working one.
// Node-environment test files (no window) skip the DOM shims.
if (typeof window !== 'undefined') {
class MemoryStorage implements Storage {
  private m = new Map<string, string>();
  get length() { return this.m.size; }
  clear() { this.m.clear(); }
  getItem(k: string) { return this.m.has(k) ? this.m.get(k)! : null; }
  key(i: number) { return [...this.m.keys()][i] ?? null; }
  removeItem(k: string) { this.m.delete(k); }
  setItem(k: string, v: string) { this.m.set(k, String(v)); }
}
Object.defineProperty(globalThis, 'localStorage', { value: new MemoryStorage(), configurable: true });
Object.defineProperty(window, 'localStorage', { value: globalThis.localStorage, configurable: true });

if (!window.matchMedia) {
  window.matchMedia = (q: string) => ({
    matches: false, media: q, onchange: null,
    addEventListener: () => {}, removeEventListener: () => {},
    addListener: () => {}, removeListener: () => {}, dispatchEvent: () => false,
  }) as MediaQueryList;
}
if (!window.requestAnimationFrame) window.requestAnimationFrame = (cb) => setTimeout(() => cb(performance.now()), 0) as unknown as number;
window.scrollTo = (() => {}) as typeof window.scrollTo;
Element.prototype.scrollIntoView = function () {};
}

/* The chapter pages are route chunks (src/chapters/pages.ts). The suites render routes in one
   pass, as the pre-render does, so every page is here before a test runs; a test of the
   loading itself starts from a fresh module graph (vi.resetModules), where none is. */
const { primePages } = await import('../src/chapters/pages');
primePages(Object.fromEntries(await Promise.all(
  Object.entries(import.meta.glob<PageModule>('../src/chapters/pages/*.tsx')).map(async ([file, load]) => [file, await load()] as const),
)));
const { primeNativePages, NATIVE_BY_SLUG } = await import('../src/native/pages');
primeNativePages(Object.fromEntries(await Promise.all(
  Object.entries(NATIVE_BY_SLUG).map(async ([slug, load]) => [slug, await load()] as const),
)));
