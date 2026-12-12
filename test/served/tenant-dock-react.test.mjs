// Tenant dock (issue 251), the React part in headless Chrome: what jsdom cannot see. The console
// shell with a dock (test/fixtures/tenant-dock-page.tsx) is bundled from this repo's react/ with
// the studio's esbuild and React, and served beside out/ by the harness, with tokens.css and
// components.css inline. Two promises are measured here:
//   - bringing the active tile into view moves the dock's list and nothing else, never the page;
//   - a tenant's name in the tip stays inside the 220px cap and stops at three lines, and in
//     forced colours the tip has one even edge, not a bar above and below its text.
// Runs after `npm run studio:build && npm run assemble` (npm run test:served).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { start, root } from './chrome.mjs';

const URL_PATH = '/__tenant-dock-react';
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');

async function html() {
  const studio = path.join(root, 'studio');
  const { build } = await import(path.join(studio, 'node_modules/esbuild/lib/main.js'));
  const res = await build({
    entryPoints: [path.join(root, 'test/fixtures/tenant-dock-page.tsx')], bundle: true, write: false, format: 'iife', jsx: 'automatic',
    nodePaths: [path.join(studio, 'node_modules')], define: { 'process.env.NODE_ENV': '"production"' }, logLevel: 'error',
  });
  const js = res.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
  /* The reset is the one every surface in this repo ships; a test can switch it off to stand in for a host without one. */
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Tenant dock, React</title>
<style>${read('tokens.css')}</style><style>${read('components.css')}</style>
<style id="reset">*{margin:0;box-sizing:border-box}</style>
<style>body{margin:0;background:var(--bg);color:var(--text-1);font-family:var(--font-sans)}[data-tall]{height:3000px}</style></head>
<body><div id="app"></div><div data-tall="after" hidden></div><script>${js}</script></body></html>`;
}

let run;
before(async () => { run = await start({ extra: { [URL_PATH]: await html() } }); });
after(async () => { await run?.stop(); });

const SETTLE = `new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 120))))`;
async function open(setup, { scheme = 'dark' } = {}) {
  const page = await run.page({ width: 1440, height: 900, scheme, reducedMotion: true });
  await page.goto(URL_PATH);
  await page.evaluate(`(async () => { window.mountDock(${JSON.stringify(setup)}); await ${SETTLE}; })()`);
  return page;
}

/* Where the page, the list and the active tile are. inBox: the tile is whole inside the list's box. */
const WHERE = `(() => {
  const list = document.querySelector('.cdock-list');
  const tile = list.querySelector('[aria-current="true"]');
  const b = list.getBoundingClientRect();
  const r = tile ? tile.getBoundingClientRect() : null;
  return { pageY: scrollY, pageX: scrollX, listTop: list.scrollTop, listMax: list.scrollHeight - list.clientHeight, current: tile && tile.getAttribute('aria-label'),
    above: r ? r.top - b.top : null, below: r ? b.bottom - r.bottom : null, inBox: !!r && r.top >= b.top - 0.01 && r.bottom <= b.bottom + 0.01 };
})()`;
const where = async (page) => JSON.parse(await page.evaluate(`JSON.stringify(${WHERE})`));
const act = (page, js) => page.evaluate(`(async () => { ${js}; await ${SETTLE}; })()`);

test('30 tenants: the list scrolls, the page does not, and the active tile far down the list is in view on mount', { timeout: 120000 }, async () => {
  const page = await open({ count: 30, currentId: 't25' });
  const w = await where(page);
  await page.close();
  assert.ok(w.listMax > 0, 'the list has more tiles than fit');
  assert.equal(w.current, 'Meridian Holdings 5');
  assert.ok(w.listTop > 0 && w.inBox, `list at ${w.listTop}, tile ${w.above}px under the top edge and ${w.below}px over the bottom edge`);
  assert.ok(Math.abs(w.below - 4) < 0.01, `the tile sits ${w.below}px above the list's edge, wants the 4px its focus ring needs`);
  assert.deepEqual([w.pageX, w.pageY], [0, 0], 'the page did not move');
});

