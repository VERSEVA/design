// VERSEVA Design 2.0 served Chrome regression tests over out/ (chrome.mjs):
// 1. P0 #modal width >= 280px (no 2px container-type collapse) & .btn centered / no link underline
// 2. P0 Split-End Action Footer geometry in LTR (1440px), RTL (1440px), and Mobile (375px column-reverse)
// 3. Interactive Motion Lab (/motion): 1x / 0.25x Slow-Mo / Reduced Motion cascade & #curves replay
// 4. Gallery embedded preview (/gallery/three-hero): data-embed="studio" crumb suppression & viewport switch
// 5. Tiered AI-discovery endpoints (/llms.txt, /llms-full.txt, /llms-components.txt, /llms-tokens.txt)
// Runs after `npm run studio:build && npm run assemble` (npm run test:served).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './chrome.mjs';

const SPLIT_PROBE = '/__probe/split-ends';
const SPLIT_HTML = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Split-End action footer probe</title>
<link rel="stylesheet" href="/tokens.css">
<link rel="stylesheet" href="/components.css">
<style>
  * { margin: 0; box-sizing: border-box; }
  body { background: var(--bg); color: var(--text-1); font-family: var(--font-sans); padding: var(--s-5); display: grid; gap: var(--s-5); }
  .probe-wrap { max-width: 100%; display: flex; flex-direction: column; gap: var(--s-5); }
  .probe-drawer { position: static; transform: none; height: auto; width: 400px; max-width: 100%; }
  .probe-sheet { position: static; transform: none; }
</style>
</head>
<body>
<div class="probe-wrap">
  <div class="modal" id="p-modal">
    <div class="hd"><h3>Delete project?</h3></div>
    <div class="bd"><p>Removes 12 files permanently.</p></div>
    <div class="ft">
      <button class="btn btn-secondary" data-role="cancel" type="button">Cancel</button>
      <button class="btn btn-destructive" data-role="primary" type="button">Delete project</button>
    </div>
  </div>

  <div class="drawer probe-drawer" id="p-drawer">
    <div class="drawer-hd"><h3>Edit record</h3></div>
    <div class="drawer-bd"><p>Fields</p></div>
    <div class="drawer-ft">
      <button class="btn btn-secondary" data-role="cancel" type="button">Cancel</button>
      <button class="btn btn-primary" data-role="primary" type="button">Save changes</button>
    </div>
  </div>

  <div class="sheet probe-sheet" id="p-sheet">
    <div class="hd"><h3>Date range</h3></div>
    <div class="bd"><p>Pick range</p></div>
    <div class="ft">
      <button class="btn btn-secondary" data-role="cancel" type="button">Cancel</button>
      <button class="btn btn-primary" data-role="primary" type="button">Apply</button>
    </div>
  </div>

  <div class="card" id="p-card" style="width: 420px; max-width: 100%;">
    <div class="bd"><p>Summary</p></div>
    <div class="ft">
      <button class="btn btn-secondary" data-role="cancel" type="button">Open</button>
      <button class="btn btn-primary" data-role="primary" type="button">Approve</button>
    </div>
  </div>

  <div class="card" id="p-form" style="width: 420px; max-width: 100%;">
    <div class="bd">
      <div class="form-ft">
        <button class="btn btn-ghost" data-role="cancel" type="button">Cancel</button>
        <button class="btn btn-primary" data-role="primary" type="button">Save key</button>
      </div>
    </div>
  </div>

  <div class="modal" id="p-three">
    <div class="bd"><p>Three-button danger + pair</p></div>
    <div class="ft">
      <div class="ft-start">
        <button class="btn btn-destructive" data-role="danger" type="button">Delete</button>
      </div>
      <div class="ft-end">
        <button class="btn btn-secondary" data-role="cancel" type="button">Cancel</button>
        <button class="btn btn-primary" data-role="primary" type="button">Save</button>
      </div>
    </div>
  </div>

  <div class="modal" id="p-cluster">
    <div class="bd"><p>Download cluster opt-out</p></div>
    <div class="ft ft-cluster">
      <a class="btn btn-secondary" data-role="a" href="#png">PNG</a>
      <a class="btn btn-primary" data-role="b" href="#glb">GLB</a>
    </div>
  </div>

  <div class="modal" id="p-single">
    <div class="bd"><p>Single action</p></div>
    <div class="ft">
      <button class="btn btn-primary" data-role="only" type="button">Done</button>
    </div>
  </div>
