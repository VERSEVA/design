// The org tile carries a company's own icon (issue 246): the Console shell specimen shows the
// VERSEVA emblem in its tile, and the Org switcher tile shows the three forms of the tile side
// by side, initials, logo and wordmark. The emblem is the one the studio header ships
// (shell/emblem.ts), reused with ids made unique per instance, never redrawn.
// Fix round 1: the tile sizes that keep the bento whole. test/served/components-rows.test.mjs
// measures the built rows in Chrome; this holds the sizes the page writes.
import { describe, it, expect } from 'vitest';
import { render, fireEvent, waitFor } from '@testing-library/react';
import { Page as Components } from '../src/chapters/pages/components';
import { EMBLEM } from '../src/shell/emblem';

const pathsOf = (root: Element) => [...root.querySelectorAll('svg.vmark path')].map((p) => p.getAttribute('d'));
const EMBLEM_PATHS = (() => { const d = document.createElement('div'); d.innerHTML = EMBLEM; return pathsOf(d); })();
const page = () => render(<Components />).container;

describe('Console shell org tile', () => {
  it('shows the VERSEVA emblem in the current org tile, named VERSEVA', () => {
    const sw = page().querySelector('#shell .switcher')!;
    const tile = sw.querySelector('.otile')!;
    expect(tile.classList.contains('init')).toBe(false);
    expect(tile.querySelector('svg.vmark')).not.toBeNull();
    expect(sw.querySelector('.oname')!.textContent).toBe('VERSEVA Owner');
    expect(sw.getAttribute('data-tip')).toBe('VERSEVA');
  });

  it('draws the shipped emblem, path for path, in the tile and nowhere else in the shell', () => {
    const c = page();
    expect(pathsOf(c.querySelector('#shell .switcher .otile')!)).toEqual(EMBLEM_PATHS);
    expect(c.querySelector('#shell-rail .switcher .oname')!.textContent).toBe('Northwind Labs Owner');
    expect(c.querySelector('#shell-rail .switcher .otile svg.vmark')).toBeNull();
  });
});

describe('Org switcher tile forms', () => {
  const forms = (c: HTMLElement) => [...c.querySelectorAll('#switcher .chiprow > div')].map((f) => ({
    label: f.querySelector('.grouplabel')!.textContent,
    sw: f.querySelector<HTMLElement>('.switcher')!,
  }));

  it('lists initials, logo and wordmark side by side', () => {
    const f = forms(page());
    expect(f.map((x) => x.label)).toEqual(['initials', 'logo', 'wordmark']);
    const [initials, logo, wordmark] = f.map((x) => x.sw);
    expect(initials.querySelector('.otile.init')!.textContent).toBe('VE');
    expect(initials.querySelector('svg.vmark')).toBeNull();
    expect(logo.querySelector('.otile:not(.init) svg.vmark')).not.toBeNull();
    expect(logo.classList.contains('word')).toBe(false);
    expect(wordmark.classList.contains('word')).toBe(true);
    expect(wordmark.querySelector('.oword svg.vmark')).not.toBeNull();
    expect(wordmark.querySelector('.oword')!.textContent).toBe('VERSEVA');
    for (const x of f) expect(x.sw.getAttribute('data-tip'), x.label).toBe('VERSEVA');
  });

  it('keeps the org name reachable when the wordmark replaces it', () => {
    const wordmark = forms(page())[2]!.sw;
    expect(wordmark.querySelector('.oname')!.textContent).toBe('VERSEVA Owner');
    expect(wordmark.querySelector('.oword')!.getAttribute('aria-hidden')).toBe('true');
  });

  it('uses the shipped emblem for logo and wordmark, with no clip id shared on the page', () => {
    const c = page();
    for (const x of forms(c).slice(1)) expect(pathsOf(x.sw), x.label).toEqual(EMBLEM_PATHS);
    const ids = [...c.querySelectorAll('clipPath[id]')].map((e) => e.id);
    /* Five emblems on the page, four clip paths each: three in the org switcher and shell tiles, two in the tenant dock tiles. */
    expect(ids.length).toBe(20);
    expect(new Set(ids).size).toBe(ids.length);
    for (const e of c.querySelectorAll('svg.vmark [clip-path]')) {
      const ref = /url\(#([^)]+)\)/.exec(e.getAttribute('clip-path')!)![1]!;
      expect(c.querySelectorAll(`[id="${ref}"]`).length, ref).toBe(1);
      expect(e.closest('svg')!.contains(c.querySelector(`[id="${ref}"]`))).toBe(true);
    }
  });

  it('shows the logo form in Show code', async () => {
    const c = page();
    const tile = c.querySelector<HTMLElement>('#switcher')!;
    fireEvent.click(tile.querySelector<HTMLButtonElement>('.stile-toggle')!);
    await waitFor(() => expect(tile.querySelector('.stile-code code')).not.toBeNull());
    const code = tile.querySelector('.stile-code code')!.textContent!;
    expect(code).toContain('<div class="grouplabel">logo</div>');
    expect(code).toMatch(/<span class="otile" aria-hidden="true"><svg class="vmark"/);
  });
});

describe('tile sizes that close the rows', () => {
  const size = (c: HTMLElement, id: string) => c.querySelector(`#${id}`)!.getAttribute('data-size');

  it('keeps Org switcher at L, beside Account capsule at L', () => {
    const c = page();
    expect([size(c, 'switcher'), size(c, 'capsule')]).toEqual(['l', 'l']);
    expect(c.querySelector('#switcher')!.nextElementSibling!.id).toBe('capsule');
  });

  it('sets Row menu to M after Menu at M, with Select at L beside Skeleton and Tabs', () => {
    const c = page();
    const ids = ['skeleton', 'select', 'tabs', 'menu', 'rowmenu'];
    expect(ids.map((id) => size(c, id))).toEqual(['m', 'l', 'm', 'm', 'm']);
    const order = [...c.querySelectorAll('section.stile')].map((t) => t.id);
    expect(order.slice(order.indexOf('skeleton'), order.indexOf('rowmenu') + 1)).toEqual(ids);
  });
});
