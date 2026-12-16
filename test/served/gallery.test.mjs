// The gallery bento (1.7.0) in headless Chrome over out/ (chrome.mjs): scrolling the whole
// page never holds more than MAX_LIVE thumbnail frames at once (3 on a phone, 6 wide) and every
// thumbnail loads on its turn; thumbnails take no pointer events and are inert; a thumbnail
// plays only while its tile is hovered, and never under reduced motion. On a slow network (#245)
// a thumbnail is never an empty box (its skeleton, then its page, in a box that does not change),
// and a frame's animation-frame loop does not run while its box is off screen.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './chrome.mjs';

const MAX = { phone: 3, wide: 6 };
let run;
before(async () => { run = await start(); });
after(async () => { await run?.stop(); });

const SCROLL = `(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  await sleep(800);
  const thumbs = [...document.querySelectorAll('.gthumb')];
  const seen = new Set();
  let most = 0;
  for (let y = 0; y <= document.documentElement.scrollHeight; y += Math.round(innerHeight / 3)) {
    scrollTo(0, y);
    await sleep(350);
    const live = thumbs.filter((t) => t.querySelector('iframe'));
    live.forEach((t) => seen.add(thumbs.indexOf(t)));
    most = Math.max(most, live.length);
  }
  return JSON.stringify({ count: thumbs.length, most, seen: seen.size });
})()`;

for (const [width, height, max] of [[375, 812, MAX.phone], [1440, 900, MAX.wide]]) {
  test(`/gallery holds at most ${max} live thumbnails while scrolling, and loads each on its turn (${width}px)`, { timeout: 90000 }, async () => {
    const page = await run.page({ width, height });
    await page.goto('/gallery');
    const r = JSON.parse(await page.evaluate(SCROLL));
    await page.close();
    assert.equal(r.count, 11);
    assert.ok(r.most <= max, `${r.most} frames live at once, over ${max}`);
    assert.equal(r.seen, r.count, `only ${r.seen} of ${r.count} thumbnails ever loaded`);
  });
}

/* The motion state after each step, waited for up to 2s (a busy CI runner renders late). */
const HOVER = (reduced) => `(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const settle = async (want) => { for (let t = 0; t < 40 && motion() !== want; t++) await sleep(50); return motion(); };
  await sleep(2500);
  const box = [...document.querySelectorAll('.gthumb')].find((t) => t.querySelector('iframe[data-loaded]'));
  if (!box) return JSON.stringify({ error: 'no loaded thumbnail' });
  const tile = box.closest('.gtile');
  const f = box.querySelector('iframe');
  const motion = () => f.contentDocument.documentElement.dataset.motion ?? 'running';
  const pre = { playing: box.dataset.playing !== undefined, motion: motion(), focus: tile.contains(document.activeElement), hover: tile.matches(':hover') };
  /* The headless pointer may rest over a tile after load: start from no hover and no focus. */
  tile.dispatchEvent(new PointerEvent('pointerleave'));
  document.activeElement?.blur?.();
  await settle('paused');
  const r = box.getBoundingClientRect();
  const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
  const out = { inert: box.inert, hidden: box.getAttribute('aria-hidden'), hitInThumb: box.contains(hit), still: motion() };
  tile.dispatchEvent(new PointerEvent('pointerenter'));
  out.hovered = await settle(${reduced} ? 'paused' : 'running');
  ${reduced} && await sleep(500);
  out.hovered = motion();
  tile.dispatchEvent(new PointerEvent('pointerleave'));
  out.left = await settle('paused');
  return JSON.stringify({ out, pre });
})()`;

for (const reducedMotion of [false, true]) {
  test(`a thumbnail is inert, takes no pointer events, and plays on hover only with motion allowed (reduced motion ${reducedMotion})`, { timeout: 60000 }, async () => {
    const page = await run.page({ width: 1440, height: 900, reducedMotion });
    await page.goto('/gallery');
    const { out: r, pre } = JSON.parse(await page.evaluate(HOVER(reducedMotion)));
    await page.close();
    console.log('before idle reset', JSON.stringify(pre));
    assert.deepEqual(r, { inert: true, hidden: 'true', hitInThumb: false, still: 'paused', hovered: reducedMotion ? 'paused' : 'running', left: 'paused' });
  });
}

/* Every chip, as rendered by the browser over the built CSS: exactly the chip's count of tiles is
   displayed, and every row of the bento is full (the tiles on a row span the grid's width). */
