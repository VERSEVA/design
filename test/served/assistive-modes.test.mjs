// Assistive media modes (VD-04 & 3.0 Spatial Glass): prefers-reduced-transparency: reduce,
// runtime [data-reduced-transparency="true"], and forced-colors: active.
// Runs headless Chrome over out/ (chrome.mjs) via CDP Emulation.setEmulatedMedia to prove that
// reduced transparency nulls all three volumetric frost tiers (30px Z2 / 20px Z1 / 12px Pill)
// to solid ladder fills, and forced colors preserves visible focus outlines, CanvasText borders,
// and opaque disabled states.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './chrome.mjs';

const PROBE_PAGE = '/__probe/assistive';
const PROBE_HTML = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Assistive media modes probe</title>
<link rel="stylesheet" href="/tokens.css">
<link rel="stylesheet" href="/components.css">
<style>
  * { margin: 0; box-sizing: border-box; }
  body { background-color: var(--bg); background-image: var(--z0-field); color: var(--text-1); font-family: var(--font-sans); padding: var(--s-5); display: grid; gap: var(--s-4); }
  #p-probe-z1 { background: var(--glass-z1-solid); }
  #p-probe-z2 { background: var(--glass-z2-solid); }
  #p-probe-surface { background: var(--surface); }
</style>
</head>
<body>
  <div class="card" id="p-card"><div class="bd">Card surface</div></div>
  <div class="glass" id="p-glass"><div class="bd">Glass panel</div></div>
  <div class="bento-tile" id="p-bento">Bento tile</div>
  <div>
    <button class="cmd-pill" id="p-pill" type="button">Command pill</button>
    <button class="btn btn-primary" id="p-btn" type="button">Save</button>
    <button class="btn btn-primary" id="p-btn-dis" type="button" disabled>Disabled primary</button>
    <button class="btn btn-ghost" id="p-ghost-dis" type="button" disabled>Disabled ghost</button>
  </div>
  <div class="field"><label for="p-inp-dis">Read only</label><input id="p-inp-dis" value="Locked" disabled></div>
  <label class="sel switch-wrap"><input class="sw" id="p-sw" type="checkbox" role="switch" checked><span class="switch" id="p-switch"></span>Enabled</label>
  <span class="badge ok" id="p-badge">Verified</span>
  <div class="callout info" id="p-callout"><b>Note:</b> Info status callout.</div>
  <div class="progress" id="p-progress"><div class="fill" style="--progress: 0.6"></div></div>
  <div class="bulkbar" id="p-bulkbar" role="toolbar" aria-label="Bulk"><span class="count">2 selected</span><button class="btn btn-ghost sm" type="button">Export</button></div>
  <div class="scrim" id="p-scrim" hidden></div>
  <nav class="navshell" id="p-navshell" aria-label="Mobile nav"><div class="navmain" id="p-navmain"><button class="tab on" id="p-tab-on" type="button"><span>Home</span></button><button class="tab" type="button"><span>Activity</span></button></div></nav>
  <div id="p-probe-z1" hidden></div>
  <div id="p-probe-z2" hidden></div>
  <div id="p-probe-surface" hidden></div>
