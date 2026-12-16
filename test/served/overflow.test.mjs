// At 375px, 371px and 360px no probed page scrolls sideways, in dark and in light, and no gallery example
// frame is wider than its box; at 320px (WCAG 1.4.10 Reflow) and 200% root text scaling (32px, WCAG 1.4.4)
// package components, blocks and templates hold without horizontal overflow or clipped controls.
// Runs headless Chrome over out/ (npm run studio:build && npm run assemble first), served the way
// vercel.json serves it (chrome.mjs), and reads scrollWidth against clientWidth after the page settles.
// No Chrome: the test fails, loudly.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { root, out, routes, start } from './chrome.mjs';

export { resolveServed } from './chrome.mjs';
export const PROBED = ['/', '/foundations', '/components', '/web-ui', '/distribute', '/docs-pdf', '/data-viz', '/motion', '/decks', '/widgets', '/gallery', ...routes.filter((r) => r.path.startsWith('/gallery/')).map((r) => r.path)];
const WIDTH = 375;
/* Both schemes, at 375px, 371px and 360px (the narrowest common phone). The #bulk specimen on
   /components fit at 375px and spilled 0.53px past a 371px viewport (372 vs 371) in either
   scheme, so a single width cannot prove a page holds at phone widths. */
export const SCHEMES = ['dark', 'light'];
export const WIDTHS = [WIDTH, 371, 360];
export const REFLOW_WIDTH = 320;
export const REFLOW_PAGES = [
  '/__probe/reflow',
  '/examples/landing.html',
  '/examples/console.html',
  '/examples/quote-tool.html',
  '/examples/pulse.html',
  '/examples/launch.html',
  '/examples/three-hero.html',
  '/examples/pricing.html',
  '/examples/crud-detail.html',
  '/examples/system-states.html',
  '/templates/starter.html',
  '/templates/deck.html',
  '/templates/document.html',
  '/templates/email.html',
];
export const ZOOM_PAGES = [
  '/__probe/reflow',
  '/examples/landing.html',
  '/examples/console.html',
  '/examples/quote-tool.html',
  '/examples/pricing.html',
  '/examples/crud-detail.html',
  '/examples/system-states.html',
  '/templates/starter.html',
  '/templates/email.html',
];
/* Example files that are wider than a 375px phone on their own, and why they are not fixed here.
   An entry that stops overflowing fails, so the list cannot go stale. */
export const FRAME_OVERFLOW_ALLOWED = {};

/* A page known to scroll sideways at 375px, served only by this probe, so the probe can prove it sees one. */
const WIDE_PAGE = '/__probe/wide';
const WIDE_HTML = '<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><body style="margin:0"><div style="width:600px;height:10px"></div></body>';

/* A package-component reflow & 200% text-scale fixture served against out/ tokens.css + components.css. */
const REFLOW_PAGE = '/__probe/reflow';
const REFLOW_HTML = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Reflow and 200% text scale probe</title>
<link rel="stylesheet" href="/tokens.css">
<link rel="stylesheet" href="/components.css">
<style>
  * { margin: 0; box-sizing: border-box; }
  body { background: var(--bg); color: var(--text-1); font-family: var(--font-sans); padding: var(--s-4); display: grid; gap: var(--s-4); }
</style>
</head>
<body>
  <header class="topnav"><strong>Brand</strong><nav><a href="#a" class="active">Overview</a><a href="#b">Quotes</a><a href="#c">Settings</a></nav><button class="btn btn-primary sm" type="button">New</button></header>
  <div class="tabbar" role="tablist"><button type="button" role="tab" aria-selected="true">Overview</button><button type="button" role="tab">Analytics</button><button type="button" role="tab">Activity</button><button type="button" role="tab">Billing</button><button type="button" role="tab">Members</button><button type="button" role="tab">Security</button></div>
  <div class="range-ctl"><div class="seg" role="radiogroup"><button type="button" role="radio" aria-checked="true">7 days</button><button type="button" role="radio" aria-checked="false">30 days</button><button type="button" role="radio" aria-checked="false">90 days</button><button type="button" role="radio" aria-checked="false">Custom</button></div></div>
  <div class="chiprow"><button class="fchip" type="button" aria-pressed="true">All <span class="cnt">18</span></button><button class="fchip" type="button" aria-pressed="false">Pending <span class="cnt">4</span></button><span class="badge ok" id="probe-badge">Verified</span></div>
  <div class="stat"><div class="lbl" id="probe-lbl">Open quotes</div><div class="num">18</div></div>
  <div class="card"><div class="hd"><h2>Actions and fields</h2></div><div class="bd"><div class="field"><label for="p-email">Work email</label><input id="p-email" type="email" value="kai@northwind.example"><div class="help">Format: name@company.com</div></div></div><div class="ft"><button class="btn btn-secondary" type="button">Cancel</button><button class="btn btn-primary" id="probe-btn" type="button">Save changes</button></div></div>
  <div class="table-wrap"><table class="table"><thead><tr><th>Quote</th><th>Client</th><th>Status</th><th class="num">Amount</th></tr></thead><tbody><tr><td>Q-2081</td><td>Northline Foods</td><td><span class="badge ok">Verified</span></td><td class="num">48,220.00</td></tr></tbody></table></div>
  <div class="toastwrap"><div class="toast ok"><span class="dot"></span>Saved changes.<button class="toast-act" type="button">Undo</button><button type="button" aria-label="Dismiss">&times;</button></div></div>
