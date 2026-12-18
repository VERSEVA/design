// Stage A UX/UI Complete CSS & Token Invariants:
// A1 Sculpted Whisper-Glass, A2 Precision Spring Motion (VD-25),
// Wave 4 RTL & Logical CSS (VD-19), Multilingual / Density / High-Contrast /
// Hover Guards / Safe Areas / Container Queries (VD-20, VD-21),
// and Stage B Primitive CSS (VD-15, VD-16, VD-17).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');

const TOKENS = read('tokens.css');
const CSS = read('components.css');
const CSS_CLEAN = CSS.replace(/\/\*[\s\S]*?\*\//g, '');
const TW4 = read('tailwind.css');
const TW3 = require(path.join(root, 'tailwind.preset.cjs'));

function lum(hex) {
  const n = parseInt(hex.slice(1), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function contrast(a, b) {
  const la = lum(a);
  const lb = lum(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

test('A1 Sculpted Whisper-Glass: --glass-rim defined, nulled in reduced-transparency, applied to chrome/glass only (cards stay matte)', () => {
  assert.match(TOKENS, /--glass-rim:\s*inset 0 1px 0 0 rgba\(255,\s*255,\s*255,/);
  const lightBlock = TOKENS.slice(TOKENS.indexOf('[data-theme="light"]'));
  assert.match(lightBlock, /--glass-rim:\s*inset 0 1px 0 0 rgba\(255,\s*255,\s*255,/);
  const rtBlock = TOKENS.slice(TOKENS.indexOf('@media (prefers-reduced-transparency: reduce)'));
  assert.match(rtBlock, /--glass-rim:\s*none;/);

  for (const sel of ['.navshell', '.cside', '.glass', '.bulkbar', '.wtile', '.lact', '.cmdk', '.popover.glass']) {
    const escaped = sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    assert.match(CSS_CLEAN, new RegExp(`(?:^|\\n)${escaped}\\{[^}]*var\\(--glass-rim\\)`), `${sel} consumes --glass-rim`);
  }
  const cardRule = CSS_CLEAN.match(/(?:^|\n)\.card\{([^}]*)\}/);
  assert.ok(cardRule, '.card rule present');
  assert.doesNotMatch(cardRule[1], /backdrop-filter|--glass-/, '.card remains matte surface, never glass');
  const rtCss = CSS_CLEAN.slice(CSS_CLEAN.lastIndexOf('@media (prefers-reduced-transparency:reduce)'));
  assert.match(rtCss, /\.navshell,\.bulkbar,\.lact,\.popover\.glass\{-webkit-backdrop-filter:none;backdrop-filter:none\}/);
});

test('A2 Precision Spring Motion (VD-25): critically damped linear() springs, stagger tokens, optical button padding, scroll fade, indeterminate progress', () => {
  assert.match(TOKENS, /--ease-spring-snappy:\s*cubic-bezier/);
  assert.match(TOKENS, /--ease-spring-gentle:\s*cubic-bezier/);
  assert.match(TOKENS, /--stagger-step:\s*40ms;/);
  assert.match(TOKENS, /--stagger-max:\s*240ms;/);
  const supAt = TOKENS.indexOf('@supports (transition-timing-function: linear(0, 1))');
  assert.ok(supAt > 0, '@supports linear() block present in tokens.css');
  const supBlock = TOKENS.slice(supAt, TOKENS.indexOf('/* ====', supAt));
  for (const token of ['--ease-spring-snappy', '--ease-spring-gentle']) {
    const m = supBlock.match(new RegExp(`${token}:\\s*linear\\(([^)]+)\\)`));
    assert.ok(m, `${token} linear() defined`);
    const outputs = m[1].split(',').map((stop) => parseFloat(stop.trim().split(/\s+/)[0]));
    assert.ok(outputs.every((v) => v >= 0 && v <= 1), `${token} has zero sloppy overshoot: ${outputs}`);
  }
  const rmTok = TOKENS.slice(TOKENS.indexOf('@media (prefers-reduced-motion: reduce)'));
  assert.match(rmTok, /--stagger-step:\s*0ms;/);
  assert.match(rmTok, /--stagger-max:\s*0ms;/);

  assert.match(CSS_CLEAN, /hanging-punctuation:first last/);
  assert.match(CSS_CLEAN, /\.btn:not\(\.icon\):has\(>svg:first-child\)\{padding-inline-start:var\(--s-3\)\}/);
  assert.match(CSS_CLEAN, /\.btn:not\(\.icon\):has\(>svg:last-child\)\{padding-inline-end:var\(--s-3\)\}/);
  assert.match(CSS_CLEAN, /\.scroll-fade-x\{[^}]*mask-image:linear-gradient/);
  assert.match(CSS_CLEAN, /\.searchblock \.chiprow\{[^}]*mask-image:linear-gradient/);
  assert.match(CSS_CLEAN, /\.tbar\[data-scrolled\]\{box-shadow:var\(--e-1\)\}/);
  assert.match(CSS_CLEAN, /\.progress\[data-indeterminate\] \.fill\{[^}]*animation:dc-progress-indet/);
  assert.match(CSS_CLEAN.slice(CSS_CLEAN.lastIndexOf('@media (prefers-reduced-motion:reduce)')), /\.progress\[data-indeterminate\] \.fill\{animation:none/);

  // Tailwind v4 and v3 mappings
  for (const k of ['--ease-spring-snappy', '--ease-spring-gentle', '--stagger-step', '--stagger-max', '--spacing-pad-card', '--spacing-control-h', '--color-glass-well', '--color-glass-z1-border', '--color-glass-z2-border', '--radius-bento', '--shadow-glass-z1', '--shadow-glass-z2', '--shadow-glass-pill']) {
    assert.ok(TW4.includes(`${k}:`), `tailwind.css maps ${k}`);
  }
  assert.equal(TW3.theme.extend.transitionTimingFunction['spring-snappy'], 'var(--ease-spring-snappy)');
  assert.equal(TW3.theme.extend.transitionTimingFunction['spring-gentle'], 'var(--ease-spring-gentle)');
  assert.equal(TW3.theme.extend.transitionDuration['stagger-step'], 'var(--stagger-step)');
  assert.equal(TW3.theme.extend.spacing['pad-card'], 'var(--pad-card)');
  assert.equal(TW3.theme.extend.spacing['control-h'], 'var(--control-h)');
  assert.equal(TW3.theme.extend.colors['glass-well'], 'var(--glass-well)');
  assert.equal(TW3.theme.extend.colors['glass-z1-border'], 'var(--glass-z1-border)');
  assert.equal(TW3.theme.extend.colors['glass-z2-border'], 'var(--glass-z2-border)');
  assert.equal(TW3.theme.extend.borderRadius.bento, 'var(--r-bento)');
  assert.equal(TW3.theme.extend.boxShadow['glass-z1'], 'var(--glass-z1-shadow)');
  assert.equal(TW3.theme.extend.boxShadow['glass-z2'], 'var(--glass-z2-shadow)');
  assert.equal(TW3.theme.extend.boxShadow['glass-pill'], 'var(--glass-pill-shadow)');
});

test('VD-19 Full RTL & Logical CSS: zero physical directional properties, zero asymmetric 4-value shorthands, --dir variable wired', () => {
  const physRe = /(^|[;{\s])(margin|padding|border)-(left|right)\s*:|border-(top|bottom)-(left|right)-radius\s*:|(^|[;{\s])(left|right)\s*:|text-align\s*:\s*(left|right)|transform-origin\s*:\s*(left|right)/gi;
  const physHits = CSS_CLEAN.match(physRe) ?? [];
  assert.deepEqual(physHits, [], `physical directional properties found: ${physHits.join(', ')}`);

  const asym = [];
  for (const m of CSS_CLEAN.matchAll(/(?:^|[;{\s])(padding|margin)\s*:\s*([^;{}]+)/g)) {
    const parts = [];
    let d = 0;
    let cur = '';
    for (const ch of m[2].trim()) {
      if (ch === '(') d++;
      else if (ch === ')') d--;
      if (d === 0 && /\s/.test(ch)) {
        if (cur) { parts.push(cur); cur = ''; }
      } else {
        cur += ch;
      }
    }
    if (cur) parts.push(cur);
    if (parts.length === 4 && parts[1] !== parts[3]) asym.push(`${m[1]}:${m[2]}`);
  }
  assert.deepEqual(asym, [], `asymmetric 4-value shorthands found: ${asym.join('; ')}`);

  assert.match(TOKENS, /--dir:\s*1;/);
  assert.match(TOKENS, /:dir\(rtl\),\s*\[dir="rtl"\]\s*\{\s*--dir:\s*-1;/);
  assert.match(CSS_CLEAN, /\.icon-dir\{transform:scaleX\(var\(--dir\)\)\}/);
  assert.match(CSS_CLEAN, /\.sel input:checked\+\.switch::after\{transform:translateX\(calc\(18px \* var\(--dir\)\)\)/);
  assert.match(CSS_CLEAN, /\.sgroup\[data-open="false"\] \.sgroup-chev\{transform:rotate\(calc\(-90deg \* var\(--dir\)\)\)\}/);
  assert.match(CSS_CLEAN, /\.drawer\[hidden\]\{transform:translateX\(calc\(16px \* var\(--dir\) \* var\(--motion-dist\)\)\)\}/);
  assert.match(CSS_CLEAN, /\.wstack-page\[data-pos="next"\]\{[^}]*translateX\(calc\(18px \* var\(--dir\)\)\)/);
  assert.match(CSS_CLEAN, /\.lact-bar i\{[^}]*transform-origin:calc\(50% - 50% \* var\(--dir\)\) 50%/);
  assert.match(CSS_CLEAN, /\.progress \.fill\{[^}]*transform-origin:calc\(50% - 50% \* var\(--dir\)\) 50%/);
});

test('VD-20 + VD-21 Multilingual, Compact Density, High-Contrast AAA, Hover Guards, Safe Areas & Safe Container Queries', () => {
  // Multilingual non-Latin script guards & flexible widths
  assert.match(CSS_CLEAN, /:lang\(ar\),:lang\(fa\),:lang\(ur\),:lang\(he\)\{letter-spacing:0;line-height:1\.65\}/);
  assert.match(CSS_CLEAN, /:lang\(zh\),:lang\(ja\),:lang\(ko\)\{line-height:1\.6\}/);
  assert.match(CSS_CLEAN, /:lang\(ko\)\{word-break:keep-all\}/);
  assert.match(CSS_CLEAN, /\.drawer \.chg \.k\{[^}]*min-width:66px/);
  assert.match(CSS_CLEAN, /\.hbar \.hlabel\{[^}]*clamp\(/);

  // Compact density tokens declared and consumed
  for (const tok of ['--pad-card', '--pad-cell-y', '--pad-cell-x', '--row-h', '--control-h']) {
    assert.match(TOKENS, new RegExp(`${tok}:`), `${tok} in tokens.css`);
    assert.match(CSS_CLEAN, new RegExp(`var\\(${tok}\\)`), `${tok} consumed in components.css`);
  }
  assert.match(TOKENS, /\[data-density="compact"\]\s*\{[\s\S]*--pad-card:[\s\S]*--control-h:/);

  // High-contrast AAA >= 7:1 text and >= 3:1 hairline
  const hcStart = TOKENS.indexOf('@media (prefers-contrast: more)');
  assert.ok(hcStart > 0, '@media (prefers-contrast: more) present');
  const hc = TOKENS.slice(hcStart);
  const darkHc = hc.slice(hc.indexOf(':root'), hc.indexOf('[data-theme="light"]'));
  const lightHc = hc.slice(hc.indexOf('[data-theme="light"]'));
  const pick = (block, name) => block.match(new RegExp(`--${name}:\\s*(#[0-9A-Fa-f]{6})`))?.[1];
  for (const [label, block, bgs] of [
    ['dark', darkHc, ['#070809', '#111214', '#17181B', '#1E1F23']],
    ['light', lightHc, ['#F6F7F8', '#FFFFFF', '#F0F1F3']],
  ]) {
    for (const t of ['text-1', 'text-2', 'text-3']) {
      const hex = pick(block, t);
      assert.ok(hex, `${label} prefers-contrast:more --${t}`);
      for (const bg of bgs) {
        assert.ok(contrast(hex, bg) >= 7.0, `${label} --${t} (${hex}) on ${bg} clears 7:1 AAA`);
      }
    }
    const hl = pick(block, 'hairline');
    assert.ok(hl, `${label} prefers-contrast:more --hairline`);
    for (const bg of bgs) {
      assert.ok(contrast(hl, bg) >= 3.0, `${label} --hairline (${hl}) on ${bg} clears 3:1`);
    }
  }

  // Zero unguarded :hover rules outside @media (hover:hover) and (pointer:fine) or forced-colors
  const unguarded = [];
  let depth = 0;
  let inGuard = false;
  for (const [idx, line] of CSS.split('\n').entries()) {
    const c = line.replace(/\/\*.*?\*\//g, '');
    if (/@media\s*\(hover:hover\)\s*and\s*\(pointer:fine\)|@media\s*\(forced-colors:active\)/.test(c)) inGuard = true;
    const opens = (c.match(/\{/g) || []).length;
    const closes = (c.match(/\}/g) || []).length;
    if (/:hover\b/.test(c) && !inGuard) unguarded.push(`${idx + 1}: ${line.trim()}`);
    depth += opens - closes;
    if (depth <= 0) { depth = 0; inGuard = false; }
  }
  assert.deepEqual(unguarded, [], `unguarded :hover rules found:\n${unguarded.join('\n')}`);

  // Zero non-dvh vh units, safe-area insets present
  assert.deepEqual(CSS_CLEAN.match(/\d+vh\b/g) ?? [], [], 'no raw vh units remain (use dvh)');
  assert.match(CSS_CLEAN, /\.navshell\{[^}]*env\(safe-area-inset-bottom/);
  assert.match(CSS_CLEAN, /\.drawer\{[^}]*env\(safe-area-inset-top/);
  assert.match(CSS_CLEAN, /dialog\.sheet\{[^}]*env\(safe-area-inset-bottom/);
  assert.match(CSS_CLEAN, /\.cmdk\{[^}]*env\(safe-area-inset-bottom/);

  // Safe container queries (never on width:max-content .bulkbar)
  for (const sel of ['.cq-wrap', '.range-ctl', '.hbars', '.modal']) {
    assert.match(CSS_CLEAN, new RegExp(`\\${sel}\\{[^}]*container-type:inline-size`), `${sel} enables inline-size container queries`);
  }
  const bulkRule = CSS_CLEAN.match(/(?:^|\n)\.bulkbar\{([^}]*)\}/);
  assert.ok(bulkRule, '.bulkbar rule present');
  assert.doesNotMatch(bulkRule[1], /container-type/, '.bulkbar (width:max-content) never sets container-type');
});

test('Stage B primitive CSS (VD-15, VD-16, VD-17): banner, netbar, bulkscope, stepper, combobox, popover, field-summary, state-view, copy-btn', () => {
  for (const pat of [
    /\.banner,\.netbar\{/,
    /\.netbar\{[^}]*position:sticky[^}]*z-index:var\(--z-chrome\)/,
    /\.bulkscope\{/,
    /\.bulkscope-btn\{/,
    /\.stepper\{[^}]*container-type:inline-size/,
    /\.stepper-item\[aria-current="step"\] \.stepper-num\{/,
    /\.combo\{/,
    /\.combo-box:has\(\.combo-input:focus-visible\)\{[^}]*outline:2px solid var\(--focus\)/,
    /\.combo-tags\{/,
    /\.combo-list\{[^}]*z-index:var\(--z-popover\)/,
    /\.combo-list\[hidden\]\{[^}]*pointer-events:none/,
    /\.combo-opt\[aria-selected="true"\]\{/,
    /\.popover\{[^}]*background:var\(--surface-3\)[^}]*z-index:var\(--z-popover\)/,
    /\.popover\[hidden\]\{[^}]*pointer-events:none/,
    /\.field-summary\{[^}]*background:var\(--danger-bg\)/,
    /\.state-view\{/,
    /\.state-view\[data-kind="empty"\]\{/,
    /\.state-view\[data-kind="error"\]/,
    /\.state-view\[data-kind="denied"\]/,
    /\.state-view\[data-kind="offline"\]/,
    /\.copy-btn\{/,
    /\.copy-btn\[data-copied="true"\]\{/,
    /\.banner\[hidden\],\.netbar\[hidden\],\.bulkscope\[hidden\],\.stepper\[hidden\],\.field-summary\[hidden\],\.state-view\[hidden\]\{display:none\}/,
    /dialog\.drawer\{inset-inline-start:auto;height:auto;margin:0;padding:0;max-width:none;max-height:none;color:var\(--text-1\)/,
    /dialog\.drawer:not\(\[open\]\)\{display:none\}/,
    /dialog\.drawer\[open\]\{opacity:1;pointer-events:auto;transform:none;/,
    /dialog\.drawer::backdrop\{background:var\(--scrim\);/,
  ]) {
    assert.match(CSS_CLEAN, pat, String(pat));
  }
  const rmTail = CSS_CLEAN.slice(CSS_CLEAN.lastIndexOf('@media (prefers-reduced-motion:reduce)'));
  assert.match(rmTail, /dialog\.drawer,dialog\.drawer\[open\]\{animation:none;transform:none;transition:opacity var\(--dur-fade\) linear,overlay var\(--dur-fade\) allow-discrete,display var\(--dur-fade\) allow-discrete\}/);
  assert.match(rmTail, /dialog\.drawer::backdrop,dialog\.drawer\[open\]::backdrop\{transition:opacity var\(--dur-fade\) linear,overlay var\(--dur-fade\) allow-discrete,display var\(--dur-fade\) allow-discrete\}/);
  const rtTail = CSS_CLEAN.slice(CSS_CLEAN.lastIndexOf('@media (prefers-reduced-transparency:reduce)'));
  assert.match(rtTail, /dialog\.drawer::backdrop\{background:var\(--scrim\)\}/);
});

test('Round 2 (2.0.0) polish: split-end action grammar, definite modal/sheet widths, .btn centering, gliding indicators, .skel lift, Taste Call 2 .snav, .reftag and sim hooks', () => {
  // A2.1: --motion-scale token + raw ms durations preserved for Swift 6 emitter
  assert.match(TOKENS, /--motion-scale:\s*1;/);
  assert.match(TOKENS.slice(TOKENS.indexOf('@media (prefers-reduced-motion: reduce)')), /--motion-scale:\s*0;/);
  for (const d of ['--dur-1: 120ms', '--dur-2: 200ms', '--dur-3: 320ms', '--dur-4: 480ms', '--dur-exit: 150ms', '--dur-fade: 120ms', '--stagger-step: 40ms', '--stagger-max: 240ms']) {
    assert.ok(TOKENS.includes(`${d};`), `tokens.css keeps raw literal ${d}`);
  }

  // A3.2: .btn centering and link underline reset
  const btnRule = CSS_CLEAN.match(/(?:^|\n)\.btn\{([^}]*)\}/);
  assert.ok(btnRule, '.btn rule present');
  assert.match(btnRule[1], /justify-content:center/);
  assert.match(btnRule[1], /text-decoration:none/);

  // A3.1 + A1.2: definite modal/sheet widths, container queries, headers and 44px close buttons
  assert.match(CSS_CLEAN, /\.modal\{container-type:inline-size;width:420px;max-width:100%;/);
  assert.doesNotMatch(CSS_CLEAN, /\.modal\{[^}]*width:min\(100%,420px\)/);
  assert.match(CSS_CLEAN, /dialog\.modal\{width:min\(calc\(100vw - var\(--s-5\)\),420px\)\}/);
  assert.match(CSS_CLEAN, /\.sheet\{container-type:inline-size;width:400px;max-width:100%;/);
  assert.match(CSS_CLEAN, /dialog\.sheet\{width:min\(calc\(100vw - var\(--s-5\)\),400px\)\}/);
  assert.match(CSS_CLEAN, /\.sheet \.hd\{/);
  assert.match(CSS_CLEAN, /\.sheet \.hd \.btn\.icon\{[^}]*width:44px;[^}]*height:44px/);
  assert.match(CSS_CLEAN, /\.drawer\{container-type:inline-size;/);
  assert.match(CSS_CLEAN, /\.drawer-hd \.btn\.icon\{[^}]*width:44px;[^}]*height:44px/);
  assert.match(CSS_CLEAN, /\.drawer-ft\{[^}]*border-top:1px solid var\(--hairline\)/);

  // A1.1: Universal Split-End Action Footer Grammar (desktop split, explicit slots, opt-out, narrow stack, no 50/50 sheet stretch)
  assert.doesNotMatch(CSS_CLEAN, /\.sheet \.ft \.btn\{flex:1/);
  assert.match(CSS_CLEAN, /\.form-ft\{[^}]*display:flex;align-items:center;justify-content:flex-end;gap:var\(--s-2\)/);
  assert.match(CSS_CLEAN, /:is\(\.card \.ft,\.modal \.ft,\.sheet \.ft,\.drawer-ft,\.popover-ft,\.form-ft\):not\(\.ft-cluster\)>:first-child:not\(:last-child\)\{margin-inline-end:auto\}/);
  assert.match(CSS_CLEAN, /\.ft-start,\.ft-end\{display:inline-flex;align-items:center;gap:var\(--s-2\);flex-wrap:wrap\}/);
  assert.match(CSS_CLEAN, /\.ft-start\{margin-inline-end:auto\}/);
  assert.match(CSS_CLEAN, /\.ft-cluster\{justify-content:flex-end;flex-wrap:wrap\}/);
  for (const mq of ['@container (max-width:360px)', '@media (max-width:559.98px)']) {
    const start = CSS_CLEAN.lastIndexOf(mq);
    assert.ok(start > 0, `${mq} split-end stack block present`);
    const chunk = CSS_CLEAN.slice(start, start + 750);
    assert.match(chunk, /flex-direction:column-reverse;align-items:stretch/);
    assert.match(chunk, /margin-inline-end:0/);
    assert.match(chunk, /width:100%;justify-content:center;min-height:44px/);
  }
  assert.match(CSS_CLEAN.slice(CSS_CLEAN.lastIndexOf('@media (pointer:coarse)')), /\.drawer-ft,\.form-ft/);

  // A2.1: .skel dark visibility lift + gliding .seg-indicator and .tabbar-indicator
  assert.match(CSS_CLEAN, /\.skel\{[^}]*background:color-mix\(in srgb,var\(--text-1\) 8%,transparent\)/);
  assert.match(CSS_CLEAN, /\.skel::after\{[^}]*color-mix\(in srgb,var\(--text-1\) 12%,transparent\)/);
  assert.match(CSS_CLEAN, /\.seg\{position:relative;isolation:isolate;/);
  assert.match(CSS_CLEAN, /\.seg button\[aria-pressed="true"\]\{background:var\(--surface\);color:var\(--text-1\);font-weight:600;box-shadow:var\(--e-1\)\}/);
  assert.match(CSS_CLEAN, /\.seg-indicator\{position:absolute;inset-block:3px;inset-inline-start:0;[^}]*transform-origin:calc\(50% - 50% \* var\(--dir\)\) 50%/);
  assert.match(CSS_CLEAN, /\.seg\[data-ready="true"\] \.seg-indicator\{opacity:1\}/);
  assert.match(CSS_CLEAN, /\.seg\[data-ready="true"\] button\[aria-selected="true"\],\.seg\[data-ready="true"\] button\[aria-checked="true"\],\.seg\[data-ready="true"\] button\[aria-pressed="true"\]\{background:transparent;box-shadow:none\}/);
  assert.match(CSS_CLEAN, /\.tabbar\{position:relative;/);
  assert.match(CSS_CLEAN, /\.tabbar\[data-ready="true"\] \[aria-selected="true"\]\{box-shadow:none\}/);
  assert.match(CSS_CLEAN, /\.tabbar-indicator\{position:absolute;bottom:0;inset-inline-start:0;width:1px;height:2px;background:var\(--accent\)/);
  assert.match(CSS_CLEAN, /\.tabbar\[data-ready="true"\] \.tabbar-indicator\{opacity:1\}/);
  const rmTail = CSS_CLEAN.slice(CSS_CLEAN.lastIndexOf('@media (prefers-reduced-motion:reduce)'));
  assert.match(rmTail, /\.seg-indicator/);
  assert.match(rmTail, /\.tabbar-indicator/);
  const fcTail = CSS_CLEAN.slice(CSS_CLEAN.lastIndexOf('@media (forced-colors:active)'));
  assert.match(fcTail, /\.seg button\[aria-pressed="true"\]/);
  assert.match(fcTail, /\.seg\[data-ready="true"\] button\[aria-pressed="true"\]/);
  assert.match(fcTail, /\.seg-indicator\{display:none\}/);
  assert.match(fcTail, /\.tabbar-indicator\{background:Highlight;forced-color-adjust:none\}/);
  assert.match(fcTail, /\.snav a\.active::before,\.snav a\[aria-current="page"\]::before\{background:HighlightText;forced-color-adjust:none\}/);

  // A3.4: .ibtn[aria-pressed], Taste Call 2 .snav active rail + collapsed bloom, .reftag lift
  assert.match(CSS_CLEAN, /\.ibtn\[aria-pressed="true"\]\{background:var\(--surface-2\);color:var\(--text-1\);box-shadow:inset 0 0 0 1px var\(--hairline-strong\)\}/);
  assert.match(CSS_CLEAN, /\.snav a\.active,\.snav a\[aria-current="page"\]\{color:var\(--text-1\);background:var\(--selected-bg\);font-weight:600\}/);
  assert.match(CSS_CLEAN, /\.snav a\.active::before,\.snav a\[aria-current="page"\]::before\{content:"";position:absolute;inset-inline-start:0;inset-block:6px;width:2px;border-radius:var\(--r-pill\);background:var\(--accent\)\}/);
  assert.match(CSS_CLEAN, /\.cside\[data-collapsed\] \.snav a\.active,\.cside\[data-collapsed\] \.snav a\[aria-current="page"\]\{background:var\(--accent-bloom\);box-shadow:var\(--accent-active-glow\)\}/);
  assert.match(CSS_CLEAN, /\.cside\[data-collapsed\] \.snav a\.active::before,\.cside\[data-collapsed\] \.snav a\[aria-current="page"\]::before\{display:none\}/);
  assert.match(CSS_CLEAN, /\.reftag\{[^}]*transform:translateY\(calc\(-100% - 4px\)\);pointer-events:none;[^}]*background:color-mix\(in srgb,var\(--surface\) 92%,transparent\)/);

  // Pillar 4 #2: assistive simulation hooks in components.css (never in tokens.css)
  assert.doesNotMatch(TOKENS, /data-sim-transparency|data-sim-contrast/);
  assert.match(CSS_CLEAN, /\[data-sim-transparency="reduce"\],\[data-sim-transparency="reduce"\] \[data-theme="light"\]\{[^}]*--glass-blur:0px[^}]*--glass-rim:none[^}]*--scrim:var\(--bg\)\}/);
  assert.match(CSS_CLEAN, /\[data-sim-transparency="reduce"\] :is\([^)]*\.popover\.glass[^)]*\)[^{]*\{-webkit-backdrop-filter:none;backdrop-filter:none\}/);
  const simDark = CSS_CLEAN.match(/(?:^|\n)\[data-sim-contrast="more"\]\{([^}]*)\}/)?.[1];
  const simLight = CSS_CLEAN.match(/\[data-theme="light"\]\[data-sim-contrast="more"\][^{]*\{([^}]*)\}/)?.[1];
  assert.ok(simDark && simLight, 'dark and light [data-sim-contrast="more"] hooks present');
  const pick = (block, name) => block.match(new RegExp(`--${name}:(#[0-9A-Fa-f]{6})`))?.[1];
  for (const [label, block, bgs] of [
    ['sim-dark', simDark, ['#070809', '#111214', '#17181B', '#1E1F23']],
    ['sim-light', simLight, ['#F6F7F8', '#FFFFFF', '#F0F1F3']],
  ]) {
    for (const t of ['text-1', 'text-2', 'text-3']) {
      const hex = pick(block, t);
      assert.ok(hex, `${label} --${t}`);
      for (const bg of bgs) assert.ok(contrast(hex, bg) >= 7.0, `${label} --${t} (${hex}) on ${bg} clears 7:1 AAA`);
    }
    const hl = pick(block, 'hairline');
    assert.ok(hl, `${label} --hairline`);
    for (const bg of bgs) assert.ok(contrast(hl, bg) >= 3.0, `${label} --hairline (${hl}) on ${bg} clears 3:1`);
  }
});