</body>
</html>`;

const READ_GLASS = `(() => {
  const root = getComputedStyle(document.documentElement);
  const cs = (id, pseudo = null) => getComputedStyle(document.getElementById(id), pseudo);
  const nav = cs('p-navshell');
  const bulk = cs('p-bulkbar');
  const bento = cs('p-bento');
  const bentoBefore = cs('p-bento', '::before');
  const pill = cs('p-pill');
  const glass = cs('p-glass');
  const card = cs('p-card');
  const solidOf = (a, b) => (b && b.backgroundColor && b.backgroundColor !== 'rgba(0, 0, 0, 0)' ? b.backgroundColor : a.backgroundColor);
  return JSON.stringify({
    matches: matchMedia('(prefers-reduced-transparency: reduce)').matches,
    glassBlur: root.getPropertyValue('--glass-blur').trim(),
    glassSat: root.getPropertyValue('--glass-sat').trim(),
    glassGlow: root.getPropertyValue('--glass-glow').trim(),
    glassInset: root.getPropertyValue('--glass-inset').trim(),
    surfaceBody: root.getPropertyValue('--surface-body').trim(),
    navPillInset: root.getPropertyValue('--nav-pill-inset').trim(),
    z0Field: root.getPropertyValue('--z0-field').trim(),
    z1Blur: root.getPropertyValue('--glass-z1-blur').trim(),
    z2Blur: root.getPropertyValue('--glass-z2-blur').trim(),
    pillBlur: root.getPropertyValue('--glass-pill-blur').trim(),
    z1Solid: cs('p-probe-z1').backgroundColor,
    z2Solid: cs('p-probe-z2').backgroundColor,
    surfaceBg: cs('p-probe-surface').backgroundColor,
    cardBg: card.backgroundColor,
    glassBg: glass.backgroundColor,
    bentoBg: solidOf(bento, bentoBefore),
    navBg: nav.backgroundColor,
    bulkBg: bulk.backgroundColor,
    pillBg: pill.backgroundColor,
    navBackdrop: nav.backdropFilter,
    bulkBackdrop: bulk.backdropFilter,
    bentoHostBackdrop: bento.backdropFilter,
    bentoBackdrop: bentoBefore.backdropFilter,
    pillBackdrop: pill.backdropFilter,
  });
})()`;

let run;
before(async () => { run = await start({ extra: { [PROBE_PAGE]: PROBE_HTML } }); });
after(async () => { await run?.stop(); });

const SCHEMES = ['dark', 'light'];

for (const scheme of SCHEMES) {
  test(`prefers-reduced-transparency and [data-reduced-transparency="true"] null all 3 Spatial Glass tiers (${scheme})`, { timeout: 60000 }, async () => {
    const page = await run.page({ width: 375, height: 812, scheme });
    try {
      /* 1. Baseline: Z2 30px on navshell & bulkbar, Z1 20px on bento-tile, Clear 12px on cmd-pill. */
      await page.send('Emulation.setEmulatedMedia', {
        features: [
          { name: 'prefers-color-scheme', value: scheme },
          { name: 'prefers-reduced-transparency', value: 'no-preference' },
        ],
      });
      await page.goto(PROBE_PAGE);
      if (scheme === 'light') await page.evaluate(`document.documentElement.dataset.theme = 'light'`);
      const baseline = JSON.parse(await page.evaluate(READ_GLASS));
      assert.equal(baseline.matches, false);
      assert.equal(baseline.glassBlur, '20px');
      assert.match(baseline.navBackdrop, /blur\(30px\)/, `navshell expected 30px Z2 blur, got ${baseline.navBackdrop}`);
      assert.match(baseline.bulkBackdrop, /blur\(30px\)/, `bulkbar expected 30px Z2 blur, got ${baseline.bulkBackdrop}`);
      assert.equal(baseline.bentoHostBackdrop, 'none', `bento-tile host must keep backdrop-filter: none so fixed children escape (got ${baseline.bentoHostBackdrop})`);
      assert.match(baseline.bentoBackdrop, /blur\(20px\)/, `bento-tile::before expected 20px Z1 blur, got ${baseline.bentoBackdrop}`);
      assert.match(baseline.pillBackdrop, /blur\(12px\)/, `cmd-pill expected 12px Clear blur, got ${baseline.pillBackdrop}`);

      /* 2. Runtime [data-reduced-transparency="true"] attribute toggle nulls all 3 blur tiers live. */
      await page.evaluate(`document.documentElement.dataset.reducedTransparency = 'true'`);
      const attrReduced = JSON.parse(await page.evaluate(READ_GLASS));
      assert.equal(attrReduced.glassBlur, '0px');
      assert.equal(attrReduced.z0Field, 'none');
      assert.equal(attrReduced.z1Blur, 'none');
      assert.equal(attrReduced.z2Blur, 'none');
      assert.equal(attrReduced.pillBlur, 'none');
      assert.equal(attrReduced.navBackdrop, 'none', 'navshell clears backdrop-filter on data-reduced-transparency');
      assert.equal(attrReduced.bulkBackdrop, 'none', 'bulkbar clears backdrop-filter on data-reduced-transparency');
      assert.equal(attrReduced.bentoBackdrop, 'none', 'bento-tile clears backdrop-filter on data-reduced-transparency');
      assert.equal(attrReduced.pillBackdrop, 'none', 'cmd-pill clears backdrop-filter on data-reduced-transparency');
      assert.ok(
        [attrReduced.z1Solid, attrReduced.surfaceBg].includes(attrReduced.bentoBg),
        `bento-tile should fall back to solid fill (${attrReduced.bentoBg} vs ${attrReduced.z1Solid} / ${attrReduced.surfaceBg})`,
      );
      assert.ok(
        [attrReduced.z2Solid, attrReduced.surfaceBg].includes(attrReduced.bulkBg),
        `bulkbar should fall back to solid fill (${attrReduced.bulkBg} vs ${attrReduced.z2Solid} / ${attrReduced.surfaceBg})`,
      );
      assert.ok(
        [attrReduced.z2Solid, attrReduced.surfaceBg].includes(attrReduced.pillBg),
        `cmd-pill should fall back to solid fill (${attrReduced.pillBg} vs ${attrReduced.z2Solid} / ${attrReduced.surfaceBg})`,
      );

      /* 3. OS media query prefers-reduced-transparency: reduce nulls all 3 blur tiers cleanly. */
      await page.send('Emulation.setEmulatedMedia', {
        features: [
          { name: 'prefers-color-scheme', value: scheme },
          { name: 'prefers-reduced-transparency', value: 'reduce' },
        ],
      });
      await page.goto(PROBE_PAGE);
      if (scheme === 'light') await page.evaluate(`document.documentElement.dataset.theme = 'light'`);
      const reduced = JSON.parse(await page.evaluate(READ_GLASS));
      assert.equal(reduced.matches, true);
      assert.equal(reduced.glassBlur, '0px');
      assert.equal(reduced.glassSat, '1');
      assert.equal(reduced.glassGlow, 'none');
      assert.equal(reduced.glassInset, 'none');
      assert.equal(reduced.surfaceBody, 'none');
      assert.equal(reduced.navPillInset, 'none');
      assert.equal(reduced.z0Field, 'none');
      assert.equal(reduced.z1Blur, 'none');
      assert.equal(reduced.z2Blur, 'none');
      assert.equal(reduced.pillBlur, 'none');
      assert.ok(
        [reduced.z1Solid, reduced.cardBg].includes(reduced.glassBg),
        `glass panel should fall back to solid fill (${reduced.glassBg} vs ${reduced.z1Solid} / ${reduced.cardBg})`,
      );
      assert.ok(
        [reduced.z1Solid, reduced.cardBg].includes(reduced.bentoBg),
        `bento-tile should fall back to solid fill (${reduced.bentoBg} vs ${reduced.z1Solid} / ${reduced.cardBg})`,
      );
      assert.equal(reduced.navBackdrop, 'none', 'navshell clears backdrop-filter');
      assert.equal(reduced.bulkBackdrop, 'none', 'bulkbar clears backdrop-filter');
      assert.equal(reduced.bentoBackdrop, 'none', 'bento-tile clears backdrop-filter');
      assert.equal(reduced.pillBackdrop, 'none', 'cmd-pill clears backdrop-filter');
    } finally {
      await page.close();
    }
  });

  test(`forced-colors: active preserves focus outlines, borders, and opaque disabled states (${scheme})`, { timeout: 60000 }, async () => {
    const page = await run.page({ width: 375, height: 812, scheme });
    try {
      await page.send('Emulation.setEmulatedMedia', {
        features: [
          { name: 'prefers-color-scheme', value: scheme },
          { name: 'forced-colors', value: 'active' },
        ],
      });
      await page.goto(PROBE_PAGE);
      if (scheme === 'light') await page.evaluate(`document.documentElement.dataset.theme = 'light'`);

      /* Move keyboard focus via Tab to trigger :focus-visible on #p-btn (past #p-pill). */
      await page.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
      await page.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
      await page.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
      await page.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });

      const r = JSON.parse(await page.evaluate(`(() => {
        const cs = (id) => getComputedStyle(document.getElementById(id));
        const borderOk = (id) => {
          const s = cs(id);
          return s.borderTopStyle === 'solid' && parseFloat(s.borderTopWidth) >= 1;
        };
        const btn = document.getElementById('p-btn');
        if (document.activeElement !== btn) btn.focus();
        const btnStyle = getComputedStyle(btn);
        const tabOn = cs('p-tab-on');
        return JSON.stringify({
          matches: matchMedia('(forced-colors: active)').matches,
          activeId: document.activeElement?.id ?? null,
          btnOutlineStyle: btnStyle.outlineStyle,
          btnOutlineWidth: parseFloat(btnStyle.outlineWidth),
          btnForcedColorAdjust: btnStyle.forcedColorAdjust,
          tabOnForcedColorAdjust: tabOn.forcedColorAdjust,
          borders: {
            card: borderOk('p-card'),
            glass: borderOk('p-glass'),
            btn: borderOk('p-btn'),
            badge: borderOk('p-badge'),
            callout: borderOk('p-callout'),
            switchTrack: borderOk('p-switch'),
            progress: borderOk('p-progress'),
          },
          disabledOpacity: {
            primary: cs('p-btn-dis').opacity,
            ghost: cs('p-ghost-dis').opacity,
            input: cs('p-inp-dis').opacity,
          },
        });
      })()`));

      assert.equal(r.matches, true);
      assert.equal(r.activeId, 'p-btn');
      assert.equal(r.btnOutlineStyle, 'solid', 'focused .btn keeps a solid outline for WHCM');
      assert.ok(r.btnOutlineWidth >= 2, `focused .btn outlineWidth >= 2px (got ${r.btnOutlineWidth})`);
      assert.equal(r.btnForcedColorAdjust, 'none', 'primary button preserves system Highlight painting');
      assert.equal(r.tabOnForcedColorAdjust, 'none', 'active tab preserves system Highlight painting');
      for (const [name, ok] of Object.entries(r.borders)) {
        assert.equal(ok, true, `${name} must carry a >=1px solid border in forced-colors`);
      }
      for (const [name, op] of Object.entries(r.disabledOpacity)) {
        assert.equal(op, '1', `disabled ${name} must stay at opacity 1 in forced-colors (got ${op})`);
      }
    } finally {
      await page.close();
    }
  });
}

test('served studio /components honors both assistive media modes cleanly', { timeout: 60000 }, async () => {
  const page = await run.page({ width: 1280, height: 900, scheme: 'dark' });
  try {
    await page.send('Emulation.setEmulatedMedia', {
      features: [
        { name: 'prefers-color-scheme', value: 'dark' },
        { name: 'prefers-reduced-transparency', value: 'reduce' },
      ],
    });
    await page.goto('/components');
    const rt = JSON.parse(await page.evaluate(`JSON.stringify({
      matches: matchMedia('(prefers-reduced-transparency: reduce)').matches,
      glassBlur: getComputedStyle(document.documentElement).getPropertyValue('--glass-blur').trim(),
      hasCard: !!document.querySelector('.card'),
    })`));
    assert.equal(rt.matches, true);
    assert.equal(rt.glassBlur, '0px');
    assert.equal(rt.hasCard, true);

    await page.send('Emulation.setEmulatedMedia', {
      features: [
        { name: 'prefers-color-scheme', value: 'dark' },
        { name: 'forced-colors', value: 'active' },
      ],
    });
    await page.goto('/components');
    const fc = JSON.parse(await page.evaluate(`(() => {
      const card = document.querySelector('.card');
      const s = card ? getComputedStyle(card) : null;
      return JSON.stringify({
        matches: matchMedia('(forced-colors: active)').matches,
        cardBorder: s ? s.borderTopStyle + ' ' + s.borderTopWidth : null,
      });
    })()`));
    assert.equal(fc.matches, true);
    assert.equal(fc.cardBorder, 'solid 1px');
  } finally {
    await page.close();
  }
});