</body>
</html>`;

let run;
before(async () => { run = await start({ extra: { [WIDE_PAGE]: WIDE_HTML, [REFLOW_PAGE]: REFLOW_HTML } }); });
after(async () => { await run?.stop(); });

const PROBE = `(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  await sleep(1500);
  document.getAnimations().forEach((a) => { try { a.finish(); } catch (e) {} });
  await sleep(300);
  const el = document.documentElement;
  const frames = [...document.querySelectorAll('.gex-frame')].map((f) => {
    const d = f.contentDocument;
    return d ? { src: f.getAttribute('src'), scrollWidth: d.documentElement.scrollWidth, clientWidth: d.documentElement.clientWidth } : { src: f.getAttribute('src'), scrollWidth: -1, clientWidth: 0 };
  });
  const cw = el.clientWidth;
  let wide = '';
  if (el.scrollWidth > cw) {
    const w = [...document.querySelectorAll('body *')].map((n) => [n, n.getBoundingClientRect().right]).filter(([, r]) => r > cw).sort((a, b) => b[1] - a[1])[0];
    if (w) wide = w[0].tagName.toLowerCase() + (w[0].id ? '#' + w[0].id : '') + (w[0].className && typeof w[0].className === 'string' ? '.' + w[0].className.trim().split(/\s+/).join('.') : '') + ' right ' + w[1];
  }
  return JSON.stringify({ studio: !!document.querySelector('#studio-root .studio'), mode: document.documentElement.dataset.theme === 'light' ? 'light' : 'dark', scrollWidth: el.scrollWidth, clientWidth: cw, wide, frames });
})()`;

for (const width of WIDTHS) for (const scheme of SCHEMES) {
  test(`no probed route scrolls sideways at ${width}px in ${scheme}`, { timeout: 180000 }, async () => {
    const page = await run.page({ width, scheme });
    const bad = [];
    for (const p of PROBED) {
      await page.goto(p);
      const r = JSON.parse(await page.evaluate(PROBE));
      if (!r.studio) bad.push(`${p}: not the studio shell`);
      if (r.mode !== scheme) bad.push(`${p}: rendered ${r.mode}, not ${scheme}`);
      if (r.scrollWidth > r.clientWidth) bad.push(`${p}: scrollWidth ${r.scrollWidth} > clientWidth ${r.clientWidth}${r.wide ? ` (${r.wide})` : ''}`);
      for (const f of r.frames) {
        const wide = f.scrollWidth > f.clientWidth;
        if (wide && !FRAME_OVERFLOW_ALLOWED[f.src]) bad.push(`${p}: frame ${f.src} scrollWidth ${f.scrollWidth} > clientWidth ${f.clientWidth}`);
        if (!wide && FRAME_OVERFLOW_ALLOWED[f.src]) bad.push(`${p}: frame ${f.src} no longer overflows; drop its FRAME_OVERFLOW_ALLOWED entry`);
      }
    }
    await page.close();
    assert.deepEqual(bad, []);
  });
}

test('the probe sees a wide page', { timeout: 60000 }, async () => {
  const page = await run.page({ width: WIDTH });
  await page.goto(WIDE_PAGE);
  const r = JSON.parse(await page.evaluate(PROBE));
  await page.close();
  assert.ok(r.scrollWidth > r.clientWidth, `a 600px-wide page overflows at ${WIDTH}px, so the probe must see it (got ${r.scrollWidth} vs ${r.clientWidth})`);
});

const REFLOW_PROBE = `(async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  await sleep(300);
  const el = document.documentElement;
  const cw = el.clientWidth;
  let wide = '';
  if (el.scrollWidth > cw) {
    const w = [...document.querySelectorAll('body *')].map((n) => [n, n.getBoundingClientRect().right]).filter(([, r]) => r > cw).sort((a, b) => b[1] - a[1])[0];
    if (w) wide = w[0].tagName.toLowerCase() + (w[0].id ? '#' + w[0].id : '') + (w[0].className && typeof w[0].className === 'string' ? '.' + w[0].className.trim().split(/\\s+/).join('.') : '') + ' right ' + w[1].toFixed(1);
  }
  return JSON.stringify({ scrollWidth: el.scrollWidth, clientWidth: cw, wide });
})()`;

for (const scheme of SCHEMES) {
  test(`WCAG 1.4.10 reflow: no package component, block or template scrolls sideways at ${REFLOW_WIDTH}px in ${scheme}`, { timeout: 120000 }, async () => {
    const page = await run.page({ width: REFLOW_WIDTH, scheme });
    const bad = [];
    for (const p of REFLOW_PAGES) {
      await page.goto(p);
      if (scheme === 'light') await page.evaluate(`document.documentElement.dataset.theme = 'light'`);
      const r = JSON.parse(await page.evaluate(REFLOW_PROBE));
      if (r.scrollWidth > r.clientWidth) bad.push(`${p}: scrollWidth ${r.scrollWidth} > clientWidth ${r.clientWidth}${r.wide ? ` (${r.wide})` : ''}`);
    }
    await page.close();
    assert.deepEqual(bad, []);
  });
}

test('WCAG 1.4.4 resize text: 200% root font-size (32px) scales rem controls without clipping or sideways overflow', { timeout: 90000 }, async () => {
  const page = await run.page({ width: 1280, height: 900, scheme: 'dark' });
  await page.goto(REFLOW_PAGE);
  const scaled = JSON.parse(await page.evaluate(`(() => {
    const read = () => {
      const btn = document.getElementById('probe-btn');
      const inp = document.getElementById('p-email');
      const badge = document.getElementById('probe-badge');
      const lbl = document.getElementById('probe-lbl');
      return {
        btnFs: parseFloat(getComputedStyle(btn).fontSize),
        btnH: btn.getBoundingClientRect().height,
        inpFs: parseFloat(getComputedStyle(inp).fontSize),
        inpH: inp.getBoundingClientRect().height,
        badgeFs: parseFloat(getComputedStyle(badge).fontSize),
        lblFs: parseFloat(getComputedStyle(lbl).fontSize),
        sw: document.documentElement.scrollWidth,
        cw: document.documentElement.clientWidth,
      };
    };
    const base = read();
    document.documentElement.style.fontSize = '32px';
    const zoomed = read();
    return JSON.stringify({ base, zoomed });
  })()`));

  assert.ok(scaled.zoomed.btnFs >= scaled.base.btnFs * 1.9, `button font-size did not scale 200% (${scaled.base.btnFs} -> ${scaled.zoomed.btnFs})`);
  assert.ok(scaled.zoomed.btnH > scaled.base.btnH, `button height stayed fixed under 200% zoom (${scaled.base.btnH} -> ${scaled.zoomed.btnH})`);
  assert.ok(scaled.zoomed.inpFs >= scaled.base.inpFs * 1.9, `input font-size did not scale 200% (${scaled.base.inpFs} -> ${scaled.zoomed.inpFs})`);
  assert.ok(scaled.zoomed.inpH > scaled.base.inpH, `input height stayed fixed under 200% zoom (${scaled.base.inpH} -> ${scaled.zoomed.inpH})`);
  assert.ok(scaled.zoomed.badgeFs >= scaled.base.badgeFs * 1.9, `badge font-size did not scale 200% (${scaled.base.badgeFs} -> ${scaled.zoomed.badgeFs})`);
  assert.ok(scaled.zoomed.lblFs >= scaled.base.lblFs * 1.9, `stat label font-size did not scale 200% (${scaled.base.lblFs} -> ${scaled.zoomed.lblFs})`);
  assert.ok(scaled.zoomed.sw <= scaled.zoomed.cw, `reflow fixture overflowed at 200% zoom (${scaled.zoomed.sw} > ${scaled.zoomed.cw})`);

  const bad = [];
  for (const p of ZOOM_PAGES) {
    await page.goto(p);
    await page.evaluate(`document.documentElement.style.fontSize = '32px'`);
    const r = JSON.parse(await page.evaluate(REFLOW_PROBE));
    if (r.scrollWidth > r.clientWidth) bad.push(`${p}: scrollWidth ${r.scrollWidth} > clientWidth ${r.clientWidth}${r.wide ? ` (${r.wide})` : ''}`);
  }
  await page.close();
  assert.deepEqual(bad, []);
});

/* React's text escapes, undone: the pre-rendered #srccode back to the string it was given. */
const unescapeText = (h) => h.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&amp;/g, '&');

test('every /examples/*.html is served byte for byte as its code page and its source chunk show it', async () => {
  const slugs = fs.readdirSync(path.join(root, 'site/examples')).filter((f) => f.endsWith('.html')).map((f) => f.replace(/\.html$/, '')).sort();
  const chunks = fs.readdirSync(path.join(out, '_s'));
  for (const slug of slugs) {
    const served = fs.readFileSync(path.join(out, 'examples', `${slug}.html`), 'utf8');
    const page = fs.readFileSync(path.join(out, 'gallery', slug, 'code', 'index.html'), 'utf8');
    const m = page.match(/<code id="srccode">([\s\S]*?)<\/code>/);
    assert.ok(m, `${slug}: pre-rendered code page has no #srccode`);
    assert.equal(unescapeText(m[1]), served, `${slug}: pre-rendered code page`);
    const chunk = chunks.filter((f) => new RegExp(`^${slug}-[A-Za-z0-9_-]{8}\\.js$`).test(f));
    assert.equal(chunk.length, 1, `${slug}: one source chunk in out/_s (got ${chunk.join(', ') || 'none'})`);
    const { default: text } = await import(pathToFileURL(path.join(out, '_s', chunk[0])).href);
    assert.equal(text, served, `${slug}: source chunk ${chunk[0]}`);
  }
});
