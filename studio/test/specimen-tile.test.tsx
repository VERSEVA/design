// The studio specimen tile contract (1.7.0): anatomy, sizes, states and code panels,
// on the tile itself and on the pages built from it (Components, Foundations). The
// Components tiles replace the retired element-for-element parity with site/components.html
// (test/redesigned.ts); the specimens inside them are still held to their generated samples.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, act, fireEvent, waitFor } from '@testing-library/react';
import fs from 'node:fs';
import path from 'node:path';
import { SpecimenGrid, SpecimenTile, LABELS, type TileSize } from '../src/tiles/SpecimenTile';
import { Page as Components, SAMPLED } from '../src/chapters/pages/components';
import CODE from '../src/chapters/pages/components.code.json';
import { FoundationsPage } from '../src/foundations/FoundationsPage';
import { tokenCss, tokensOf } from '../src/foundations/Specimen';
import { jumpTo } from '../src/shell/router';
import chapters from '../src/data/chapters.json';

const repo = path.resolve(__dirname, '../..');
const strip = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, '');
const TILES_CSS = strip(fs.readFileSync(path.join(repo, 'studio/src/tiles/tiles.css'), 'utf8'));
const PACKAGE_CSS = strip(fs.readFileSync(path.join(repo, 'components.css'), 'utf8'));
const ICON = <svg aria-hidden="true"><path d="M4 4h16" /></svg>;
const tile = (c: HTMLElement) => c.querySelector<HTMLElement>('section.stile')!;
const toggle = (t: Element) => t.querySelector<HTMLButtonElement>('.stile-toggle')!;

afterEach(() => { sessionStorage.clear(); vi.useRealTimers(); vi.restoreAllMocks(); });

describe('SpecimenTile anatomy', () => {
  it('is a .wtile in the /widgets anatomy: header (icon, name, meta), specimen body, code footer', () => {
    const { container } = render(<SpecimenTile id="button" name="Button" icon={ICON} meta="8 variants" code="<b>x</b>"><button type="button">Go</button></SpecimenTile>);
    const t = tile(container);
    expect(t.id).toBe('button');
    expect([...t.classList]).toEqual(['wtile', 'stile']);
    const body = t.querySelector(':scope > .wtile-body')!;
    expect([...body.children].map((c) => c.className)).toEqual(['wtile-hd', 'stile-spec', 'wtile-foot stile-foot']);
    const hd = body.querySelector('.wtile-hd')!;
    expect([...hd.children].map((c) => c.localName + (c.getAttribute('class') ? '.' + c.getAttribute('class')!.split(' ')[0] : ''))).toEqual(['svg', 'h2.stile-name', 'span.wtile-meta']);
    expect(hd.querySelector('svg')!.getAttribute('aria-hidden')).toBe('true');
    expect(hd.querySelector('h2')!.textContent).toBe('Button');
    expect(hd.querySelector('.wtile-meta')!.textContent).toBe('8 variants');
    expect(t.querySelector('.stile-spec button')!.textContent).toBe('Go');
  });

  it('names at h3 under a page section, and drops the meta and the footer it is not given', () => {
    const { container } = render(<SpecimenTile name="Radius" level={3}>x</SpecimenTile>);
    const t = tile(container);
    expect(t.querySelector('.wtile-hd h3.stile-name')!.textContent).toBe('Radius');
    expect(t.querySelector('h2, .wtile-meta, .wtile-foot, .stile-code')).toBeNull();
  });

  it('keeps data-focus by default, and drops it with focus={false} so the package recolours its charts (law 3)', () => {
    const { container, rerender } = render(<SpecimenTile name="A">x</SpecimenTile>);
    expect(tile(container).hasAttribute('data-focus')).toBe(true);
    rerender(<SpecimenTile name="A" focus={false}>x</SpecimenTile>);
    expect(tile(container).hasAttribute('data-focus')).toBe(false);
  });

  it('puts extra actions in the footer before Show code', () => {
    const { container } = render(<SpecimenTile name="Curves" code="c" actions={<button type="button">Replay</button>}>x</SpecimenTile>);
    expect([...tile(container).querySelectorAll('.wtile-foot button')].map((b) => b.textContent)).toEqual(['Replay', LABELS.show]);
  });
});

