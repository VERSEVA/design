import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CSS = fs.readFileSync(path.join(root, 'components.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

const blockAt = (src, needle, fromEnd = false) => {
  const i = fromEnd ? src.lastIndexOf(needle) : src.indexOf(needle);
  assert.ok(i >= 0, `missing block: ${needle}`);
  let d = 0;
  let j = src.indexOf('{', i);
  const start = j + 1;
  for (; j < src.length; j++) {
    if (src[j] === '{') d++;
    else if (src[j] === '}' && --d === 0) break;
  }
  return src.slice(start, j);
};

test('mobile web hardening defaults are present in components.css', () => {
  assert.match(CSS, /-webkit-tap-highlight-color:transparent/);
  assert.match(CSS, /touch-action:manipulation/);
  assert.match(CSS, /overscroll-behavior:contain/);
  assert.match(CSS, /\.snap-x\{[^}]*scroll-snap-type:x mandatory/);
  const coarse = blockAt(CSS, '@media (pointer:coarse)', true);
  assert.match(coarse, /font-size:1rem/);
});

test('micro-craft CSS utilities and origin-aware popovers are present', () => {
  for (const needle of [
    '.snav a::after',
    '.trunc-mid',
    '.trunc-mid-head',
    '.trunc-mid-tail',
    '.fade-eased-bottom',
    '.fade-eased-top',
    '.opt-play',
    'var(--popover-origin',
  ]) {
    assert.ok(CSS.includes(needle), `missing CSS craft token/class: ${needle}`);
  }
});

test('all .ai-* and .cc-* Spatial Glass contract selectors are present', () => {
  for (const cls of [
    '.ai-prompts',
    '.ai-prompt-chip',
    '.ai-steps',
    '.ai-steps-list',
    '.ai-reason',
    '.ai-approve',
    '.ai-cite',
    '.ai-cite-btn',
    '.ai-cite-pop',
    '.ai-matrix',
    '.ai-step:not(:last-child)::before',
    '.cc-otp',
    '.cc-otp-sep',
    '.cc-otp-slot',
    '.cc-pw',
    '.cc-pw-input',
    '.cc-pw-toggle',
    '.cc-tmorph',
    '.cc-iswap',
    '.cc-smorph',
    '.cc-smorph-btn',
    '.cc-smorph-input',
    '.cc-mslider',
    '.cc-mslider-thumb',
    '.cc-like',
    '.cc-ttip',
    '.cc-ttip-box',
  ]) {
    assert.ok(CSS.includes(cls), `missing contract class: ${cls}`);
  }
});

test('assistive media guards cover .ai-* and .cc-* across reduced motion, transparency, and forced colors', () => {
  const rm = blockAt(CSS, '@media (prefers-reduced-motion:reduce)', true);
  assert.match(rm, /\.ai-matrix-dot/);
  assert.match(rm, /\.cc-iswap-slot/);
  assert.match(rm, /\.cc-ttip-box/);

  const rt = blockAt(CSS, '@media (prefers-reduced-transparency:reduce)', true);
  assert.match(rt, /\.ai-cite-pop/);
  assert.match(rt, /\.cc-smorph-panel/);

  const fc = blockAt(CSS, '@media (forced-colors:active)', true);
  assert.match(fc, /\.ai-approve/);
  assert.match(fc, /\.ai-cite-pop/);
  assert.match(fc, /\.cc-otp-slot/);
  assert.match(fc, /\.cc-mslider-thumb/);

  assert.match(CSS, /\[data-reduced-motion="true"\][^\n]*\.ai-matrix-dot/);
  assert.match(CSS, /\[data-motion-sim="reduced"\][^\n]*\.ai-matrix-dot/);
  assert.match(CSS, /\[data-reduced-transparency="true"\][^\n]*\.ai-cite-pop/);
});
