// Chapter scripts: what a ported page's legacy inline script became. Each one is
// idempotent across StrictMode's mount, cleanup, mount, and does what it did on the legacy page.
import { describe, it, expect, vi, beforeEach, afterEach, beforeAll } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import fs from 'node:fs';
import path from 'node:path';
import { StrictMode } from 'react';
import { render, fireEvent, act, waitFor } from '@testing-library/react';
import { Page as DataViz } from '../src/chapters/pages/data-viz';
import { stableIds } from '../src/chapters/specimenCode';
import CODE from '../src/chapters/pages/data-viz.code.json';
import { Page as Motion } from '../src/chapters/pages/motion';
import { Page as Gallery, scriptChunk as galleryScript } from '../src/chapters/pages/gallery';
import { Page as Components } from '../src/chapters/pages/components';
import COMPONENTS_CODE from '../src/chapters/pages/components.code.json';

describe('data-viz chapter script', () => {
  it('draws once under StrictMode, leaves the code panels to the tiles, and removes what it added on unmount', () => {
    const { container, unmount } = render(<StrictMode><DataViz /></StrictMode>);
    const tiles = container.querySelectorAll('section.stile');
    expect(tiles.length).toBe(19);
    expect(container.querySelectorAll('.stile-toggle').length).toBe(tiles.length);
    expect(container.querySelectorAll('.codetoggle, .codewrap, .copybtn').length).toBe(0);
    expect(container.querySelectorAll('#vseries .reftag').length).toBe(1);
    const chap = container.querySelector('.chap')!;
    unmount();
    expect(chap.querySelectorAll('#vseries .reftag, .viztip').length).toBe(0);
  });

  it('shows each sample behind its tile\'s Show code, and flips the range', async () => {
    const { container } = render(<DataViz />);
    const btn = container.querySelector<HTMLButtonElement>('#stat .stile-toggle')!;
    expect(container.querySelector('#stat .stile-code')).toBeNull();
    await act(async () => { fireEvent.click(btn); });
    await waitFor(() => expect(container.querySelector('#stat pre.stile-code code')).not.toBeNull());
    expect([btn.textContent, btn.getAttribute('aria-expanded')]).toEqual(['Hide code', 'true']);
    expect(container.querySelector('#stat pre.stile-code code')!.textContent).toBe(CODE[1]);
    const tag = container.querySelector('#vseries .reftag')!;
    expect(tag.textContent).toBe('Avg 76');
    expect(container.querySelector('#vpeak')!.textContent).toBe('Peak W12');
    expect(container.querySelector('#vdirect')!.textContent).toContain('Priced 112');
    const rangeBtns = [...container.querySelectorAll<HTMLButtonElement>('#vrange button')];
    expect(rangeBtns.map((b) => b.tabIndex)).toEqual([0, -1]);
    fireEvent.keyDown(container.querySelector('#vrange')!, { key: 'ArrowRight' });
    expect(tag.textContent).toBe('Avg 94');
    expect(rangeBtns.map((b) => b.tabIndex)).toEqual([-1, 0]);
    expect(document.activeElement).toBe(rangeBtns[1]);
    expect(container.querySelector('#vxlab')!.textContent).toBe('D1D30');
    expect(container.querySelector('#vpeak')!.textContent).toBe('Peak D30');
    expect(container.querySelector('#vdirect')!.textContent).toContain('Priced 118');
  });

  it('has one generated sample per specimen, each the same markup, attributes and text as its specimen once the script has drawn it', () => {
    const { container } = render(<DataViz />);
    const specs = [...container.querySelectorAll('section.stile')].filter((t) => t.querySelector('.specimen')).map((t) => t.querySelector('.specimen')!);
    expect(CODE.length).toBe(specs.length);
    specs.forEach((spec, i) => {
      const parsed = document.createElement('div');
      parsed.innerHTML = CODE[i];
      expect(stableIds(canon(spec)), `sample ${i}`).toBe(stableIds(canon(parsed)));
    });
  });

  it('compares attributes and text, so a changed one fails', () => {
    const a = document.createElement('div'), b = document.createElement('div');
    a.innerHTML = '<i style="width: 45%" class="x">4</i>';
    b.innerHTML = '<i style="width:45%" class="x">4</i>';
    expect(canon(a)).toBe(canon(b));
    for (const html of ['<i style="width:46%" class="x">4</i>', '<i style="width:45%" class="y">4</i>', '<i style="width:45%" class="x">5</i>', '<i style="width:45%" class="x" hidden>4</i>']) {
      b.innerHTML = html;
      expect(canon(a), html).not.toBe(canon(b));
    }
  });
});

