import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { flattenTableRows, formatColumnWidth, resolveColumnAlign } from '../react/table-state.ts';
import { scanA11yCraftText } from '../bin/a11y-craft-gate.mjs';
import { contractParts, materialClasses } from '../bin/contract-classes.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const css = fs.readFileSync(path.join(root, 'components.css'), 'utf8');
const tokens = path.join(root, 'tokens.css');

describe('table-state pure helpers', () => {
  test('resolveColumnAlign honors explicit align, numeric fallback, and table default', () => {
    assert.equal(resolveColumnAlign({}), 'left');
    assert.equal(resolveColumnAlign({}, 'center'), 'center');
    assert.equal(resolveColumnAlign({ numeric: true }), 'right');
    assert.equal(resolveColumnAlign({ numeric: true, align: 'center' }), 'center');
    assert.equal(resolveColumnAlign({ align: 'left', numeric: true }), 'left');
    assert.equal(resolveColumnAlign({ align: 'right' }), 'right');
  });

  test('formatColumnWidth handles numbers, strings, and invalid inputs', () => {
    assert.equal(formatColumnWidth(120), '120px');
    assert.equal(formatColumnWidth('24%'), '24%');
    assert.equal(formatColumnWidth(' 18rem '), '18rem');
    assert.equal(formatColumnWidth(0), undefined);
    assert.equal(formatColumnWidth(-10), undefined);
    assert.equal(formatColumnWidth('   '), undefined);
    assert.equal(formatColumnWidth(undefined), undefined);
  });

  test('flattenTableRows prefers groups over flat rows and handles empty groups', () => {
    assert.deepEqual(flattenTableRows([1, 2]), [1, 2]);
    assert.deepEqual(flattenTableRows([1, 2], [{ rows: [3] }, { rows: [4, 5] }]), [3, 4, 5]);
    assert.deepEqual(flattenTableRows([1, 2], []), []);
    assert.deepEqual(flattenTableRows(), []);
  });
});