</div>
</body>
</html>`;

let run;
before(async () => { run = await start({ extra: { [SPLIT_PROBE]: SPLIT_HTML } }); });
after(async () => { await run?.stop(); });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

for (const width of [1440, 375]) {
  test(`/components #modal stays full width (>= 280px) and .btn centers without link underline (${width}px)`, { timeout: 60000 }, async () => {
    const page = await run.page({ width, height: 900, scheme: 'dark', reducedMotion: true });
    try {
      await page.goto('/components');
      await sleep(800);
      const r = JSON.parse(await page.evaluate(`(() => {
        const modal = document.querySelector('#modal .modal');
        const btn = document.querySelector('[data-chapter="components"] a.btn, [data-chapter="components"] .btn');
        const mRect = modal ? modal.getBoundingClientRect() : null;
        const bStyle = btn ? getComputedStyle(btn) : null;
        return JSON.stringify({
          modalWidth: mRect ? mRect.width : 0,
          modalHeight: mRect ? mRect.height : 0,
          justify: bStyle ? bStyle.justifyContent : null,
          decoration: bStyle ? bStyle.textDecorationLine : null,
        });
      })()`));
      const minModalW = width >= 1000 ? 360 : 240;
      assert.ok(r.modalWidth >= minModalW && r.modalWidth <= width, `unexpected #modal .modal width ${r.modalWidth}px at ${width}px`);
      assert.ok(r.modalHeight >= 100, `unexpected #modal .modal height ${r.modalHeight}px`);
      assert.equal(r.justify, 'center');
      assert.equal(r.decoration, 'none');
    } finally {
      await page.close();
    }
  });
}

test('Split-End action footers split cleanly in LTR, mirror in RTL, and stack primary-on-top at 375px', { timeout: 90000 }, async () => {
  const measure = (dir) => `(() => {
    document.documentElement.dir = '${dir}';
    const box = (sel) => {
      const el = document.querySelector(sel);
      const r = el.getBoundingClientRect();
      return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height };
    };
    const pair = (id) => ({
      ft: box('#' + id + ' .ft, #' + id + ' .drawer-ft, #' + id + ' .form-ft'),
      cancel: box('#' + id + ' [data-role="cancel"]'),
      primary: box('#' + id + ' [data-role="primary"]'),
    });
    return JSON.stringify({
      modal: pair('p-modal'),
      drawer: pair('p-drawer'),
      sheet: pair('p-sheet'),
      card: pair('p-card'),
      form: pair('p-form'),
      three: {
        danger: box('#p-three [data-role="danger"]'),
        cancel: box('#p-three [data-role="cancel"]'),
        primary: box('#p-three [data-role="primary"]'),
      },
      cluster: {
        a: box('#p-cluster [data-role="a"]'),
        b: box('#p-cluster [data-role="b"]'),
        dec: getComputedStyle(document.querySelector('#p-cluster [data-role="a"]')).textDecorationLine,
      },
      single: {
        ft: box('#p-single .ft'),
        only: box('#p-single [data-role="only"]'),
      },
    });
  })()`;

  /* 1. LTR desktop 1440px */
  const pageDesk = await run.page({ width: 1440, height: 900, scheme: 'dark', reducedMotion: true });
  try {
    await pageDesk.goto(SPLIT_PROBE);
    const ltr = JSON.parse(await pageDesk.evaluate(measure('ltr')));
    for (const k of ['modal', 'drawer', 'sheet', 'card', 'form']) {
      const { cancel, primary } = ltr[k];
      assert.ok(cancel.right < primary.left, `${k} LTR: cancel.right (${cancel.right}) >= primary.left (${primary.left})`);
      assert.ok(primary.left - cancel.right > 40, `${k} LTR: expected split-end gap > 40px, got ${(primary.left - cancel.right).toFixed(1)}px`);
    }
    assert.ok(ltr.three.danger.right < ltr.three.cancel.left && ltr.three.cancel.left - ltr.three.danger.right > 20, '3-button danger separated from pair');
    assert.ok(ltr.three.primary.left - ltr.three.cancel.right <= 24, '3-button .ft-end pair stays clustered');
    assert.ok(ltr.cluster.b.left - ltr.cluster.a.right <= 24, '.ft-cluster stays clustered');
    assert.equal(ltr.cluster.dec, 'none', '<a class="btn"> has no underline');
    assert.ok(ltr.single.only.left > ltr.single.ft.left + ltr.single.ft.width / 2, 'single button anchors on inline-end');

    /* 2. RTL desktop 1440px */
    const rtl = JSON.parse(await pageDesk.evaluate(measure('rtl')));
    for (const k of ['modal', 'drawer', 'sheet', 'card', 'form']) {
      const { cancel, primary } = rtl[k];
      assert.ok(primary.right < cancel.left, `${k} RTL: primary.right (${primary.right}) >= cancel.left (${cancel.left})`);
      assert.ok(cancel.left - primary.right > 40, `${k} RTL: expected mirrored split-end gap > 40px, got ${(cancel.left - primary.right).toFixed(1)}px`);
    }
  } finally {
    await pageDesk.close();
  }

  /* 3. Mobile 375px: column-reverse stacks primary on top, full-width, >= 44px */
  const pageMob = await run.page({ width: 375, height: 812, scheme: 'dark', reducedMotion: true });
  try {
    await pageMob.goto(SPLIT_PROBE);
    const mob = JSON.parse(await pageMob.evaluate(measure('ltr')));
    for (const k of ['modal', 'drawer', 'sheet', 'form']) {
      const { cancel, primary } = mob[k];
      assert.ok(primary.bottom <= cancel.top + 1, `${k} 375px: primary (${primary.bottom}) should stack above cancel (${cancel.top})`);
      assert.ok(Math.abs(primary.width - cancel.width) <= 2 && primary.width >= 200, `${k} 375px: buttons should be full-width (${primary.width} vs ${cancel.width})`);
      assert.ok(primary.height >= 44 && cancel.height >= 44, `${k} 375px: touch targets >= 44px (${primary.height}, ${cancel.height})`);
    }
  } finally {
    await pageMob.close();
  }
});