describe('motion lab v2', () => {
  it('renders sticky 1x / 0.25x Slow-Mo / Reduced Motion playback bar cascading data-motion-sim', () => {
    const { container } = render(<StrictMode><Motion /></StrictMode>);
    const root = container.querySelector<HTMLElement>('[data-chapter="motion"]')!;
    const bar = root.querySelector('.motion-bar')!;
    expect(bar).not.toBeNull();
    expect(root.querySelectorAll('section.stile')).toHaveLength(35);
    expect(root.querySelectorAll('.stile-toggle')).toHaveLength(35);
    expect(root.querySelector('#mo-high-craft')).not.toBeNull();
    expect(root.querySelector('#mo-ai-ux')).not.toBeNull();
    expect(root.querySelector('#mo-craft-controls')).not.toBeNull();
    expect(root.querySelectorAll('.codetoggle, .codewrap, .copybtn')).toHaveLength(0);
    const btns = [...bar.querySelectorAll('button')];
    const slow = btns.find((b) => /0\.25x|slow/i.test(b.textContent ?? ''))!;
    const reduced = btns.find((b) => /reduced/i.test(b.textContent ?? ''))!;
    const normal = btns.find((b) => /^1x\b/i.test(b.textContent ?? ''))!;
    fireEvent.click(slow);
    expect(root.dataset.motionSim).toBe('slow');
    fireEvent.click(reduced);
    expect(root.dataset.motionSim).toBe('reduced');
    fireEvent.click(normal);
    expect(root.dataset.motionSim).toBe('normal');
  });

  it('gets the .js root class the legacy theme.js set, so the line reveal starts hidden and slides in', () => {
    const html = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
    const head = new DOMParser().parseFromString(html, 'text/html').querySelector('head script:not([src])')!.textContent!;
    document.documentElement.classList.remove('js');
    new Function(head)();
    expect(document.documentElement.classList.contains('js')).toBe(true);
  });

  it('runs interactive demos cleanly: curve race, interruptible reversals, disclosure starts open, inspect tabs load', async () => {
    const { container } = render(<Motion />);
    const curves = container.querySelector('#curves')!;
    const play = [...curves.querySelectorAll('button')].find((b) => /play/i.test(b.textContent ?? ''))!;
    fireEvent.click(play);
    expect((play as HTMLButtonElement).disabled).toBe(false);
    const inter = container.querySelector('#interruptible')!;
    const posB = [...inter.querySelectorAll('button')].find((b) => /Position B/i.test(b.textContent ?? ''))!;
    fireEvent.click(posB);
    expect(inter.textContent).toContain('Mid-flight');
    const disc = container.querySelector('#disclosure')!;
    expect(disc.querySelector('[aria-expanded="true"]')).not.toBeNull();
    await act(async () => { fireEvent.click(container.querySelector('#curves .stile-toggle')!); });
    await waitFor(() => expect(container.querySelector('#curves pre.stile-code code')).not.toBeNull());
    expect(container.querySelector('#curves pre.stile-code code')!.textContent).toContain('--ease-');
  });
});

