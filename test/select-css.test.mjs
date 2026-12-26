import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const css = fs.readFileSync(path.join(root, 'components.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

describe('Unified VERSEVA Dropdown System CSS contract', () => {
  test('defines .select, .select-trigger, .select-list with Spatial Glass Z2', () => {
    assert.match(css, /\.select\{/);
    assert.match(css, /\.select-trigger\{[^}]*--sec-border/);
    assert.match(css, /\.select-list\{[^}]*--glass-z2-fill/);
    assert.match(css, /\.select-list\{[^}]*--glass-z2-blur/);
    assert.match(css, /\.select-list\{[^}]*z-index:var\(--z-popover\)/);
  });

  test('group headers are strictly transparent and non-sticky (no opaque splitter background)', () => {
    const m = css.match(/\.select-group-label\{([^}]*)\}/);
    assert.ok(m, '.select-group-label rule must exist');
    const body = m[1];
    assert.match(body, /background:\s*transparent/, 'group header must be transparent');
    assert.doesNotMatch(body, /position:\s*sticky/, 'group header must not create an opaque sticky slab');
    assert.doesNotMatch(body, /--glass-z2-solid|--surface/, 'group header must not paint a solid background');
    assert.match(css, /\.select-group-label:not\(:first-child\)\{[^}]*border-top:1px solid var\(--hairline-soft\)/);
  });

  test('option states obey neutral Law 3 selection + quiet 2px inline-start keyboard focus rail', () => {
    assert.match(css, /\.select-opt\[aria-selected="true"\]\{[^}]*font-weight:600/);
    assert.match(css, /\.select-opt\[data-kb-active="true"\]::before\{[^}]*width:2px[^}]*background:var\(--focus\)/);
  });

  test('unifies .menu-list and .combo-list onto Spatial Glass Z2 and keeps progressive base-select styling', () => {
    assert.match(css, /\.menu-list\{[^}]*--glass-z2-fill/);
    assert.match(css, /\.combo-list\{[^}]*--glass-z2-fill/);
    assert.match(css, /@supports \(appearance:\s*base-select\)/);
    assert.match(css, /select::picker\(select\)/);
  });

  test('supports mobile bottom sheet, solid reduced-transparency fallback, and >=44px coarse targets', () => {
    assert.match(css, /\.select-list\[data-sheet="true"\]\{/);
    assert.match(css, /\[data-reduced-transparency="true"\][^{]*\.select-list/);
    assert.match(css, /@media \(prefers-reduced-transparency:reduce\)[\s\S]*\.select-list/);
    assert.match(css, /@media \(pointer:coarse\)[\s\S]*\.select-trigger/);
    assert.match(css, /@media \(forced-colors:active\)[\s\S]*\.select-list/);
  });
});