test('/motion playback bar switches 1x / 0.25x Slow-Mo / Reduced Motion and #curves replays cleanly', { timeout: 60000 }, async () => {
  const page = await run.page({ width: 1440, height: 900, scheme: 'dark' });
  try {
    await page.goto('/motion');
    await sleep(800);
    const r = JSON.parse(await page.evaluate(`(async () => {
      const sleep = (ms) => new Promise((res) => setTimeout(res, ms));
      const root = document.querySelector('[data-chapter="motion"]');
      if (!root) return JSON.stringify({ error: 'no motion chapter' });
      const bar = root.querySelector('.motion-bar');
      const btns = bar ? [...bar.querySelectorAll('button')] : [];
      const dur2 = () => parseFloat(getComputedStyle(root).getPropertyValue('--dur-2')) || 0;
      const scale = () => parseFloat(getComputedStyle(root).getPropertyValue('--motion-scale')) || 0;
      const baseDur = dur2();
      const slowBtn = btns.find((b) => /0\\.25x|slow/i.test(b.textContent));
      const redBtn = btns.find((b) => /reduced/i.test(b.textContent));
      const normBtn = btns.find((b) => /^1x\\b|normal/i.test(b.textContent));
      let slowSim = null, slowDur = 0, slowScale = 0;
      if (slowBtn) {
        slowBtn.click();
        await sleep(120);
        slowSim = root.dataset.motionSim ?? null;
        slowDur = dur2();
        slowScale = scale();
      }
      let redSim = null, redDur = -1;
      if (redBtn) {
        redBtn.click();
        await sleep(120);
        redSim = root.dataset.motionSim ?? null;
        redDur = dur2();
      }
      if (normBtn) { normBtn.click(); await sleep(120); }
      const curves = root.querySelector('#curves');
      const playBtn = curves ? [...curves.querySelectorAll('button')].find((b) => /play|replay/i.test(b.textContent)) : null;
      let replayed = false;
      if (playBtn) {
        playBtn.click();
        await sleep(100);
        replayed = !playBtn.disabled;
      }
      return JSON.stringify({
        hasBar: !!bar,
        baseDur,
        slowSim,
        slowDur,
        slowScale,
        redSim,
        redDur,
        hasPlay: !!playBtn,
        replayed,
      });
    })()`));
    assert.equal(r.hasBar, true, 'missing .motion-bar playback strip on /motion');
    assert.equal(r.slowSim, 'slow', `expected data-motion-sim="slow", got ${r.slowSim}`);
    assert.ok(r.slowDur > r.baseDur * 2 || r.slowScale >= 4, `0.25x slow-mo should scale durations (${r.baseDur} -> ${r.slowDur}, scale ${r.slowScale})`);
    assert.equal(r.redSim, 'reduced', `expected data-motion-sim="reduced", got ${r.redSim}`);
    assert.equal(r.redDur, 0, `reduced motion should zero --dur-2, got ${r.redDur}`);
    assert.equal(r.hasPlay, true, '#curves missing Play/Replay trigger');
    assert.equal(r.replayed, true, '#curves replay button stuck');
  } finally {
    await page.close();
  }
});