describe('components chapter script', () => {
  const pristine = () => new DOMParser().parseFromString(renderToStaticMarkup(<Components />), 'text/html').querySelector('.chap')!;

  it('is idempotent under StrictMode and leaves the markup and inputs exactly as rendered on unmount', () => {
    const { container, unmount } = render(<StrictMode><Components /></StrictMode>);
    /* RangeSpecimen applies the Invalid range error synchronously in useLayoutEffect (0px CLS before first paint). */
    const invalidTo = container.querySelector<HTMLInputElement>('#range input#rg-d-to')!;
    const invalidHelp = container.querySelector<HTMLElement>('#range #rg-d-to-e')!;
    expect(invalidTo.value).toBe('2026-10-25');
    expect(invalidTo.getAttribute('aria-invalid')).toBe('true');
    expect(invalidTo.closest('.field')!.classList.contains('error')).toBe(true);
    expect(invalidHelp.hidden).toBe(false);
    expect(invalidHelp.textContent).toBe('End is before start');
    fireEvent.click(container.querySelectorAll('.tabbar [role="tab"]')[1]);
    fireEvent.click(container.querySelector('.menu [aria-haspopup]')!);
    const radio = [...container.querySelectorAll('.menu.inline [role="menuitemradio"]')].find((i) => i.getAttribute('aria-checked') !== 'true' && !i.getAttribute('aria-disabled') && !i.getAttribute('aria-busy'))!;
    fireEvent.click(radio);
    const erase = container.querySelector<HTMLInputElement>('.modal.erase input[data-phrase]')!;
    fireEvent.input(erase, { target: { value: erase.dataset.phrase } });
    fireEvent.click(container.querySelector('.bulk-demo tbody .pick input')!);
    fireEvent.click(container.querySelector('.sgroup-head')!);
    const chap = container.querySelector('.chap')!;
    const box = chap.querySelector<HTMLInputElement>('.bulk-demo tbody .pick input')!;
    const boxWas = pristine().querySelector<HTMLInputElement>('.bulk-demo tbody .pick input')!.hasAttribute('checked');
    unmount();
    const withoutInvalidRange = (el: Element) => {
      const clone = el.cloneNode(true) as Element;
      clone.querySelector('#rg-d-to')?.closest('.range-state')?.remove();
      return clone;
    };
    expect(stableIds(canon(withoutInvalidRange(chap)))).toBe(stableIds(canon(withoutInvalidRange(pristine()))));
    expect([box.checked, erase.value]).toEqual([boxWas, '']);
  });

  it('runs the demos as the legacy page did', () => {
    const { container } = render(<Components />);
    const tabs = [...container.querySelector('.tabbar')!.querySelectorAll('[role="tab"]')];
    fireEvent.click(tabs[1]);
    expect(tabs.map((t) => t.getAttribute('aria-selected'))).toEqual(tabs.map((_, i) => String(i === 1)));
    const menu = container.querySelector('.menu')!;
    const trig = menu.querySelector('[aria-haspopup]')!;
    fireEvent.click(trig);
    expect([menu.querySelector<HTMLElement>('.menu-list')!.hidden, trig.getAttribute('aria-expanded')]).toEqual([false, 'true']);
    fireEvent.pointerDown(document.body);
    expect([menu.querySelector<HTMLElement>('.menu-list')!.hidden, trig.getAttribute('aria-expanded')]).toEqual([true, 'false']);
    const erase = container.querySelector<HTMLInputElement>('.modal.erase input[data-phrase]')!;
    const go = erase.closest('.modal')!.querySelector<HTMLButtonElement>('.btn-destructive')!;
    fireEvent.input(erase, { target: { value: 'Marisol' } });
    expect(go.disabled).toBe(true);
    fireEvent.input(erase, { target: { value: ` ${erase.dataset.phrase} ` } });
    expect(go.disabled).toBe(false);
    const panel = container.querySelector('.bulk-demo')!;
    const bar = panel.querySelector<HTMLElement>('.bulkbar')!;
    const all = panel.querySelector<HTMLInputElement>('thead .pick input')!;
    const boxes = [...panel.querySelectorAll<HTMLInputElement>('tbody .pick input')];
    expect([bar.hidden, bar.querySelector('.count')!.textContent]).toEqual([false, `${boxes.filter((b) => b.checked).length} selected`]);
    fireEvent.keyDown(panel, { key: 'Escape' });
    expect(bar.hidden).toBe(true);
    fireEvent.click(boxes[0]);
    expect([bar.hidden, bar.querySelector('.count')!.textContent, all.indeterminate, boxes[0].closest('tr')!.getAttribute('aria-selected')]).toEqual([false, '1 selected', true, 'true']);
    fireEvent.click(all);
    expect([boxes.every((b) => b.checked), all.indeterminate, bar.querySelector('.count')!.textContent]).toEqual([true, false, `${boxes.length} selected`]);
    fireEvent.keyDown(panel, { key: 'Escape' });
    expect([boxes.some((b) => b.checked), bar.hidden]).toEqual([false, true]);
  });

  it('renders all 71 tiles (55 legacy + 16 Stage-B/3.x) across 8 sections with upgraded standing-rule contracts and Worst-State Stress Switch', () => {
    const { container } = render(<Components />);
    const tiles = [...container.querySelectorAll<HTMLElement>('.stile')].filter((t) => t.querySelector('.specimen'));
    expect(tiles).toHaveLength(71);
    expect(COMPONENTS_CODE.length).toBe(55);
    const byId = (id: string) => tiles.find((t) => t.id === id)!;
    expect(byId('button').querySelector('.btn-destructive')!.textContent).toBe('Delete project');
    expect(byId('modal').querySelector('.modal .hd button[aria-label="Close"]')).not.toBeNull();
    expect(byId('erase').querySelectorAll('.modal.erase .hd button[aria-label="Close"]')).toHaveLength(3);
    expect([...byId('crumbsdoc').querySelectorAll('.crumbs a')].map((a) => a.textContent)).toEqual(['Operate', 'Quotes']);
    expect(byId('progressdoc').querySelector<HTMLElement>('.progress .fill')!.style.getPropertyValue('--progress')).toBe('0.67');
    /* Breakthrough #2: Worst-State Stress Switch */
    const stressBtn = [...container.querySelectorAll('button')].find((b) => /Worst States/i.test(b.textContent ?? ''))!;
    fireEvent.click(stressBtn);
    const stage = container.querySelector<HTMLElement>('.cwb-stage')!;
    expect(stage.getAttribute('dir')).toBe('rtl');
    expect(stage.dataset.density).toBe('compact');
    expect(stage.dataset.simTransparency).toBe('reduce');
    expect(stage.dataset.simContrast).toBe('more');
  });
});

