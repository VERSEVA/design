// Issue 243: the specimens on /components had no layout rule. Buttons wrapped 0px apart, the two
// toasts and the badge rows touched, the Skeleton specimen shrank to its avatar (both text lines
// 0px wide), and every tile stretched to the tallest in its row with "Show code" under a void.
// This measures the built page in headless Chrome, at desktop and phone width: the gaps between a
// specimen's parts, the Skeleton's widths, the room between a tile's last content and its footer,
// and the open Row menu. Fix round 1 adds the Row menu a reader opens by hand, and /gallery, where
// the tiles keep filling their rows.
// Runs after `npm run studio:build && npm run assemble` (npm run test:served).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './chrome.mjs';

/* A specimen that is one composed part, not sibling parts: its rows touch on purpose.
   An entry that stops touching fails, so the list cannot go stale. */
export const COMPOSED = { 'permission-picking': 'one list: the group head and the rows carry their own rules' };
const SEAM = 8;
const VOID = 40;

let run;
before(async () => { run = await start(); });
after(async () => { await run?.stop(); });

const PROBE = `(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  await sleep(1200);
  document.getAnimations().forEach((a) => { try { a.finish(); } catch (e) {} });
  await sleep(300);
  const shown = (el) => { const cs = getComputedStyle(el); const r = el.getBoundingClientRect(); return cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0.5 && r.height > 0.5; };
  const name = (el) => el.tagName.toLowerCase() + (typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\\s+/).join('.') : '');
  const clipping = (v) => /auto|scroll|hidden|clip/.test(v);
  /* What paints: text, a control or image, a fill, a border or a shadow. */
  const painted = (el) => {
    const cs = getComputedStyle(el);
    return /^(svg|img|canvas|video|input|button|select|textarea|progress)$/i.test(el.tagName)
      || [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())
      || cs.backgroundColor !== 'rgba(0, 0, 0, 0)' || cs.backgroundImage !== 'none' || cs.boxShadow !== 'none'
      || ['Top', 'Right', 'Bottom', 'Left'].some((s) => parseFloat(cs['border' + s + 'Width']) > 0 && cs['border' + s + 'Style'] !== 'none');
  };
  /* The lowest painted edge inside a stage, each box cut to the ancestors that clip it. */
  const contentBottom = (stage) => {
    let bottom = -Infinity;
    for (const el of stage.querySelectorAll('*')) {
      if ((el.closest('svg') && el.tagName.toLowerCase() !== 'svg') || !shown(el) || !painted(el)) continue;
      let b = el.getBoundingClientRect().bottom, gone = false;
      for (let n = el.parentElement; n && n !== stage.parentElement; n = n.parentElement) {
        const cs = getComputedStyle(n);
        if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) { gone = true; break; }
        if (clipping(cs.overflowY)) b = Math.min(b, n.getBoundingClientRect().bottom);
      }
      if (!gone) bottom = Math.max(bottom, b);
    }
    return bottom;
  };
  /* Pairs of parts in one specimen that share a line or a column, and how far apart they sit. */
  const seams = (box) => {
    const kids = [...box.children].filter((k) => shown(k) && !/absolute|fixed/.test(getComputedStyle(k).position));
    const out = [];
    for (let i = 0; i < kids.length; i++) for (let j = i + 1; j < kids.length; j++) {
      const a = kids[i].getBoundingClientRect(), b = kids[j].getBoundingClientRect();
      const dx = Math.max(a.left - b.right, b.left - a.right), dy = Math.max(a.top - b.bottom, b.top - a.bottom);
      const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left), oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      if (ox > 1 && oy > 1) out.push({ pair: name(kids[i]) + ' | ' + name(kids[j]), gap: -Math.min(ox, oy) });
      else if (oy > 1) out.push({ pair: name(kids[i]) + ' | ' + name(kids[j]), gap: dx });
      else if (ox > 1) out.push({ pair: name(kids[i]) + ' | ' + name(kids[j]), gap: dy });
    }
    return out;
  };
  const tiles = [...document.querySelectorAll('section.stile')].map((t) => {
    const stage = t.querySelector(':scope > .wtile-body > .stile-spec');
    const foot = t.querySelector(':scope > .wtile-body > .stile-foot');
    const bottom = contentBottom(stage);
    return { id: t.id, void: foot && isFinite(bottom) ? foot.getBoundingClientRect().top - bottom : null, seams: [...t.querySelectorAll('.specimen')].flatMap(seams) };
  });
  const w = (sel) => [...document.querySelectorAll(sel)].map((el) => el.getBoundingClientRect().width);
  const menu = document.querySelector('#rowmenu .menu-list:not([hidden])').getBoundingClientRect();
  const tile = document.querySelector('#rowmenu').getBoundingClientRect();
  const foot = document.querySelector('#rowmenu .stile-foot').getBoundingClientRect();
  const next = document.querySelectorAll('#rowmenu .specimen')[1].firstElementChild.getBoundingClientRect();
  return JSON.stringify({
    studio: !!document.querySelector('#studio-root .studio'), tiles,
    skeleton: { avatar: w('#skeleton .avc')[0], stack: w('#skeleton .skelstack')[0], lines: w('#skeleton .skelstack .skel') },
    rowmenu: {
      insideTile: menu.left >= tile.left - 0.5 && menu.right <= tile.right + 0.5,
      aboveFoot: foot.top - menu.bottom,
      overNext: Math.min(menu.right, next.right) - Math.max(menu.left, next.left) > 1 && Math.min(menu.bottom, next.bottom) - Math.max(menu.top, next.top) > 1,
    },
  });
})()`;

