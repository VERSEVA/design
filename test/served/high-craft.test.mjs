// Headless Chrome served proof for the 10 High-Craft Interactions on /motion#mo-high-craft:
// verifies desktop (1440px) and mobile (375px), light and dark themes, zero horizontal
// overflow, reduced-motion cascade, interactive controls, and zero console errors.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './chrome.mjs';

let run;
before(async () => { run = await start(); });
after(async () => { await run?.stop(); });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const EXPECTED_TILE_IDS = [
  'voice-glow',
  'image-accordion',
  'gooey-melt',
  'border-beam',
  'create-menu',
  'liquid-metal',
  'voice-ring',
  'follow-through',
  'thinking-orbs',
  'confirm-distort',
];

for (const [width, scheme] of [[1440, 'light'], [1440, 'dark'], [375, 'light'], [375, 'dark']]) {
  test(`/motion#mo-high-craft renders 10 interactive tiles cleanly (${width}px, ${scheme})`, { timeout: 60000 }, async () => {
    const page = await run.page({ width, height: 900, scheme });
    try {
      await page.send('Page.addScriptToEvaluateOnNewDocument', {
        source: `(() => {
          window.__hcErrors = [];
          window.addEventListener('error', (e) => window.__hcErrors.push(String(e.message || e.error || 'error')));
          window.addEventListener('unhandledrejection', (e) => window.__hcErrors.push(String(e.reason || 'rejection')));
          const origErr = console.error.bind(console);
          console.error = (...args) => { window.__hcErrors.push(args.map(String).join(' ')); origErr(...args); };
        })()`,
      });
      await page.goto('/motion#mo-high-craft');
      await sleep(900);
      const base = JSON.parse(await page.evaluate(`(() => {
        const sec = document.querySelector('#mo-high-craft');
        const tiles = sec ? [...sec.querySelectorAll('section.stile')] : [];
        return JSON.stringify({
          found: !!sec,
          tileCount: tiles.length,
          tileIds: tiles.map((t) => t.id),
          scrollWidth: document.documentElement.scrollWidth,
          clientWidth: document.documentElement.clientWidth,
        });
      })()`));

      await page.evaluate(`document.querySelector('#border-beam .mo-hc-bar button')?.click()`);
      await sleep(150);
      const beamAfter = await page.evaluate(`document.querySelector('#border-beam .hc-beam')?.getAttribute('data-active') ?? null`);
      await page.evaluate(`document.querySelector('#border-beam .mo-hc-bar button')?.click()`);

      await page.evaluate(`document.querySelector('#create-menu .hc-morph-pill')?.click()`);
      await sleep(400);
      const menuOpen = JSON.parse(await page.evaluate(`JSON.stringify({
        open: !!document.querySelector('#create-menu [role="menu"]'),
        pillOpacity: getComputedStyle(document.querySelector('#create-menu .hc-morph-pill')).opacity,
      })`));
      await page.evaluate(`document.querySelector('#create-menu .hc-morph-pill')?.click()`);

      const vglowRatio = await page.evaluate(`(() => {
        const box = document.querySelector('#voice-glow .hc-vglow');
        const edge = document.querySelector('#voice-glow .hc-vglow-edge');
        if (!box || !edge) return 0;
        const br = box.getBoundingClientRect();
        const er = edge.getBoundingClientRect();
        const cs = getComputedStyle(box);
        const innerW = br.width - parseFloat(cs.borderLeftWidth || 0) - parseFloat(cs.borderRightWidth || 0);
        return innerW > 0 ? er.width / innerW : 0;
      })()`);

      let hoverTakeoverOk = true;
      let hoverMetaOk = true;
      if (width >= 1024) {
        const hoverSetup = JSON.parse(await page.evaluate(`(() => {
          const s1 = document.querySelector('#image-accordion .hc-accord-slice:nth-child(1)');
          const s3 = document.querySelector('#image-accordion .hc-accord-slice:nth-child(3)');
          s3?.scrollIntoView({ behavior: 'instant', block: 'center' });
          const r1 = s1.getBoundingClientRect();
          const r3 = s3.getBoundingClientRect();
          return JSON.stringify({ w1Before: r1.width, w3Before: r3.width, x: r3.left + r3.width / 2, y: r3.top + r3.height / 2 });
        })()`));
        await page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: hoverSetup.x, y: hoverSetup.y });
        await sleep(550);
        const hoverAfter = JSON.parse(await page.evaluate(`(() => {
          const s1 = document.querySelector('#image-accordion .hc-accord-slice:nth-child(1)');
          const s3 = document.querySelector('#image-accordion .hc-accord-slice:nth-child(3)');
          const s3Meta = s3.querySelector('.hc-accord-label span');
          const s1Meta = s1.querySelector('.hc-accord-label span');
          return JSON.stringify({
            w1After: s1.getBoundingClientRect().width,
            w3After: s3.getBoundingClientRect().width,
            s3MetaOpacity: s3Meta ? Number.parseFloat(getComputedStyle(s3Meta).opacity) : 0,
            s1MetaOpacity: s1Meta ? Number.parseFloat(getComputedStyle(s1Meta).opacity) : 1,
          });
        })()`));
        hoverTakeoverOk = hoverAfter.w3After > hoverSetup.w3Before * 1.3 && hoverAfter.w3After > hoverAfter.w1After;
        hoverMetaOk = hoverAfter.s3MetaOpacity >= 0.8 && hoverAfter.s1MetaOpacity <= 0.1;
        await page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 4, y: 4 });
      }

      await page.evaluate(`document.querySelector('#image-accordion .hc-accord-slice:nth-child(2)')?.click()`);
      await sleep(120);
      const accordActive = await page.evaluate(`document.querySelector('#image-accordion .hc-accord-slice:nth-child(2)')?.getAttribute('aria-pressed') ?? null`);

      await page.evaluate(`document.querySelector('#follow-through [role="slider"]')?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))`);
      await sleep(120);
      const sliderVal = await page.evaluate(`document.querySelector('#follow-through [role="slider"]')?.getAttribute('aria-valuenow') ?? null`);

      await page.evaluate(`document.querySelector('#confirm-distort .hc-distort-acts button')?.click()`);
      await sleep(950);
      const confirmPhase = await page.evaluate(`document.querySelector('#confirm-distort .hc-distort')?.getAttribute('data-phase') ?? null`);

      const errors = JSON.parse(await page.evaluate(`JSON.stringify(window.__hcErrors || [])`));

      assert.equal(base.found, true, '#mo-high-craft section missing');
      assert.equal(base.tileCount, 10, `expected 10 high-craft tiles, got ${base.tileCount}`);
      assert.deepEqual(base.tileIds, EXPECTED_TILE_IDS, 'tile IDs mismatch');
      assert.equal(beamAfter, 'false', 'BorderBeam toggle did not stop active state');
      assert.equal(menuOpen.open, true, 'CreateMenu did not morph open');
      assert.equal(Number(menuOpen.pillOpacity), 0, 'CreateMenu opaque pill must hide behind open glass menu');
      assert.equal(accordActive, 'true', 'ImageAccordion slice did not activate');
      assert.ok(vglowRatio >= 0.98, `VoiceGlow edge must span >=98% inner width, got ${vglowRatio}`);
      assert.equal(hoverTakeoverOk, true, 'ImageAccordion :has() hover did not expand hovered slice over active slice');
      assert.equal(hoverMetaOk, true, 'ImageAccordion hovered slice metadata must become visible (>=0.8) while active-not-hovered hides');
      assert.equal(sliderVal, '55', 'FollowThroughSlider keyboard step failed');
      assert.equal(confirmPhase, 'done', 'ConfirmDistort did not resolve to done');
      assert.ok(base.scrollWidth <= base.clientWidth, `overflow: ${base.scrollWidth} > ${base.clientWidth}`);
      assert.deepEqual(errors, [], `unexpected runtime/console errors: ${errors.join(' | ')}`);
    } finally {
      await page.close();
    }
  });
}

