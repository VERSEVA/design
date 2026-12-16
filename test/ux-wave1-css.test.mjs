// Wave 1 UX/UI craft & accessibility invariants (VD-01..VD-13, Decisions D1..D5).
// Reads tokens.css, components.css, themes/*.css, tailwind.css, tailwind.preset.cjs and contrast-pairs.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { resolveTokens } from '../bin/token-resolver.mjs';
import { PAIRS } from '../bin/contrast-pairs.mjs';

const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (...p) => fs.readFileSync(path.join(root, ...p), 'utf8');

const TOKENS = read('tokens.css');
const CSS = read('components.css');
const CSS_CLEAN = CSS.replace(/\/\*[\s\S]*?\*\//g, '');
const TW4 = read('tailwind.css');
const TW3 = require(path.join(root, 'tailwind.preset.cjs'));
const themeFiles = fs.readdirSync(path.join(root, 'themes')).filter((f) => f.endsWith('.css')).sort();
const RESOLVED = resolveTokens([TOKENS, ...themeFiles.map((f) => read('themes', f))]);

test('D1 + D2: calibrated dark accent, white CTA ink, dark text ladder, and separated light danger', () => {
  assert.deepEqual(RESOLVED.unresolved, []);
  const { dark, light } = RESOLVED.themes.signature;
  assert.deepEqual(dark.accent, { type: 'color', r: 217, g: 43, b: 36, a: 1 });
  assert.deepEqual(dark['accent-ink'], { type: 'color', r: 255, g: 255, b: 255, a: 1 });
  assert.deepEqual(dark['text-1'], { type: 'color', r: 232, g: 235, b: 240, a: 1 });
  assert.deepEqual(dark['text-2'], { type: 'color', r: 173, g: 180, b: 192, a: 1 });
  assert.deepEqual(dark['text-3'], { type: 'color', r: 141, g: 149, b: 163, a: 1 });
  assert.deepEqual(light.danger, { type: 'color', r: 155, g: 28, b: 66, a: 1 });
  assert.notDeepEqual(light.danger, light.accent);
});

test('D4: cobalt and slate themes override --data-alt away from blue, and CVD-safe cat/div palettes resolve', () => {
  for (const slug of ['cobalt', 'slate']) {
    assert.deepEqual(RESOLVED.themes[slug].dark['data-alt'], { type: 'color', r: 217, g: 155, b: 56, a: 1 }, `${slug}.dark`);
    assert.deepEqual(RESOLVED.themes[slug].light['data-alt'], { type: 'color', r: 180, g: 105, b: 14, a: 1 }, `${slug}.light`);
  }
  for (const mode of ['dark', 'light']) {
    for (const k of ['cat-1', 'cat-2', 'cat-3', 'cat-4', 'cat-5', 'div-low', 'div-mid', 'div-high']) {
      assert.equal(RESOLVED.themes.signature[mode][k]?.type, 'color', `${mode}.${k}`);
    }
  }
});

test('D5 + VD-07 + VD-12 + VD-13: 5-rung canvas, scrim, disabled, matte buttons, info, stacking, type ramp, ratios and motion tokens', () => {
  const dark = RESOLVED.themes.signature.dark;
  const light = RESOLVED.themes.signature.light;
  assert.deepEqual(dark['surface-sunken'], { type: 'color', r: 8, g: 10, b: 13, a: 1 });
  assert.deepEqual(dark['surface-3'], { type: 'color', r: 28, g: 32, b: 41, a: 1 });
  assert.deepEqual(light['surface-sunken'], { type: 'color', r: 236, g: 238, b: 243, a: 1 });
  assert.deepEqual(light['surface-3'], { type: 'color', r: 255, g: 255, b: 255, a: 1 });

  const mustExist = [
    'scrim', 'disabled-bg', 'disabled-ink', 'disabled-border', 'disabled-opacity',
    'accent-fill', 'accent-fill-hover', 'btn-inset', 'btn-shadow', 'sec-fill', 'sec-border',
    'wash-hover', 'wash-active', 'selected-bg', 'accent-active',
    'info', 'info-bg', 'info-border', 'success-border', 'warn-border', 'danger-border', 'danger-solid', 'danger-ink',
    'z-base', 'z-sticky', 'z-chrome', 'z-rail', 'z-nav', 'z-popover', 'z-tooltip', 'z-scrim', 'z-overlay', 'z-toast', 'z-skip',
    'fs-display', 'fs-h1', 'fs-h2', 'fs-h3', 'fs-body', 'fs-sm', 'fs-caption', 'fs-label', 'fs-micro',
    'lh-display', 'lh-body', 'lh-ui', 'lh-label', 'ls-display', 'ls-h1',
    'ratio-video', 'ratio-wide', 'ratio-card', 'ratio-square',
    'r-inner', 'dur-exit', 'dur-fade', 'motion-dist', 'motion-scale',
  ];
  for (const name of mustExist) {
    assert.ok(dark[name], `dark missing --${name}`);
    assert.ok(light[name], `light missing --${name}`);
  }
  assert.equal(dark['disabled-opacity'].value, '0.48');
  assert.equal(dark['dur-exit'].value, '150ms');
  assert.equal(dark['dur-fade'].value, '120ms');
  assert.equal(dark['motion-dist'].value, '1');
  assert.equal(dark['motion-scale'].value, '1');
});

test('Tailwind v4 and v3 bridges map stacking, type scale, ratios, durations and all 6 easings', () => {
  for (const k of ['--z-base', '--z-overlay', '--z-toast', '--z-skip', '--ease-exit', '--ease-back', '--dur-exit', '--dur-fade', '--text-display', '--text-body', '--aspect-wide', '--color-surface-sunken', '--color-surface-3', '--color-info']) {
    assert.ok(TW4.includes(`${k}:`), `tailwind.css missing ${k}`);
  }
  const ex = TW3.theme.extend;
  for (const z of ['base', 'sticky', 'chrome', 'rail', 'nav', 'popover', 'tooltip', 'scrim', 'overlay', 'toast', 'skip']) {
    assert.equal(ex.zIndex[z], `var(--z-${z})`);
  }
  for (const e of ['standard', 'emph', 'spring', 'entrance', 'exit', 'back']) {
    assert.equal(ex.transitionTimingFunction[e], `var(--ease-${e})`);
  }
  for (const d of ['1', '2', '3', '4', 'exit', 'fade']) {
    assert.equal(ex.transitionDuration[d], `var(--dur-${d})`);
  }
  assert.ok(ex.fontSize.display && ex.fontSize.h1 && ex.fontSize.body && ex.aspectRatio.wide);
});

test('contrast-pairs.mjs gates focus on surfaces, info, and danger-ink on danger-solid', () => {
  const has = (fg, chain, floor) => PAIRS.some(([f, c, r]) => f === fg && c.join('+') === chain && r === floor);
  assert.ok(has('focus', 'surface', 3));
  assert.ok(has('focus', 'surface-2', 3));
  assert.ok(has('info', 'bg', 4.5));
  assert.ok(has('info', 'surface', 4.5));
  assert.ok(has('info', 'info-bg+surface', 4.5));
  assert.ok(has('danger-ink', 'danger-solid', 4.5));
});

test('VD-05 (D3): zero px font-size declarations in components.css, rem scale and min-height text controls', () => {
  assert.deepEqual(CSS_CLEAN.match(/font-size\s*:[^;{}]*px/g) ?? [], [], 'no px font-size left in components.css');
  assert.match(CSS_CLEAN, /\.tab span\{[^}]*font-size:\.75rem/);
  assert.match(CSS_CLEAN, /\.oname small\{[^}]*font-size:\.75rem/);
  assert.match(CSS_CLEAN, /\.fchip \.cnt\{[^}]*font-size:\.75rem/);
  assert.match(CSS_CLEAN, /\.ring \.rlbl\{[^}]*font-size:\.625rem/);
  assert.match(CSS_CLEAN, /\.reftag\{[^}]*font-size:\.625rem/);
  assert.match(CSS_CLEAN, /\.xlabels\{[^}]*font-size:\.625rem/);
  assert.match(CSS_CLEAN, /\.btn\{[^}]*min-height:var\(--control-h\);height:auto/);
  assert.match(CSS_CLEAN, /\.field input\{[^}]*min-height:var\(--control-h\);height:auto/);
  assert.match(CSS_CLEAN, /\.wgrid\{[^}]*grid-auto-rows:minmax\(11\.25rem,auto\)/);
  assert.match(CSS_CLEAN, /\.table-wrap\{[^}]*overflow-x:auto/);
  assert.match(CSS_CLEAN, /\.menu-list\.panel\{[^}]*width:min\(340px,calc\(100vw - var\(--s-5\)\)\)/);
  assert.match(CSS_CLEAN, /\.menu-list\.lact-panel\{[^}]*width:min\(360px,calc\(100vw - var\(--s-5\)\)\)/);
});

test('VD-07: zero hardcoded numeric z-index literals in components.css and overlays sit on --surface-3', () => {
  assert.deepEqual(CSS_CLEAN.match(/z-index\s*:\s*\d+/g) ?? [], [], 'no literal z-index left in components.css');
  for (const sel of ['.modal', '.drawer', '.sheet', '.menu-list', '.toast', '.viztip']) {
    const m = CSS_CLEAN.match(new RegExp(`(?:^|\\n)\\${sel}\\{([^}]*)\\}`));
    assert.ok(m, `${sel} rule missing`);
    assert.match(m[1], /var\(--surface-3\)/, `${sel} uses --surface-3`);
  }
  assert.match(CSS_CLEAN, /\.seg\{[^}]*background:var\(--surface-sunken\)/);
  assert.match(CSS_CLEAN, /\.switch\{[^}]*background:var\(--surface-sunken\)/);
  assert.match(CSS_CLEAN, /\.progress\{[^}]*background:var\(--surface-sunken\)/);
});

test('VD-01 + VD-02 + VD-03 + VD-04 + VD-06: overlays, toasts, focus rings, obscuration, hover bridge and assistive media', () => {
  for (const pattern of [
    /\.ovl\{[^}]*z-index:var\(--z-scrim\)[^}]*background:var\(--scrim\)/,
    /\.modal \.hd\{/,
    /\.modal \.ft:not\(\.ft-cluster\),\.sheet \.ft:not\(\.ft-cluster\),\.drawer-ft:not\(\.ft-cluster\),\.popover-ft:not\(\.ft-cluster\),\.form-ft:not\(\.ft-cluster\)\{flex-direction:column-reverse;align-items:stretch\}/,
    /\.toastwrap\{[^}]*z-index:var\(--z-toast\)/,
    /\.toast \.toast-act\{/,
    /\.skelstack\{/,
    /\.callout\.info\{[^}]*var\(--info-bg\)/,
    /\.field-err\{/,
    /\.searchbox:has\(input:focus-visible\)\{[^}]*outline:2px solid var\(--focus\)/,
    /\.cmdk-field:has\(\.cmdk-input:focus-visible\)\{[^}]*outline:2px solid var\(--focus\)/,
    /\.field input:focus-visible\{[^}]*outline:2px solid var\(--focus\)/,
    /\.snav a\.active:focus-visible,\.snav a\[aria-current="page"\]:focus-visible\{outline:2px solid var\(--text-1\)/,
    /\.tab\.on:focus-visible\{outline:2px solid var\(--text-1\)/,
    /:where\(html\)\{scroll-padding-top:calc\(var\(--sticky-top,0px\)/,
    /:where\(:root:has\(\.cshell \.tbar\)\)\{scroll-padding-top:calc\(var\(--sticky-top,0px\) \+ 60px \+ var\(--s-4\)\)\}/,
    /:where\(:root:has\(\.navshell\)\)\{--sticky-bottom:/,
    /\.toastwrap>\.toast\[hidden\]\{pointer-events:none\}/,
    /\.ovl:not\(\.open\)\{pointer-events:none\}/,
    /\.scrim\[hidden\],\.drawer\[hidden\]\{[^}]*pointer-events:none/,
    /\.menu-list\[hidden\]\{[^}]*pointer-events:none/,
    /\.bulkbar\[hidden\]\{[^}]*pointer-events:none/,
    /\.cmdk-ovl\[hidden\]\{[^}]*pointer-events:none/,
    /\.tip \.tipbox::after\{[^}]*height:10px/,
    /@media \(prefers-reduced-transparency:reduce\)/,
    /@media \(forced-colors:active\)/,
  ]) {
    assert.match(CSS_CLEAN, pattern, String(pattern));
  }
  const fcAt = CSS_CLEAN.lastIndexOf('@media (forced-colors:active)');
  assert.ok(fcAt > 0, 'forced-colors block present');
  assert.match(CSS_CLEAN.slice(fcAt), /\.modal\.erase \.ft \.btn-destructive:not\(:disabled\),\.modal\.erase \.ft \.btn-destructive:not\(:disabled\):hover[^{]*\{border:1px solid CanvasText\}/);
  assert.doesNotMatch(CSS_CLEAN, /\.cshell:has\(\.tbar\)\{--sticky-top:60px\}/, '.cshell must not override --sticky-top and push .tbar down');
  const dlgAt = CSS_CLEAN.indexOf('dialog.modal[open],dialog.sheet[open]{opacity:1;pointer-events:auto');
  const rmAt = CSS_CLEAN.lastIndexOf('@media (prefers-reduced-motion:reduce)');
  assert.ok(dlgAt > 0 && rmAt > dlgAt, 'reduced-motion overlay crossfade follows dialog.modal[open] rules');
  const rmTail = CSS_CLEAN.slice(rmAt);
  assert.match(rmTail, /dialog\.modal,dialog\.modal\[open\],dialog\.sheet,dialog\.sheet\[open\]\{animation:none;transform:none;transition:opacity var\(--dur-fade\) linear,overlay var\(--dur-fade\) allow-discrete,display var\(--dur-fade\) allow-discrete\}/);
  assert.match(rmTail, /\.scrim,\.scrim\[hidden\],\.drawer,\.drawer\[hidden\],\.ovl,\.ovl\.open,\.menu-list,\.menu-list\[hidden\],\.toast,\.toast\[hidden\],\.bulkbar,\.bulkbar\[hidden\],\.combo-list,\.combo-list\[hidden\],\.popover,\.popover\[hidden\]\{animation:none;transform:none;transition:opacity var\(--dur-fade\) linear,display var\(--dur-fade\) allow-discrete\}/);
  assert.match(TOKENS, /@media \(prefers-reduced-transparency: reduce\)/);
  assert.match(TOKENS, /@media \(prefers-reduced-motion: reduce\)/);
});

test('VD-08 + VD-09 + VD-10 + VD-12 + VD-13: stat order, concentric radii, media, retargetable exits, GPU progress, optical type', () => {
  assert.match(CSS_CLEAN, /\.stat\{[^}]*display:flex;flex-direction:column/);
  assert.match(CSS_CLEAN, /\.stat \.lbl\{order:-1;[^}]*color:var\(--text-2\)/);
  assert.match(CSS_CLEAN, /\.menu-item\{[^}]*border-radius:7px/);
  assert.match(CSS_CLEAN, /\.switcher \.otile\{border-radius:8px\}/);
  assert.match(CSS_CLEAN, /\.lact-item\{[^}]*border-radius:7px/);
  assert.match(CSS_CLEAN, /\.cmdk-opt\{[^}]*border-radius:13px/);
  assert.match(CSS_CLEAN, /\.cside \.capsule\{border-radius:11px\}/);
  assert.match(CSS_CLEAN, /\.card \.ft \.btn\{border-radius:var\(--r-sm\)\}/);
  assert.match(CSS_CLEAN, /\.switch-wrap\[aria-busy="true"\]/);
  assert.match(CSS_CLEAN, /\.card-head\{/);
  assert.match(CSS_CLEAN, /\.card-metrics\{/);
  assert.match(CSS_CLEAN, /\.media\{[^}]*aspect-ratio:var\(--ratio-wide\)/);
  assert.match(CSS_CLEAN, /\.media-vignette::after\{/);
  assert.match(CSS_CLEAN, /@starting-style\{/);
  assert.match(CSS_CLEAN, /allow-discrete/);
  assert.match(CSS_CLEAN, /var\(--dur-exit\) var\(--ease-exit\)/);
  assert.match(CSS_CLEAN, /\.progress \.fill\{[^}]*transform:scaleX\(var\(--progress,1\)\)[^}]*transition:transform/);
  assert.doesNotMatch(CSS_CLEAN, /\.fchip\{[^}]*transition:all/);
  assert.match(CSS_CLEAN, /\.tchip\{[^}]*border-radius:var\(--r-sm\)[^}]*background:var\(--surface-2\)/);
  assert.doesNotMatch(CSS_CLEAN.match(/\.pager \[aria-current="page"\]\{[^}]*\}/)[0], /--accent/);
  assert.match(CSS_CLEAN, /\.grouplabel\{[^}]*margin:var\(--s-4\) 0 var\(--s-1\)/);
  assert.match(CSS_CLEAN, /font-optical-sizing:auto;font-kerning:normal;font-synthesis-weight:none/);
  assert.match(CSS_CLEAN, /\.kv dd\{[^}]*font-variant-numeric:tabular-nums/);
  assert.match(CSS_CLEAN, /\.badge\{[^}]*font-variant-numeric:tabular-nums/);
  assert.match(CSS_CLEAN, /\.truncate\{/);
  assert.match(CSS_CLEAN, /\.clamp-2/);
  assert.match(CSS_CLEAN, /\.wrap-code\{/);
});