const WIDTHS = [1440, 375];
const seen = {};
const probe = async (width) => {
  if (!seen[width]) {
    const page = await run.page({ width, height: 900, scheme: 'light', reducedMotion: true });
    await page.goto('/components');
    seen[width] = JSON.parse(await page.evaluate(PROBE));
    await page.close();
    assert.ok(seen[width].studio, 'not the studio shell');
  }
  return seen[width];
};

for (const width of WIDTHS) {
  test(`/components at ${width}px: sibling parts of a specimen sit at least ${SEAM}px apart`, { timeout: 120000 }, async () => {
    const r = await probe(width);
    const tile = (id) => r.tiles.find((t) => t.id === id);
    /* The probe sees the parts it is asked about: eight buttons, four badges, two toasts. */
    for (const [id, pairs] of [['button', 8], ['badge', 3], ['toast', 1]]) assert.ok(tile(id).seams.length >= pairs, `#${id}: the probe measured ${tile(id).seams.length} pairs, expected at least ${pairs}`);
    const tight = r.tiles.filter((t) => !COMPOSED[t.id]).flatMap((t) => t.seams.filter((s) => s.gap < SEAM - 0.5).map((s) => `#${t.id}: ${s.pair} ${s.gap.toFixed(1)}px`));
    assert.deepEqual(tight, []);
    for (const id of Object.keys(COMPOSED)) assert.ok(tile(id).seams.some((s) => s.gap < SEAM - 0.5), `#${id} no longer touches: drop its COMPOSED entry`);
  });

  test(`/components at ${width}px: the Skeleton shows its avatar and both text lines`, { timeout: 120000 }, async () => {
    const { skeleton } = await probe(width);
    assert.ok(skeleton.avatar > 0, 'no avatar');
    assert.ok(skeleton.stack > 48, `the text stack is ${skeleton.stack}px wide`);
    assert.equal(skeleton.lines.length, 2);
    for (const l of skeleton.lines) assert.ok(l > 16, `a text line is ${l}px wide`);
  });

  test(`/components at ${width}px: no tile leaves more than ${VOID}px between its last content and its footer`, { timeout: 120000 }, async () => {
    const r = await probe(width);
    assert.deepEqual(r.tiles.filter((t) => t.void != null && t.void > VOID + 0.5).map((t) => `#${t.id}: ${t.void.toFixed(1)}px`), []);
    assert.deepEqual(r.tiles.filter((t) => t.void != null && t.void < -0.5).map((t) => `#${t.id}: ${t.void.toFixed(1)}px under its footer`), []);
  });

  /* The open menu drops inside its tile: not cut sideways, clear of the footer and of the specimen beside it. */
  test(`/components at ${width}px: the open Row menu is not clipped and covers nothing`, { timeout: 120000 }, async () => {
    const { rowmenu } = await probe(width);
    assert.ok(rowmenu.insideTile, 'the open menu is cut by its tile');
    assert.ok(rowmenu.aboveFoot >= 0, `the open menu runs ${(-rowmenu.aboveFoot).toFixed(1)}px into the footer`);
    assert.ok(!rowmenu.overNext, 'the open menu covers the specimen beside it');
  });
}

/* Fix round 1. The reader opens the second Row menu by hand, with a real pointer press: the press
   shuts the first menu, the click opens the second. Where the two specimens stack, the opened menu
   has to land inside its own tile, not over the footer or the tile below. */