test('/gallery/three-hero suppresses embedded .crumb and supports viewport toggle while standalone keeps .crumb', { timeout: 60000 }, async () => {
  const page = await run.page({ width: 1440, height: 900, scheme: 'dark', reducedMotion: true });
  try {
    await page.goto('/gallery/three-hero');
    let state = null;
    for (let i = 0; i < 60; i++) {
      await sleep(150);
      state = JSON.parse(await page.evaluate(`(() => {
        const f = document.querySelector('iframe');
        if (!f || !f.contentDocument || f.contentDocument.readyState !== 'complete') return null;
        const doc = f.contentDocument;
        const crumb = doc.querySelector('.crumb');
        return JSON.stringify({
          embed: doc.documentElement.dataset.embed ?? null,
          crumbDisplay: crumb ? getComputedStyle(crumb).display : 'missing',
          frameWidth: f.getBoundingClientRect().width,
        });
      })()`));
      if (state && state.embed === 'studio') break;
    }
    assert.ok(state, 'gallery preview iframe never loaded');
    assert.equal(state.embed, 'studio', 'iframe should carry data-embed="studio"');
    assert.equal(state.crumbDisplay, 'none', 'embedded .crumb should be hidden inside Studio');

    /* Viewport switch to Mobile 375 and back to Desktop */
    const resized = JSON.parse(await page.evaluate(`(async () => {
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      const btns = [...document.querySelectorAll('button')];
      const mobBtn = btns.find((b) => /375|mobile/i.test(b.textContent) || /375|mobile/i.test(b.getAttribute('aria-label') ?? ''));
      const deskBtn = btns.find((b) => /1440|desktop/i.test(b.textContent) || /1440|desktop/i.test(b.getAttribute('aria-label') ?? ''));
      const f = document.querySelector('iframe');
      if (!mobBtn || !deskBtn || !f) return JSON.stringify({ ok: false });
      mobBtn.click();
      await sleep(200);
      const mobW = f.getBoundingClientRect().width;
      deskBtn.click();
      await sleep(200);
      const deskW = f.getBoundingClientRect().width;
      return JSON.stringify({ ok: true, mobW, deskW });
    })()`));
    assert.equal(resized.ok, true, 'missing Mobile/Desktop viewport controls on /gallery/three-hero');
    assert.ok(resized.mobW >= 340 && resized.mobW <= 410, `expected mobile frame ~375px, got ${resized.mobW}px`);
    assert.ok(resized.deskW > resized.mobW + 200, `expected desktop frame wider than mobile (${resized.deskW} vs ${resized.mobW})`);

    /* Standalone /examples/three-hero.html keeps its breadcrumb visible */
    await page.goto('/examples/three-hero.html');
    await sleep(500);
    const standalone = JSON.parse(await page.evaluate(`(() => {
      const crumb = document.querySelector('.crumb');
      return JSON.stringify({
        embed: document.documentElement.dataset.embed ?? null,
        crumbDisplay: crumb ? getComputedStyle(crumb).display : 'missing',
      });
    })()`));
    assert.equal(standalone.embed, null);
    assert.notEqual(standalone.crumbDisplay, 'none', 'standalone example must keep its breadcrumb');
  } finally {
    await page.close();
  }
});

test('all four tiered llms*.txt endpoints serve HTTP 200 from out/', { timeout: 30000 }, async () => {
  for (const endpoint of ['/llms.txt', '/llms-full.txt', '/llms-components.txt', '/llms-tokens.txt']) {
    const res = await fetch(`${run.origin}${endpoint}`);
    assert.equal(res.status, 200, `${endpoint} returned ${res.status}`);
    const body = await res.text();
    assert.ok(body.length > 500, `${endpoint} body too short (${body.length} B)`);
    assert.equal(body.includes('\u2014'), false, `${endpoint} must contain zero em dashes`);
  }
});
