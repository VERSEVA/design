// VERSEVA Design 3.0 Spatial Glass served Chrome verification over out/ (chrome.mjs):
// 1. Studio Home (/) Dark & Light: --z0-field active on body, .studio-head.tbar Z2 blur(30px),
//    .wtile Z1 blur(20px), .cta-cmd Clear blur(12px), live pointermove gaze tracking (--gx/--gy
//    and data-gaze-active="true"), 0 console errors, 0px horizontal overflow at 1440px and 375px.
// 2. Foundations (/foundations#material) Dark & Light: Spatial Z-Plane Specimen renders all 4
//    strata (Z1, Z2, Pill, Well), Reduced transparency toggle drops backdrop-filter to none live,
//    Gaze toggle sets data-gaze="off", 0 console errors, 0px horizontal overflow.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { start } from './chrome.mjs';

const PKG_VERSION = JSON.parse(fs.readFileSync(new URL('../../package.json', import.meta.url), 'utf8')).version;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const ERROR_CAPTURE_SCRIPT = `(() => {
  window.__v3Errors = [];
  const origError = console.error;
  console.error = (...args) => {
    window.__v3Errors.push('console.error: ' + args.map(String).join(' '));
    return origError.apply(console, args);
  };
  window.addEventListener('error', (e) => {
    window.__v3Errors.push('error: ' + (e.message || String(e.error)));
  });
  window.addEventListener('unhandledrejection', (e) => {
    window.__v3Errors.push('unhandledrejection: ' + String(e.reason));
  });
})();`;

let run;
before(async () => { run = await start(); });
after(async () => { await run?.stop(); });

