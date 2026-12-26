import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');
const exists = (rel) => fs.existsSync(path.join(root, rel));

describe('VERSEVA bespoke icon system (240 Dual-Plane Volumetric Optical icons)', () => {
  test('icons/manifest.json catalogs >= 240 unique icons with valid standalone SVG files', () => {
    assert.ok(exists('icons/manifest.json'), 'icons/manifest.json must exist');
    const manifest = JSON.parse(read('icons/manifest.json'));
    assert.ok(manifest.count >= 240, `expected >= 240 icons, got ${manifest.count}`);
    assert.equal(manifest.icons.length, manifest.count);
    const names = manifest.icons.map((i) => i.name);
    assert.equal(new Set(names).size, names.length, 'icon names must be unique');

    for (const hero of ['chevron-down', 'check', 'close', 'search', 'plus', 'trash', 'settings', 'sparkles', 'layers', 'shield', 'bell', 'calendar', 'filter', 'copy', 'arrow-up-right', 'sliders']) {
      assert.ok(names.includes(hero), `hero icon ${hero} must be present`);
    }

    for (const icon of manifest.icons) {
      const svgRel = `icons/${icon.name}.svg`;
      assert.ok(exists(svgRel), `missing ${svgRel}`);
      const svg = read(svgRel);
      assert.match(svg, /viewBox="0 0 24 24"/, `${svgRel} viewBox`);
      assert.doesNotMatch(svg, /#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(|\boklch\(/i, `${svgRel} must not hardcode colors`);
      assert.doesNotMatch(svg, /\bid=/i, `${svgRel} must not embed id=`);
      assert.doesNotMatch(svg, /<script|<defs|<text/i, `${svgRel} must stay flat and safe`);
      assert.match(svg, /currentColor/, `${svgRel} must inherit currentColor`);
    }
  });

  test('react/icon-data.ts and react/icons.tsx stay pure (no use client) and export all 240 icons', () => {
    assert.ok(exists('react/icon-data.ts'), 'react/icon-data.ts must exist');
    assert.ok(exists('react/icons.tsx'), 'react/icons.tsx must exist');
    const dataSrc = read('react/icon-data.ts');
    const reactSrc = read('react/icons.tsx');
    assert.doesNotMatch(dataSrc, /^'use client'/, 'icon-data.ts must be pure');
    assert.doesNotMatch(reactSrc, /^'use client'/, 'icons.tsx must be pure');
    assert.match(dataSrc, /export const ICON_NAMES\b/);
    assert.match(dataSrc, /export const ICON_DEFINITIONS\b/);
    assert.match(dataSrc, /export const ICON_CATEGORIES\b/);
    assert.match(dataSrc, /export function exportIconSvg\b/);
    assert.match(reactSrc, /export function VersevaIcon\b/);
    assert.match(reactSrc, /export const ChevronDownIcon\b/);
    assert.match(reactSrc, /export const LayersIcon\b/);
    assert.match(reactSrc, /export const ShieldIcon\b/);
    assert.doesNotMatch(reactSrc, /dangerouslySetInnerHTML/, 'icons.tsx must render React SVG nodes, never raw innerHTML');
  });

  test('tokens.css and components.css define volumetric icon plane tokens, micro-scale reduction, and forced-colors fallback', () => {
    const tokens = read('tokens.css');
    const css = read('components.css');
    assert.match(tokens, /--icon-plane-opacity:\s*0\.2/);
    assert.match(tokens, /--icon-plane-opacity-hi:/);
    assert.match(tokens, /--icon-plane-opacity-lo:/);
    assert.match(css, /\.vi-stroke\{/);
    assert.match(css, /\.vi-plane\{/);
    assert.match(css, /\.vi-plane-hi\{/);
    assert.match(css, /\.vi-plane-lo\{/);
    assert.match(css, /\.vi-mark\{/);
    assert.match(css, /\.vsv-icon\[data-compact="true"\] \.vi-plane-compact\{fill-opacity:0\}/);
    const fc = css.slice(css.indexOf('@media (forced-colors:active)'));
    assert.match(fc, /\.vi-plane/);
    assert.match(fc, /fill:none/);
    assert.match(fc, /\.vi-mark\{fill:CanvasText;fill-opacity:1\}/);
  });
});