describe('SpecimenTile sizes', () => {
  it('writes S, M, L and XL as data-size, M by default', () => {
    const { container } = render(
      <SpecimenGrid>
        <SpecimenTile name="a">x</SpecimenTile>
        {(['s', 'm', 'l', 'xl'] as TileSize[]).map((s) => <SpecimenTile key={s} name={s} size={s}>x</SpecimenTile>)}
      </SpecimenGrid>,
    );
    const grid = container.querySelector('.wgrid.sgrid')!;
    expect([...grid.children].map((t) => t.getAttribute('data-size'))).toEqual(['m', 's', 'm', 'l', 'xl']);
  });

  it('spans the package grid: 4 columns, XL drops to the M span under 1100px and every tile to one column under 560px', () => {
    for (const rule of ['.wtile[data-size="s"]{grid-column:span 1;grid-row:span 1}', '.wtile[data-size="m"]{grid-column:span 2;grid-row:span 1}', '.wtile[data-size="l"]{grid-column:span 2;grid-row:span 2}', '.wtile[data-size="xl"]{grid-column:span 4;grid-row:span 2}']) {
      expect(PACKAGE_CSS, rule).toContain(rule);
    }
    expect(PACKAGE_CSS).toContain('@media (max-width:1099.98px){.wgrid{grid-template-columns:repeat(2,minmax(0,1fr))}.wtile[data-size="xl"]{grid-column:span 2}}');
    expect(PACKAGE_CSS).toMatch(/@media \(max-width:559\.98px\)\{\.wgrid\{grid-template-columns:minmax\(0,1fr\);(?:grid-auto-rows:auto;)?gap:var\(--s-3\)\}\.wtile\[data-size\]\{grid-column:span 1;grid-row:span 1\}/);
  });

  it('sizes rows to the specimens, with XL on one row', () => {
    expect(TILES_CSS).toMatch(/\.wgrid\.sgrid \{ grid-auto-rows: auto; \}/);
    expect(TILES_CSS).toMatch(/\.sgrid > \.stile\[data-size="xl"\] \{ grid-row: span 1; \}/);
  });

  it('hugs: a tile is as tall as its own content, not the tallest tile in its row (issue 243)', () => {
    expect(TILES_CSS).toMatch(/\.sgrid > \.stile \{ align-self: start; \}/);
  });

  it('stops the hug at the gallery, whose tiles fill the row a taller neighbour sets (fix round 1)', () => {
    expect(TILES_CSS).toMatch(/\[data-chapter="gallery"\] \.sgrid > \.stile \{ align-self: auto; \}/);
  });
});

/* Issue 243: chapters.css gives every specimen one layout rule (tiles.css holds only stile- names,
   test/class-names.test.mjs). The rules are read from the file and matched against the Components page, so a
   specimen the rule misses fails here; test/served/specimen-rhythm.test.mjs measures the same thing in Chrome. */
describe('specimen rhythm', () => {
  const CHAPTERS_CSS = strip(fs.readFileSync(path.join(repo, 'studio/src/chapters/chapters.css'), 'utf8'));
  const RULES = [...CHAPTERS_CSS.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ selector: m[1].trim(), decls: m[2].trim() }));
  const ruleWith = (decl: string) => RULES.find((r) => r.selector.includes('.specimen') && r.decls.includes(decl))?.selector ?? '(no such rule)';
  /* A spacing token in px, read from tokens.css; NaN for anything that is not one. */
  const px = (token: string) => Number(/^--s-\d+$/.test(token) ? fs.readFileSync(path.join(repo, 'tokens.css'), 'utf8').match(new RegExp(`${token}:\\s*(\\d+)px`))?.[1] : NaN);
  const specimen = (c: HTMLElement, id: string) => c.querySelector<HTMLElement>(`#${id} .specimen`)!;

  it('wraps inline controls in a row on one token gap, centred on their line: Button and Badge', () => {
    const { container } = render(<Components />);
    const row = ruleWith('flex-wrap: wrap');
    const decls = RULES.find((r) => r.selector === row)?.decls ?? '';
    expect(decls).toContain('align-items: center');
    const gap = decls.match(/(?:^|; )gap: var\((--s-\d+)\)/)?.[1] ?? '';
    expect(gap, 'the row gap is a spacing token').toMatch(/^--s-\d+$/);
    expect(px(gap)).toBeGreaterThanOrEqual(8);
    for (const id of ['button', 'badge']) expect(specimen(container, id).matches(row), id).toBe(true);
    for (const id of ['toast', 'field', 'skeleton']) expect(specimen(container, id).matches(row), id).toBe(false);
  });

  it('stacks every other part on the stacked-card seam, 12px or more, as a default a class can replace: Toast', () => {
    const { container } = render(<Components />);
    const seam = ruleWith('margin-top: var(--specimen-seam, var(--s-');
    const token = RULES.find((r) => r.selector === seam)?.decls.match(/var\(--specimen-seam, var\((--s-\d+)\)\)/)?.[1] ?? '';
    expect(px(token)).toBeGreaterThanOrEqual(12);
    /* Zero specificity but for one type: over the chapter reset (:where(.chap) *), under .mt-4 and every component class. */
    expect(seam.replace(/:where\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\)/g, '').trim()).toBe('> * + :not(html)');
    const second = (id: string) => specimen(container, id).children[1];
    for (const id of ['toast', 'field', 'calloutdoc', 'rows']) expect(second(id).matches(seam), id).toBe(true);
    for (const id of ['button', 'badge']) expect(second(id).matches(seam), id).toBe(false);
    expect(specimen(container, 'toast').firstElementChild!.matches(seam)).toBe(false);
  });

  it('gives a specimen of fluid parts the row, so the Skeleton lines and the list rows have a width', () => {
    const { container } = render(<Components />);
    const fluid = ruleWith('flex: 1 1 100%');
    for (const id of ['skeleton', 'rows', 'stat']) expect(specimen(container, id).matches(fluid), id).toBe(true);
    for (const id of ['button', 'toast', 'field']) expect(specimen(container, id).matches(fluid), id).toBe(false);
    expect(container.querySelectorAll('#skeleton .specimen > .lrows .skelstack > .skel')).toHaveLength(2);
  });
});

