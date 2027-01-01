// Contract CSS, registry, and documentation parity tests for the 10 high-craft
// interaction primitives (docs/component-contract.md, components.css, registry.json).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { headings } from '../bin/brief.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const css = fs.readFileSync(path.join(root, 'components.css'), 'utf8');
const registry = JSON.parse(fs.readFileSync(path.join(root, 'registry.json'), 'utf8'));
const contract = fs.readFileSync(path.join(root, 'docs', 'component-contract.md'), 'utf8');

const FAMILIES = [
  '.hc-goo',
  '.hc-vglow',
  '.hc-accord',
  '.hc-beam',
  '.hc-morph',
  '.hc-metal',
  '.hc-vring',
  '.hc-split',
  '.hc-orbs',
  '.hc-distort',
];

function blockFor(source, query) {
  const idx = source.lastIndexOf(query);
  assert.ok(idx >= 0, `missing block: ${query}`);
  const open = source.indexOf('{', idx);
  let depth = 1;
  let i = open + 1;
  while (depth > 0 && i < source.length) {
    if (source[i] === '{') depth++;
    else if (source[i] === '}') depth--;
    i++;
  }
  return source.slice(open + 1, i - 1);
}

test('components.css defines all 10 high-craft primitive class families', () => {
  for (const cls of FAMILIES) {
    assert.ok(css.includes(`${cls}{`) || css.includes(`${cls},`) || css.includes(`${cls} {`), `missing CSS rule for ${cls}`);
  }
  assert.match(css, /@keyframes\s+dc-hc-beam\b/, 'missing @keyframes dc-hc-beam');
});

test('components.css ships full-width VoiceGlow meniscus, ImageAccordion :has() hover takeover, and dual-layer BorderBeam', () => {
  assert.match(css, /\.hc-vglow-edge\{[^}]*inset-inline:0/, 'VoiceGlow .hc-vglow-edge must span inset-inline:0 edge-to-edge');
  assert.doesNotMatch(css, /\.hc-vglow-edge\{[^}]*inset-inline:var\(--s-3\)/, 'VoiceGlow must not clip at 12px side insets');
  assert.ok(css.includes('.hc-vglow-edge::after{'), 'VoiceGlow must render transparent-edged bottom meniscus');
  assert.ok(css.includes('.hc-vglow-sweep{'), 'VoiceGlow must render subtle caustic sweep');

  assert.ok(css.includes('.hc-accord:has(.hc-accord-slice:hover) .hc-accord-slice[data-active="true"]:not(:hover)'), 'ImageAccordion must yield active slice on hover via :has()');
  assert.ok(css.includes('.hc-accord-slice::before{'), 'ImageAccordion slice must carry top specular hairline');
  assert.ok(css.includes('.hc-accord-motif{'), 'ImageAccordion must style top-inline-end motif slot');

  assert.ok(css.includes('.hc-beam-aura{'), 'BorderBeam must ship dual-layer blurred aura alongside specular core');
});

test('components.css guards high-craft primitives for reduced motion, reduced transparency, focus, and forced colors', () => {
  const rm = blockFor(css, '@media (prefers-reduced-motion:reduce)');
  assert.ok(rm.includes('.hc-beam-rotor'), 'reduced-motion must disable .hc-beam-rotor animation');
  assert.ok(rm.includes('.hc-beam-aura'), 'reduced-motion must disable .hc-beam-aura animation');
  assert.ok(rm.includes('.hc-vglow-sweep'), 'reduced-motion must disable .hc-vglow-sweep animation');
  assert.ok(rm.includes('.hc-accord-slice'), 'reduced-motion must neutralize .hc-accord-slice transition');
  assert.ok(rm.includes('.hc-vglow-edge'), 'reduced-motion must neutralize .hc-vglow-edge pulse');
  assert.ok(css.includes('[data-motion-sim="reduced"]'), 'must honor /motion [data-motion-sim="reduced"] cascade');

  const rt = blockFor(css, '@media (prefers-reduced-transparency:reduce)');
  assert.ok(rt.includes('.hc-morph-panel'), 'reduced-transparency must solidify .hc-morph-panel');

  const fc = blockFor(css, '@media (forced-colors:active)');
  assert.ok(fc.includes('.hc-morph-panel'), 'forced-colors must outline .hc-morph-panel');
  assert.ok(fc.includes('.hc-metal'), 'forced-colors must outline .hc-metal');

  for (const focusCls of ['.hc-goo-item:focus-visible', '.hc-accord-slice:focus-visible', '.hc-morph-pill:focus-visible', '.hc-metal:focus-visible', '.hc-split-handle:focus-visible']) {
    assert.ok(css.includes(focusCls), `missing :focus-visible rule for ${focusCls}`);
  }
});

test('registry.json registers high-craft-state and high-craft with a resolving contract anchor', () => {
  const stateEntry = registry.components.find((c) => c.name === 'high-craft-state');
  const compEntry = registry.components.find((c) => c.name === 'high-craft');
  assert.ok(stateEntry, 'missing registry entry: high-craft-state');
  assert.equal(stateEntry.kind, 'util');
  assert.equal(stateEntry.file, 'react/high-craft-state.ts');

  assert.ok(compEntry, 'missing registry entry: high-craft');
  assert.equal(compEntry.kind, 'component');
  assert.equal(compEntry.file, 'react/high-craft.tsx');
  assert.ok(compEntry.deps.includes('high-craft-state'));
  assert.ok(compEntry.deps.includes('haptics'));
  assert.ok(compEntry.deps.includes('labels'));

  const anchors = headings(contract).map((h) => h.anchor);
  assert.equal(anchors.filter((a) => a === compEntry.contract).length, 1, `anchor #${compEntry.contract} must resolve uniquely in docs/component-contract.md`);
});
