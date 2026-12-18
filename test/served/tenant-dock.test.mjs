// Tenant dock (3.3.0 Floating Morph-Capsule), measured in headless Chrome on the built /components
// page: the two specimens after Account capsule, the dock beside the expanded sidebar (#dock) and
// beside the rail (#dock-rail). At 1440 the transparent host column is 56px (12px inset + 44px Z2
// floating capsule), tiles are concentric 34px squares (r=11px inside r=16px capsule), the active
// tile renders as a solid inverted squircle with no overhanging ::before edge pill, and an 8px
// seam separates the capsule from .cside. At 899 and 375 the dock is not displayed and the shell
// lays out identically to #shell / #shell-rail.
// Runs after `npm run studio:build && npm run assemble` (npm run test:served).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './chrome.mjs';

let run;
before(async () => { run = await start(); });
after(async () => { await run?.stop(); });

const PROBE = `(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  await sleep(1200);
  document.getAnimations().forEach((a) => { try { a.finish(); } catch (e) {} });
  await sleep(300);
  const box = (el) => { const r = el.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height }; };
  const px = (v) => parseFloat(v);
  /* A colour as the browser resolved it, drawn to one canvas pixel, so color-mix() and any notation read the same. */
  const cv = document.createElement('canvas'); cv.width = cv.height = 1;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  const rgb = (css) => { ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = css; ctx.fillRect(0, 0, 1, 1); const d = ctx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3]]; };
  const shell = (id) => {
    const tile = document.querySelector('#' + id);
    if (!tile) return null;
    const frame = tile.querySelector('.shellframe');
    const root = frame.querySelector('.cshell');
    const dock = root.querySelector(':scope > nav.cdock');
    const side = root.querySelector(':scope > .cside');
    const main = root.querySelector(':scope > .cmain');
    const fs = getComputedStyle(frame);
    const inner = { left: frame.getBoundingClientRect().left + px(fs.borderLeftWidth), top: frame.getBoundingClientRect().top + px(fs.borderTopWidth), width: frame.clientWidth, height: frame.clientHeight };
    const rel = (b) => ({ left: b.left - inner.left, right: b.right - inner.left, top: b.top - inner.top, bottom: b.bottom - inner.top, width: b.width, height: b.height });
    const out = {
      inner: { width: inner.width, height: inner.height },
      tracks: getComputedStyle(root).gridTemplateColumns.split(' ').length,
      side: { display: getComputedStyle(side).display, ...rel(box(side)), marginLeft: px(getComputedStyle(side).marginLeft), collapsed: side.hasAttribute('data-collapsed') },
      main: rel(box(main)),
      tileSpan: tile.getBoundingClientRect().width,
    };
    if (dock) {
      const ds = getComputedStyle(dock);
      const list = dock.querySelector('.cdock-list');
      const ls = getComputedStyle(list);
      const tiles = [...dock.querySelectorAll('.cdock-tile')];
      out.dock = {
        display: ds.display,
        position: ds.position,
        background: rgb(ds.backgroundColor)[3],
        backdropFilter: ds.backdropFilter,
        ...rel(box(dock)),
        children: [...root.children].map((e) => e.className.split(' ')[0]),
        capsule: {
          ...rel(box(list)),
          radius: ls.borderTopLeftRadius,
          backdropFilter: ls.backdropFilter,
          fill: rgb(ls.backgroundColor),
        },
        tiles: tiles.map((t) => {
          const ts = getComputedStyle(t);
          return {
            name: t.getAttribute('aria-label'),
            current: t.getAttribute('aria-current'),
            ...rel(box(t)),
            radius: ts.borderTopLeftRadius,
            fill: rgb(ts.backgroundColor),
            ink: rgb(ts.color),
            before: getComputedStyle(t, '::before').content,
          };
        }),
        marks: tiles.map((t) => {
          const m = t.querySelector('.otile');
          const g = m.querySelector('svg, img');
          const ms = getComputedStyle(m);
          return {
            init: m.classList.contains('init'),
            width: m.getBoundingClientRect().width,
            height: m.getBoundingClientRect().height,
            glyph: g ? g.getBoundingClientRect().width : null,
            fill: rgb(ms.backgroundColor),
            ink: rgb(ms.color),
            font: ms.fontSize + ' ' + ms.fontWeight,
            text: m.textContent,
          };
        }),
        listScroll: { scrollWidth: list.scrollWidth, clientWidth: list.clientWidth, scrollHeight: list.scrollHeight, clientHeight: list.clientHeight },
      };
    }
    return out;
  };
  const dockGrid = document.querySelector('#dock')?.closest('.wgrid.sgrid') ?? document.querySelector('[data-chapter="components"] .wgrid.sgrid');
  const rootStyle = getComputedStyle(document.documentElement);
  return JSON.stringify({
    studio: !!document.querySelector('#studio-root .studio'),
    order: [...document.querySelectorAll('[data-chapter="components"] .wgrid.sgrid > section.stile')].map((t) => t.id),
    gridWidth: dockGrid.getBoundingClientRect().width,
    canvas: rgb(getComputedStyle(document.querySelector('#dock .shellframe')).backgroundColor),
    z2Solid: rgb(rootStyle.getPropertyValue('--glass-z2-solid').trim()),
    vw: innerWidth, sw: document.documentElement.scrollWidth,
    shells: Object.fromEntries(['shell', 'shell-rail', 'dock', 'dock-rail'].map((id) => [id, shell(id)])),
  });
})()`;