const POINT = `(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  await sleep(1200);
  document.getAnimations().forEach((a) => { try { a.finish(); } catch (e) {} });
  const trigger = document.querySelectorAll('#rowmenu .specimen')[1].querySelector('[aria-haspopup]');
  trigger.scrollIntoView({ block: 'center' });
  await sleep(300);
  const r = trigger.getBoundingClientRect();
  const x = r.left + r.width / 2, y = r.top + r.height / 2;
  return JSON.stringify({ x, y, onTrigger: trigger.contains(document.elementFromPoint(x, y)) });
})()`;
const OPENED = `(async () => {
  await new Promise((r) => setTimeout(r, 300));
  const tile = document.querySelector('#rowmenu');
  const list = tile.querySelectorAll('.specimen')[1].querySelector('.menu-list');
  if (list.hidden) return JSON.stringify({ open: false });
  const m = list.getBoundingClientRect(), t = tile.getBoundingClientRect(), foot = tile.querySelector('.stile-foot').getBoundingClientRect();
  const over = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
  return JSON.stringify({
    open: true,
    insideTile: m.left >= t.left - 0.5 && m.right <= t.right + 0.5,
    aboveFoot: foot.top - m.bottom,
    covers: [...document.querySelectorAll('section.stile')].filter((s) => s !== tile && over(m, s.getBoundingClientRect())).map((s) => '#' + s.id),
  });
})()`;

for (const width of WIDTHS) {
  test(`/components at ${width}px: a Row menu opened by hand stays in its tile and covers no other tile`, { timeout: 120000 }, async () => {
    const page = await run.page({ width, height: 900, scheme: 'light', reducedMotion: true });
    await page.goto('/components');
    const at = JSON.parse(await page.evaluate(POINT));
    assert.ok(at.onTrigger, 'the second Row menu trigger is under something, so a pointer cannot reach it');
    for (const type of ['mousePressed', 'mouseReleased']) await page.send('Input.dispatchMouseEvent', { type, x: at.x, y: at.y, button: 'left', clickCount: 1 });
    const r = JSON.parse(await page.evaluate(OPENED));
    await page.close();
    assert.ok(r.open, 'the press did not open the second Row menu');
    assert.ok(r.insideTile, 'the opened menu is cut by its tile');
    assert.deepEqual(r.covers, [], 'the opened menu covers another tile');
    assert.ok(r.aboveFoot >= 0, `the opened menu runs ${(-r.aboveFoot).toFixed(1)}px past the top of its footer`);
  });
}

/* Fix round 1. The hug stops at the gallery: its tiles are built to fill the row a taller neighbour
   sets (the thumbnail grows into it), so tiles that start a row together end it together. */
const ROWS = `(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  await sleep(1200);
  document.getAnimations().forEach((a) => { try { a.finish(); } catch (e) {} });
  await sleep(300);
  const tiles = [...document.querySelectorAll('.sgrid > .stile')].map((t) => {
    const r = t.getBoundingClientRect();
    return { name: t.querySelector('.stile-name')?.textContent ?? t.id, row: [...document.querySelectorAll('.sgrid')].indexOf(t.parentElement) + ':' + Math.round(r.top + scrollY) + ':' + getComputedStyle(t).gridRowEnd, height: r.height };
  });
  return JSON.stringify({ studio: !!document.querySelector('#studio-root .studio'), tiles });
})()`;

for (const width of WIDTHS) {
  test(`/gallery at ${width}px: tiles that share a row are one height`, { timeout: 120000 }, async () => {
    const page = await run.page({ width, height: 900, scheme: 'light', reducedMotion: true });
    await page.goto('/gallery');
    const r = JSON.parse(await page.evaluate(ROWS));
    await page.close();
    assert.ok(r.studio, 'not the studio shell');
    const rows = Object.values(Object.groupBy(r.tiles, (t) => t.row));
    /* The probe sees the grids: the examples, the detail tiles, the shots, and at desktop width tiles side by side. */
    assert.ok(r.tiles.length >= 12, `the probe saw ${r.tiles.length} tiles`);
    if (width >= 1100) assert.ok(rows.filter((row) => row.length > 1).length >= 4, 'no tiles sit side by side');
    const ragged = rows.flatMap((row) => { const tall = Math.max(...row.map((t) => t.height)); return row.filter((t) => tall - t.height > 0.5).map((t) => `${t.name}: ${t.height.toFixed(1)}px in a ${tall.toFixed(1)}px row`); });
    assert.deepEqual(ragged, []);
  });
}