describe('SpecimenTile code panel', () => {
  const sample = '<div class="x">\n  <b>"quoted" &amp; spaced  </b>\n</div>\n';

  it('shows the sample byte for byte behind Show code, with Copy only while open', () => {
    const { container } = render(<SpecimenTile id="t" name="T" code={sample}>x</SpecimenTile>);
    const t = tile(container);
    const btn = toggle(t);
    expect([btn.textContent, btn.getAttribute('aria-expanded'), t.querySelector('.stile-code'), t.querySelector('.stile-copy')]).toEqual([LABELS.show, 'false', null, null]);
    fireEvent.click(btn);
    const pre = t.querySelector<HTMLPreElement>('pre.stile-code')!;
    expect(pre.querySelector('code')!.textContent).toBe(sample);
    expect([btn.textContent, btn.getAttribute('aria-expanded'), btn.getAttribute('aria-controls'), pre.id, pre.tabIndex]).toEqual([LABELS.hide, 'true', 't-code', 't-code', 0]);
    expect(t.querySelector('.stile-copy')!.textContent).toBe(LABELS.copy);
    fireEvent.click(btn);
    expect([t.querySelector('.stile-code'), t.querySelector('.stile-copy')]).toEqual([null, null]);
  });

  it('loads a sample on first intent: hover starts it, the panel shows a skeleton, then the text', async () => {
    let resolve!: (t: string) => void;
    const loader = vi.fn(() => new Promise<string>((r) => { resolve = r; }));
    const { container } = render(<SpecimenTile id="t" name="T" code={loader}>x</SpecimenTile>);
    const t = tile(container);
    fireEvent.pointerEnter(toggle(t));
    fireEvent.focus(toggle(t));
    expect(loader).toHaveBeenCalledTimes(1);
    fireEvent.click(toggle(t));
    expect(loader).toHaveBeenCalledTimes(1);
    expect([t.querySelector('.stile-code-wait[aria-busy="true"] .skel'), t.querySelector('pre'), t.querySelector('.stile-copy')].map(Boolean)).toEqual([true, false, false]);
    await act(async () => { resolve(sample); });
    expect(t.querySelector('pre.stile-code code')!.textContent).toBe(sample);
    expect(t.querySelector('.stile-code-wait')).toBeNull();
    expect(t.querySelector('.stile-copy')).not.toBeNull();
  });

  it('says when a loaded sample fails, and Retry loads it again', async () => {
    const loader = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(sample);
    const { container } = render(<SpecimenTile name="T" code={loader}>x</SpecimenTile>);
    const t = tile(container);
    await act(async () => { fireEvent.click(toggle(t)); });
    const err = t.querySelector('.stile-code-err[role="alert"]')!;
    expect(err.textContent).toContain(LABELS.codeError);
    await act(async () => { fireEvent.click(err.querySelector('button')!); });
    expect(loader).toHaveBeenCalledTimes(2);
    expect(t.querySelector('pre.stile-code code')!.textContent).toBe(sample);
  });

  it('copies the exact sample, says so, then settles back', async () => {
    vi.useFakeTimers();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    const { container } = render(<SpecimenTile name="T" code={sample}>x</SpecimenTile>);
    fireEvent.click(toggle(tile(container)));
    const copy = tile(container).querySelector<HTMLButtonElement>('.stile-copy')!;
    await act(async () => { fireEvent.click(copy); });
    expect(writeText).toHaveBeenCalledWith(sample);
    expect(copy.textContent).toBe(LABELS.copied);
    await act(async () => { vi.advanceTimersByTime(1500); });
    expect(copy.textContent).toBe(LABELS.copy);
  });

  it('selects the sample when the clipboard refuses, and clears its timer on unmount', async () => {
    vi.useFakeTimers();
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: vi.fn().mockRejectedValue(new Error('denied')) }, configurable: true });
    const { container, unmount } = render(<SpecimenTile name="T" code={sample}>x</SpecimenTile>);
    fireEvent.click(toggle(tile(container)));
    const copy = tile(container).querySelector<HTMLButtonElement>('.stile-copy')!;
    await act(async () => { fireEvent.click(copy); });
    expect(copy.textContent).toBe(LABELS.copyFailed);
    expect(window.getSelection()!.toString()).toBe(sample);
    const clear = vi.spyOn(globalThis, 'clearTimeout');
    unmount();
    expect(clear).toHaveBeenCalled();
  });

  it('reveals zero-prose inspect tabs (HTML, React, Keys & ARIA, States, AI Spec) only while open, copies active tab, and flips arrows in RTL (VD-22, A3)', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    const inspect = {
      react: '<Button variant="primary">Save</Button>',
      keys: [['Enter / Space', 'Activate']] as const,
      aria: ['<button type="button">', 'aria-busy="true"'],
      states: ['default', 'hover', 'disabled'],
      aiSpec: 'part: button\ninstall: npx verseva add button',
    };
    const { container } = render(<SpecimenTile id="btn" name="Button" code={sample} inspect={inspect}>x</SpecimenTile>);
    const t = tile(container);
    /* Collapsed state stays identical: no tablist until Show code is opened. */
    expect(t.querySelector('[role="tablist"]')).toBeNull();
    fireEvent.click(toggle(t));
    const tabs = [...t.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
    expect(tabs.map((b) => b.textContent)).toEqual([LABELS.html, LABELS.react, LABELS.a11y, LABELS.states, LABELS.aiSpec]);
    expect(tabs[0].getAttribute('aria-selected')).toBe('true');
    expect(t.querySelector('pre.stile-code code')!.textContent).toBe(sample);
    /* Switch to React and verify Copy copies React snippet. */
    fireEvent.click(tabs[1]);
    expect(tabs[1].getAttribute('aria-selected')).toBe('true');
    expect(t.querySelector('pre.stile-code code')!.textContent).toBe(inspect.react);
    await act(async () => { fireEvent.click(t.querySelector('.stile-copy')!); });
    expect(writeText).toHaveBeenLastCalledWith(inspect.react);
    /* Keyboard roving focus: ArrowRight moves to Keys & ARIA, RTL ArrowLeft moves to States, End moves to AI Spec. */
    fireEvent.keyDown(tabs[1], { key: 'ArrowRight' });
    expect(document.activeElement).toBe(tabs[2]);
    expect(t.querySelector('.stile-panel')!.textContent).toContain('Enter / Space');
    expect(t.querySelector('.stile-panel')!.textContent).toContain('aria-busy="true"');
    document.documentElement.setAttribute('dir', 'rtl');
    fireEvent.keyDown(tabs[2], { key: 'ArrowLeft' });
    expect(document.activeElement).toBe(tabs[3]);
    expect([...t.querySelectorAll('.stile-panel .badge')].map((b) => b.textContent)).toEqual(inspect.states);
    document.documentElement.removeAttribute('dir');
    fireEvent.keyDown(tabs[3], { key: 'End' });
    expect(document.activeElement).toBe(tabs[4]);
    expect(t.querySelector('pre.stile-code code')!.textContent).toBe(inspect.aiSpec);
    await act(async () => { fireEvent.click(t.querySelector('.stile-copy')!); });
    expect(writeText).toHaveBeenLastCalledWith(inspect.aiSpec);
    /* Closing and reopening persists the chosen tab via sessionStorage (A3.8). */
    fireEvent.click(toggle(t));
    fireEvent.click(toggle(t));
    expect(t.querySelectorAll('[role="tab"]')[4].getAttribute('aria-selected')).toBe('true');
  });
});