const seen = {};
const probe = async (width, scheme = 'light') => {
  const key = `${width} ${scheme}`;
  if (!seen[key]) {
    const page = await run.page({ width, height: 900, scheme, reducedMotion: true });
    await page.goto('/components');
    seen[key] = JSON.parse(await page.evaluate(PROBE));
    await page.close();
    assert.ok(seen[key].studio, 'not the studio shell');
  }
  return seen[key];
};
const near = (a, b, slack = 0.5) => Math.abs(a - b) <= slack;
const lin = (c) => { const x = c / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; };
const lum = (c) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
const ratio = (a, b) => { const x = lum(a); const y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
/* The specimen and the shell it is measured against: same sidebar state, no dock. */
const PAIRS = [['dock', 'shell', 'expanded', 252], ['dock-rail', 'shell-rail', 'collapsed', 72]];

test('/components shows the two dock tiles after Account capsule, each spanning the grid at 1440', { timeout: 120000 }, async () => {
  const r = await probe(1440);
  const at = r.order.indexOf('capsule');
  assert.deepEqual(r.order.slice(at, at + 4), ['capsule', 'dock', 'dock-rail', 'topbar']);
  for (const id of ['dock', 'dock-rail']) assert.ok(near(r.shells[id].tileSpan, r.gridWidth, 1), `#${id} is ${r.shells[id].tileSpan}px of a ${r.gridWidth}px grid: its row has an empty column`);
});

for (const [id, bare, state, sideWidth] of PAIRS) {
  test(`at 1440, sidebar ${state}: the dock is a 56px transparent host holding a 44px Z2 floating capsule`, { timeout: 120000 }, async () => {
    const { dock, side, tracks } = (await probe(1440)).shells[id];
    assert.ok(dock, `#${id} has no nav.cdock`);
    assert.deepEqual(dock.children, ['skip', 'cdock', 'cside', 'cmain', 'railtip']);
    assert.notEqual(dock.display, 'none');
    assert.equal(dock.position, 'sticky');
    assert.ok(near(dock.width, 56), `dock is ${dock.width}px wide`);
    assert.ok(near(dock.left, 0), `dock starts ${dock.left}px from the frame edge`);
    assert.equal(dock.background, 0, 'the host column is transparent');
    assert.equal(dock.backdropFilter, 'none', 'the host column carries no backdrop-filter');
    assert.ok(near(dock.capsule.width, 44), `capsule is ${dock.capsule.width}px wide`);
    assert.ok(near(dock.capsule.left, 12), `capsule starts ${dock.capsule.left}px from the frame edge`);
    assert.ok(near(dock.capsule.top, side.top), `capsule top ${dock.capsule.top} aligns flush with sidebar top ${side.top}`);
    assert.equal(dock.capsule.radius, '16px');
    assert.match(dock.capsule.backdropFilter, /blur\(/, 'capsule carries Z2 backdrop blur');
    assert.ok(dock.capsule.height < side.height, 'capsule hugs 4 tiles leaving open canvas below');
    assert.equal(tracks, 3);
    assert.equal(side.collapsed, state === 'collapsed');
    assert.ok(near(side.width, sideWidth), `sidebar is ${side.width}px`);
    assert.ok(dock.listScroll.scrollWidth <= dock.listScroll.clientWidth && dock.listScroll.scrollHeight <= dock.listScroll.clientHeight, 'four tiles do not scroll the list');
  });

  test(`at 1440, sidebar ${state}: tiles are concentric 34px squares (r=11px), 4px apart, with an 8px seam to the sidebar`, { timeout: 120000 }, async () => {
    const { dock, side } = (await probe(1440)).shells[id];
    assert.deepEqual(dock.tiles.map((t) => t.name), ['Halden Group', 'VERSEVA', 'Meridian Holdings', 'Saltmarsh Partners']);
    for (const t of dock.tiles) {
      assert.ok(near(t.width, 34) && near(t.height, 34), `${t.name} is ${t.width} by ${t.height}`);
      assert.ok(near(t.left, dock.capsule.left + 5), `${t.name} sits ${t.left}px in (5px concentric inset inside 16px capsule)`);
      assert.equal(t.radius, '11px');
      assert.equal(t.before, 'none', `${t.name} draws no overhanging ::before edge pill`);
    }
    for (let i = 1; i < dock.tiles.length; i++) assert.ok(near(dock.tiles[i].top - dock.tiles[i - 1].bottom, 4), `gap under ${dock.tiles[i - 1].name}: ${dock.tiles[i].top - dock.tiles[i - 1].bottom}px`);
    assert.equal(side.marginLeft, 8, '8px breathing seam between dock and sidebar');
    assert.ok(near(side.left - dock.capsule.right, 8), `seam between capsule (${dock.capsule.right}) and sidebar (${side.left})`);
    assert.ok(near(dock.tiles[0].top, dock.capsule.top + 5), `first tile top ${dock.tiles[0].top} sits 5px inside capsule top ${dock.capsule.top}`);
  });

  test(`at 1440, sidebar ${state}: marks are 34px concentric boxes, logo glyphs are 18px, initials are 12px at 700`, { timeout: 120000 }, async () => {
    const { dock } = (await probe(1440)).shells[id];
    for (const m of dock.marks) assert.ok(near(m.width, 34) && near(m.height, 34), `mark is ${m.width} by ${m.height}`);
    assert.deepEqual(dock.marks.map((m) => m.init), [false, false, true, true]);
    for (const m of dock.marks.slice(0, 2)) assert.ok(near(m.glyph, 18), `logo glyph is ${m.glyph}px`);
    assert.deepEqual(dock.marks.slice(2).map((m) => [m.text, m.font]), [['MH', '12px 700'], ['SP', '12px 700']]);
  });

  test(`at 1440, sidebar ${state}: the main column sits beside the sidebar, 52px narrower than without a dock`, { timeout: 120000 }, async () => {
    const r = await probe(1440);
    const { dock, side, main, inner } = r.shells[id];
    const plain = r.shells[bare];
    assert.ok(near(side.left, dock.right + 8), `the card starts at ${side.left}, dock ends at ${dock.right} plus 8px seam`);
    assert.ok(near(main.left, side.right), `main starts at ${main.left}, the card ends at ${side.right}`);
    assert.ok(near(main.left, 64 + sideWidth), `main starts at ${main.left}`);
    assert.ok(near(main.top, 0), `main top at ${main.top}: it wrapped under the dock`);
    assert.ok(near(main.right, inner.width), `main ends at ${main.right} of ${inner.width}`);
    assert.equal(plain.dock, undefined);
    assert.equal(plain.tracks, 2);
    assert.equal(plain.side.marginLeft, 12, 'the shell without a dock keeps its inset');
    assert.ok(near(plain.main.left, 12 + sideWidth), `without a dock main starts at ${plain.main.left}`);
    assert.ok(near(plain.main.width - main.width, 52), `main is ${plain.main.width - main.width}px narrower beside a dock, wants 64 - 12`);
    assert.ok(near(side.top, plain.side.top) && near(side.height, plain.side.height), 'the card keeps its top and height');
  });
}

for (const width of [899, 375]) {
  for (const [id, bare, state] of PAIRS) {
    test(`at ${width}, sidebar ${state}: the dock is not displayed and the shell lays out as it does without one`, { timeout: 120000 }, async () => {
      const r = await probe(width);
      const { dock, side, main, tracks, inner } = r.shells[id];
      const plain = r.shells[bare];
      assert.equal(dock.display, 'none');
      assert.equal(dock.width, 0);
      assert.equal(side.display, 'none');
      assert.equal(tracks, 1);
      assert.ok(near(main.left, 0) && near(main.width, inner.width), `main is ${main.width}px at ${main.left} in a ${inner.width}px frame`);
      assert.deepEqual({ tracks, side: side.display, left: main.left, top: main.top, width: main.width }, { tracks: plain.tracks, side: plain.side.display, left: plain.main.left, top: plain.main.top, width: plain.main.width });
    });
  }
}

test('/components at 375: the page does not scroll sideways and both dock tiles stay inside it', { timeout: 120000 }, async () => {
  const r = await probe(375);
  assert.ok(r.sw <= r.vw, `the page is ${r.sw}px wide in a ${r.vw}px viewport`);
  for (const id of ['dock', 'dock-rail']) assert.ok(r.shells[id].tileSpan <= r.vw, `#${id} is ${r.shells[id].tileSpan}px wide`);
});

for (const scheme of ['light', 'dark']) {
  test(`${scheme}: active tile is a solid inverted squircle (>= 4.5:1) and borderless inactive tiles clear 4.5:1 on the Z2 capsule`, { timeout: 120000 }, async () => {
    const r = await probe(1440, scheme);
    for (const id of ['dock', 'dock-rail']) {
      const { dock } = r.shells[id];
      const active = dock.tiles.find((t) => t.current === 'true');
      assert.ok(active, 'one active tile');
      assert.equal(dock.tiles.filter((t) => t.current === 'true').length, 1);
      assert.equal(active.fill[3], 255, 'active tile fill is opaque');
      assert.ok(ratio(active.ink, active.fill) >= 4.5, `active contrast ${ratio(active.ink, active.fill).toFixed(2)}`);
      for (const t of dock.tiles.filter((x) => x.current !== 'true')) {
        assert.equal(t.fill[3], 0, `${t.name} is borderless transparent at rest`);
        assert.ok(ratio(t.ink, r.z2Solid) >= 4.5, `${t.name} contrast ${ratio(t.ink, r.z2Solid).toFixed(2)} on Z2 surface`);
      }
    }
  });
}
