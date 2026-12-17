// Issue 246, fix round 1: the bento on /components must not strand a tile beside an empty column.
// On 50d74c7 the Org switcher tile was XL, so Account capsule sat alone beside two empty columns,
// and Row menu was a full-width tile a third full. This measures the built page in headless Chrome:
// every grid row is read from the grid's own tracks (so it holds whether tiles stretch or hug),
// and each cell is the tile that covers it. It also measures the three org tile forms (initials,
// logo, wordmark), which wrap inside the L tile and must keep their seam on every line.
// Runs after `npm run studio:build && npm run assemble` (npm run test:served).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './chrome.mjs';

const SEAM = 8;

let run;
before(async () => { run = await start(); });
after(async () => { await run?.stop(); });

const PROBE = `(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  await sleep(1200);
  document.getAnimations().forEach((a) => { try { a.finish(); } catch (e) {} });
  await sleep(300);
  const shown = (el) => { const cs = getComputedStyle(el); const r = el.getBoundingClientRect(); return cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0.5 && r.height > 0.5; };
  /* Every section bento grid's tracks as laid out, and the tile over each cell. A tile starts on
     the track its box starts on; its spans are the ones the stylesheets resolved. */
  const edges = (tracks, gap) => { const out = []; let at = 0; for (const t of tracks) { out.push(at); at += t + gap; } return out; };
  const nearest = (list, v) => list.reduce((best, x, i) => Math.abs(x - v) < Math.abs(list[best] - v) ? i : best, 0);
  const span = (a, b) => { const m = /span (\\d+)/.exec(a + ' ' + b); return m ? +m[1] : 1; };
  const gridEls = [...document.querySelectorAll('[data-chapter="components"] .wgrid.sgrid')];
  const grids = gridEls.map((grid, idx) => {
    const cs = getComputedStyle(grid);
    const cols = cs.gridTemplateColumns.split(' ').map(parseFloat), rows = cs.gridTemplateRows.split(' ').map(parseFloat);
    const colAt = edges(cols, parseFloat(cs.columnGap)), rowAt = edges(rows, parseFloat(cs.rowGap));
    const box = grid.getBoundingClientRect();
    const cells = rows.map(() => cols.map(() => null));
    for (const t of grid.children) {
      if (!shown(t)) continue;
      const r = t.getBoundingClientRect(), ts = getComputedStyle(t);
      const c0 = nearest(colAt, r.left - box.left), r0 = nearest(rowAt, r.top - box.top);
      const w = Math.min(cols.length, span(ts.gridColumnStart, ts.gridColumnEnd)), h = span(ts.gridRowStart, ts.gridRowEnd);
      for (let y = r0; y < Math.min(rows.length, r0 + h); y++) for (let x = c0; x < Math.min(cols.length, c0 + w); x++) cells[y][x] = t.id;
    }
    return {
      section: grid.closest('section.cwb-section')?.id ?? ('grid-' + idx),
      cols: cols.length,
      cells,
      sizes: Object.fromEntries([...grid.children].map((t) => [t.id, t.dataset.size])),
    };
  });
  const cells = grids.flatMap((g) => g.cells);
  const sizes = Object.assign({}, ...grids.map((g) => g.sizes));
  /* Pairs of forms that share a line or a column, and how far apart they sit; then the forms row to the frame under it. */
  const forms = [...document.querySelectorAll('#switcher .specimen .chiprow > div')].filter(shown);
  const gaps = [];
  for (let i = 0; i < forms.length; i++) for (let j = i + 1; j < forms.length; j++) {
    const a = forms[i].getBoundingClientRect(), b = forms[j].getBoundingClientRect();
    const dx = Math.max(a.left - b.right, b.left - a.right), dy = Math.max(a.top - b.bottom, b.top - a.bottom);
    const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left), oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    const pair = forms[i].firstElementChild.textContent + ' | ' + forms[j].firstElementChild.textContent;
    if (ox > 1 && oy > 1) gaps.push({ pair, gap: -Math.min(ox, oy) });
    else if (oy > 1) gaps.push({ pair, gap: dx });
    else if (ox > 1) gaps.push({ pair, gap: dy });
  }
  const formsRow = document.querySelector('#switcher .specimen .chiprow'), frame = document.querySelector('#switcher .specimen .shellframe');
  const tile = document.querySelector('#switcher').getBoundingClientRect();
  return JSON.stringify({
    studio: !!document.querySelector('#studio-root .studio'),
    cols: grids[0]?.cols ?? 0,
    grids, cells, sizes,
    forms: forms.map((f) => { const r = f.getBoundingClientRect(); const mark = f.querySelector('svg.vmark'); return { label: f.firstElementChild.textContent, inTile: r.left >= tile.left - 0.5 && r.right <= tile.right + 0.5, mark: mark ? mark.getBoundingClientRect().width : null }; }),
    gaps, toFrame: frame.getBoundingClientRect().top - formsRow.getBoundingClientRect().bottom,
  });
})()`;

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
const rowOf = (r, id) => r.cells.filter((row) => row.includes(id));
const mates = (r, id) => [...new Set(rowOf(r, id).flat())].filter((x) => x && x !== id);