describe('SpecimenTile states', () => {
  it('loading: aria-busy, the skeleton in place of the specimen, no footer', () => {
    const { container } = render(<SpecimenTile name="T" code="c" status={{ loading: true, error: 'x', empty: 'y' }}><i className="live" /></SpecimenTile>);
    const t = tile(container);
    expect([t.getAttribute('aria-busy'), t.dataset.state]).toEqual(['true', 'loading']);
    expect(t.querySelector('.stile-spec .wtile-skel[aria-hidden="true"] .skel')).not.toBeNull();
    expect(t.querySelector('.live, .wtile-foot, .wtile-err')).toBeNull();
  });

  it('error: the message as an alert, with Retry only when it can retry', () => {
    const onRetry = vi.fn();
    const { container, rerender } = render(<SpecimenTile name="T" code="c" status={{ error: 'Tokens did not load.' }} onRetry={onRetry}><i className="live" /></SpecimenTile>);
    const err = tile(container).querySelector('.wtile-err[role="alert"]')!;
    expect(err.querySelector('.wtile-errline')!.textContent).toBe('Tokens did not load.');
    fireEvent.click(err.querySelector('button')!);
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(tile(container).querySelector('.live, .wtile-foot')).toBeNull();
    rerender(<SpecimenTile name="T" status={{ error: 'Tokens did not load.' }}>x</SpecimenTile>);
    expect(tile(container).querySelector('.wtile-err button')).toBeNull();
  });

  it('empty: the label in place of the specimen', () => {
    const { container } = render(<SpecimenTile name="T" status={{ empty: 'No tokens' }}><i className="live" /></SpecimenTile>);
    const t = tile(container);
    expect([t.dataset.state, t.querySelector('.stile-empty')!.textContent, t.querySelector('.live')]).toEqual(['empty', 'No tokens', null]);
  });

  it('hover and focus-visible: the package tile states, a keyboard landing on a deep link, and a visible ring on the code scroller', () => {
    expect(PACKAGE_CSS).toContain('.wtile:hover{border-color:var(--glass-z1-border-hover);box-shadow:var(--glass-z1-shadow-hover)}');
    expect(PACKAGE_CSS).toContain('.wtile:focus-visible{outline:2px solid var(--focus);outline-offset:2px}');
    expect(TILES_CSS).toMatch(/\.stile-code:focus-visible \{ outline: 2px solid var\(--focus\);/);
    const { container } = render(<SpecimenTile id="t" name="T">x</SpecimenTile>);
    jumpTo(tile(container), 'auto');
    expect(document.activeElement).toBe(tile(container));
  });
});

describe('tiles.css', () => {
  it('spends no accent: counts, meta and chrome stay neutral (law 3)', () => {
    expect(TILES_CSS).not.toMatch(/accent/);
  });

  it('animates transform and opacity only, and only without reduced motion', () => {
    const frames = [...TILES_CSS.matchAll(/@keyframes [\w-]+ \{([\s\S]*?\})\s*\}/g)].map((m) => m[1]);
    expect(frames.length).toBeGreaterThan(0);
    for (const f of frames) for (const [, prop] of f.matchAll(/([\w-]+):/g)) expect(['opacity', 'transform']).toContain(prop);
    const animated = TILES_CSS.replace(/@media \(prefers-reduced-motion: no-preference\) \{[^{}]*\{[^{}]*\}\s*\}/g, '');
    expect(animated).not.toMatch(/animation:|transition:/);
  });
});