for (const scheme of ['dark', 'light']) {
  test(`Studio Home (/) renders 3.0 Spatial Glass strata, live gaze optics, 0 errors, and 0px overflow (${scheme})`, { timeout: 60000 }, async () => {
    const page = await run.page({ width: 1440, height: 900, scheme });
    try {
      await page.send('Page.addScriptToEvaluateOnNewDocument', { source: ERROR_CAPTURE_SCRIPT });
      await page.goto('/');
      await sleep(700);
      if (scheme === 'light') {
        await page.evaluate(`document.documentElement.dataset.theme = 'light'`);
        await sleep(100);
      }

      const initial = JSON.parse(await page.evaluate(`(() => {
        const bodyBg = getComputedStyle(document.body).backgroundImage;
        const head = document.querySelector('.studio-head.tbar');
        const wtile = document.querySelector('.hero-live .wtile') || document.querySelector('.entry .wtile');
        const cmd = document.querySelector('.front .cta-cmd');
        if (wtile) wtile.scrollIntoView({ block: 'center', behavior: 'instant' });
        const rect = wtile ? wtile.getBoundingClientRect() : null;
        return JSON.stringify({
          bodyBg,
          headHostBackdrop: head ? getComputedStyle(head).backdropFilter : null,
          headBackdrop: head ? getComputedStyle(head, '::before').backdropFilter : null,
          wtileHostBackdrop: wtile ? getComputedStyle(wtile).backdropFilter : null,
          wtileBackdrop: wtile ? getComputedStyle(wtile, '::before').backdropFilter : null,
          cmdBackdrop: cmd ? getComputedStyle(cmd).backdropFilter : null,
          targetPoint: rect ? { x: Math.round(rect.left + rect.width * 0.35), y: Math.round(rect.top + rect.height * 0.4) } : null,
          overflow: document.documentElement.scrollWidth - window.innerWidth,
          version: document.querySelector('.studio-head .badge')?.textContent?.trim() ?? '',
        });
      })()`));

      assert.notEqual(initial.bodyBg, 'none', 'body should render --z0-field background image');
      assert.match(initial.bodyBg, /radial-gradient/, `expected calm radial-gradient --z0-field on body, got ${initial.bodyBg}`);
      assert.doesNotMatch(initial.bodyBg, /repeating-linear-gradient/, `body --z0-field must not draw grid lines, got ${initial.bodyBg}`);
      assert.equal(initial.headHostBackdrop, 'none', `.studio-head.tbar host must stay backdrop-filter: none so fixed sheets escape`);
      assert.match(initial.headBackdrop ?? '', /blur\(30px\)/, `.studio-head.tbar::before expected Z2 blur(30px), got ${initial.headBackdrop}`);
      assert.equal(initial.wtileHostBackdrop, 'none', `.wtile host must stay backdrop-filter: none so fixed panels escape`);
      assert.match(initial.wtileBackdrop ?? '', /blur\(20px\)/, `.wtile::before expected Z1 blur(20px), got ${initial.wtileBackdrop}`);
      assert.match(initial.cmdBackdrop ?? '', /blur\(12px\)/, `.cta-cmd expected Clear blur(12px), got ${initial.cmdBackdrop}`);
      assert.equal(initial.version, PKG_VERSION, `studio header badge should show ${PKG_VERSION}, got ${initial.version}`);
      assert.ok(initial.overflow <= 0, `expected 0px horizontal overflow at 1440px, got ${initial.overflow}px`);
      assert.ok(initial.targetPoint, 'missing .wtile target on /');

      /* Move pointer over .wtile via CDP Input.dispatchMouseEvent to verify live --gx/--gy and data-gaze-active. */
      await page.send('Input.dispatchMouseEvent', {
        type: 'mouseMoved',
        x: initial.targetPoint.x,
        y: initial.targetPoint.y,
        pointerType: 'mouse',
      });
      await sleep(120);

      const gaze = JSON.parse(await page.evaluate(`(() => {
        const wtile = document.querySelector('.hero-live .wtile') || document.querySelector('.entry .wtile');
        return JSON.stringify({
          gx: wtile ? wtile.style.getPropertyValue('--gx').trim() : '',
          gy: wtile ? wtile.style.getPropertyValue('--gy').trim() : '',
          active: wtile ? wtile.getAttribute('data-gaze-active') : null,
          errors: window.__v3Errors ?? [],
        });
      })()`));

      assert.notEqual(gaze.gx, '', `expected live --gx written on pointermove, got "${gaze.gx}"`);
      assert.notEqual(gaze.gy, '', `expected live --gy written on pointermove, got "${gaze.gy}"`);
      assert.equal(gaze.active, 'true', `expected data-gaze-active="true" on hovered .wtile, got ${gaze.active}`);
      assert.deepEqual(gaze.errors, [], `unexpected console/page errors: ${gaze.errors.join('; ')}`);
    } finally {
      await page.close();
    }

    /* 375px mobile viewport: 0px horizontal overflow, 0 console errors, and mobile .lact-panel docks cleanly to viewport bottom (no backdrop-filter trap). */
    const mob = await run.page({ width: 375, height: 812, scheme });
    try {
      await mob.send('Page.addScriptToEvaluateOnNewDocument', { source: ERROR_CAPTURE_SCRIPT });
      await mob.goto('/');
      await sleep(600);
      if (scheme === 'light') {
        await mob.evaluate(`document.documentElement.dataset.theme = 'light'`);
        await sleep(100);
      }
      const r = JSON.parse(await mob.evaluate(`(async () => {
        const sleep = (ms) => new Promise((res) => setTimeout(res, ms));
        const overflow = document.documentElement.scrollWidth - window.innerWidth;
        const trigger = document.querySelector('.hero-live .wtile[data-id="job"] .lact');
        let panelRect = null;
        if (trigger) {
          trigger.click();
          await sleep(150);
          const panel = document.querySelector('.hero-live .wtile[data-id="job"] .lact-panel');
          if (panel && !panel.hidden) {
            const b = panel.getBoundingClientRect();
            panelRect = { width: b.width, bottom: b.bottom, left: b.left, top: b.top };
          }
        }
        return JSON.stringify({
          overflow,
          hasTrigger: !!trigger,
          panelRect,
          errors: window.__v3Errors ?? [],
        });
      })()`));
      assert.ok(r.overflow <= 0, `expected 0px horizontal overflow at 375px (${scheme}), got ${r.overflow}px`);
      assert.equal(r.hasTrigger, true, 'missing .hero-live .wtile[data-id="job"] .lact trigger on 375px');
      assert.ok(r.panelRect, 'clicking .lact should open .lact-panel on 375px');
      assert.ok(r.panelRect.width >= 340, `mobile .lact-panel must dock full-width (>= 340px), got ${r.panelRect.width}px`);
      assert.ok(r.panelRect.bottom >= 780, `mobile .lact-panel must dock near viewport bottom (>= 780px), got ${r.panelRect.bottom}px`);
      assert.deepEqual(r.errors, [], `unexpected mobile console errors: ${r.errors.join('; ')}`);
    } finally {
      await mob.close();
    }
  });

  test(`Foundations (/foundations#material) Spatial Z-Plane Specimen renders 4 strata and live toggles (${scheme})`, { timeout: 60000 }, async () => {
    const page = await run.page({ width: 1440, height: 900, scheme });
    try {
      await page.send('Page.addScriptToEvaluateOnNewDocument', { source: ERROR_CAPTURE_SCRIPT });
      await page.goto('/foundations#material');
      await sleep(700);
      if (scheme === 'light') {
        await page.evaluate(`document.documentElement.dataset.theme = 'light'`);
        await sleep(100);
      }

      const before = JSON.parse(await page.evaluate(`(() => {
        const stage = document.querySelector('#material [data-zstage]');
        const q = (s) => stage?.querySelector('[data-stratum="' + s + '"]') ?? null;
        const bf = (s, pseudo = null) => { const el = q(s); return el ? getComputedStyle(el, pseudo).backdropFilter : null; };
        return JSON.stringify({
          hasStage: !!stage,
          strata: { z1: !!q('z1'), z2: !!q('z2'), pill: !!q('pill'), well: !!q('well') },
          blurs: { z1: bf('z1', '::before'), z2: bf('z2', '::before'), pill: bf('pill') },
          stageBg: stage ? getComputedStyle(stage).backgroundImage : null,
          overflow: document.documentElement.scrollWidth - window.innerWidth,
        });
      })()`));

      assert.equal(before.hasStage, true, 'missing Spatial Z-Plane Specimen [data-zstage] in #material');
      assert.deepEqual(before.strata, { z1: true, z2: true, pill: true, well: true });
      assert.match(before.blurs.z1 ?? '', /blur\(20px\)/, `Z1 stratum::before expected 20px blur, got ${before.blurs.z1}`);
      assert.match(before.blurs.z2 ?? '', /blur\(30px\)/, `Z2 stratum::before expected 30px blur, got ${before.blurs.z2}`);
      assert.match(before.blurs.pill ?? '', /blur\(12px\)/, `Pill stratum expected 12px blur, got ${before.blurs.pill}`);
      assert.notEqual(before.stageBg, 'none', 'Z0 stage should show --z0-field before reduced transparency');
      assert.ok(before.overflow <= 0, `expected 0px horizontal overflow on /foundations at 1440px, got ${before.overflow}px`);

      /* Toggle Reduced transparency -> live backdrop-filter: none across all 3 glass strata. */
      const afterToggle = JSON.parse(await page.evaluate(`(async () => {
        const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
        const stage = document.querySelector('#material [data-zstage]');
        const rtBtn = document.querySelector('#material [data-zctrl="reduced-transparency"]');
        const gazeBtn = document.querySelector('#material [data-zctrl="gaze"]');
        rtBtn.click();
        await sleep(80);
        const bf = (s, pseudo = null) => getComputedStyle(stage.querySelector('[data-stratum="' + s + '"]'), pseudo).backdropFilter;
        const rtState = {
          attr: stage.getAttribute('data-reduced-transparency'),
          stageBg: getComputedStyle(stage).backgroundImage,
          blurs: { z1: bf('z1', '::before'), z2: bf('z2', '::before'), pill: bf('pill') },
        };
        gazeBtn.click();
        await sleep(80);
        return JSON.stringify({
          rtState,
          gazeAttr: stage.getAttribute('data-gaze'),
          errors: window.__v3Errors ?? [],
        });
      })()`));

      assert.equal(afterToggle.rtState.attr, 'true');
      assert.equal(afterToggle.rtState.stageBg, 'none', 'reduced transparency clears --z0-field on specimen stage');
      assert.equal(afterToggle.rtState.blurs.z1, 'none', 'Z1 stratum drops backdrop-filter to none');
      assert.equal(afterToggle.rtState.blurs.z2, 'none', 'Z2 stratum drops backdrop-filter to none');
      assert.equal(afterToggle.rtState.blurs.pill, 'none', 'Pill stratum drops backdrop-filter to none');
      assert.equal(afterToggle.gazeAttr, 'off', 'Gaze toggle sets data-gaze="off"');
      assert.deepEqual(afterToggle.errors, [], `unexpected console errors on /foundations: ${afterToggle.errors.join('; ')}`);
    } finally {
      await page.close();
    }

    /* 375px mobile viewport on /foundations#material: 0px horizontal overflow. */
    const mob = await run.page({ width: 375, height: 812, scheme });
    try {
      await mob.send('Page.addScriptToEvaluateOnNewDocument', { source: ERROR_CAPTURE_SCRIPT });
      await mob.goto('/foundations#material');
      await sleep(600);
      if (scheme === 'light') {
        await mob.evaluate(`document.documentElement.dataset.theme = 'light'`);
        await sleep(100);
      }
      const r = JSON.parse(await mob.evaluate(`JSON.stringify({
        overflow: document.documentElement.scrollWidth - window.innerWidth,
        errors: window.__v3Errors ?? [],
      })`));
      assert.ok(r.overflow <= 0, `expected 0px horizontal overflow on /foundations at 375px (${scheme}), got ${r.overflow}px`);
      assert.deepEqual(r.errors, [], `unexpected mobile errors on /foundations: ${r.errors.join('; ')}`);
    } finally {
      await mob.close();
    }
  });
}