/* Sections (issue 259): where the divider and the pinned tile land, against the sidebar card. */
const PLACES = `(() => {
  const r = (el) => el.getBoundingClientRect();
  const dock = r(document.querySelector('.cdock'));
  const card = document.querySelector('.cside');
  const cs = getComputedStyle(card);
  const c = r(card);
  const px = (v) => parseFloat(v) || 0;
  const tiles = [...document.querySelectorAll('.cdock-list .cdock-tile')].map(r);
  const sep = document.querySelector('.cdock-sep');
  const s = sep ? r(sep) : null;
  const pin = document.querySelector('.cdock-end .cdock-tile');
  const p = pin ? r(pin) : null;
  return { vh: innerHeight, cardContentBottom: c.bottom - px(cs.borderBottomWidth) - px(cs.paddingBottom), cardContentTop: c.top + px(cs.borderTopWidth) + px(cs.paddingTop),
    first: tiles[0] ? tiles[0].top : null, sep: s && { w: s.width, h: s.height, mid: s.left + s.width / 2, above: s.top - tiles[0].bottom, below: tiles[1].top - s.bottom, bg: getComputedStyle(sep).backgroundColor },
    tileMid: tiles[0] ? tiles[0].left + tiles[0].width / 2 : null, dockMid: dock.left + dock.width / 2,
    pin: p && { top: p.top, bottom: p.bottom, left: p.left, mid: p.left + p.width / 2 }, listBottom: r(document.querySelector('.cdock-list')).bottom };
})()`;

test('sections: the divider sits centred between the top and main tiles, and the pinned tile ends on the sidebar card\'s bottom content line', { timeout: 120000 }, async () => {
  const page = await open({ count: 6, currentId: 't5', sections: { t0: 'top', t5: 'bottom' } });
  const w = JSON.parse(await page.evaluate(`JSON.stringify(${PLACES})`));
  await page.close();
  assert.ok(Math.abs(w.first - w.cardContentTop) < 0.01, `the first tile starts on the card's content line as before: ${w.first} vs ${w.cardContentTop}`);
  assert.deepEqual([w.sep.w, w.sep.h], [24, 1], 'a 24 by 1 divider');
  assert.ok(Math.abs(w.sep.mid - w.tileMid) < 0.01, 'centred on the tiles');
  assert.deepEqual([w.sep.above, w.sep.below], [12, 12], 'the tile gap plus s-1 on each side');
  assert.notEqual(w.sep.bg, 'rgba(0, 0, 0, 0)', 'the divider is drawn');
  assert.ok(Math.abs(w.pin.bottom - w.cardContentBottom) < 0.01, `the pinned tile ends at ${w.pin.bottom}, the card's content ends at ${w.cardContentBottom}`);
  assert.ok(Math.abs(w.pin.mid - w.tileMid) < 0.01, 'the pinned tile is in the same column as the others');
  assert.ok(w.pin.top >= w.listBottom, 'the pinned tile sits below the scroll list, never inside it');
});

test('sections: with 30 tenants the list scrolls and the pinned tile stays at the foot, in view', { timeout: 120000 }, async () => {
  const page = await open({ count: 30, currentId: 't29', sections: { t0: 'top', t29: 'bottom' } });
  const w = JSON.parse(await page.evaluate(`JSON.stringify(${PLACES})`));
  const scroll = JSON.parse(await page.evaluate(`JSON.stringify((() => { const l = document.querySelector('.cdock-list'); return { max: l.scrollHeight - l.clientHeight, top: l.scrollTop, pageY: scrollY }; })())`));
  await page.close();
  assert.ok(scroll.max > 0, 'the scroll list overflows');
  assert.equal(scroll.top, 0, 'a current pinned tile does not scroll the list');
  assert.equal(scroll.pageY, 0, 'nor the page');
  assert.ok(Math.abs(w.pin.bottom - w.cardContentBottom) < 0.01 && w.pin.bottom <= w.vh, `the pinned tile ends at ${w.pin.bottom} in a ${w.vh}px viewport`);
});

