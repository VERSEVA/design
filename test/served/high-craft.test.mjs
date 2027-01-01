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
  'gooey-melt',
  'voice-glow',
  'image-accordion',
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
      const gooLayer = document.querySelector('#gooey-melt .hc-goo-layer');
      return JSON.stringify({
        rotorDisplay: rotor ? getComputedStyle(rotor).display : null,
        gooFilter: gooLayer ? gooLayer.style.filter : null,
      });
    })()`));
    assert.equal(r.rotorDisplay, 'none', 'BorderBeam rotor must hide under prefers-reduced-motion');
    assert.equal(r.gooFilter, '', 'GooeyMelt filter must be omitted under prefers-reduced-motion');
  } finally {
    await page.close();
  }
});
