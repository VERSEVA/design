// VERSEVA Spatial Glass (3.1.0) CSS architecture, calm single-dome Z0 studio field,
// 3-tier constant frost strata, 60fps locks, assistive fallbacks, React & Data Storytelling
// primitives, registry parity, and email achromatic tokens.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { scanHexText, loadAllowedColors } from '../bin/hex-gate.mjs';
import { scanA11yCraftText, collectDefinedTokens } from '../bin/a11y-craft-gate.mjs';
import { clientReason, clientValueExports } from './react-exports.test.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (...p) => fs.readFileSync(path.join(root, ...p), 'utf8');

const TOKENS = read('tokens.css');
const CSS = read('components.css');
const CSS_CLEAN = CSS.replace(/\/\*[\s\S]*?\*\//g, '');
const REACT_SRC = read('react', 'spatial-glass.tsx');
const REGISTRY = JSON.parse(read('registry.json'));
const BUILT_ITEM = JSON.parse(read('site', 'r', 'spatial-glass.json'));
const EMAIL = read('templates', 'email.html');

function splitSelectors(prelude) {
  const out = [];
  let depth = 0;
  let cur = '';
  for (const ch of prelude) {
    if (ch === '(' || ch === '[') depth++;
    else if (ch === ')' || ch === ']') depth--;
    if (ch === ',' && depth === 0) { out.push(cur); cur = ''; } else cur += ch;
  }
  out.push(cur);
  return out.map((s) => s.trim().replace(/\s+/g, ' ')).filter(Boolean);
}

function parseRules(src) {
  const out = [];
  (function walk(text, media) {
    let i = 0;
    let start = 0;
    while (i < text.length) {
      if (text[i] === '{') {
        const prelude = text.slice(start, i).trim();
        let depth = 1;
        let j = i + 1;
        while (j < text.length && depth > 0) {
          if (text[j] === '{') depth++;
          else if (text[j] === '}') depth--;
          j++;
        }
        const body = text.slice(i + 1, j - 1);
        if (/^@(media|supports|container)\b/.test(prelude)) walk(body, prelude.replace(/\s+/g, ''));
        else if (/^@keyframes\b/.test(prelude)) out.push({ media, selectors: [prelude.replace(/\s+/g, ' ')], body });
        else out.push({ media, selectors: splitSelectors(prelude), body });
        i = j;
        start = j;
      } else if (text[i] === '}') { i++; start = i; } else i++;
    }
  })(src, null);
  return out;
}

const RULES = parseRules(CSS_CLEAN);
const bodyOf = (sel, media = null) => RULES
  .filter((r) => r.media === media && r.selectors.includes(sel))
  .map((r) => r.body)
  .join(';');

describe('Spatial Glass 3.0: three-tier constant frost strata in tokens.css and components.css', () => {
  test('tokens.css derives 30px Z2 / 20px Z1 / 12px Pill blur tiers from --glass-blur (20px) and holds a calm single-dome Z0 field with zero grid lines', () => {
    assert.match(TOKENS, /--glass-blur:\s*20px;/);
    assert.match(TOKENS, /--glass-z1-blur:\s*blur\(var\(--glass-blur\)\)/);
    assert.match(TOKENS, /--glass-z2-blur:\s*blur\(calc\(var\(--glass-blur\)\s*\*\s*1\.5\)\)/);
    assert.match(TOKENS, /--glass-pill-blur:\s*blur\(calc\(var\(--glass-blur\)\s*\*\s*0\.6\)\)/);

    const z0Decls = [...TOKENS.matchAll(/--z0-field:\s*([^;]+);/g)].map((m) => m[1].trim());
    const activeZ0 = z0Decls.filter((v) => v !== 'none');
    assert.equal(activeZ0.length, 2, 'tokens.css declares Dark and Light --z0-field');
    for (const val of activeZ0) {
      assert.doesNotMatch(val, /repeating-linear-gradient/i, '--z0-field contains zero repeating grid gradients');
      assert.doesNotMatch(val, /linear-gradient/i, '--z0-field contains zero diagonal ribbons');
      assert.doesNotMatch(val, /64px/, '--z0-field contains zero 64px calibration grid lines');
      assert.match(val, /^radial-gradient\(/, '--z0-field is a single calm overhead radial studio dome');
      assert.equal((val.match(/radial-gradient\(/g) ?? []).length, 1, '--z0-field uses one overhead dome only');
    }
  });

  test('Z0 stage, Bento grid, Z1 platters, Z2 docks/overlays, Tier 3 pills, and inset wells wire exact 3.0 tokens', () => {
    const z0 = bodyOf('.z0-stage');
    assert.match(z0, /background-color:var\(--bg\)/);
    assert.match(z0, /background-image:var\(--z0-field\)/);
    assert.match(z0, /color:var\(--text-1\)/);

    const grid = bodyOf('.bento-grid');
    assert.match(grid, /display:grid/);
    assert.match(grid, /grid-template-columns:repeat\(12,minmax\(0,1fr\)\)/);
    assert.match(grid, /grid-auto-flow:row/);
    assert.doesNotMatch(grid, /dense/);
    assert.match(bodyOf('.bento-grid', '@media(max-width:900px)'), /repeat\(6,minmax\(0,1fr\)\)/);
    assert.match(bodyOf('.bento-grid', '@media(max-width:600px)'), /minmax\(0,1fr\)/);
    assert.match(bodyOf('.bento-tile[data-span="1"]'), /grid-column:span 4/);
    assert.match(bodyOf('.bento-tile[data-span="2"]'), /grid-column:span 8/);
    assert.match(bodyOf('.bento-tile[data-span="3"]'), /grid-column:span 12/);
    assert.match(bodyOf('.bento-tile[data-span="full"]'), /grid-column:1\/-1/);

    // Z1 Medium Optical Frost (20px) lives on ::before so position:fixed descendants never trap
    for (const sel of ['.glass-z1', '.bento-tile', '.wtile', '.glass']) {
      const host = bodyOf(sel);
      assert.doesNotMatch(host, /backdrop-filter:/, `${sel} keeps backdrop-filter off host to avoid fixed-descendant trap`);
      assert.match(host, /var\(--glass-z1-border/, `${sel} uses --glass-z1-border`);
      assert.match(host, /var\(--glass-z1-shadow/, `${sel} uses --glass-z1-shadow`);
      const before = bodyOf(`${sel}::before`);
      assert.match(before, /backdrop-filter:var\(--glass-z1-blur\)/, `${sel}::before uses 20px --glass-z1-blur`);
    }
    for (const sel of ['.glass-z1::before', '.bento-tile::before']) {
      assert.match(bodyOf(sel), /var\(--glass-z1-fill\)/, `${sel} uses --glass-z1-fill`);
    }
    assert.match(bodyOf('.glass'), /background-color:var\(--glass-fill-3\);background-image:var\(--surface-body\)/);
    assert.match(bodyOf('.cside'), /background-color:var\(--glass-fill-3\);background-image:var\(--surface-body\)/);

    // Z2 Heavy Spatial Frost (30px): containers use ::before so fixed descendants escape cleanly
    for (const sel of ['.glass-z2', '.spatial-dock', '.modal-sheet', '.cside']) {
      assert.doesNotMatch(bodyOf(sel), /backdrop-filter:/, `${sel} keeps backdrop-filter off host`);
      assert.match(bodyOf(`${sel}::before`), /backdrop-filter:var\(--glass-z2-blur\)/, `${sel}::before uses 30px --glass-z2-blur`);
    }
    for (const sel of ['.glass-z2::before', '.spatial-dock::before', '.modal-sheet::before']) {
      assert.match(bodyOf(sel), /var\(--glass-z2-fill\)/, `${sel} uses --glass-z2-fill`);
    }
    for (const sel of ['.navshell', '.bulkbar', '.glass.modal', '.drawer.glass', '.sheet.glass', '.popover.glass', '.cmdk']) {
      const b = bodyOf(sel);
      assert.match(b, /var\(--glass-z2-fill/, `${sel} uses --glass-z2-fill`);
      assert.match(b, /backdrop-filter:var\(--glass-z2-blur\)/, `${sel} uses 30px --glass-z2-blur`);
    }

    // Tier 3 Clear Crystal (12px)
    for (const sel of ['.cmd-pill', '.glass-pill', '[data-frost-tier="clear"]', '.lact']) {
      const b = bodyOf(sel);
      assert.match(b, /var\(--glass-pill-fill/, `${sel} uses --glass-pill-fill`);
      assert.match(b, /backdrop-filter:var\(--glass-pill-blur\)/, `${sel} uses 12px --glass-pill-blur`);
      assert.match(b, /var\(--glass-pill-border/, `${sel} uses --glass-pill-border`);
      assert.match(b, /var\(--glass-pill-shadow/, `${sel} uses --glass-pill-shadow`);
    }

    // Top-level & nested optical wells + tabular KPIs
    for (const sel of ['.glass-well', '.inset-well']) {
      const b = bodyOf(sel);
      assert.match(b, /background:var\(--glass-well\)/);
      assert.match(b, /border:1px solid var\(--glass-well-border\)/);
      assert.match(b, /box-shadow:var\(--glass-well-shadow\)/);
      assert.match(b, /border-radius:var\(--r-inner\)/);
    }
    const nestedWell = bodyOf(':where(.glass-z1,.bento-tile,.glass-z2,.spatial-dock,.modal-sheet) :is(.glass-well,.inset-well)');
    assert.match(nestedWell, /background:var\(--glass-well-nested\)/);
    assert.match(nestedWell, /border-color:var\(--glass-well-nested-border\)/);
    assert.match(nestedWell, /box-shadow:var\(--glass-well-nested-shadow\)/);
    assert.match(TOKENS, /--glass-well:\s*rgba\(6, 7, 9, 0\.68\);/, 'Dark --glass-well remains untouched');
    assert.match(TOKENS, /--glass-well:\s*rgba\(255, 255, 255, 0\.88\);/, 'Light top-level --glass-well is luminous matte quartz brighter than #F6F7F8');
    assert.match(TOKENS, /--glass-well-nested:\s*rgba\(15, 16, 19, 0\.055\);/, 'Light --glass-well-nested provides subtle recess inside Z1/Z2 platters');
    assert.match(bodyOf('.glass-well-reading'), /max-width:var\(--container-prose\)/);
    assert.match(bodyOf('.kpi-value'), /font-variant-numeric:tabular-nums/);
  });

  test('gaze glow, static 120px grain, and hex-free masked Fresnel border ring are composited cleanly', () => {
    for (const sel of ['.glass-z1::before', '.bento-tile::before']) {
      const b = bodyOf(sel);
      assert.match(b, /background:var\(--glass-gaze-glow\),var\(--glass-grain\),var\(--glass-z1-fill\)/);
      assert.match(b, /background-size:100% 100%,120px 120px,100% 100%,100% 100%/);
      assert.match(b, /pointer-events:none/);
    }
    const wBefore = bodyOf('.wtile::before');
    assert.match(wBefore, /background-image:var\(--glass-gaze-glow\),var\(--glass-grain\),var\(--surface-body\)/);
    assert.match(wBefore, /background-size:100% 100%,120px 120px,100% 100%/);
    assert.match(wBefore, /pointer-events:none/);

    for (const sel of ['.glass-z1::after', '.bento-tile::after', '.wtile::after']) {
      const b = bodyOf(sel);
      assert.match(b, /background:var\(--glass-fresnel-ring\)/);
      assert.match(b, /mask-composite:exclude/);
      assert.match(b, /opacity:\.34/);
      assert.doesNotMatch(b, /#000/i, `${sel} mask avoids raw #000 hex`);
    }
    assert.match(bodyOf('[data-theme="light"] .bento-tile::after'), /opacity:\.4/);
    assert.match(bodyOf('.bento-tile:focus-within::after'), /opacity:1/);
    assert.match(bodyOf('.bento-tile[data-gaze-active="true"]::after'), /opacity:1/);
    assert.match(bodyOf('.bento-tile:hover::after', '@media(hover:hover)and(pointer:fine)'), /opacity:1/);
    // Transform lift is scoped strictly to interactive bento tiles so static tiles never create a transform containing block
    assert.doesNotMatch(bodyOf('.bento-tile:hover', '@media(hover:hover)and(pointer:fine)'), /transform:/);
    assert.match(bodyOf('.bento-tile[data-interactive="true"]:hover', '@media(hover:hover)and(pointer:fine)'), /transform:translateY/);
    assert.match(bodyOf('.bento-tile[data-interactive="true"][data-gaze-active="true"]'), /transform:translateY/);
  });

  test('60fps locks: zero hover/focus/active blur mutation, zero backdrop-filter transitions, zero sibling dimming', () => {
    for (const r of RULES) {
      if (r.selectors.some((s) => /:(hover|focus|focus-within|active)\b/.test(s))) {
        assert.doesNotMatch(r.body, /backdrop-filter\s*:/, `interactive rule ${r.selectors.join(',')} must never mutate backdrop-filter`);
      }
      assert.doesNotMatch(r.body, /transition\s*:[^;]*backdrop-filter/, `rule ${r.selectors.join(',')} must never transition backdrop-filter`);
      for (const sel of r.selectors) {
        if (/:has\(/.test(sel) && /\.(?:bento-tile|glass-z1|wtile)/.test(sel)) {
          assert.doesNotMatch(r.body, /opacity\s*:/, `no sibling dimming via :has() on ${sel}`);
        }
      }
    }
  });

  test('assistive fallbacks: reduced transparency, reduced motion, gaze off, forced colors, coarse targets, and clean gates', () => {
    // prefers-reduced-transparency: reduce clears backdrop-filter on all glass pseudo-layers and chrome
    const rtRules = RULES.filter((r) => r.media === '@media(prefers-reduced-transparency:reduce)');
    const rtClearSels = new Set(rtRules.filter((r) => r.body.includes('backdrop-filter:none')).flatMap((r) => r.selectors));
    for (const s of ['.glass-z1::before', '.bento-tile::before', '.glass-z2::before', '.spatial-dock::before', '.modal-sheet::before', '.cmd-pill', '.glass-pill', '.wtile::before', '.glass::before', '.cside::before', '.navshell', '.bulkbar', '.lact', '.popover.glass', '.drawer.glass', '.sheet.glass', '.glass.modal', '.cmdk']) {
      assert.ok(rtClearSels.has(s), `@media (prefers-reduced-transparency:reduce) clears ${s}`);
    }

    // [data-reduced-transparency="true"] and [data-sim-transparency="reduce"] clear backdrop-filter & null 3.0 tokens
    assert.match(CSS_CLEAN, /\[data-reduced-transparency="true"\][^{]*\.bento-tile::before[^{]*\{-webkit-backdrop-filter:none;backdrop-filter:none\}/);
    const simRt = bodyOf('[data-sim-transparency="reduce"]');
    for (const tok of ['--z0-field:none', '--glass-z1-fill:var(--glass-z1-solid)', '--glass-z2-fill:var(--glass-z2-solid)', '--glass-pill-fill:var(--glass-z2-solid)', '--glass-z1-blur:none', '--glass-z2-blur:none', '--glass-pill-blur:none', '--glass-gaze-glow:none', '--glass-fresnel-ring:none', '--glass-grain:none']) {
      assert.ok(simRt.includes(tok), `[data-sim-transparency="reduce"] sets ${tok}`);
    }

    // [data-gaze="off"] preserves grain + glass fill and tones Fresnel ring
    assert.match(bodyOf('[data-gaze="off"] .bento-tile::before'), /background:var\(--glass-grain\),var\(--glass-z1-fill\)/);
    assert.match(bodyOf('[data-gaze="off"] .wtile::before'), /background-image:var\(--glass-grain\),var\(--surface-body\)/);
    assert.match(bodyOf('[data-gaze="off"] .bento-tile::after'), /opacity:\.22/);

    // forced-colors draws CanvasText borders and hides decorative pseudo-layers
    const fcRules = RULES.filter((r) => r.media === '@media(forced-colors:active)');
    const fcBorderSels = new Set(fcRules.filter((r) => r.body.includes('border:1px solid CanvasText')).flatMap((r) => r.selectors));
    for (const s of ['.glass-z1', '.bento-tile', '.glass-z2', '.spatial-dock', '.cmd-pill', '.glass-well']) {
      assert.ok(fcBorderSels.has(s), `forced-colors gives ${s} a CanvasText border`);
    }
    const fcHiddenSels = new Set(fcRules.filter((r) => r.body.includes('display:none')).flatMap((r) => r.selectors));
    for (const s of ['.glass-z1::before', '.glass-z1::after', '.bento-tile::before', '.bento-tile::after', '.wtile::before', '.wtile::after']) {
      assert.ok(fcHiddenSels.has(s), `forced-colors hides decorative ${s}`);
    }

    // Coarse pointer 44px floor on floating pills
    const coarsePills = RULES.filter((r) => r.media === '@media(pointer:coarse)' && r.body.includes('min-height:44px')).flatMap((r) => r.selectors);
    assert.ok(coarsePills.includes('.cmd-pill') && coarsePills.includes('.glass-pill'));

    // Zero hex-gate and a11y-craft-gate findings on components.css and templates/email.html
    const allowed = loadAllowedColors([path.join(root, 'tokens.css')]);
    assert.deepEqual(scanHexText(CSS, 'components.css', allowed), [], 'components.css has zero off-token hex/rgba literals');
    assert.deepEqual(scanHexText(EMAIL, 'templates/email.html', allowed), [], 'templates/email.html has zero off-token hex literals');

    const definedTokens = collectDefinedTokens([path.join(root, 'tokens.css')]);
    assert.deepEqual(
      scanA11yCraftText(CSS, 'components.css', { definedTokens, strict: true, skipMediaGuards: true }),
      [],
      'components.css passes a11y-craft-gate (achromatic-neutrality + hover-blur-jank) with zero findings',
    );
  });
});

describe('Spatial Glass 3.0: react/spatial-glass.tsx exports, SSR safety, and registry parity', () => {
  test('client directive, hook/component-only exports, and zero em dashes', () => {
    assert.equal(REACT_SRC.split('\n', 1)[0], "'use client';");
    assert.ok(clientReason(REACT_SRC), 'spatial-glass.tsx genuinely needs client boundary');
    assert.deepEqual(clientValueExports(REACT_SRC), [], 'no non-component/non-hook value exports');
    assert.doesNotMatch(REACT_SRC, /\u2014/, 'zero em dashes');

    for (const sym of [
      'export function useSpatialGaze',
      'export interface SpatialStageProps',
      'export function SpatialStage',
      'export interface BentoGridProps',
      'export function BentoGrid',
      'export interface BentoTileProps',
      'export function BentoTile',
      'export interface SpatialDockProps',
      'export function SpatialDock',
      'export interface CommandPillProps',
      'export function CommandPill',
      'export interface GlassWellProps',
      'export function GlassWell',
    ]) {
      assert.ok(REACT_SRC.includes(sym), `react/spatial-glass.tsx exports ${sym}`);
    }
  });

  test('useSpatialGaze is SSR-safe and honors reduced-motion, gaze-off, and reduced-transparency', () => {
    assert.match(REACT_SRC, /typeof window === 'undefined'/);
    assert.match(REACT_SRC, /prefers-reduced-motion: reduce/);
    assert.match(REACT_SRC, /prefers-reduced-transparency: reduce/);
    assert.match(REACT_SRC, /\[data-gaze="off"\]/);
    assert.match(REACT_SRC, /\[data-reduced-transparency="true"\]/);
    assert.match(REACT_SRC, /setProperty\('--gx'/);
    assert.match(REACT_SRC, /setProperty\('--gy'/);
    assert.match(REACT_SRC, /setAttribute\('data-gaze-active', 'true'\)/);
    assert.match(REACT_SRC, /removeAttribute\('data-gaze-active'\)/);
  });

  test('registry.json and site/r/spatial-glass.json match react/spatial-glass.tsx and contract anchor', () => {
    const entry = REGISTRY.components.find((c) => c.name === 'spatial-glass');
    assert.ok(entry, 'spatial-glass entry present in registry.json');
    assert.equal(entry.file, 'react/spatial-glass.tsx');
    assert.equal(entry.kind, 'component');
    assert.deepEqual(entry.deps, ['cx']);
    assert.deepEqual(entry.laws, [1, 2, 7, 8, 13]);
    assert.equal(entry.contract, 'spatial-glass-z0-stage-bento-grid-bento-tile-glass-z1-glass-z2-cmd-pill-glass-well');
    assert.equal(BUILT_ITEM.name, 'spatial-glass');
    assert.equal(BUILT_ITEM.files[0].content, REACT_SRC);
  });
});

describe('Data Storytelling 3.1: executive chart CSS recipes and React exports', () => {
  const VIZ_SRC = read('react', 'viz.tsx');

  test('components.css ships framing, BulletChart, WaterfallChart, SlopeChart, and selection guide recipes', () => {
    for (const sel of [
      '.viz-story-hd', '.viz-takeaway', '.viz-callout', '.viz-direct-lbl', '.viz-annotation',
      '.vbullet', '.vbullet-row', '.vbullet-hd', '.vbullet-track', '.vbullet-band', '.vbullet-bar', '.vbullet-target',
      '.vwaterfall', '.vwf-col', '.vwf-plot', '.vwf-bar', '.vwf-val', '.vwf-lbl',
      '.vslope', '.vslope-hd', '.vslope-svg', '.vslope-row',
      '.viz-guide', '.viz-guide-row',
    ]) {
      assert.ok(bodyOf(sel).length > 0, `components.css defines ${sel}`);
    }
    assert.match(bodyOf('.vbullet-bar[data-accent="true"]'), /var\(--data-3\)/);
    assert.match(bodyOf('.vwf-bar[data-kind="pos"]'), /var\(--success\)/);
    assert.match(bodyOf('.vwf-bar[data-kind="neg"]'), /var\(--danger\)/);
    assert.match(bodyOf('.vwf-bar[data-kind="total"]'), /var\(--data-3\)/);
    assert.match(bodyOf('.vslope-line[data-highlight="true"]'), /var\(--data-3\)/);
    assert.match(bodyOf('.vslope-body'), /grid-template-rows:minmax\(0,1fr\)/);
    assert.match(bodyOf('.vslope-svg'), /position:absolute;inset:0/);
    assert.match(bodyOf('.wtile:not([data-focus]) .vbullet-bar[data-accent="true"]'), /var\(--text-1\)/);
    assert.match(bodyOf('.wtile:not([data-focus]) .vslope-line[data-highlight="true"]'), /var\(--text-1\)/);
  });

  test('react/viz.tsx exports BulletChart, WaterfallChart, and SlopeChart with zero hexes or em dashes', () => {
    assert.equal(VIZ_SRC.split('\n', 1)[0], "'use client';");
    assert.deepEqual(clientValueExports(VIZ_SRC), [], 'no non-component/non-hook value exports');
    assert.doesNotMatch(VIZ_SRC, /\u2014/, 'zero em dashes');
    const allowed = loadAllowedColors([path.join(root, 'tokens.css')]);
    assert.deepEqual(scanHexText(VIZ_SRC, 'react/viz.tsx', allowed), [], 'react/viz.tsx has zero off-token hex/rgba literals');

    for (const sym of [
      'export interface BulletItem',
      'export function BulletChart',
      'export interface WaterfallStep',
      'export function WaterfallChart',
      'export interface SlopeSeries',
      'export function SlopeChart',
    ]) {
      assert.ok(VIZ_SRC.includes(sym), `react/viz.tsx exports ${sym}`);
    }
  });
});

describe('Spatial Glass 3.3: Studio Snow, Floating Morph-Capsule .cdock, and 5-Layer Tactile Haptics', () => {
  test('tokens.css holds Studio Snow Light Z0 (#F6F7F8 / #ECEEF0) and 4 tactile haptics tokens with intensity + reduced-motion overrides', () => {
    const light = TOKENS.slice(TOKENS.indexOf('[data-theme="light"]'));
    assert.match(light, /--bg:\s*#F6F7F8;/);
    assert.match(light, /--surface-sunken:\s*#ECEEF0;/);
    for (const tok of ['--tactile-press-scale', '--tactile-icon-scale', '--tactile-caustic', '--tactile-shake']) {
      assert.match(TOKENS, new RegExp(`${tok}:`), `tokens.css defines ${tok}`);
    }
    assert.match(TOKENS, /\[data-tactile="subtle"\]/);
    assert.match(TOKENS, /\[data-tactile="expressive"\]/);
    for (const guard of ['[data-reduced-motion="true"]', '@media (prefers-reduced-motion: reduce)']) {
      const idx = TOKENS.indexOf(guard);
      assert.ok(idx > -1, `${guard} present in tokens.css`);
      const block = TOKENS.slice(idx, idx + 450);
      assert.match(block, /--tactile-press-scale:\s*1;/);
      assert.match(block, /--tactile-icon-scale:\s*1;/);
      assert.match(block, /--tactile-shake:\s*0px;/);
    }
  });

  test('.cdock host keeps backdrop-filter off while .cdock-list, .cdock-end, .fpill, and .toast use Z2 Spatial Glass with solid fallbacks', () => {
    assert.doesNotMatch(bodyOf('.cdock'), /backdrop-filter:/, '.cdock host never applies backdrop-filter');
    for (const sel of ['.cdock-list', '.cdock-end', '.fpill', '.toast']) {
      const b = bodyOf(sel);
      assert.match(b, /var\(--glass-z2-fill/, `${sel} uses --glass-z2-fill`);
      assert.match(b, /backdrop-filter:var\(--glass-z2-blur\)/, `${sel} uses 30px --glass-z2-blur`);
      assert.match(b, /var\(--glass-z2-border/, `${sel} uses --glass-z2-border`);
      assert.match(b, /var\(--glass-z2-shadow/, `${sel} uses --glass-z2-shadow`);
    }

    const rtRules = RULES.filter((r) => r.media === '@media(prefers-reduced-transparency:reduce)');
    const rtSolidSels = new Set(
      rtRules
        .filter((r) => r.body.includes('backdrop-filter:none') && r.body.includes('background:var(--glass-z2-solid)'))
        .flatMap((r) => r.selectors),
    );
    for (const sel of ['.cdock-list', '.cdock-end', '.fpill', '.toast']) {
      assert.ok(rtSolidSels.has(sel), `@media (prefers-reduced-transparency:reduce) clears blur and falls back to --glass-z2-solid on ${sel}`);
    }
    assert.match(
      CSS_CLEAN,
      /\[data-reduced-transparency="true"\] :is\(\.cdock-list,\.cdock-end,\.fpill,\.toast\)[^{]*\{-webkit-backdrop-filter:none;backdrop-filter:none;background:var\(--glass-z2-solid\)/,
    );
    assert.match(
      CSS_CLEAN,
      /\[data-sim-transparency="reduce"\] :is\(\.cdock-list,\.cdock-end,\.fpill,\.toast\)[^{]*\{-webkit-backdrop-filter:none;backdrop-filter:none;background:var\(--glass-z2-solid\)/,
    );
  });

  test('5-Layer Tactile Haptics CSS primitives ship cleanly and obey reduced-motion and forced-colors', () => {
    assert.match(bodyOf('.btn:active:not(:disabled):not([aria-disabled="true"])'), /scale\(var\(--tactile-press-scale\)\)/);
    assert.match(bodyOf('.ibtn:active'), /scale\(var\(--tactile-icon-scale\)\)/);
    assert.match(bodyOf('.action-btn::after'), /var\(--px,50%\)/);
    assert.match(bodyOf('.action-btn::after'), /var\(--tactile-caustic\)/);
    assert.match(bodyOf('.action-btn[data-caustic="on"]::after'), /opacity:1/);
    assert.match(bodyOf('.action-btn[data-state="pending"]::before'), /dc-tactile-sweep/);
    assert.match(bodyOf('.action-btn[data-state="error"]'), /dc-shake/);
    assert.match(bodyOf('.tactile-check path'), /dc-check-draw/);
    assert.match(bodyOf('.sel:active input:not(:disabled):not(:checked)+.switch::after'), /width:20px/);
    assert.match(bodyOf('.hold-btn'), /touch-action:none/);
    assert.match(bodyOf('.hold-fill'), /scaleX\(var\(--hold-p,0\)\)/);
    assert.match(bodyOf('.hold-label'), /z-index:calc\(var\(--z-base\) \+ 1\)/);
    assert.match(bodyOf('.is-pending::after'), /dc-tactile-sweep/);
    assert.match(bodyOf('.is-confirmed'), /dc-settle-ring/);
    assert.match(bodyOf('.is-rejected'), /dc-shake/);
    assert.match(bodyOf('.fpill'), /z-index:calc\(var\(--z-overlay\) \+ 5\)/);
    assert.match(bodyOf('.fpill[hidden]'), /display:none/);
    assert.match(bodyOf('.fpill-dismiss:focus-visible'), /outline:2px solid var\(--focus\)/);
    assert.match(bodyOf('.toastwrap>.toast[data-stack="1"]'), /scale\(\.95\)/);
    assert.match(bodyOf('.toastwrap>.toast[data-stack="2"]'), /scale\(\.9\)/);
    assert.match(bodyOf('.toast-drain'), /dc-drain var\(--toast-dur,5000ms\)/);

    const rmRules = RULES.filter((r) => r.media === '@media(prefers-reduced-motion:reduce)');
    const rmNoAnim = new Set(rmRules.filter((r) => r.body.includes('animation:none')).flatMap((r) => r.selectors));
    for (const sel of ['.action-btn[data-state="pending"]::before', '.action-btn[data-state="error"]', '.tactile-check path', '.is-pending::after', '.is-confirmed', '.is-rejected', '.toast-drain']) {
      assert.ok(rmNoAnim.has(sel), `reduced-motion disables animation on ${sel}`);
    }
    const rmDrain = rmRules.find((r) => r.selectors.includes('.toast-drain'));
    assert.ok(rmDrain && rmDrain.body.includes('display:none'), 'reduced-motion hides .toast-drain');

    const fcRules = RULES.filter((r) => r.media === '@media(forced-colors:active)');
    const fcBorderSels = new Set(fcRules.filter((r) => r.body.includes('border:1px solid CanvasText')).flatMap((r) => r.selectors));
    for (const sel of ['.cdock-list', '.cdock-end', '.fpill', '.toast']) {
      assert.ok(fcBorderSels.has(sel), `forced-colors borders ${sel}`);
    }
  });

  test('.tbar stays transparent on the Z0 studio dome at rest and reveals Z2 frost on ::before when scrolled without trapping fixed panels', () => {
    const host = bodyOf('.tbar');
    assert.match(host, /background:transparent/, '.tbar is transparent at rest so it matches the Z0 studio dome');
    assert.doesNotMatch(host, /backdrop-filter:/, '.tbar host never applies backdrop-filter so fixed mobile panels escape');
    const before = bodyOf('.tbar::before');
    assert.match(before, /var\(--glass-z2-fill\)/, '.tbar::before uses Z2 glass fill');
    assert.match(before, /backdrop-filter:var\(--glass-z2-blur\)/, '.tbar::before uses constant 30px Z2 blur');
    assert.match(before, /opacity:0/, '.tbar::before stays hidden at rest');
    assert.match(bodyOf('.tbar[data-scrolled]::before'), /opacity:1/, '.tbar[data-scrolled]::before reveals frost on scroll');
    const rtRules = RULES.filter((r) => r.media === '@media(prefers-reduced-transparency:reduce)');
    assert.ok(
      rtRules.some((r) => r.selectors.includes('.tbar::before') && r.body.includes('backdrop-filter:none')),
      'reduced-transparency clears blur on .tbar::before',
    );
    assert.ok(
      rtRules.some((r) => r.selectors.includes('.tbar::before') && r.body.includes('background:var(--glass-z2-solid)')),
      'reduced-transparency sets solid Z2 fallback on .tbar::before',
    );
    const fcRules = RULES.filter((r) => r.media === '@media(forced-colors:active)');
    assert.ok(
      fcRules.some((r) => r.selectors.includes('.tbar::before') && r.body.includes('display:none')),
      'forced-colors hides .tbar::before',
    );
    assert.ok(
      fcRules.some((r) => r.selectors.includes('.tbar[data-scrolled]') && r.body.includes('background:Canvas')),
      'forced-colors keeps scrolled .tbar opaque Canvas',
    );
  });
});