/* The page is scrolled and the list is scrolled; the active tenant changes to a tile out of view. */
const JUMPS = [
  { name: 'page at 300, list at its end, to the first tile', tall: 'after', start: 't29', pageY: 300, to: 't0', want: (w) => w.listTop === 0 },
  { name: 'page at 300, list at its start, to the last tile', tall: 'after', start: 't0', pageY: 300, to: 't29', want: (w) => w.listTop === w.listMax },
  { name: 'page at 100, list at its end, to the second tile', tall: 'after', start: 't29', pageY: 100, to: 't1', want: (w) => Math.abs(w.above - 4) < 0.01 },
  { name: 'a long page inside the shell, page at 300, list at its end, to the first tile', tall: 'main', start: 't29', pageY: 300, to: 't0', want: (w) => w.listTop === 0 },
];
for (const j of JUMPS) {
  test(`changing currentId never moves the page: ${j.name}`, { timeout: 120000 }, async () => {
    const page = await open({ count: 30, currentId: j.start, tallMain: j.tall === 'main' });
    await act(page, `document.querySelector('[data-tall="after"]').hidden = ${j.tall !== 'after'}; scrollTo(0, ${j.pageY})`);
    const before = await where(page);
    await act(page, `window.setCurrent(${JSON.stringify(j.to)})`);
    const after = await where(page);
    await page.close();
    assert.equal(before.pageY, j.pageY, 'the page scrolled to its starting point');
    assert.ok(before.inBox, 'the starting tile was in view');
    assert.notEqual(after.current, before.current, 'the active tile changed');
    assert.notEqual(after.listTop, before.listTop, 'the list scrolled to it');
    assert.ok(after.inBox && j.want(after), `the new tile is in view: list at ${after.listTop} of ${after.listMax}, ${after.above}px under the top edge, ${after.below}px over the bottom edge`);
    assert.deepEqual([after.pageX, after.pageY], [0, j.pageY], `the page moved from ${j.pageY} to ${after.pageY}`);
  });
}

/* The tip beside a focused tile: its box, the line height it was set in, its inset above and below
   (border and padding), the height text can paint in (the padding box: overflow is cut at its
   edge), and whether the text ran past the tip sideways. */
const TIP = `(() => {
  const tip = document.querySelector('.railtip');
  const cs = getComputedStyle(tip);
  const r = tip.getBoundingClientRect();
  const px = (v) => parseFloat(v) || 0;
  const border = px(cs.borderTopWidth) + px(cs.borderBottomWidth);
  return { hidden: tip.hidden, text: tip.textContent.length, width: r.width, height: r.height, right: r.right, line: px(cs.lineHeight), inset: border + px(cs.paddingTop) + px(cs.paddingBottom),
    paints: r.height - border, sideways: tip.scrollWidth - tip.clientWidth, vw: innerWidth,
    forced: matchMedia('(forced-colors: active)').matches, fill: cs.backgroundColor, ink: cs.color, insetColors: [cs.borderTopColor, cs.borderBottomColor],
    outline: [cs.outlineStyle, cs.outlineWidth, cs.outlineOffset, cs.outlineColor] };
})()`;
const LONG = { unbroken: 'Saltmarsh'.repeat(23).slice(0, 200), spaced: 'Meridian Holdings and Partners '.repeat(7).slice(0, 200).trim().padEnd(200, 's') };

