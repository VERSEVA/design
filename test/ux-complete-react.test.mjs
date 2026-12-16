// Stage B React primitives, extensions, RTL/locale wiring, registry & hygiene tests
// (VD-14, VD-15, VD-16, VD-17, VD-19, VD-20, VD-21, VD-25).
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  COMBOBOX_LABELS, normalizeComboboxQuery, filterComboboxOptions,
  moveComboboxIndex, firstEnabledOption, toggleComboboxValue,
  removeLastComboboxValue, selectedComboboxOptions,
} from '../react/combobox-state.ts';
import {
  VIZ_LABELS, CALLOUT_LABELS, COPY_BUTTON_LABELS, PAGINATION_LABELS,
  DATA_TABLE_LABELS, FORM_ERROR_SUMMARY_LABELS, OVERLAY_LABELS,
} from '../react/labels.ts';
import { COMMAND_BAR_LABELS } from '../react/command-state.ts';
import { CONSOLE_TOPBAR_LABELS } from '../react/console-state.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (...p) => fs.readFileSync(path.join(root, ...p), 'utf8');
const registry = JSON.parse(read('registry.json'));
const pkg = JSON.parse(read('package.json'));
const byName = new Map(registry.components.map((c) => [c.name, c]));
const blockByName = new Map(registry.blocks.map((b) => [b.name, b]));

describe('combobox-state pure logic', () => {
  const OPTIONS = [
    { value: 'nw', label: 'Northwind Cloud', description: 'Primary region', keywords: ['us-east'] },
    { value: 'ks', label: 'Kestrel Ops', disabled: true },
    { value: 'fw', label: 'Fieldwork Équipe', description: 'Support queue', keywords: ['eu'] },
    { value: 'ob', label: 'Orbit Telemetry' },
  ];

  test('normalizeComboboxQuery folds case, diacritics and whitespace', () => {
    assert.equal(normalizeComboboxQuery('  Équipe   Ops '), 'equipe ops');
    assert.equal(normalizeComboboxQuery(''), '');
  });

  test('filterComboboxOptions matches multi-word queries across label, value, description and keywords', () => {
    assert.equal(filterComboboxOptions(OPTIONS, '').length, 4);
    assert.deepEqual(filterComboboxOptions(OPTIONS, 'equipe eu').map((o) => o.value), ['fw']);
    assert.deepEqual(filterComboboxOptions(OPTIONS, 'us-east primary').map((o) => o.value), ['nw']);
    assert.deepEqual(filterComboboxOptions(OPTIONS, 'no-such-match'), []);
  });

  test('moveComboboxIndex and firstEnabledOption wrap and skip disabled entries', () => {
    assert.equal(firstEnabledOption(OPTIONS), 0);
    assert.equal(moveComboboxIndex(0, 1, OPTIONS), 2);
    assert.equal(moveComboboxIndex(2, -1, OPTIONS), 0);
    assert.equal(moveComboboxIndex(0, -1, OPTIONS), 3);
    assert.equal(moveComboboxIndex(3, 1, OPTIONS), 0);
    assert.equal(moveComboboxIndex(0, 1, [{ disabled: true }]), -1);
  });

  test('toggleComboboxValue, removeLastComboboxValue and selectedComboboxOptions preserve selection order', () => {
    assert.deepEqual(toggleComboboxValue(['nw'], 'fw'), ['nw', 'fw']);
    assert.deepEqual(toggleComboboxValue(['nw', 'fw'], 'nw'), ['fw']);
    assert.deepEqual(removeLastComboboxValue(['nw', 'fw']), ['nw']);
    assert.deepEqual(removeLastComboboxValue([]), []);
    assert.deepEqual(selectedComboboxOptions(OPTIONS, ['ob', 'nw', 'missing']).map((o) => o.label), ['Orbit Telemetry', 'Northwind Cloud']);
    assert.equal(COMBOBOX_LABELS.removeTag('Northwind'), 'Remove Northwind');
    assert.equal(COMBOBOX_LABELS.count(1), '1 option available');
    assert.equal(COMBOBOX_LABELS.count(3), '3 options available');
  });
});