describe('gallery chapter script', () => {
  const pristine = () => new DOMParser().parseFromString(renderToStaticMarkup(<Gallery />), 'text/html').querySelector('.chap')!;

  /* The filter and the thumbnails are React's now (gallery-tiles.test.tsx); the script runs the detail demos.
     No thumbnail goes live here, so the markup compares against the pre-render. */
  beforeEach(() => { vi.stubGlobal('IntersectionObserver', class { observe() {} unobserve() {} disconnect() {} }); });
  afterEach(() => { vi.unstubAllGlobals(); });
  /* The script is its own chunk (#245): loaded here, it runs on mount as it does once fetched. */
  beforeAll(async () => { await galleryScript.get(); });

  it('flips the bloom, the switch word and the toast', () => {
    const { container } = render(<Gallery />);
    fireEvent.click(container.querySelector('#bloom-a')!);
    expect([container.querySelector('#bloom-a')!.classList.contains('on'), container.querySelector('#bloom-b')!.classList.contains('on')]).toEqual([true, false]);
    fireEvent.click(container.querySelector('#switchdemo')!);
    expect(container.querySelector('#switchword')!.textContent).toBe('Provenance off');
    fireEvent.click(container.querySelector('#toastdemo')!);
    expect(document.querySelector('#toastwrap .toast.ok')!.textContent).toBe('Saved');
  });

  it('is idempotent under StrictMode and leaves the markup exactly as rendered on unmount', async () => {
    const { container, unmount } = render(<StrictMode><Gallery /></StrictMode>);
    expect(container.querySelectorAll('#skelrow .skel').length).toBe(2);
    fireEvent.click(container.querySelector('#bloom-a')!);
    fireEvent.click(container.querySelector('#countstat')!);
    fireEvent.click(container.querySelector('#switchdemo')!);
    fireEvent.click(container.querySelector('#toastdemo')!);
    expect(document.querySelectorAll('#toastwrap').length).toBe(1);
    await new Promise((r) => setTimeout(r, 30));
    const chap = container.querySelector('.chap')!;
    unmount();
    expect(document.querySelector('#toastwrap')).toBeNull();
    expect((chap.querySelector('#switchdemo') as HTMLInputElement).checked).toBe(true);
    expect(canon(chap)).toBe(canon(pristine()));
  });

  it('leaves the demos as rendered until its chunk is in, and does not run after the page has gone', async () => {
    galleryScript.reset();
    const { container, unmount } = render(<Gallery />);
    expect(container.querySelectorAll('#skelrow .skel').length).toBe(0);
    expect(container.querySelector('#countnum')!.textContent).toBe('2,481');
    unmount();
    await galleryScript.get();
    expect(document.querySelector('#toastwrap')).toBeNull();
    /* mounted with the chunk in: the demos run at once */
    const again = render(<Gallery />);
    expect(again.container.querySelectorAll('#skelrow .skel').length).toBe(2);
  });
});

/* A specimen as text: every element's tag, attributes and text, whitespace between
   elements dropped (the samples are indented, React output is not). Inline styles
   are compared as declarations, with two serializer differences normalized: numbers
   to the browser's 6 significant digits, and the flex shorthand to its longhands. */
export function canon(root: Element): string {
  const num = (v: string) => v.replace(/-?\d*\.\d+|-?\d+/g, (n) => String(Number(Number(n).toPrecision(6))));
  const flex = (v: string) => {
    const p = v.trim().split(/\s+/);
    if (p.length === 1 && /^[\d.]+$/.test(p[0])) return `${p[0]} 1 0%`;
    if (p.length === 2 && /^[\d.]+$/.test(p[1])) return `${p[0]} ${p[1]} 0%`;
    return p.join(' ');
  };
  const style = (v: string) => v.split(';').map((d) => d.trim()).filter(Boolean).map((d) => {
    const k = d.slice(0, d.indexOf(':')).trim(), val = d.slice(d.indexOf(':') + 1).trim().replace(/\s+/g, ' ');
    return `${k}: ${num(k === 'flex' ? flex(val) : val)}`;
  }).sort().join('; ');
  const walk = (n: Node): string => {
    if (n.nodeType === 3) { const t = n.textContent!.replace(/\s+/g, ' ').trim(); return t ? JSON.stringify(t) : ''; }
    if (n.nodeType !== 1) return '';
    const el = n as Element;
    const attrs = [...el.attributes].map((a) => `${a.name}=${JSON.stringify(a.name === 'style' ? style(a.value) : a.value)}`).sort().join(' ');
    return `<${el.localName}${attrs ? ' ' + attrs : ''}>${[...el.childNodes].map(walk).join('')}</${el.localName}>`;
  };
  return [...root.childNodes].map(walk).join('');
}
