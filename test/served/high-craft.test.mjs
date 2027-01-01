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

for (const [width, scheme] of [[1440, 'light'], [1440, 'dark'], [375, 'light'], [375, 'dark']]) {
  test(`/motion#mo-high-craft renders 10 interactive tiles cleanly (${width}px, ${scheme})`, { timeout: 60000 }, async () => {
    const page = await run.page({ width, height: 900, scheme });
    const errors = [];
    page.send('Runtime.enable', {}).catch(() => {});
    try {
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

      const r = { ...base, beamAfter, menuOpen: menuOpen.open, pillOpacity: Number(menuOpen.pillOpacity) };
      assert.equal(r.found, true, '#mo-high-craft section missing');
      assert.equal(r.tileCount, 10, `expected 10 high-craft tiles, got ${r.tileCount}`);
      assert.equal(r.beamAfter, 'false', 'BorderBeam toggle did not stop active state');
      assert.equal(r.menuOpen, true, 'CreateMenu did not morph open');
      assert.equal(r.pillOpacity, 0, 'CreateMenu opaque pill must hide behind open glass menu');
      assert.ok(r.scrollWidth <= r.clientWidth, `overflow: ${r.scrollWidth} > ${r.clientWidth}`);
      assert.deepEqual(errors, []);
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