/* Four columns from 1100px of viewport (components.css): both ends of the range the ticket names. */
for (const width of [1440, 1100]) {
  test(`/components at ${width}px: no grid row leaves a column empty across all 8 sections`, { timeout: 120000 }, async () => {
    const r = await probe(width);
    assert.equal(r.grids.length, 8);
    for (const g of r.grids) {
      assert.equal(g.cols, 4, `${g.section}: expected 4 columns`);
      const placed = new Set(g.cells.flat().filter(Boolean));
      assert.deepEqual(Object.keys(g.sizes).filter((id) => !placed.has(id)), [], `${g.section}: unplaced tiles`);
      const open = g.cells.flatMap((row, i) => row.includes(null) ? [`${g.section} row ${i + 1}: ${row.map((id) => id ?? '(empty)').join(' | ')}`] : []);
      assert.deepEqual(open, []);
    }
    assert.equal(Object.keys(r.sizes).length, 68);
  });

  test(`/components at ${width}px: Org switcher is an L tile beside Account capsule, and Row menu an M tile with a tile beside it`, { timeout: 120000 }, async () => {
    const r = await probe(width);
    assert.equal(r.sizes.switcher, 'l');
    assert.deepEqual(mates(r, 'switcher'), ['capsule']);
    assert.equal(r.sizes.rowmenu, 'm');
    assert.equal(rowOf(r, 'rowmenu').length, 1, 'Row menu covers one row');
    assert.equal(mates(r, 'rowmenu').length, 1, `Row menu shares its row with ${JSON.stringify(mates(r, 'rowmenu'))}`);
    assert.equal(rowOf(r, 'rowmenu')[0].filter((id) => id === 'rowmenu').length, 2, 'Row menu spans two of the four columns');
  });
}

for (const width of [1440, 375]) {
  test(`/components at ${width}px: the three org tile forms show inside the tile, at least ${SEAM}px apart on every side`, { timeout: 120000 }, async () => {
    const r = await probe(width);
    assert.deepEqual(r.forms.map((f) => f.label), ['initials', 'logo', 'wordmark']);
    for (const f of r.forms) assert.ok(f.inTile, `the ${f.label} form runs out of the tile`);
    /* The emblem draws at a size that reads: none in the initials form, at least 16px in the other two. */
    assert.equal(r.forms[0].mark, null);
    for (const f of r.forms.slice(1)) assert.ok(f.mark >= 16, `the ${f.label} emblem is ${f.mark}px wide`);
    assert.ok(r.gaps.length >= 2, `the probe measured ${r.gaps.length} pairs of forms, expected at least 2`);
    assert.deepEqual(r.gaps.filter((g) => g.gap < SEAM - 0.5).map((g) => `${g.pair}: ${g.gap.toFixed(1)}px`), []);
    assert.ok(r.toFrame >= SEAM - 0.5, `the forms sit ${r.toFrame.toFixed(1)}px above the frame`);
  });
}
