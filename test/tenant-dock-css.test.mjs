// Tenant dock recipes (1.9.0, issue 251): a 72px column of tenant tiles on the page canvas, at
// the leading edge of .cshell. The element's presence is the only switch: the grid gains its
// track through :has(), so a shell without a dock keeps every 1.8.0 rule. Reads files only.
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
    const s = { bg: rgb(p.bg), surface: rgb(p.surface), surface2: rgb(p['surface-2']), text1: rgb(p['text-1']), focus: rgb(p.focus) };
    const r = pair(s);
    if (r < floor) fails.push(`${brand ?? 'base'} ${mode}: ${r.toFixed(2)}`);
  }
  return fails;
}

// ---- placement and names ----
test('placement: the dock block sits right after .railtip[hidden], inside the console shell section', () => {
  const css = block();
  assert.match(css, /^\/\* Tenant dock \(1\.9\.0\)/, 'the block opens with its comment, straight after the rail tip');
  assert.ok(RAW.indexOf('.cdock{') > RAW.indexOf(BEFORE), '.cdock follows the rail tip');
  assert.equal(RULES.filter((r) => r.selectors.some((s) => /\.cdock\b/.test(s))).length - RULES.filter((r) => r.media === RM && r.selectors.some((s) => /\.cdock\b/.test(s))).length, DOCK.length, 'every .cdock rule outside the reduced-motion block lives in the dock block');
  assert.ok(DOCK.every((r) => r.selectors.every((s) => /\.cdock\b/.test(s))), 'the block holds dock rules only');
});

test('names: .cdock, .cdock-list and .cdock-tile, the mark reuses .otile, and "rail" appears in no new name', () => {
  const want = [
    '.cshell:has(>.cdock)', '.cshell:has(>.cdock) .cside', '.cdock', '.cdock-list', '.cdock-tile',
    '.cdock-tile .otile', '.cdock-tile .otile svg', '.cdock-tile .otile img', '.cdock-tile .otile.init',
    '.cdock-tile:hover .otile', '.cdock-tile:hover .otile.init', '.cdock-tile:focus-visible',
    '.cdock-tile:active .otile', '.cdock-tile[aria-current="true"]::before',
  ];
  assert.deepEqual(want.filter((s) => !DOCK_SELECTORS.includes(s)), []);
  const classes = new Set(DOCK_SELECTORS.flatMap((s) => s.match(/\.[a-z][\w-]*/g) ?? []));
  assert.deepEqual([...classes].sort(), ['.cdock', '.cdock-list', '.cdock-tile', '.cshell', '.cside', '.init', '.otile']);
});

test('recipe gate: button.cdock-tile is a contract part, so the raw markup is not a hand-built button', () => {
  assert.ok(contractRoots().button.has('cdock-tile'));
});