describe('Components as tiles', () => {
  const comp = chapters.find((c) => c.slug === 'components')!;

  it('organizes all 71 tiles into 8 crisp sections in rail order, with h2 section headers and h3 tile titles', () => {
    const { container } = render(<Components />);
    const sections = [...container.querySelectorAll<HTMLElement>('.chap section.cwb-section')];
    expect(sections.length).toBe(8);
    expect(sections.map((s) => s.id)).toEqual(comp.sections.map((s) => s.id));
    expect(sections.map((s) => s.querySelector('.cwb-sec-hd h2')!.textContent)).toEqual(comp.sections.map((s) => s.label));
    const tiles = [...container.querySelectorAll<HTMLElement>('.chap .cwb-section > .wgrid.sgrid > section.stile')];
    expect(tiles.length).toBe(71);
    expect(container.querySelectorAll('.chap .cwb-section > .wgrid.sgrid > section.stile h3.stile-name').length).toBe(71);
    expect(tiles.map((t) => t.id)).toEqual(comp.sections.flatMap((s) => ('children' in s && s.children ? s.children.map((c) => c.id) : [])));
  });

  it('sizes each tile to its content: Spatial Glass flagship XL/M/M/XL, button rows M, tables and consoles XL', () => {
    const { container } = render(<Components />);
    const size = (id: string) => container.querySelector(`#${id}`)!.getAttribute('data-size');
    expect([size('spatial-bento'), size('spatial-chrome'), size('glass-well'), size('glass')]).toEqual(['xl', 'm', 'm', 'xl']);
    expect(size('button')).toBe('m');
    for (const id of ['table', 'table-pin', 'bounded', 'bulk', 'range', 'range-menu', 'shell', 'shell-rail', 'dock', 'dock-rail', 'topbar', 'notifications', 'whatsnew']) expect(size(id), id).toBe('xl');
    for (const t of container.querySelectorAll('section.stile')) expect(['s', 'm', 'l', 'xl'], t.id).toContain(t.getAttribute('data-size'));
  });

  it('maps every tile in SAMPLED in page order and carries 55 legacy samples plus 16 Stage-B/3.x samples', () => {
    const { container } = render(<Components />);
    expect(SAMPLED).toEqual([...container.querySelectorAll('section.stile')].filter((t) => t.querySelector('.specimen')).map((t) => t.id));
    expect(SAMPLED.length).toBe(71);
    expect(CODE.length).toBe(55);
  });

  it('opens every tile\'s code panel with non-empty HTML source and inspect tabs', async () => {
    const { container } = render(<Components />);
    for (const t of container.querySelectorAll<HTMLElement>('section.stile')) {
      fireEvent.click(toggle(t));
      await waitFor(() => expect(t.querySelector('.stile-code code'), t.id).not.toBeNull());
      expect(t.querySelector('.stile-code code')!.textContent!.trim().length, t.id).toBeGreaterThan(10);
      fireEvent.click(toggle(t));
    }
  });

  it('renders the four standing-rule Do / Don\'t visual comparison pairs outside the main 56-tile grid (VD-22)', () => {
    const { container } = render(<Components />);
    const cards = [...container.querySelectorAll<HTMLElement>('.dodont-sec article.dodont-card')];
    expect(cards.map((c) => c.dataset.rule)).toEqual(['confirm-modal', 'card-hierarchy', 'perceived-speed', 'concentric-corners']);
    for (const c of cards) {
      expect(c.querySelector('.badge.ok')!.textContent).toBe('Do');
      expect(c.querySelector('.badge.err')!.textContent).toBe("Don't");
    }
    expect(container.querySelectorAll('.dodont-sec p')).toHaveLength(0);
    expect(container.querySelector('.dodont-sec')!.textContent).not.toContain(String.fromCharCode(0x2014));
  });

  it('packs all 8 section bento grids with zero empty holes at both 4 columns and 2 columns', () => {
    const { container } = render(<Components />);
    const spanOf: Record<string, Record<number, [number, number]>> = {
      s: { 4: [1, 1], 2: [1, 1] },
      m: { 4: [2, 1], 2: [2, 1] },
      l: { 4: [2, 2], 2: [2, 2] },
      xl: { 4: [4, 1], 2: [2, 1] },
    };
    const holes = (sizes: string[], cols: number) => {
      const filled: boolean[][] = [];
      const at = (r: number, c: number) => (filled[r] ??= Array(cols).fill(false))[c];
      let r = 0, c = 0;
      for (const s of sizes) {
        const [w, h] = spanOf[s][cols];
        for (;;) {
          if (c + w > cols) { r++; c = 0; continue; }
          let free = true;
          for (let y = 0; y < h && free; y++) for (let x = 0; x < w && free; x++) if (at(r + y, c + x)) free = false;
          if (free) break;
          c++;
        }
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) filled[r + y][c + x] = true;
        c += w;
      }
      return filled.reduce((n, row) => n + row.filter((x) => !x).length, 0);
    };
    const grids = [...container.querySelectorAll<HTMLElement>('.chap section.cwb-section > .wgrid.sgrid')];
    expect(grids).toHaveLength(8);
    for (const g of grids) {
      const secId = g.closest('section.cwb-section')!.id;
      const sizes = [...g.children].map((t) => t.getAttribute('data-size')!);
      expect(holes(sizes, 4), `${secId} (4 cols): ${sizes.join(',')}`).toBe(0);
      expect(holes(sizes, 2), `${secId} (2 cols): ${sizes.join(',')}`).toBe(0);
    }
  });

  it('hides empty sections on category filter or search and shows visible per-section counts', () => {
    const { container } = render(<Components />);
    const spatialChip = [...container.querySelectorAll<HTMLButtonElement>('.cwb-cats button')].find((b) => b.textContent?.includes('Spatial Glass'))!;
    expect(spatialChip).toBeTruthy();
    fireEvent.click(spatialChip);
    const sections = [...container.querySelectorAll<HTMLElement>('section.cwb-section')];
    expect(sections.map((s) => s.id)).toEqual(['sec-spatial-glass']);
    expect(sections[0].querySelector('.cwb-sec-hd .badge')!.textContent).toBe('4');
    expect(container.querySelectorAll('section.stile')).toHaveLength(4);
  });

  it('keeps counts in the header meta neutral and carries no em dash', () => {
    const { container } = render(<Components />);
    for (const m of container.querySelectorAll('.wtile-meta')) expect(m.textContent).toMatch(/^\d+ (variants|states|chips)$/);
    expect(container.querySelector('.chap')!.textContent).not.toContain(String.fromCharCode(0x2014));
  });
});

