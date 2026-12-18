// Tenant dock recipes (3.3.0 Floating Morph-Capsule, C x E): split 44px Z2 Spatial Glass
// floating capsules at the leading edge of .cshell, concentric 34x34px (r=11px) tiles, solid
// inverted active squircle, zero-layout-shift 212px hover/:focus-within Glass Bloom, and
// optional Pin toggle. Presence of nav.cdock alone adds the grid track through :has(), so a
// shell without a dock keeps every 1.8.0 rule. Reads files only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { contractRoots } from '../bin/contract-classes.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const RAW = read('components.css');
const TOKENS_RAW = read('tokens.css');
const THEMES = ['cobalt', 'forest', 'slate', 'violet'];
const SECTION_HEAD = "/* ---- Console shell (1.3.0): glass sidebar, rail, top bar, What's new ---- */";
const NEXT_HEAD = '/* ---- Stat tile / KPI ---- */';
const BEFORE = '.railtip[hidden]{display:none}\n';
const M900 = '@media (max-width:899.98px)';
const RM = '@media (prefers-reduced-motion:reduce)';
const RT = '@media (prefers-reduced-transparency:reduce)';
const FC = '@media (forced-colors:active)';
const HOVER = '@media (hover:hover) and (pointer:fine)';

// ---- CSS reading ----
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
  const css = src.replace(/\/\*[\s\S]*?\*\//g, '');
  const out = [];
  (function walk(text, media) {
    let i = 0;
    let start = 0;
    while (i < text.length) {
      const ch = text[i];
      if (ch === '{') {
        const prelude = text.slice(start, i).trim();
        let depth = 1;
        let j = i + 1;
        while (j < text.length && depth > 0) {
          if (text[j] === '{') depth++;
          else if (text[j] === '}') depth--;
          j++;
        }
        const body = text.slice(i + 1, j - 1);
        if (/^@(media|supports)\b/.test(prelude)) walk(body, prelude);
        else out.push({ media, selectors: splitSelectors(prelude), body });
        i = j;
        start = j;
      } else if (ch === '}') {
        i++;
        start = i;
      } else i++;
    }
  })(css, null);
  return out;
}

const RULES = parseRules(RAW);
const bodyOf = (sel, media = null) => RULES.filter((r) => r.media === media && r.selectors.includes(sel)).map((r) => r.body).join(';');
const decl = (sel, prop, media = null) => (bodyOf(sel, media).match(new RegExp(`(?:^|;)${prop}:([^;]+)`)) ?? [])[1];

/* The dock's own block: from the rail tip's last rule to the end of the console shell section. */
const block = () => {
  const head = RAW.indexOf(SECTION_HEAD);
  const a = RAW.indexOf(BEFORE, head);
  const b = RAW.indexOf(NEXT_HEAD);
  assert.ok(head > -1 && a > head && b > a, 'the console shell section and its .railtip[hidden] rule');
  return RAW.slice(a + BEFORE.length, b);
};
const DOCK = parseRules(block());
const DOCK_SELECTORS = DOCK.flatMap((r) => r.selectors);

// ---- token reading + WCAG math ----
function blocks(src) {
  const css = src.replace(/\/\*[\s\S]*?\*\//g, '');
  const out = {};
  for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const sel = m[1].trim();
    out[sel] = { ...(out[sel] ?? {}) };
    for (const p of m[2].matchAll(/--([\w-]+)\s*:\s*([^;]+);/g)) out[sel][p[1]] = p[2].trim();
  }
  return out;
}

function themeProps(mode, brand) {
  const base = blocks(TOKENS_RAW);
  let props = { ...base[':root'] };
  if (mode === 'light') props = { ...props, ...base['[data-theme="light"]'] };
  if (brand) {
    const b = blocks(read(`themes/${brand}.css`));
    props = { ...props, ...b[`[data-brand="${brand}"]`] };
    if (mode === 'light') props = { ...props, ...b[`[data-brand="${brand}"][data-theme="light"]`] };
  }
  return props;
}

function rgb(v) {
  const m = v.trim().match(/^#([0-9a-f]{6})$/i);
  if (!m) throw new Error(`unparsed color: ${v}`);
  return [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16));
}