describe('Stage B registry.json, package.json exports and CLI distribution', () => {
  test('all 11 new components/utils and 10 locked contract slugs are registered with exact deps parity', () => {
    const locked = {
      combobox: 'combobox-combo',
      popover: 'popover-popover',
      drawer: 'drawer-drawer',
      sheet: 'sheet-sheet',
      callout: 'callout-callout',
      'state-view': 'state-view-state-view',
      'data-table': 'data-table-datatable-bulkbar',
      'copy-button': 'copy-button-copy-btn',
      pagination: 'pagination-pager',
      progress: 'progress-progress',
    };

    const util = byName.get('combobox-state');
    assert.ok(util, 'combobox-state registered');
    assert.equal(util.kind, 'util');
    assert.equal(util.file, 'react/combobox-state.ts');
    assert.equal(util.contract, undefined);
    assert.equal(util.laws, undefined);
    assert.equal(pkg.exports['./react/combobox-state'], './react/combobox-state.ts');

    for (const [name, slug] of Object.entries(locked)) {
      const entry = byName.get(name);
      assert.ok(entry, `registry.json missing ${name}`);
      assert.equal(entry.kind, 'component');
      assert.equal(entry.contract, slug, `${name} locked contract slug`);
      assert.ok(Array.isArray(entry.laws) && entry.laws.length > 0, `${name} declares laws`);
    }

    for (const c of registry.components) {
      const src = read(c.file);
      const imported = new Set(
        [...src.matchAll(/\bfrom\s+['"]\.\/([^'"]+)['"]/g)].map((m) => m[1].replace(/\.m?[jt]sx?$/, '')),
      );
      const deps = new Set(c.deps);
      assert.deepEqual(
        { missing: [...imported].filter((d) => !deps.has(d)), extra: [...deps].filter((d) => !imported.has(d)) },
        { missing: [], extra: [] },
        `${c.name} deps parity`,
      );
    }
  });

  test('all 4 new blocks and templates are registered', () => {
    assert.equal(blockByName.get('pricing')?.file, 'blocks/pricing.html');
    assert.equal(blockByName.get('crud-detail')?.file, 'blocks/crud-detail.html');
    assert.equal(blockByName.get('system-states')?.file, 'blocks/system-states.html');
    assert.equal(blockByName.get('email')?.file, 'templates/email.html');
    assert.equal(blockByName.get('email')?.kind, 'template');
  });

  test('verseva add and verseva build distribute all 11 new React items cleanly with directives intact', () => {
    const newNames = [
      'combobox-state', 'combobox', 'popover', 'drawer', 'sheet',
      'callout', 'state-view', 'data-table', 'copy-button', 'pagination', 'progress',
    ];
    const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'vsv-stageb-'));
    try {
      fs.writeFileSync(path.join(cwd, 'package.json'), '{"name":"app","private":true}\n');
      const add = spawnSync(process.execPath, [path.join(root, 'bin/verseva.mjs'), 'add', ...newNames], { cwd, encoding: 'utf8' });
      assert.equal(add.status, 0, add.stderr);
      const dir = path.join(cwd, 'src/components/verseva');
      for (const name of newNames) {
        const entry = byName.get(name);
        const copied = fs.readFileSync(path.join(dir, path.basename(entry.file)), 'utf8');
        assert.equal(copied, read(entry.file), `${name} copied byte-for-byte`);
        if (entry.file.endsWith('.tsx')) {
          assert.ok(copied.startsWith("'use client';\n"), `${name} keeps client directive`);
        } else {
          assert.doesNotMatch(copied, /^['"]use client['"]/, `${name} stays pure`);
        }
      }

      const outDir = path.join(cwd, 'r-out');
      const build = spawnSync(process.execPath, [path.join(root, 'bin/verseva.mjs'), 'build', '--output', outDir], { cwd: root, encoding: 'utf8' });
      assert.equal(build.status, 0, build.stderr);
      for (const name of newNames) {
        const item = JSON.parse(fs.readFileSync(path.join(outDir, `${name}.json`), 'utf8'));
        const entry = byName.get(name);
        if (entry.file.endsWith('.tsx')) {
          assert.ok(item.files[0].content.startsWith("'use client';\n"), `built ${name}.json keeps client directive`);
        }
      }
    } finally {
      fs.rmSync(cwd, { recursive: true, force: true });
    }
  });
});