describe('table CSS contract', () => {
  test('defines collective .table-frame with overflow:clip, logical alignment, fixed layout, groups, and actions', () => {
    assert.match(css, /\.table-frame\{[^}]*overflow:clip/);
    assert.match(css, /\.table-frame-hd\{/);
    assert.match(css, /\.table-frame-ft\{/);
    assert.match(css, /\.table\[data-layout="fixed"\]\{table-layout:fixed\}/);
    assert.match(css, /\.table th\[data-align="left"\],\.table td\[data-align="left"\],\.table th\[data-align="start"\],\.table td\[data-align="start"\]\{text-align:start\}/);
    assert.match(css, /\.table th\[data-align="center"\],\.table td\[data-align="center"\]\{text-align:center\}/);
    assert.match(css, /\.table th\[data-align="right"\],\.table td\[data-align="right"\],\.table th\[data-align="end"\],\.table td\[data-align="end"\]\{text-align:end\}/);
    assert.match(css, /\.table-actions\{/);
    assert.match(css, /\.btn-group\{[^}]*gap:0/);
    assert.doesNotMatch(css, /\.btn-group\{[^}]*overflow:hidden/);
    assert.match(css, /\.btn-group>\.menu\{display:inline-flex/);
    assert.match(css, /border-start-start-radius:calc\(var\(--r-sm\) - 1px\)/);
    assert.match(css, /border-start-end-radius:calc\(var\(--r-sm\) - 1px\)/);
    assert.match(css, /\.menu-list\[data-floating="true"\]\{position:fixed;inset:unset;margin:0/);
    assert.match(css, /\.table tbody\.table-group\+tbody\.table-group tr\.table-group-row th\{/);
    assert.match(css, /\.table-group-bar\{/);
    assert.equal(materialClasses().has('table'), false, '.table must not become a material class');
    assert.equal(contractParts().table.size, 0, 'table must have zero element-descendant parent parts');
  });
});

describe('a11y-craft-gate table rules', () => {
  test('flags table-align-mismatch, table-blanket-center, table-stacked-ungrouped, and table-unwrapped', () => {
    const mismatch = `
      <div class="table-wrap">
        <table class="table">
          <thead><tr><th>Item</th><th>Qty</th></tr></thead>
          <tbody><tr><td>A</td><td class="num">10</td></tr></tbody>
        </table>
      </div>`;
    assert.ok(scanA11yCraftText(mismatch, 'a.html').some((f) => f.rule === 'table-align-mismatch'));

    const centered = `
      <div class="table-wrap">
        <table class="table text-center">
          <thead><tr><th>A</th><th>B</th><th>C</th></tr></thead>
          <tbody><tr><td>1</td><td>2</td><td>3</td></tr></tbody>
        </table>
      </div>`;
    assert.ok(scanA11yCraftText(centered, 'b.html').some((f) => f.rule === 'table-blanket-center'));

    const stacked = `
      <div class="table-wrap"><table class="table"><thead><tr><th>Company</th><th>Status</th><th>Count</th></tr></thead><tbody><tr><td>A</td><td>Ok</td><td>1</td></tr></tbody></table></div>
      <div class="table-wrap"><table class="table"><thead><tr><th>Company</th><th>Status</th><th>Count</th></tr></thead><tbody><tr><td>B</td><td>Ok</td><td>2</td></tr></tbody></table></div>`;
    assert.ok(scanA11yCraftText(stacked, 'c.html').some((f) => f.rule === 'table-stacked-ungrouped'));

    const unwrapped = `<table class="table"><thead><tr><th>A</th><th>B</th></tr></thead><tbody><tr><td>1</td><td>2</td></tr></tbody></table>`;
    assert.ok(scanA11yCraftText(unwrapped, 'd.html').some((f) => f.rule === 'table-unwrapped'));
  });

  test('passes collectively framed, aligned, grouped table and fixed stacked tables cleanly', () => {
    const clean = `
      <div class="table-frame">
        <div class="table-wrap">
          <table class="table" data-layout="fixed">
            <thead><tr><th data-align="left">Company</th><th data-align="center">Status</th><th data-align="right">Members</th></tr></thead>
            <tbody class="table-group">
              <tr class="table-group-row"><th scope="colgroup" colspan="3">Group A</th></tr>
              <tr><td data-align="left">Northline</td><td data-align="center">Active</td><td class="num" data-align="right">4</td></tr>
            </tbody>
          </table>
        </div>
      </div>`;
    const tableFindings = scanA11yCraftText(clean, 'ok.html').filter((f) => f.rule.startsWith('table-'));
    assert.deepEqual(tableFindings, []);
  });

  test('table-row-word-buttons flags repeated word buttons inside .table-actions and allows icon buttons plus overflow menu items', () => {
    const wordBtn = `
      <div class="table-frame"><div class="table-wrap"><table class="table">
        <thead><tr><th data-align="left">Name</th><th data-align="right">Actions</th></tr></thead>
        <tbody><tr><td data-align="left">A</td><td data-align="right">
          <div class="table-actions btn-group"><button type="button" class="btn btn-secondary sm">Open</button></div>
        </td></tr></tbody>
      </table></div></div>`;
    assert.ok(scanA11yCraftText(wordBtn, 'word.html').some((f) => f.rule === 'table-row-word-buttons'));

    const iconWithMenu = `
      <div class="table-frame"><div class="table-wrap"><table class="table">
        <thead><tr><th data-align="left">Name</th><th data-align="right">Actions</th></tr></thead>
        <tbody><tr><td data-align="left">A</td><td data-align="right">
          <div class="table-actions btn-group" role="group" aria-label="Actions">
            <button type="button" class="btn btn-ghost sm icon" aria-label="Open" title="Open"><svg viewBox="0 0 24 24" width="15" height="15"></svg></button>
            <div class="menu end">
              <button type="button" class="btn btn-ghost sm icon" aria-label="More" title="More"><svg viewBox="0 0 24 24" width="15" height="15"></svg></button>
              <div class="menu-list" role="menu" data-floating="true" hidden>
                <button type="button" class="menu-item" role="menuitem">Duplicate</button>
                <button type="button" class="menu-item danger" role="menuitem">Archive</button>
              </div>
            </div>
          </div>
        </td></tr></tbody>
      </table></div></div>`;
    assert.deepEqual(scanA11yCraftText(iconWithMenu, 'icon.html').filter((f) => f.rule === 'table-row-word-buttons'), []);
  });
});