const over = (fg, a, bg) => fg.map((c, i) => c * a + bg[i] * (1 - a));
const lin = (c) => { const x = c / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; };
const lum = (c) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
const ratio = (a, b) => { const x = lum(a); const y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

/* Every theme and mode, with the lowest ratio a pair reaches. */
function worst(pair, floor) {
  const fails = [];
  for (const brand of [null, ...THEMES]) for (const mode of ['dark', 'light']) {
    const p = themeProps(mode, brand);
    const s = {
      bg: rgb(p.bg),
      surface: rgb(p.surface),
      surface2: rgb(p['surface-2']),
      z2Solid: rgb(p['glass-z2-solid']),
      text1: rgb(p['text-1']),
      text2: rgb(p['text-2']),
      focus: rgb(p.focus),
    };
    const r = pair(s);
    if (r < floor) fails.push(`${brand ?? 'base'} ${mode}: ${r.toFixed(2)}`);
  }
  return fails;
}

const isAssistiveCdockRule = (r) =>
  r.media === RM
  || r.media === RT
  || r.media === FC
  || r.selectors.every((s) => /\[data-(?:reduced-motion|reduced-transparency|sim-transparency)=/.test(s));

// ---- placement and names ----
test('placement: the 3.3.0 Floating Morph-Capsule block sits right after .railtip[hidden], inside the console shell section', () => {
  const css = block();
  assert.match(css, /^\/\* Tenant dock \(3\.3\.0\): Floating Morph-Capsule/, 'the block opens with its 3.3.0 Floating Morph-Capsule comment, straight after the rail tip');
  assert.ok(RAW.indexOf('.cdock{') > RAW.indexOf(BEFORE), '.cdock follows the rail tip');
  const outsideDock = RULES.filter((r) => r.selectors.some((s) => /\.cdock(?:\b|-)/.test(s)) && !isAssistiveCdockRule(r));
  assert.equal(outsideDock.length, DOCK.length, 'every non-assistive .cdock rule lives in the dock block');
  assert.ok(DOCK.every((r) => r.selectors.every((s) => /\.cdock(?:\b|-)/.test(s))), 'the block holds dock rules only');
});

test('names: .cdock, .cdock-list, .cdock-end, .cdock-tile, .cdock-name, .cdock-cnt, .cdock-pin, and "rail" appears in no new name', () => {
  const want = [
    '.cshell:has(>.cdock)',
    '.cshell:has(>.cdock) .cside',
    '.cshell:has(>.cdock) .cside .switcher .otile.init',
    '.cdock',
    '.cdock[data-pinned="true"]',
    '.cdock-list',
    '.cdock-end',
    '.cdock-list:empty',
    '.cdock-list::-webkit-scrollbar',
    '.cdock-tile',
    '.cdock-tile .otile',
    '.cdock-tile .otile svg',
    '.cdock-tile .otile img',
    '.cdock-tile .otile.init',
    '.cdock-tile:focus-visible',
    '.cdock-tile:active',
    '.cdock-tile[aria-current="true"]',
    '.cdock-tile[aria-current="true"]:focus-visible',
    '.cdock-tile[aria-current="true"] .otile',
    '.cdock-name',
    '.cdock-cnt',
    '.cdock-sep',
    '.cdock-pin-item',
    '.cdock-pin',
    '.cdock-pin svg',
    '.cdock-pin-label',
    '.cdock-pin:focus-visible',
    '.cdock-pin:active',
    '.cdock-pin[aria-pressed="true"]',
  ];
  assert.deepEqual(want.filter((s) => !DOCK_SELECTORS.includes(s)), []);
  const classes = new Set(DOCK_SELECTORS.flatMap((s) => s.match(/\.[a-z][\w-]*/g) ?? []));
  assert.deepEqual([...classes].sort(), [
    '.cdock', '.cdock-cnt', '.cdock-end', '.cdock-list', '.cdock-name',
    '.cdock-pin', '.cdock-pin-item', '.cdock-pin-label', '.cdock-sep', '.cdock-tile',
    '.cshell', '.cside', '.init', '.otile', '.switcher',
  ]);
  assert.ok([...classes].every((c) => !c.includes('rail')), 'no new class includes "rail"');
});

test('recipe gate: button.cdock-tile, button.cdock-pin, and button.fpill-dismiss are contract parts', () => {
  const buttons = contractRoots().button;
  assert.ok(buttons.has('cdock-tile'));
  assert.ok(buttons.has('cdock-pin'));
  assert.ok(buttons.has('fpill-dismiss'));
});

// ---- the track, seam & anti-twin-square ----
test('track and seam: .cdock presence adds the column, gives .cside an 8px seam, and softens .switcher .otile.init', () => {
  assert.equal(decl('.cshell:has(>.cdock)', 'grid-template-columns'), 'auto auto minmax(0,1fr)');
  assert.equal(decl('.cshell', 'grid-template-columns'), 'auto minmax(0,1fr)', 'the shell without a dock keeps its two tracks');
  assert.equal(bodyOf('.cshell:has(>.cdock) .cside'), 'margin-inline-start:var(--s-2)');
  assert.match(bodyOf('.cside'), /margin-block:var\(--s-3\);margin-inline:var\(--s-3\) 0/, 'without a dock the card keeps its inset');
  const antiTwin = bodyOf('.cshell:has(>.cdock) .cside .switcher .otile.init');
  assert.match(antiTwin, /background:var\(--glass-well-nested\)/);
  assert.match(antiTwin, /color:var\(--text-1\)/);
  assert.match(antiTwin, /border:1px solid var\(--hairline\)/);
  assert.ok(DOCK_SELECTORS.every((s) => !s.includes('data-collapsed')), 'collapse does not reach the dock');
  assert.ok(DOCK_SELECTORS.filter((s) => /\[data-/.test(s)).every((s) => s.includes('data-pinned="true"')), 'only data-pinned switches dock lock width');
});

// ---- the 56px sticky host & split Z2 capsules ----
test('host column: 56px resting (224px pinned), sticky, transparent host with zero backdrop-filter or transform', () => {
  const b = bodyOf('.cdock');
  assert.equal(decl('.cdock', 'width'), '56px', '44px capsule + 12px leading inset');
  assert.equal(decl('.cdock[data-pinned="true"]', 'width'), '224px', '212px pinned capsule + 12px leading inset');
  assert.equal(decl('.cdock', 'position'), 'sticky');
  assert.equal(decl('.cdock', 'top'), 'var(--sticky-top,0px)');
  assert.equal(decl('.cdock', 'height'), 'calc(100dvh - var(--sticky-top,0px))');
  assert.equal(decl('.cdock', 'max-height'), '100%');
  assert.equal(decl('.cdock', 'padding-block'), 'var(--s-3)');
  assert.equal(decl('.cdock', 'padding-inline'), 'var(--s-3) 0');
  assert.equal(decl('.cdock', 'z-index'), 'var(--z-nav)');
  assert.equal(decl('.cdock', 'overflow'), 'visible');
  assert.equal(decl('.cdock', 'background'), 'transparent');
  assert.equal(decl('.cdock', 'border'), '0');
  assert.equal(decl('.cdock', 'box-sizing'), 'border-box');
  assert.doesNotMatch(b, /(^|;)\s*(transform|filter|backdrop-filter|-webkit-backdrop-filter)\s*:/, '.cdock host carries zero backdrop-filter or transform');
});

test('stacking: the dock floats above .cside (--z-nav > --z-rail) for zero-shift bloom, under .railtip (--z-tooltip)', () => {
  const z = (sel) => (bodyOf(sel).match(/z-index:([^;]+)/) ?? [])[1];
  assert.deepEqual({ cdock: z('.cdock'), cside: z('.cside'), railtip: z('.railtip') }, { cdock: 'var(--z-nav)', cside: 'var(--z-rail)', railtip: 'var(--z-tooltip)' });
});

test('split Z2 capsules: .cdock-list hugs content and scrolls cleanly; .cdock-end detaches to the foot', () => {
  for (const sel of ['.cdock-list', '.cdock-end']) {
    const b = bodyOf(sel);
    assert.equal(decl(sel, 'width'), '44px');
    assert.equal(decl(sel, 'padding'), 'var(--s-1)');
    assert.equal(decl(sel, 'gap'), 'var(--s-1)');
    assert.equal(decl(sel, 'border-radius'), '16px');
    assert.match(b, /background:var\(--glass-z2-fill\)/);
    assert.match(b, /backdrop-filter:var\(--glass-z2-blur\)/);
    assert.match(b, /border:1px solid var\(--glass-z2-border\)/);
    assert.match(b, /box-shadow:var\(--glass-z2-shadow\)/);
    assert.match(b, /list-style:none/);
    assert.equal(decl(sel, 'box-sizing'), 'border-box');
  }
  const list = bodyOf('.cdock-list');
  assert.equal(decl('.cdock-list', 'flex'), '0 1 auto', 'hugs content tightly for 2-8 tiles and shrinks when 30 tiles overflow');
  assert.match(list, /min-height:0/);
  assert.match(list, /overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain/);
  assert.match(list, /scrollbar-width:none/);
  assert.equal(decl('.cdock-list', 'scroll-padding-block'), 'var(--s-1)');
  assert.equal(bodyOf('.cdock-list::-webkit-scrollbar'), 'display:none');
  assert.equal(bodyOf('.cdock-list:empty'), 'display:none');

  const end = bodyOf('.cdock-end');
  assert.equal(decl('.cdock-end', 'flex'), '0 0 auto');
  assert.equal(decl('.cdock-end', 'margin-top'), 'auto');
  assert.doesNotMatch(end, /overflow/, 'foot capsule never scrolls');
});

test('zero-layout-shift Glass Bloom: hover, :focus-within, and data-pinned widen capsules to 212px and reveal labels without mutating backdrop-filter', () => {
  assert.equal(decl('.cdock:hover .cdock-list', 'width', HOVER), '212px');
  assert.equal(decl('.cdock:hover .cdock-end', 'width', HOVER), '212px');
  assert.equal(decl('.cdock:focus-within .cdock-list', 'width'), '212px');
  assert.equal(decl('.cdock:focus-within .cdock-end', 'width'), '212px');
  assert.equal(decl('.cdock[data-pinned="true"] .cdock-list', 'width'), '212px');
  assert.equal(decl('.cdock[data-pinned="true"] .cdock-end', 'width'), '212px');

  assert.equal(decl('.cdock-name', 'opacity'), '0');
  assert.equal(decl('.cdock-cnt', 'opacity'), '0');
  assert.equal(decl('.cdock-pin-label', 'opacity'), '0');
  assert.equal(decl('.cdock:hover .cdock-name', 'opacity', HOVER), '1');
  assert.equal(decl('.cdock:focus-within .cdock-name', 'opacity'), '1');
  assert.equal(decl('.cdock[data-pinned="true"] .cdock-name', 'opacity'), '1');
  assert.equal(decl('.cdock:hover .cdock-cnt', 'opacity', HOVER), '1');
  assert.equal(decl('.cdock:focus-within .cdock-cnt', 'opacity'), '1');
  assert.equal(decl('.cdock[data-pinned="true"] .cdock-cnt', 'opacity'), '1');
  assert.equal(decl('.cdock:hover .cdock-tile[aria-current="true"] .cdock-cnt', 'opacity', HOVER), '.75');
  assert.equal(decl('.cdock:focus-within .cdock-tile[aria-current="true"] .cdock-cnt', 'opacity'), '.75');
  assert.equal(decl('.cdock:hover .cdock-pin-label', 'opacity', HOVER), '1');
  assert.equal(decl('.cdock:focus-within .cdock-pin-label', 'opacity'), '1');

  for (const r of DOCK) {
    if (r.selectors.some((s) => /:(hover|focus|focus-within|active)\b/.test(s))) {
      assert.doesNotMatch(r.body, /backdrop-filter\s*:/, 'bloom/interactive rules never mutate backdrop-filter');
    }
  }
});

// ---- concentric 34x34px tile, solid inverted active squircle, pin button ----
test('concentric tile: 34x34px with r=11px, borderless inactive initials, solid inverted active squircle, no overhanging edge pill', () => {
  assert.equal(decl('.cdock-tile', 'min-width'), '34px');
  assert.equal(decl('.cdock-tile', 'height'), '34px');
  assert.equal(decl('.cdock-tile', 'border-radius'), '11px', '16px outer - 1px border - 4px pad = 11px exact concentricity');
  assert.equal(decl('.cdock-tile', 'background'), 'transparent');
  assert.equal(decl('.cdock-tile', 'color'), 'var(--text-2)');
  assert.equal(decl('.cdock-tile .otile', 'width'), '34px');
  assert.equal(decl('.cdock-tile .otile', 'height'), '34px');
  assert.equal(decl('.cdock-tile .otile', 'border-radius'), '11px');
  assert.equal(decl('.cdock-tile .otile', 'background'), 'transparent');
  for (const s of ['.cdock-tile .otile svg', '.cdock-tile .otile img']) {
    assert.equal(decl(s, 'width'), '18px');
    assert.equal(decl(s, 'height'), '18px');
  }
  assert.equal(decl('.cdock-tile .otile.init', 'font-size'), 'var(--fs-caption)');
  assert.equal(decl('.cdock-tile:focus-visible', 'outline'), '2px solid var(--focus)');
  assert.equal(decl('.cdock-tile:focus-visible', 'outline-offset'), '-2px');
  assert.equal(decl('.cdock-tile:active', 'transform'), 'scale(var(--tactile-icon-scale))');
  assert.equal(decl('.cdock-tile:not([aria-current="true"]):hover', 'background', HOVER), 'var(--wash-hover)');

  const active = bodyOf('.cdock-tile[aria-current="true"]');
  assert.match(active, /background:var\(--text-1\)/);
  assert.match(active, /color:var\(--bg\)/);
  assert.match(active, /font-weight:600/);
  const activeFocus = bodyOf('.cdock-tile[aria-current="true"]:focus-visible');
  assert.match(activeFocus, /outline:2px solid var\(--bg\)/);
  assert.match(activeFocus, /box-shadow:0 0 0 2px var\(--focus\)/);
  assert.equal(bodyOf('.cdock-tile[aria-current="true"]::before'), '', 'no overhanging ::before edge pill');
  assert.doesNotMatch(block(), /--accent/, 'the dock never spends the accent');
});

test('divider and pin toggle: hairline widens on bloom; .cdock-pin aligns with tiles and exposes aria-pressed', () => {
  assert.equal(decl('.cdock-sep', 'width'), '20px');
  assert.equal(decl('.cdock-sep', 'height'), '1px');
  assert.equal(decl('.cdock-sep', 'background'), 'var(--hairline)');
  assert.equal(decl('.cdock:hover .cdock-sep', 'width', HOVER), 'calc(100% - var(--s-4))');
  assert.equal(decl('.cdock:focus-within .cdock-sep', 'width'), 'calc(100% - var(--s-4))');
  assert.equal(decl('.cdock-pin', 'height'), '34px');
  assert.equal(decl('.cdock-pin', 'border-radius'), '11px');
  assert.equal(decl('.cdock-pin:focus-visible', 'outline'), '2px solid var(--focus)');
  assert.equal(decl('.cdock-pin:active', 'transform'), 'scale(var(--tactile-icon-scale))');
  assert.match(bodyOf('.cdock-pin[aria-pressed="true"]'), /color:var\(--text-1\)/);
  assert.match(bodyOf('.cdock-pin[aria-pressed="true"]'), /background:var\(--wash-hover\)/);
});

// ---- assistive fallbacks ----
test('assistive fallbacks: reduced motion, reduced transparency, and forced colors honor every hard floor', () => {
  assert.doesNotMatch(block(), /prefers-reduced-motion/, 'no reduced-motion block inside the dock block');
  for (const s of ['.cdock', '.cdock-list', '.cdock-end', '.cdock-tile', '.cdock-name', '.cdock-cnt', '.cdock-pin']) {
    assert.match(bodyOf(s, RM), /transition:none/, `${s} transition off under prefers-reduced-motion`);
  }
  assert.match(bodyOf('.cdock-tile:active', RM), /transform:none/);
  assert.match(bodyOf('.cdock-pin:active', RM), /transform:none/);
  assert.match(RAW, /\[data-reduced-motion="true"\] :is\([^)]*\.cdock[^)]*\)\{transition:none\}/);

  for (const s of ['.cdock-list', '.cdock-end']) {
    const rt = bodyOf(s, RT);
    assert.match(rt, /backdrop-filter:none/, `${s} clears blur under prefers-reduced-transparency`);
    assert.match(rt, /background:var\(--glass-z2-solid\)/, `${s} falls back to --glass-z2-solid`);
  }
  assert.match(RAW, /\[data-reduced-transparency="true"\] :is\(\.cdock-list,\.cdock-end,[^{]*\{-webkit-backdrop-filter:none;backdrop-filter:none;background:var\(--glass-z2-solid\)/);

  const fcActive = bodyOf('.cdock-tile[aria-current="true"]', FC);
  assert.match(fcActive, /background:Highlight/);
  assert.match(fcActive, /color:HighlightText/);
  assert.match(fcActive, /outline:2px solid Highlight/);
});

// ---- under 900px ----
test('under 900px: the dock hides, the track resets, and .cside drops its dock seam', () => {
  assert.equal(bodyOf('.cdock', M900), 'display:none');
  assert.equal(decl('.cshell:has(>.cdock)', 'grid-template-columns', M900), 'minmax(0,1fr)');
  assert.equal(decl('.cshell:has(>.cdock) .cside', 'margin-inline-start', M900), '0');
  const css = block();
  assert.equal(css.split(M900).length - 1, 1, 'one 900px block in the dock block');
  assert.ok(css.indexOf(M900) > css.lastIndexOf('.cdock-tile'), 'the 900px block comes after the tile rules');
  /* The two pinned 1.8.0 rules are byte for byte what they were. */
  assert.ok(RAW.includes('@media (max-width:899.98px){.cshell{grid-template-columns:minmax(0,1fr)}.cside{display:none}.cbody{padding:var(--s-4)}header.tbar{padding:0 var(--s-4)}.tbar .searchbox{min-width:0}.tbar .searchbox kbd{display:none}.tbar .menu .menu-list.panel{position:fixed;top:calc(var(--sticky-top,0px) + 60px);inset-inline:var(--s-3);width:auto}}'));
  assert.ok(RAW.includes('@media (min-width:768px) and (max-width:899.98px){.cshell~.navshell{display:flex}}'));
});

// ---- the tip ----
test('tip: a long name wraps inside the 220px cap and stops at three lines', () => {
  const b = bodyOf('.railtip');
  for (const d of ['position:fixed', 'z-index:var(--z-tooltip)', 'transform:translateY(-50%)', 'width:max-content', 'max-width:220px', 'background:var(--text-1)', 'color:var(--bg)', 'font-size:.75rem', 'line-height:1.4', 'text-align:center']) assert.ok(`;${b};`.includes(`;${d};`), `.railtip keeps ${d}`);
  assert.equal(decl('.railtip', 'overflow-wrap'), 'anywhere', 'a name with no spaces breaks instead of running past the cap');
  assert.equal(decl('.railtip', 'box-sizing'), 'border-box');
  assert.equal(decl('.railtip', 'max-height'), 'calc(1.4em * 3 + 10px)');
  assert.equal(decl('.railtip', 'overflow'), 'hidden');
  assert.equal(decl('.railtip', 'padding'), '0 10px');
  assert.equal(decl('.railtip', 'border'), 'solid transparent');
  assert.equal(decl('.railtip', 'border-width'), '5px 0');
  assert.doesNotMatch(b, /background-clip/, 'the fill reaches under the border');
  assert.equal(RULES.filter((r) => r.media === null && r.selectors.includes('.railtip')).length, 1, 'one .railtip rule outside media');
});

test('tip in forced colours: the inset takes the fill\'s colour and one 1px outline draws an even edge, so no bar shows above and below', () => {
  assert.equal(bodyOf('.railtip', FC), 'border-color:Canvas;outline:1px solid CanvasText;outline-offset:-1px');
  assert.deepEqual(RULES.filter((r) => r.selectors.includes('.railtip')).map((r) => r.media), [null, FC], 'the forced-colours rule follows the tip\'s own rule, and there is no other');
  assert.ok(RAW.indexOf(`${FC}{.railtip{`) < RAW.indexOf(BEFORE), 'it sits with the rail tip, before the dock block');
  assert.doesNotMatch(bodyOf('.railtip', FC), /(^|;)(padding|border-width|border:|max-height|box-sizing|overflow)/);
});

// ---- tokens ----
test('tokens only: no hex, no rgb, no !important, no new custom property, every var() a token', () => {
  const css = block();
  assert.doesNotMatch(css, /#[0-9a-f]{3,8}\b/i);
  assert.doesNotMatch(css, /rgba?\(/i);
  assert.doesNotMatch(css, /!important/);
  assert.deepEqual([...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/(?:^|[{;\s])(--[\w-]+)\s*:/g)].map((m) => m[1]), [], 'the dock declares no custom property');
  const declared = new Set([...TOKENS_RAW.matchAll(/--([\w-]+)\s*:/g)].map((m) => m[1]));
  const used = [...new Set([...css.matchAll(/var\(--([\w-]+)/g)].map((m) => m[1]))];
  assert.deepEqual(used.filter((n) => !declared.has(n) && n !== 'sticky-top'), []);
});

// ---- contrast ----
test('contrast: borderless inactive initials (--text-2) on Z2 glass and hover wash hold 4.5:1 on every theme', () => {
  assert.deepEqual(worst((s) => ratio(s.text2, s.z2Solid), 4.5), []);
  assert.deepEqual(worst((s) => ratio(s.text1, over(s.text1, 0.06, s.z2Solid)), 4.5), []);
});

test('contrast: solid inverted active squircle (--bg on --text-1) holds 4.5:1 on every theme', () => {
  assert.deepEqual(worst((s) => ratio(s.bg, s.text1), 4.5), []);
});

test('non-text contrast: focus ring clears 3:1 against Z2 glass and active double-ring clears 4.5:1 against --text-1 on every theme', () => {
  assert.deepEqual(worst((s) => ratio(s.focus, s.z2Solid), 3), []);
  assert.deepEqual(worst((s) => ratio(s.bg, s.text1), 4.5), []);
});

// ---- the words the contract and the README owe ----
const flat = (t) => t.replace(/\s+/g, ' ');
const contractSection = () => {
  const doc = read('docs/component-contract.md');
  const heads = doc.split('\n').filter((l) => /^## Tenant dock: `\.cdock`/.test(l));
  assert.equal(heads.length, 1, 'one Tenant dock section');
  const from = doc.indexOf(heads[0]);
  const next = doc.indexOf('\n## ', from + 1);
  return next > -1 ? doc.slice(from, next) : doc.slice(from);
};
const ACCESS = 'Showing or hiding the dock is presentation, never access control. The host decides which tenants a user may see and enforces every switch and every request server-side; the list passed in is the output of that check, not a substitute for it.';
const NEVER_HIDE = 'Never pass a tenant the user may not enter and hide it with CSS or `className`: the list is sent to the browser.';
const RECHECK = 'Treat the id passed to `onSwitch` as untrusted and re-check membership on the server at the moment of the switch.';
const TENANT = 'A tile is any top-level place the user can stand in: a group that owns several companies, a company that belongs to no group, a personal space, an operator console. The part does not care and has no `kind`; a tile reads differently through its `logo` and its `name` (the tip and the accessible name).';
const PHONE = 'The dock is hidden with the sidebar. A host that offers switching in its top bar or phone nav at those widths is within the contract. A package phone path for both levels is a wanted follow-up.';
const IDS = 'List a tenant only after the user has accepted membership. Use opaque, server-issued ids that cannot collide across kinds: the dock keeps the first of two entries that share an id. Clean names server-side: lookalike characters and bidirectional control characters can make one tile pass for another.';
const LOGO = 'A logo a tenant uploaded is untrusted input: render it as an `<img>` from your own host or an allow-listed one, sanitize or rasterize SVG uploads server-side, and never pass tenant markup through `dangerouslySetInnerHTML`.';
const ESCAPE = 'A tenant\'s name lands in `aria-label`, `data-tip` and the initials text: escape it for each context, or use a template engine that escapes by default.';
const UPGRADE = 'npx verseva add console-state console-shell tenant-dock --force';

test('docs: the contract section and the README carry the access-control note and the two addendum statements', () => {
  const sec = flat(contractSection());
  for (const [name, text] of [['access control', ACCESS], ['what a tenant is', 'What a tenant is belongs to the host.'], ['what a tenant is, in full', TENANT], ['under 900px', 'Under 900px the host may supply its own switching.'], ['under 900px, in full', PHONE]]) assert.ok(sec.includes(text), `the contract section states: ${name}`);
  assert.ok(sec.includes('Hosts should resolve memberships before first paint'), 'the layout-shift limit is stated');
  const readme = flat(read('README.md'));
  assert.ok(readme.includes(ACCESS), 'the README carries the access-control note');
  assert.ok(readme.includes('What a tenant is belongs to the host.') && readme.includes(TENANT), 'the README carries the tenant statement');
  assert.match(read('README.md'), /npx verseva add [^\n]*\borg-switcher tenant-dock\b/, 'tenant-dock is on the add line');
});

test('docs: access control sits directly under the rule, with the two sentences on hiding and on the id', () => {
  const paras = contractSection().split(/\n{2,}/).map(flat);
  const rule = paras.findIndex((p) => p.startsWith('**The rule.**'));
  assert.ok(rule > -1, 'the rule paragraph');
  assert.equal(paras[rule + 1], `**Access control.** ${ACCESS} ${NEVER_HIDE} ${RECHECK}`, 'the paragraph after the rule is the access-control note, whole');
  assert.equal(flat(contractSection()).split('**Access control.**').length - 1, 1, 'stated once in the section');
  const readme = flat(read('README.md'));
  const at = readme.indexOf('in the DOM only when the user can switch between two or more top-level tenants.');
  assert.ok(at > -1, 'the README states the rule');
  assert.ok(readme.slice(at).startsWith(`in the DOM only when the user can switch between two or more top-level tenants. ${ACCESS} ${NEVER_HIDE} ${RECHECK}`), 'the README puts access control straight after the rule');
});

test('docs: the contract and the README carry the upgrade line, the logo rule, ids and names, and escaping', () => {
  const sec = flat(contractSection());
  const readme = flat(read('README.md'));
  for (const [where, text] of [['contract', sec], ['README', readme]]) {
    for (const [name, want] of [['ids and names', IDS], ['logos', LOGO], ['escaping', ESCAPE], ['the upgrade command', UPGRADE]]) assert.ok(text.includes(want), `the ${where} states: ${name}`);
    assert.match(text, /before 1\.9\.0[^.]*re-add `console-state` and `console-shell`/, `the ${where} says which parts a project created before 1.9.0 re-adds`);
  }
  const lines = read('README.md').split('\n');
  const menu = lines.findIndex((l) => l.startsWith('Upgrading from 1.1.0 or 1.2.0: re-add `menu` first'));
  assert.ok(menu > -1 && /^Upgrading a project created before 1\.9\.0: /.test(lines[menu + 2] ?? ''), 'the 1.9.0 upgrade line follows the Menu note');
  assert.ok(/`add` keeps files you already have/.test(lines[menu + 2]), 'and says why, as the Menu note does');
  const raw = contractSection();
  const after = flat(raw.slice(raw.indexOf('```\n', raw.indexOf('```html')) + 4)).trim();
  assert.ok(after.startsWith(ESCAPE), 'the escaping sentence follows the markup block');
  assert.ok(after.slice(0, 600).includes('The inline SVG above is a mark the host itself ships'), 'the markup example says whose SVG it shows');
  const names = new Set(JSON.parse(read('registry.json')).components.map((i) => i.name));
  for (const n of ['console-state', 'console-shell', 'tenant-dock']) assert.ok(names.has(n), `registry has ${n}`);
});

test('docs: the contract states the tip\'s three-line cap and the list-only scroll', () => {
  const sec = flat(contractSection());
  assert.ok(sec.includes('at most three lines'), 'the tip cap');
  assert.ok(!sec.includes("block: 'nearest'") && sec.includes('Only the list moves'), 'the scroll promise, without the old call');
  assert.ok(!sec.includes('--surface-2'), 'no second fill in the section');
  assert.ok(!/padding top `--s-5`/.test(sec), 'the old padding sentence is gone');
});