// ---- the track ----
test('track: the element\'s presence adds the column; no data attribute, no flag', () => {
  assert.equal(decl('.cshell:has(>.cdock)', 'grid-template-columns'), 'auto auto minmax(0,1fr)');
  assert.equal(decl('.cshell', 'grid-template-columns'), 'auto minmax(0,1fr)', 'the shell without a dock keeps its two tracks');
  assert.ok(DOCK_SELECTORS.every((s) => !/\[data-/.test(s)), 'no data attribute switches the dock');
  assert.ok(DOCK_SELECTORS.every((s) => !s.includes('data-collapsed')), 'collapse does not reach the dock');
});

// ---- the column ----
test('column: 72px from tokens, sticky like the sidebar, on the canvas with no surface of its own', () => {
  const b = bodyOf('.cdock');
  assert.equal(decl('.cdock', 'width'), 'calc(var(--s-7) + var(--s-3) * 2)', 'width is s-3 + s-7 + s-3');
  assert.equal(decl('.cdock', 'position'), 'sticky');
  assert.equal(decl('.cdock', 'top'), 'var(--sticky-top,0px)');
  assert.equal(decl('.cdock', 'height'), 'calc(100dvh - var(--sticky-top,0px))');
  assert.equal(decl('.cdock', 'align-self'), 'start');
  assert.equal(decl('.cdock', 'z-index'), '13');
  assert.match(decl('.cdock', 'padding'), /^var\(--s-5\) 0 /, 'padding top s-5 puts the first tile on the card\'s content line');
  assert.equal(decl('.cdock', 'box-sizing'), 'border-box', 'the padding stays inside the height');
  assert.doesNotMatch(b, /(^|;)(background|border|box-shadow)[\w-]*:/, 'no surface, edge or shadow');
  assert.doesNotMatch(b, /(^|;)\s*(transform|filter|backdrop-filter|-webkit-backdrop-filter)\s*:/, '.cdock must not become the containing block of the fixed tip');
});

test('sidebar beside it: the leading margin drops to 0, so tile to card reads s-3', () => {
  assert.equal(bodyOf('.cshell:has(>.cdock) .cside'), 'margin-left:0');
  assert.match(bodyOf('.cside'), /margin:var\(--s-3\) 0 var\(--s-3\) var\(--s-3\)/, 'without a dock the card keeps its inset');
});

test('stacking: the dock sits with the sidebar at 13, under the tip, and the contract says so', () => {
  const z = (sel) => (bodyOf(sel).match(/z-index:(\d+)/) ?? [])[1];
  assert.deepEqual({ cdock: z('.cdock'), cside: z('.cside'), railtip: z('.railtip') }, { cdock: '13', cside: '13', railtip: '15' });
  assert.ok(read('docs/component-contract.md').includes('`.cside` and `.cdock` 13'), 'the contract stacking line names .cdock at 13');
});

// ---- the list ----
test('list: one scroll region with room for the pill and the focus rings', () => {
  const b = bodyOf('.cdock-list');
  assert.match(b, /overflow-y:auto;overscroll-behavior:contain/);
  assert.equal(decl('.cdock-list', 'gap'), 'var(--s-2)');
  assert.equal(decl('.cdock-list', 'margin'), 'calc(var(--s-1) * -1) 0');
  assert.equal(decl('.cdock-list', 'padding'), 'var(--s-1) var(--s-3)', 'the inline s-3 is inside the scroll box: the pill and the rings are never clipped');
  assert.equal(decl('.cdock-list', 'scroll-padding'), 'var(--s-1)');
  assert.match(b, /list-style:none/);
  assert.match(b, /min-height:0/, 'the list shrinks inside the column, so it scrolls instead of the page');
  assert.doesNotMatch(block(), /mask|linear-gradient|max-height/, 'no fades and no cap');
});

// ---- the tile ----
test('tile: s-7 square at r-sm, a real button with no chrome of its own', () => {
  assert.equal(decl('.cdock-tile', 'width'), 'var(--s-7)');
  assert.equal(decl('.cdock-tile', 'height'), 'var(--s-7)');
  assert.equal(decl('.cdock-tile', 'border-radius'), 'var(--r-sm)');
  assert.equal(decl('.cdock-tile', 'position'), 'relative', 'the pill is placed from the tile');
  assert.match(bodyOf('.cdock-tile'), /border:0/);
  assert.match(bodyOf('.cdock-tile'), /font:inherit/);
  assert.equal(RULES.filter((r) => r.media === '@media (pointer:coarse)' && r.selectors.some((s) => s.includes('.cdock'))).length, 0, '48px clears 44 on every pointer: no coarse-pointer rule');
});

test('logo form fills the tile on --surface with a 28px glyph; initials copy the menu recipe, never the accent', () => {
  const mark = bodyOf('.cdock-tile .otile');
  assert.match(mark, /width:100%;height:100%/);
  assert.match(mark, /border-radius:inherit/);
  assert.match(bodyOf('.otile'), /overflow:hidden/, '.otile already clips a raster logo');
  assert.match(bodyOf('.otile'), /background:var\(--surface\)/, '.otile already carries the --surface fill');
  assert.doesNotMatch(mark, /background:/, 'the logo form keeps the --surface fill');
  for (const s of ['.cdock-tile .otile svg', '.cdock-tile .otile img']) {
    assert.equal(decl(s, 'width'), 'calc(var(--s-6) - var(--s-1))', `${s}: 28px`);
    assert.equal(decl(s, 'height'), 'calc(var(--s-6) - var(--s-1))', `${s}: 28px`);
  }
  const init = bodyOf('.cdock-tile .otile.init');
  assert.equal(init, 'background:var(--surface-2);color:var(--text-1);font-size:13px');
  assert.match(bodyOf('.otile'), /font-weight:800/, 'weight 800 comes from .otile');
  assert.match(bodyOf('.menu-item .otile.init'), /background:var\(--surface-2\);color:var\(--text-1\)/, 'the recipe it copies');
  assert.doesNotMatch(block(), /--accent/, 'the dock never spends the accent');
});

test('active: a neutral pill on the column\'s leading edge, centred on the tile, drawn by ::before', () => {
  const sel = '.cdock-tile[aria-current="true"]::before';
  assert.match(bodyOf(sel), /content:""/);
  assert.equal(decl(sel, 'position'), 'absolute');
  assert.equal(decl(sel, 'left'), 'calc(var(--s-3) * -1)', 'the tile sits s-3 in, so the pill starts at the column edge');
  assert.equal(decl(sel, 'top'), 'calc(50% - var(--s-5) / 2)');
  assert.equal(decl(sel, 'width'), 'var(--s-1)');
  assert.equal(decl(sel, 'height'), 'var(--s-5)');
  assert.equal(decl(sel, 'border-radius'), 'var(--r-pill)');
  assert.equal(decl(sel, 'background'), 'var(--text-1)');
});

test('states: inactive at full strength, a 6% wash on hover, the shell ring on focus, the icon-button press', () => {
  assert.doesNotMatch(block(), /opacity/, 'no dimming anywhere in the dock');
  assert.equal(decl('.cdock-tile:hover .otile', 'background'), 'color-mix(in srgb,var(--text-1) 6%,var(--surface))');
  assert.equal(decl('.cdock-tile:hover .otile.init', 'background'), 'color-mix(in srgb,var(--text-1) 6%,var(--surface-2))');
  assert.equal(bodyOf('.cdock-tile:focus-visible'), 'outline:2px solid var(--focus);outline-offset:2px');
  assert.equal(bodyOf('.cdock-tile:active .otile'), 'transform:scale(.94)');
  assert.match(bodyOf('.ibtn:active'), /transform:scale\(\.94\)/, 'the idiom it copies');
  assert.match(bodyOf('.cdock-tile .otile'), /transition:background var\(--dur-1\) var\(--ease-standard\),transform var\(--dur-1\) var\(--ease-standard\)/);
});

test('reduced motion: the tile\'s transition and press are off, inside the existing block', () => {
  assert.match(bodyOf('.cdock-tile .otile', RM), /transition:none/);
  assert.match(bodyOf('.cdock-tile:active .otile', RM), /transform:none/);
  assert.doesNotMatch(block(), /prefers-reduced-motion/, 'no reduced-motion block of its own');
});

// ---- under 900px ----
test('under 900px: the dock hides and the track resets, in its own block after the new rules', () => {
  assert.equal(bodyOf('.cdock', M900), 'display:none');
  assert.equal(decl('.cshell:has(>.cdock)', 'grid-template-columns', M900), 'minmax(0,1fr)');
  const css = block();
  assert.equal(css.split(M900).length - 1, 1, 'one 900px block in the dock block');
  assert.ok(css.indexOf(M900) > css.lastIndexOf('.cdock-tile'), 'the 900px block comes after the tile rules');
  /* The two pinned 1.8.0 rules are byte for byte what they were. */
  assert.ok(RAW.includes('@media (max-width:899.98px){.cshell{grid-template-columns:minmax(0,1fr)}.cside{display:none}.cbody{padding:var(--s-4)}header.tbar{padding:0 var(--s-4)}.tbar .searchbox{min-width:0}.tbar .searchbox kbd{display:none}.tbar .menu .menu-list.panel{position:fixed;top:calc(var(--sticky-top,0px) + 60px);left:var(--s-3);right:var(--s-3);width:auto}}'));
  assert.ok(RAW.includes('@media (min-width:768px) and (max-width:899.98px){.cshell~.navshell{display:flex}}'));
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
test('contrast: initials on their fill, at rest and under the hover wash, hold 4.5:1 on every theme', () => {
  assert.deepEqual(worst((s) => ratio(s.text1, s.surface2), 4.5), []);
  assert.deepEqual(worst((s) => ratio(s.text1, over(s.text1, 0.06, s.surface2)), 4.5), []);
});

test('contrast: the logo glyph on --surface, at rest and under the hover wash, holds 4.5:1 on every theme', () => {
  assert.deepEqual(worst((s) => ratio(s.text1, s.surface), 4.5), []);
  assert.deepEqual(worst((s) => ratio(s.text1, over(s.text1, 0.06, s.surface)), 4.5), []);
});

test('contrast: the pill on --bg holds 4.5:1 on every theme', () => {
  assert.deepEqual(worst((s) => ratio(s.text1, s.bg), 4.5), []);
});

test('non-text contrast: the focus ring on --bg clears 3:1 on every theme', () => {
  assert.deepEqual(worst((s) => ratio(s.focus, s.bg), 3), []);
});

// ---- the words the contract and the README owe ----
test('docs: the contract section and the README carry the access-control note and the two addendum statements', () => {
  const flat = (t) => t.replace(/\s+/g, ' ');
  const doc = read('docs/component-contract.md');
  const heads = doc.split('\n').filter((l) => l === '## Tenant dock: `.cdock` (1.9)');
  assert.equal(heads.length, 1, 'one Tenant dock section');
  const from = doc.indexOf('## Tenant dock: `.cdock` (1.9)');
  const sec = flat(doc.slice(from, doc.indexOf('\n## ', from + 1)));
  const ACCESS = 'Showing or hiding the dock is presentation, never access control. The host decides which tenants a user may see and enforces every switch and every request server-side; the list passed in is the output of that check, not a substitute for it.';
  const TENANT = 'A tile is any top-level place the user can stand in: a group that owns several companies, a company that belongs to no group, a personal space, an operator console. The part does not care and has no `kind`; a tile reads differently through its `logo` and its `name` (the tip and the accessible name).';
  const PHONE = 'The dock is hidden with the sidebar. A host that offers switching in its top bar or phone nav at those widths is within the contract. A package phone path for both levels is a wanted follow-up.';
  for (const [name, text] of [['access control', ACCESS], ['what a tenant is', 'What a tenant is belongs to the host.'], ['what a tenant is, in full', TENANT], ['under 900px', 'Under 900px the host may supply its own switching.'], ['under 900px, in full', PHONE]]) assert.ok(sec.includes(text), `the contract section states: ${name}`);
  assert.ok(sec.includes('Hosts should resolve memberships before first paint'), 'the layout-shift limit is stated');
  const readme = flat(read('README.md'));
  assert.ok(readme.includes(ACCESS), 'the README carries the access-control note');
  assert.ok(readme.includes('What a tenant is belongs to the host.') && readme.includes(TENANT), 'the README carries the tenant statement');
  assert.match(read('README.md'), /npx verseva add [^\n]*\borg-switcher tenant-dock\b/, 'tenant-dock is on the add line');
});