const FILTER = `(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  await sleep(800);
  const out = [];
  for (const chip of document.querySelectorAll('#gfilter .fchip')) {
    chip.click();
    await sleep(250);
    const grid = document.querySelector('#mock-sites ~ .sgrid');
    /* Layout boxes (offset*), not painted ones: a tile the filter brings in rises into place with a transform. */
    const gw = grid.clientWidth;
    const gap = parseFloat(getComputedStyle(grid).columnGap) || 0;
    const shown = [...grid.children].filter((t) => getComputedStyle(t).display !== 'none' && t.offsetHeight > 0);
    const rows = new Map();
    for (const t of shown) rows.set(t.offsetTop, (rows.get(t.offsetTop) ?? -gap) + t.offsetWidth + gap);
    const short = [...rows.values()].filter((w) => Math.abs(w - gw) > 2).length;
    out.push({ f: chip.dataset.f, want: Number(chip.querySelector('.cnt').textContent), shown: shown.length, short, said: document.querySelector('#gfilter-status')?.textContent ?? null });
  }
  return JSON.stringify(out);
})()`;

for (const width of [1440, 800, 375]) {
  test(`every filter chip displays exactly its tiles, with no hole in the bento (${width}px)`, { timeout: 60000 }, async () => {
    const page = await run.page({ width, height: 900 });
    await page.goto('/gallery');
    const r = JSON.parse(await page.evaluate(FILTER));
    await page.close();
    assert.equal(r.length, 10);
    for (const x of r) {
      assert.equal(x.shown, x.want, `${x.f}: ${x.shown} tiles displayed, the chip says ${x.want}`);
      assert.equal(x.short, 0, `${x.f}: ${x.short} rows with a hole`);
      assert.equal(x.said, `${x.want} ${x.want === 1 ? 'example' : 'examples'}`, `${x.f}: announced`);
    }
  });
}

/* ---- #245: a slow load ---- */
/* Every thumbnail: on screen or not, what it shows, and its layout box. A thumbnail shows its page
   (a loaded frame), its skeleton (the placeholder's blocks, laid out and visible), or nothing.
   null until the page has painted: before its stylesheet is in, the browser shows nothing at all. */
const STATE = `JSON.stringify(performance.getEntriesByType('paint').length === 0 ? null : [...document.querySelectorAll('.gthumb')].map((t) => {
  const r = t.getBoundingClientRect();
  const f = t.querySelector('iframe');
  const ph = t.querySelector('.gthumb-ph');
  const blocks = ph ? [...ph.querySelectorAll('.skel')] : [];
  const skeleton = !!ph && getComputedStyle(ph).visibility !== 'hidden' && blocks.length >= 4 && blocks.every((b) => b.offsetWidth > 0 && b.offsetHeight > 0);
  return { on: r.bottom > 0 && r.top < innerHeight, live: !!f, page: !!f && f.dataset.loaded !== undefined, skeleton, box: t.offsetWidth + 'x' + t.offsetHeight };
}))`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

test('on a slow network no thumbnail is an empty box: its skeleton, then its page, in a box that never changes', { timeout: 180000 }, async () => {
  const page = await run.page({ width: 1440, height: 900 });
  await page.send('Network.enable');
  await page.send('Network.setCacheDisabled', { cacheDisabled: true });
  /* No webfonts: a font swap rewraps a tile's tags and so resizes its thumbnail, which is the shell's
     to answer for, not the thumbnail's. What is held here is that a loading frame resizes nothing. */
  await page.send('Network.setBlockedURLs', { urls: ['*fonts.googleapis.com*', '*fonts.gstatic.com*'] });
  await page.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 400000, uploadThroughput: 200000 });
  await page.send('Page.navigate', { url: `${run.origin}/gallery` });
  const empty = [];
  const boxes = [];
  const never = [];
  let waiting = 0;
  let n = 0;
  const sample = async () => {
    let s;
    try { s = JSON.parse(await page.evaluate(STATE)); } catch { return null; }
    if (!s) return null;
    n++;
    s.forEach((t, i) => {
      (boxes[i] ??= new Set()).add(t.box);
      if (t.on && !t.page && !t.skeleton) empty.push(`sample ${n}: thumbnail ${i} (${t.live ? 'frame loading' : 'no frame'})`);
      if (t.live && !t.page) waiting++;
    });
    return s;
  };
  /* The first view, then each thumbnail in turn, sampled until it shows its page. */
  /* Sampled from the first paint on. */
  let s = null;
  for (let i = 0; i < 400 && s?.length !== 11; i++) { await sleep(50); s = await sample(); }
  assert.equal(s?.length, 11);
  for (let i = 0; i < s.length; i++) {
    try { await page.evaluate(`document.querySelectorAll('.gthumb')[${i}].scrollIntoView({ block: 'center' })`); } catch { /* mid-navigation */ }
    for (let k = 0; k < 400; k++) { await sleep(50); s = (await sample()) ?? s; if (s[i]?.page) break; }
    if (!s[i]?.page) never.push(i);
  }
  await page.close();
  assert.ok(waiting > 0, 'the run never saw a frame still loading: the network was not slow enough to test this');
  assert.deepEqual(empty.slice(0, 8), [], `${empty.length} samples of an empty box`);
  assert.deepEqual(boxes.map((b) => b.size), boxes.map(() => 1), `a thumbnail's box changed size: ${JSON.stringify(boxes.map((b) => [...b]))}`);
  assert.deepEqual(never, [], 'thumbnails that never showed their page');
});