test('/motion#mo-high-craft honors prefers-reduced-motion cascade', { timeout: 60000 }, async () => {
  const page = await run.page({ width: 1440, height: 900, scheme: 'dark', reducedMotion: true });
  try {
    await page.goto('/motion#mo-high-craft');
    await sleep(700);
    const r = JSON.parse(await page.evaluate(`(() => {
      const rotor = document.querySelector('#border-beam .hc-beam-rotor');
      const aura = document.querySelector('#border-beam .hc-beam-aura');
      const sweep = document.querySelector('#voice-glow .hc-vglow-sweep');
      const gooLayer = document.querySelector('#gooey-melt .hc-goo-layer');
      const slice = document.querySelector('#image-accordion .hc-accord-slice');
      document.documentElement.setAttribute('data-reduced-motion', 'true');
      const beforeTrans = slice ? getComputedStyle(slice, '::before').transitionProperty : null;
      return JSON.stringify({
        rotorDisplay: rotor ? getComputedStyle(rotor).display : null,
        auraDisplay: aura ? getComputedStyle(aura).display : null,
        sweepDisplay: sweep ? getComputedStyle(sweep).display : null,
        sweepAnim: sweep ? getComputedStyle(sweep).animationName : null,
        gooFilter: gooLayer ? gooLayer.style.filter : null,
        beforeTrans,
      });
    })()`));
    assert.equal(r.rotorDisplay, 'none', 'BorderBeam rotor must hide under prefers-reduced-motion');
    assert.equal(r.auraDisplay, 'none', 'BorderBeam aura must hide under prefers-reduced-motion');
    assert.equal(r.sweepDisplay, 'none', 'VoiceGlow sweep must hide under prefers-reduced-motion');
    assert.equal(r.sweepAnim, 'none', 'VoiceGlow sweep animationName must neutralize to none');
    assert.equal(r.beforeTrans, 'none', 'ImageAccordion ::before transition must neutralize outside :is()');
    assert.equal(r.gooFilter, '', 'GooeyMelt filter must be omitted under prefers-reduced-motion');
  } finally {
    await page.close();
  }
});