describe('VD-16 & VD-17: 10 new React primitives', () => {
  test('Combobox, Popover, Drawer, Sheet implement required ARIA, focus and contract classes', () => {
    const combo = read('react/combobox.tsx');
    assert.match(combo, /role="combobox"/);
    assert.match(combo, /aria-activedescendant=/);
    assert.match(combo, /role="listbox"/);
    assert.match(combo, /className="tchip on"/);
    assert.match(combo, /e\.key === 'Backspace'/);
    assert.match(combo, /className="combo-empty"/);

    const pop = read('react/popover.tsx');
    assert.match(pop, /'aria-haspopup': 'dialog'/);
    assert.match(pop, /cx\('popover', glass && 'glass'/);
    assert.match(pop, /inertSiblings/);
    assert.match(pop, /hasOpenModal\(panel\)/);
    assert.match(pop, /refocusPending\.current/);
    assert.match(pop, /releaseInert\(\);\s*if \(refocusPending\.current\)/);
    assert.match(pop, /const setTriggerRef = React\.useCallback/);
    assert.match(pop, /data-align=\{align === 'end' \? 'end' : undefined\}/);
    assert.match(pop, /footerStart\?: React\.ReactNode/);
    assert.match(pop, /className="ft-start"/);
    assert.match(pop, /className="ft-end"/);

    const drawerSrc = read('react/drawer.tsx');
    assert.doesNotMatch(drawerSrc, /margin:\s*0/, 'dialog.drawer layout lives in components.css, not inline margin:0');
    assert.match(drawerSrc, /className="drawer-ft"/);
    assert.doesNotMatch(drawerSrc, /drawer-ft popover-ft/, 'Drawer drops popover-ft class');
    assert.match(drawerSrc, /footerStart\?: React\.ReactNode/);

    const sheetSrc = read('react/sheet.tsx');
    assert.match(sheetSrc, /<div className="hd">/);
    assert.doesNotMatch(sheetSrc, /display:\s*'flex',\s*alignItems:\s*'center',\s*justifyContent:\s*'space-between'/, 'Sheet uses semantic .hd instead of inline flex');
    assert.match(sheetSrc, /footerStart\?: React\.ReactNode/);

    for (const [file, cls] of [['react/drawer.tsx', 'drawer'], ['react/sheet.tsx', 'sheet']]) {
      const src = read(file);
      assert.match(src, /<dialog\b/);
      assert.match(src, new RegExp(`cx\\('${cls}'`));
      assert.match(src, /showModal/);
      assert.match(src, /matches\(':modal'\)/);
      assert.match(src, /data-dirty=\{dirty \? '' : undefined\}/);
      assert.match(src, /onBeforeClose/);
      assert.match(src, /returnTo\.current/);
      assert.match(src, /className="btn btn-ghost icon"/);
      assert.match(src, /className="ft-start"/);
      assert.match(src, /className="ft-end"/);
    }
  });

  test('Callout, StateView, DataTable/BulkBar, CopyButton, Pagination, Progress implement contracts', () => {
    const callout = read('react/callout.tsx');
    assert.match(callout, /'ok' \| 'warn' \| 'err' \| 'info' \| 'neutral'/);
    assert.match(callout, /cx\('callout'/);
    assert.match(callout, /onDismiss/);

    const sv = read('react/state-view.tsx');
    assert.match(sv, /'empty' \| 'filtered' \| 'error' \| 'denied' \| 'offline'/);
    assert.match(sv, /className=\{cx\('state-view'/);
    assert.match(sv, /data-kind=\{kind\}/);
    assert.match(sv, /className="state-view-acts"/);

    const dt = read('react/data-table.tsx');
    assert.match(dt, /export function BulkBar\b/);
    assert.match(dt, /export function DataTable\b/);
    assert.match(dt, /aria-sort=\{ariaSort\}/);
    assert.match(dt, /className="bulkscope"/);
    assert.match(dt, /className="bulkscope-btn"/);
    assert.match(dt, /selectedOnPage\?: number/);
    assert.match(dt, /selectedOnPage=\{selectedOnPage\}/);
    assert.match(dt, /L\.allPageSelected\(pageCount\)/);
    assert.match(dt, /headerChkRef\.current\.indeterminate = someSelected/);
    assert.match(dt, /pin && 'pin', pin === 'box' && 'box'/);

    const copy = read('react/copy-button.tsx');
    assert.match(copy, /navigator\.clipboard/);
    assert.match(copy, /execCommand\('copy'\)/);
    assert.match(copy, /btnRef\.current\?\.closest\('dialog'\) \?\? document\.body/);
    assert.match(copy, /prevFocus\.focus\(\{ preventScroll: true \}\)/);
    assert.match(copy, /data-copied=\{status === 'copied' \? 'true' : undefined\}/);
    assert.match(copy, /className="sr-only" role="status"/);

    const pager = read('react/pagination.tsx');
    assert.match(pager, /<nav className=\{cx\('pager'/);
    assert.match(pager, /aria-current=\{active \? 'page' : undefined\}/);
    assert.match(pager, /className="icon-dir"/);

    const prog = read('react/progress.tsx');
    assert.match(prog, /role="progressbar"/);
    assert.match(prog, /'--progress': ratio/);
    assert.match(prog, /data-indeterminate=\{isIndeterminate \? '' : undefined\}/);
  });
});

describe('VD-14, VD-15, VD-21, VD-25: Form, Switch, CommandBar, ConsoleShell, ConsoleTopbar, Motion extensions', () => {
  test('Field exports SelectField, TextareaField, Fieldset and FormErrorSummary', () => {
    const src = read('react/field.tsx');
    assert.match(src, /export const SelectField\b/);
    assert.match(src, /export const TextareaField\b/);
    assert.match(src, /export function Fieldset\b/);
    assert.match(src, /export function FormErrorSummary\b/);
    assert.match(src, /className=\{cx\('field-summary'/);
    assert.match(src, /className="field-summary-list"/);
    assert.match(src, /tabIndex=\{-1\}/);
  });

  test('Switch exports RadioGroup and Checkbox indeterminate + two-line description', () => {
    const src = read('react/switch.tsx');
    assert.match(src, /export function RadioGroup\b/);
    assert.match(src, /role="radiogroup"/);
    assert.match(src, /innerRef\.current\.indeterminate = indeterminate/);
    assert.match(src, /description && 'two-line'/);
  });

  test('CommandBar renders visible Stop button during Ask loading/streaming; ConsoleShell supports banner and shortcutsEnabled; ConsoleTopbar adds <900px mobile switcher sheet; Motion exports useViewTransition', () => {
    const cmdk = read('react/command-bar.tsx');
    assert.match(cmdk, /onStopAsk\?:/);
    assert.match(cmdk, /\{L\.stop\}/);
    assert.equal(COMMAND_BAR_LABELS.stop, 'Stop');

    const shell = read('react/console-shell.tsx');
    assert.match(shell, /banner\?: React\.ReactNode/);
    assert.match(shell, /shortcutsEnabled\?: boolean/);
    assert.match(shell, /const activeShortcut = shortcutsEnabled \? shortcut : null/);
    assert.match(shell, /\{topbar\}\s*\{banner\}\s*<main className="cbody"/);

    const topbar = read('react/console-topbar.tsx');
    assert.match(topbar, /mobileSwitcher\?: React\.ReactNode/);
    assert.match(topbar, /max-width: 899\.98px/);
    assert.match(topbar, /data-mobile-switcher=""/);
    assert.match(topbar, /<Sheet\b/);
    assert.equal(CONSOLE_TOPBAR_LABELS.mobileSwitcher, 'Workspace and account');

    const motion = read('react/motion.tsx');
    assert.match(motion, /40ms apart \(--stagger-step\), capped at --stagger-max \(240ms\)/);
    assert.doesNotMatch(motion, /60ms apart/);
    assert.match(motion, /export interface ViewTransitionStartOptions/);
    assert.match(motion, /durationMs\?: number/);
    assert.match(motion, /export function useViewTransition\b/);
    assert.match(motion, /startViewTransition/);
    assert.match(motion, /if \(typeof document === 'undefined' \|\| reduced\(\)\)/);
    assert.match(motion, /--vsv-vt-dur/);
    assert.match(motion, /let ran = false/);
    assert.match(motion, /if \(!ran\) await update\(\)/);
  });
});

describe('VD-19 & VD-20: RTL wiring, locale props, pure label dictionaries and hygiene', () => {
  test('isRtl and readMotionToken live in pure react/inert.ts and are wired into interactive + viz parts', () => {
    const inertSrc = read('react/inert.ts');
    assert.match(inertSrc, /export function isRtl\b/);
    assert.match(inertSrc, /export function readMotionToken\b/);
    for (const f of [
      'react/tabs.tsx',
      'react/segmented.tsx',
      'react/date-range.tsx',
      'react/widget-grid.tsx',
      'react/smart-stack.tsx',
      'react/viz.tsx',
      'react/console-shell.tsx',
    ]) {
      assert.match(read(f), /\bisRtl\(/, `${f} wires isRtl()`);
    }
    assert.match(read('react/widget-grid.tsx'), /\breadMotionToken\(/);
  });

  test('locale props and pure label dictionaries eliminate hardcoded English words', () => {
    assert.equal(VIZ_LABELS.vs, 'vs');
    assert.equal(CALLOUT_LABELS.dismiss, 'Dismiss');
    assert.equal(COPY_BUTTON_LABELS.copied, 'Copied');
    assert.equal(PAGINATION_LABELS.nav, 'Pagination');
    assert.equal(DATA_TABLE_LABELS.selectAll, 'Select all rows');
    assert.equal(FORM_ERROR_SUMMARY_LABELS.title(1), 'Fix 1 issue before continuing');
    assert.equal(FORM_ERROR_SUMMARY_LABELS.title(3), 'Fix 3 issues before continuing');
    assert.equal(OVERLAY_LABELS.close, 'Close');

    const viz = read('react/viz.tsx');
    assert.doesNotMatch(viz, /join\(' vs '\)/);
    assert.match(viz, /join\(` \$\{L\.vs\} `\)/);
    assert.match(viz, /locale\?: string/);
    assert.match(read('react/funnel.tsx'), /locale\?: string/);
    assert.match(read('react/date-range.tsx'), /locale\?: string/);
  });

  test('zero em dashes across react/, registry.json, and package.json', () => {
    const reactFiles = fs.readdirSync(path.join(root, 'react')).map((f) => path.join('react', f));
    for (const f of [...reactFiles, 'registry.json', 'package.json']) {
      const content = read(f);
      assert.doesNotMatch(content, /\u2014/, `${f} has no em dash`);
    }
  });
});