/* A stand-in for an example's own loop (the 3D hero runs one): it asks the frame for every next
   animation frame and counts the ones it gets. */
const LOOP = `(() => {
  const f = document.querySelector('.gthumb iframe[data-loaded]');
  if (!f) return 'no loaded thumbnail';
  const w = f.contentWindow;
  w.__n = 0;
  (function tick() { w.__n++; w.requestAnimationFrame(tick); })();
  window.__thumb = f;
  f.closest('.gtile').querySelector('a').focus({ preventScroll: true });
  return 'ok';
})()`;
const FRAMES = `JSON.stringify({ n: window.__thumb.contentWindow.__n, mounted: window.__thumb.isConnected, focus: window.__thumb.closest('.gtile').contains(document.activeElement), on: (() => { const r = window.__thumb.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; })() })`;

test('a thumbnail\'s animation-frame loop does not run while its box is off screen, even while its tile keeps focus', { timeout: 60000 }, async () => {
  const page = await run.page({ width: 1440, height: 900 });
  await page.goto('/gallery');
  let ok = '';
  for (let i = 0; i < 100 && ok !== 'ok'; i++) { await sleep(100); ok = await page.evaluate(LOOP); }
  assert.equal(ok, 'ok');
  /* On screen with its tile focused, the loop runs: waited for, not timed (a busy runner draws few frames a second). */
  let on = {};
  for (let i = 0; i < 100 && !(on.n >= 3); i++) { await sleep(100); on = JSON.parse(await page.evaluate(FRAMES)); }
  assert.ok(on.on && on.focus && on.n >= 3, `on screen the loop ran ${on.n} frames`);
  /* Scrolled away with focus still on its tile: the frame stays mounted and gets no frames. */
  await page.evaluate('scrollTo(0, document.documentElement.scrollHeight)');
  await sleep(500);
  const a = JSON.parse(await page.evaluate(FRAMES));
  await sleep(1200);
  const b = JSON.parse(await page.evaluate(FRAMES));
  await page.close();
  assert.deepEqual([a.on, a.mounted, a.focus], [false, true, true]);
  assert.equal(b.n, a.n, `${b.n - a.n} frames ran off screen`);
});

/* Counts the animation frames a thumbnail's document actually gets (put on before any of its scripts). */
const COUNT = `if (window !== window.top && window.__n === undefined) { const raf = window.requestAnimationFrame.bind(window); window.__n = 0; window.requestAnimationFrame = (cb) => raf((t) => { window.__n++; cb(t); }); }`;
const HERO = `JSON.stringify((() => {
  const t = document.querySelector('.gthumb');
  const f = t.querySelector('iframe');
  const r = t.getBoundingClientRect();
  return { on: r.bottom > 0 && r.top < innerHeight, page: !!f && f.dataset.loaded !== undefined, n: f ? f.contentWindow.__n : null };
})())`;

test('the 3D example loading below the fold gets no frame of its loop until its thumbnail is on screen', { timeout: 90000 }, async () => {
  /* 380px tall: the first thumbnail starts under the fold, inside the margin a frame loads in. */
  const page = await run.page({ width: 1440, height: 380 });
  await page.send('Page.addScriptToEvaluateOnNewDocument', { source: COUNT });
  /* Twice: the second visit has three.js cached, so the example's loop starts as early as it can. */
  for (const visit of ['first', 'second']) {
    await page.goto('/gallery');
    let s = {};
    for (let i = 0; i < 150 && !s.page; i++) { await sleep(100); s = JSON.parse(await page.evaluate(HERO)); }
    assert.ok(s.page, `${visit} visit: the thumbnail never showed its page`);
    await sleep(1200);
    s = JSON.parse(await page.evaluate(HERO));
    assert.deepEqual([s.on, s.n], [false, 0], `${visit} visit: ${s.n} frames ran off screen`);
  }
  /* Scrolled to, the loop runs (where this Chrome has WebGL; without it the example has no loop to hold). */
  await page.evaluate(`document.querySelector('.gthumb').scrollIntoView({ block: 'center' })`);
  const gl = await page.evaluate(`!!document.createElement('canvas').getContext('webgl2')`);
  let seen = {};
  for (let i = 0; i < 100 && !(seen.on && (seen.n > 0 || !gl)); i++) { await sleep(100); seen = JSON.parse(await page.evaluate(HERO)); }
  await page.close();
  assert.equal(seen.on, true);
  if (gl) assert.ok(seen.n > 0, 'on screen the loop never ran');
  else console.log('no WebGL in this Chrome: the off-screen half of this test held nothing');
});