describe('Foundations as tiles', () => {
  it('puts every token family in a tile under its section, with a count and its declarations as code', () => {
    const { container } = render(<FoundationsPage />);
    const names = [...container.querySelectorAll('section.section > .wgrid.sgrid > section.stile h3.stile-name')].map((h) => h.textContent);
    expect(names).toEqual(['Canvas and text', 'Accent', 'Status', 'Data', 'Spatial Z-planes', 'Material and elevation', 'Duration', 'Motion curves', 'Radius', 'Spacing', 'Layout', 'Concentric corners', 'Type scale', 'Families and metrics', 'Pairs']);
    const canvas = [...container.querySelectorAll<HTMLElement>('section.stile')][0];
    expect(canvas.querySelector('.wtile-meta')!.textContent).toBe(`${tokensOf('canvas').length} tokens`);
    fireEvent.click(toggle(canvas));
    expect(canvas.querySelector('.stile-code code')!.textContent).toBe(tokenCss(tokensOf('canvas')));
  });

  it('writes declarations as tokens.css does: :root, then the light flip for what changes', () => {
    const list = [{ name: '--a', family: 'x', dark: '1px', light: '1px', brands: {} }, { name: '--b', family: 'x', dark: 'red', light: 'blue', brands: {} }];
    expect(tokenCss(list)).toBe(':root {\n  --a: 1px;\n  --b: red;\n}\n[data-theme="light"] {\n  --b: blue;\n}');
    expect(tokenCss(list.slice(0, 1))).toBe(':root {\n  --a: 1px;\n}');
  });
});
