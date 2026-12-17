// Tenant dock (issue 251), measured in headless Chrome on the built /components page: the two
// specimens after Account capsule, the dock beside the expanded sidebar (#dock) and beside the
// rail (#dock-rail). At 1440 the column is 72px, tiles are 48px square and 12px from the card,
// the first tile starts on the card's content line, and the main column sits beside the sidebar. At 899 and 375 the dock is not displayed and the
// shell lays out as the shell without a dock (#shell, #shell-rail) does. Colours are read from
// computed styles in both schemes.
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
      const tiles = [...dock.querySelectorAll('.cdock-tile')];
      const head = side.querySelector('.switcher');
      const sideStyle = getComputedStyle(side);
      out.dock = {
        display: ds.display, position: ds.position, background: rgb(ds.backgroundColor)[3], ...rel(box(dock)),
        children: [...root.children].map((e) => e.className.split(' ')[0]),
        tiles: tiles.map((t) => ({ name: t.getAttribute('aria-label'), current: t.getAttribute('aria-current'), ...rel(box(t)), radius: getComputedStyle(t).borderTopLeftRadius })),
        marks: tiles.map((t) => { const m = t.querySelector('.otile'); const g = m.querySelector('svg, img'); const ms = getComputedStyle(m); return { init: m.classList.contains('init'), width: m.getBoundingClientRect().width, height: m.getBoundingClientRect().height, glyph: g ? g.getBoundingClientRect().width : null, fill: rgb(ms.backgroundColor), ink: rgb(ms.color), font: ms.fontSize + ' ' + ms.fontWeight, text: m.textContent }; }),
        pill: (() => { const t = tiles.find((x) => x.getAttribute('aria-current') === 'true'); if (!t) return null; const p = getComputedStyle(t, '::before'); const tb = rel(box(t)); return { content: p.content, width: px(p.width), height: px(p.height), left: tb.left + px(p.left), top: tb.top + px(p.top), tileMid: tb.top + tb.height / 2, radius: px(p.borderTopLeftRadius), fill: rgb(p.backgroundColor) }; })(),
        idle: tiles.filter((t) => t.getAttribute('aria-current') !== 'true').map((t) => getComputedStyle(t, '::before').content),
        cardContentTop: rel(box(side)).top + px(sideStyle.borderTopWidth) + px(sideStyle.paddingTop),
        headTop: rel(box(head)).top,
        listScroll: (() => { const l = dock.querySelector('.cdock-list'); return { scrollWidth: l.scrollWidth, clientWidth: l.clientWidth, scrollHeight: l.scrollHeight, clientHeight: l.clientHeight }; })(),
      };
    }
    return out;
  };
  const dockGrid = document.querySelector('#dock')?.closest('.wgrid.sgrid') ?? document.querySelector('[data-chapter="components"] .wgrid.sgrid');
  return JSON.stringify({
    studio: !!document.querySelector('#studio-root .studio'),
    order: [...document.querySelectorAll('[data-chapter="components"] .wgrid.sgrid > section.stile')].map((t) => t.id),
    gridWidth: dockGrid.getBoundingClientRect().width,
    canvas: rgb(getComputedStyle(document.querySelector('#dock .shellframe')).backgroundColor),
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
  test(`at 1440, sidebar ${state}: the dock is a 72px column on the canvas, a direct child of the shell before the sidebar`, { timeout: 120000 }, async () => {
    const { dock, side, tracks } = (await probe(1440)).shells[id];
    assert.ok(dock, `#${id} has no nav.cdock`);
    assert.deepEqual(dock.children, ['skip', 'cdock', 'cside', 'cmain', 'railtip']);
    assert.notEqual(dock.display, 'none');
    assert.equal(dock.position, 'sticky');
    assert.ok(near(dock.width, 72), `dock is ${dock.width}px wide`);
    assert.ok(near(dock.left, 0), `dock starts ${dock.left}px from the frame edge`);
    assert.equal(dock.background, 0, 'the column has no surface of its own');
    assert.equal(tracks, 3);
    assert.equal(side.collapsed, state === 'collapsed');
    assert.ok(near(side.width, sideWidth), `sidebar is ${side.width}px`);
    assert.ok(dock.listScroll.scrollWidth <= dock.listScroll.clientWidth && dock.listScroll.scrollHeight <= dock.listScroll.clientHeight, 'four tiles do not scroll the list');
  });

  test(`at 1440, sidebar ${state}: tiles are 48px square, 12px from the edge and from the card, 8px apart, the first on the card's content line`, { timeout: 120000 }, async () => {
    const { dock, side } = (await probe(1440)).shells[id];
    assert.deepEqual(dock.tiles.map((t) => t.name), ['Halden Group', 'VERSEVA', 'Meridian Holdings', 'Saltmarsh Partners']);
    for (const t of dock.tiles) {
      assert.ok(near(t.width, 48) && near(t.height, 48), `${t.name} is ${t.width} by ${t.height}`);
      assert.ok(near(t.left, 12), `${t.name} sits ${t.left}px from the viewport-side edge`);
      assert.ok(near(side.left - t.right, 12), `${t.name} sits ${side.left - t.right}px from the sidebar card`);
      assert.equal(t.radius, '10px');
    }
    for (let i = 1; i < dock.tiles.length; i++) assert.ok(near(dock.tiles[i].top - dock.tiles[i - 1].bottom, 8), `gap under ${dock.tiles[i - 1].name}: ${dock.tiles[i].top - dock.tiles[i - 1].bottom}px`);
    assert.equal(side.marginLeft, 0, 'the card drops its leading margin beside the dock');
    /* The card's inset (12), its border (1) and its padding (12). Exact: 1px off is a visible step beside the switcher's fill. */
    assert.ok(near(dock.cardContentTop, 25, 0.01) && near(dock.headTop, dock.cardContentTop, 0.01), `the card's content line is at ${dock.cardContentTop}, the switcher at ${dock.headTop}`);
    assert.ok(near(dock.tiles[0].top, dock.cardContentTop, 0.01), `first tile top ${dock.tiles[0].top} against the card's content line ${dock.cardContentTop}`);
  });

  test(`at 1440, sidebar ${state}: marks fill the tile, the logo glyph is 28px, initials are 13px at 800`, { timeout: 120000 }, async () => {
    const { dock } = (await probe(1440)).shells[id];
    for (const m of dock.marks) assert.ok(near(m.width, 48) && near(m.height, 48), `mark is ${m.width} by ${m.height}`);
    assert.deepEqual(dock.marks.map((m) => m.init), [false, false, true, true]);
    for (const m of dock.marks.slice(0, 2)) assert.ok(near(m.glyph, 28), `logo glyph is ${m.glyph}px`);
    assert.deepEqual(dock.marks.slice(2).map((m) => [m.text, m.font]), [['MH', '13px 800'], ['SP', '13px 800']]);
  });

  test(`at 1440, sidebar ${state}: one pill, 4 by 24, on the column's leading edge, centred on the active tile`, { timeout: 120000 }, async () => {
    const { dock } = (await probe(1440)).shells[id];
    const p = dock.pill;
    assert.ok(p, 'no active tile');
    assert.equal(dock.tiles.filter((t) => t.current === 'true').length, 1);
    assert.equal(dock.tiles[0].current, 'true');
    assert.equal(p.content, '""');
    assert.ok(near(p.width, 4) && near(p.height, 24), `pill is ${p.width} by ${p.height}`);
    assert.ok(near(p.left, 0), `pill starts ${p.left}px from the column edge`);
    assert.ok(near(p.top + p.height / 2, p.tileMid), `pill centre ${p.top + p.height / 2} against tile centre ${p.tileMid}`);
    assert.ok(p.radius >= 2, 'the pill is fully rounded');
    assert.deepEqual(dock.idle, ['none', 'none', 'none'], 'inactive tiles draw no pill');
  });

  test(`at 1440, sidebar ${state}: the main column sits beside the sidebar, not under the dock, and is one dock narrower than without one`, { timeout: 120000 }, async () => {
    const r = await probe(1440);
    const { dock, side, main, inner } = r.shells[id];
    const plain = r.shells[bare];
    assert.ok(near(side.left, dock.right), `the card starts at ${side.left}, the dock ends at ${dock.right}`);
    assert.ok(near(main.left, side.right), `main starts at ${main.left}, the card ends at ${side.right}`);
    assert.ok(near(main.left, 72 + sideWidth), `main starts at ${main.left}`);
    assert.ok(near(main.top, 0), `main top at ${main.top}: it wrapped under the dock`);
    assert.ok(near(main.right, inner.width), `main ends at ${main.right} of ${inner.width}`);
    /* Without a dock: 12px inset, then the card. With one: 72px of dock, then the card. */
    assert.equal(plain.dock, undefined);
    assert.equal(plain.tracks, 2);
    assert.equal(plain.side.marginLeft, 12, 'the shell without a dock keeps its inset');
    assert.ok(near(plain.main.left, 12 + sideWidth), `without a dock main starts at ${plain.main.left}`);
    assert.ok(near(plain.main.width - main.width, 60), `main is ${plain.main.width - main.width}px narrower beside a dock, wants 72 - 12`);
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
  test(`${scheme}: every tile is one plate; initials and the logo glyph on it, and the pill on the canvas, hold 4.5:1`, { timeout: 120000 }, async () => {
    const r = await probe(1440, scheme);
    for (const id of ['dock', 'dock-rail']) {
      const { dock } = r.shells[id];
      const found = dock.marks.map((m, i) => [dock.tiles[i].name, ratio(m.ink, m.fill)]).concat([['pill', ratio(dock.pill.fill, r.canvas)]]);
      console.log(`${scheme} #${id}: ${found.map(([n, v]) => `${n} ${v.toFixed(2)}`).join(', ')}`);
      assert.deepEqual(found.filter(([, v]) => v < 4.5).map(([n, v]) => `${n}: ${v.toFixed(2)}`), []);
      for (const m of dock.marks) assert.equal(m.fill[3], 255, 'tile fills are opaque');
      for (const m of dock.marks) assert.deepEqual(m.fill, dock.marks[0].fill, `${m.text || 'a logo tile'} sits on its own fill: the logo and initials forms share one`);
      assert.notDeepEqual(dock.marks[0].fill.slice(0, 3), r.canvas.slice(0, 3), 'the plate is not the canvas');
    }
  });
}