for (const reset of [true, false]) {
  test(`a 200-character name in the tip stays inside 220px and three lines, ${reset ? 'on a page with the border-box reset' : 'on a page with no reset'}`, { timeout: 120000 }, async () => {
    const page = await open({ count: 4, names: { t1: LONG.unbroken, t2: LONG.spaced } });
    await act(page, `document.getElementById('reset').disabled = ${!reset}`);
    const found = {};
    for (const [name, i] of [['short', 0], ['unbroken', 1], ['spaced', 2]]) {
      await act(page, `document.querySelectorAll('.cdock-tile')[${i}].focus()`);
      found[name] = JSON.parse(await page.evaluate(`JSON.stringify(${TIP})`));
    }
    await page.close();
    const one = found.short;
    assert.equal(one.hidden, false, 'the tip shows on focus');
    assert.equal(one.inset, 10, 'the tip keeps 5px above and below its text');
    assert.ok(Math.abs(one.height - (one.line + one.inset)) < 0.01, `a short name is one line: ${one.height}px`);
    for (const name of ['unbroken', 'spaced']) {
      const t = found[name];
      assert.equal(t.hidden, false, `${name}: the tip shows`);
      assert.equal(t.text, 200, `${name}: the whole name is the tip's text`);
      assert.ok(t.width <= 220 + 0.01, `${name}: the tip is ${t.width}px wide`);
      assert.ok(t.sideways <= 0, `${name}: the text runs ${t.sideways}px past the tip's side`);
      assert.ok(t.height <= t.line * 3 + t.inset + 0.01, `${name}: the tip is ${t.height}px tall, three lines are ${t.line * 3 + t.inset}`);
      assert.ok(t.height > t.line * 2 + t.inset, `${name}: 200 characters fill the three lines (${t.height}px)`);
      assert.ok(t.paints <= t.line * 3 + 0.01, `${name}: text can paint in ${t.paints}px, so part of a fourth line shows; three lines are ${t.line * 3}`);
      assert.ok(t.right <= t.vw, `${name}: the tip ends inside the viewport`);
    }
  });
}

for (const scheme of ['light', 'dark']) {
  test(`forced colours, ${scheme}: the tip has one even 1px edge, no bar above and below, and the size and three-line stop it has without them`, { timeout: 120000 }, async () => {
    const page = await open({ count: 4, names: { t2: LONG.spaced } }, { scheme });
    const read = async (i) => { await act(page, `document.querySelectorAll('.cdock-tile')[${i}].focus()`); return JSON.parse(await page.evaluate(`JSON.stringify(${TIP})`)); };
    const plain = { short: await read(1), long: await read(2) };
    await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'forced-colors', value: 'active' }, { name: 'prefers-color-scheme', value: scheme }, { name: 'prefers-reduced-motion', value: 'reduce' }] });
    const forced = { short: await read(1), long: await read(2) };
    await page.close();
    assert.equal(plain.short.forced, false);
    assert.deepEqual(plain.short.outline.slice(0, 1), ['none'], 'no outline outside forced colours');
    for (const name of ['short', 'long']) {
      const t = forced[name];
      assert.equal(t.forced, true, 'forced colours are on');
      assert.equal(t.hidden, false, `${name}: the tip shows`);
      assert.notEqual(t.fill, t.ink, `${name}: the tip's text and fill differ`);
      assert.deepEqual(t.insetColors, [t.fill, t.fill], `${name}: the 5px above and below is the fill's colour, not a bar`);
      assert.deepEqual(t.outline, ['solid', '1px', '-1px', t.ink], `${name}: one 1px edge in the text colour, drawn inside the box on all four sides`);
      assert.deepEqual([t.width, t.height, t.inset], [plain[name].width, plain[name].height, plain[name].inset], `${name}: the same box as without forced colours`);
    }
    assert.ok(forced.long.paints <= forced.long.line * 3 + 0.01, `text can paint in ${forced.long.paints}px, so part of a fourth line shows; three lines are ${forced.long.line * 3}`);
    assert.ok(forced.long.height > forced.long.line * 2 + forced.long.inset, 'the long name fills three lines');
  });
}
