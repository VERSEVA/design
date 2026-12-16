// Wave 1 React component, state, and registry invariants
// (VD-01, VD-02, VD-06, VD-08, VD-09, VD-10, VD-14).
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { TOAST_LABELS } from '../react/labels.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (...p) => fs.readFileSync(path.join(root, ...p), 'utf8');
const registry = JSON.parse(read('registry.json'));
const byName = new Map(registry.components.map((c) => [c.name, c]));

describe('Registry contracts, deps, and CLI distribution', () => {
  test('locked Wave 1 contract slugs and confirm-dialog registration match', () => {
    const locked = {
      badge: 'badge-badge',
      toast: 'toast-toast',
      modal: 'modal-modal',
      'confirm-dialog': 'confirm-dialog-confirmdialog-erasedialog',
      tabs: 'tabs-tabbar',
      accordion: 'accordion-acc',
      tooltip: 'tooltip-tip',
      motion: 'motion-kit-stagger-reveal-spotlight-magnetic-numberroll',
    };
    for (const [name, slug] of Object.entries(locked)) {
      const entry = byName.get(name);
      assert.ok(entry, `registry.json missing ${name}`);
      assert.equal(entry.contract, slug, `${name} contract slug`);
    }
    const cd = byName.get('confirm-dialog');
    assert.equal(cd.file, 'react/confirm-dialog.tsx');
    assert.equal(cd.kind, 'component');
    assert.deepEqual([...cd.deps].sort(), ['button', 'cx', 'modal']);
    assert.deepEqual([...byName.get('toast').deps].sort(), ['cx', 'inert', 'labels']);
    for (const name of ['toast', 'command-bar', 'whats-new', 'widget-gallery', 'console-shell', 'console-topbar', 'widget-grid']) {
      assert.ok(byName.get(name).deps.includes('inert'), `${name} lists inert in deps`);
    }
    assert.match(byName.get('stat').description, /label above/i);
  });

  test('every component deps list matches its ./ imports exactly', () => {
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

  test('verseva add confirm-dialog and verseva build install/build cleanly with client directives intact', () => {
    const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'vsv-wave1-'));
    try {
      fs.writeFileSync(path.join(cwd, 'package.json'), '{"name":"app","private":true}\n');
      const add = spawnSync(process.execPath, [path.join(root, 'bin/verseva.mjs'), 'add', 'confirm-dialog', 'toast'], { cwd, encoding: 'utf8' });
      assert.equal(add.status, 0, add.stderr);
      const copied = fs.readdirSync(path.join(cwd, 'src/components/verseva')).sort();
      assert.deepEqual(copied, ['button.tsx', 'confirm-dialog.tsx', 'cx.ts', 'inert.ts', 'labels.ts', 'modal.tsx', 'toast.tsx']);
      assert.ok(fs.readFileSync(path.join(cwd, 'src/components/verseva/confirm-dialog.tsx'), 'utf8').startsWith("'use client';\n"));

      const outDir = path.join(cwd, 'r-out');
      const build = spawnSync(process.execPath, [path.join(root, 'bin/verseva.mjs'), 'build', '--output', outDir], { cwd: root, encoding: 'utf8' });
      assert.equal(build.status, 0, build.stderr);
      const item = JSON.parse(fs.readFileSync(path.join(outDir, 'confirm-dialog.json'), 'utf8'));
      assert.ok(item.files[0].content.startsWith("'use client';\n"));
    } finally {
      fs.rmSync(cwd, { recursive: true, force: true });
    }
  });
});

describe('VD-01 + VD-14: native dialog Modal, ConfirmDialog, EraseDialog, inert coordination', () => {
  test('react/inert.ts stays pure (no use client) and exports hasOpenModal and inertSiblings', () => {
    const src = read('react/inert.ts');
    const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1');
    assert.doesNotMatch(src, /^['"]use client['"]/);
    assert.doesNotMatch(code, /(?<![.\w])(?:window|document|localStorage|sessionStorage|navigator)\s*\.|\btypeof\s+(?:window|document)\b|\bmatchMedia\b/);
    assert.match(src, /export function hasOpenModal\b/);
    assert.match(src, /export function inertSiblings\b/);
    assert.match(src, /dialog\[open\]/);
    assert.match(src, /\[aria-modal="true"\]:not\(\[hidden\]\)/);
  });

  test('react/modal.tsx uses native <dialog>, :modal upgrade, native onClose sync, alertdialog, 44px Close, footerStart slot, dirty/onBeforeClose without window.confirm, headingLevel', () => {
    const src = read('react/modal.tsx');
    assert.ok(src.startsWith("'use client';\n"));
    assert.match(src, /<dialog\b/);
    assert.match(src, /showModal/);
    assert.match(src, /matches\(':modal'\)/);
    assert.match(src, /onClose=\{\(\) => \{/);
    assert.match(src, /aria-labelledby=\{titleId\}/);
    assert.match(src, /role=\{destructive \? 'alertdialog' : undefined\}/);
    assert.match(src, /initialFocusRef/);
    assert.match(src, /returnTo\.current/);
    assert.match(src, /className="btn btn-ghost icon"/);
    assert.match(src, /footerStart\?: React\.ReactNode/);
    assert.match(src, /className="ft-start"/);
    assert.match(src, /className="ft-end"/);
    assert.match(src, /onBeforeClose/);
    assert.match(src, /data-dirty=\{dirty \? '' : undefined\}/);
    assert.doesNotMatch(src, /window\.confirm/);
    assert.match(src, /headingLevel\s*=\s*2/);
    assert.match(src, /className="hd-title"/);
    assert.doesNotMatch(src, /ovl open/);
  });

  test('react/confirm-dialog.tsx exports ConfirmDialog and EraseDialog with split-end Cancel-first secondary button, destructive Cancel focus, and phrase arming', () => {
    const src = read('react/confirm-dialog.tsx');
    assert.ok(src.startsWith("'use client';\n"));
    assert.match(src, /export function ConfirmDialog\b/);
    assert.match(src, /export function EraseDialog\b/);
    assert.match(src, /initialFocusRef=\{destructive \? cancelRef : undefined\}/);
    assert.match(src, /<Button ref=\{cancelRef\} variant="secondary"/);
    assert.ok(src.indexOf('{cancelLabel}') < src.indexOf('{confirmLabel}'), 'Cancel precedes Confirm in DOM order');
    assert.match(src, /cx\('erase', className\)/);
    assert.match(src, /confirmPhrase/);
    assert.match(src, /className="phrase"/);
    assert.match(src, /className="callout err" role="alert"/);
  });

  test('overlays coordinate inertSiblings and shared hasOpenModal without ad-hoc aria-modal queries', () => {
    for (const f of ['react/command-bar.tsx', 'react/whats-new.tsx', 'react/widget-gallery.tsx']) {
      assert.match(read(f), /\binertSiblings\(/, `${f} uses inertSiblings`);
    }
    for (const f of ['react/toast.tsx', 'react/console-shell.tsx', 'react/console-topbar.tsx', 'react/command-bar.tsx', 'react/widget-grid.tsx']) {
      const src = read(f);
      assert.match(src, /\bhasOpenModal\(/, `${f} uses hasOpenModal`);
      assert.doesNotMatch(src, /querySelector(?:All)?\('\[aria-modal="true"\]/, `${f} dropped ad-hoc aria-modal query`);
    }
    const cmdk = read('react/command-bar.tsx');
    assert.match(cmdk, /if \(otherModalOpen\(isOpen \? dialogRef\.current : null\)\) return;\s*e\.preventDefault\(\);\s*if \(isOpen\) closeRef\.current\(\);/);
    assert.match(cmdk, /\}, \[shortcut, isOpen, setOpen\]\);/);
  });
});

describe('VD-02: Toast contract parity, persistent live regions, skeleton, viztip, live-activity', () => {
  test('TOAST_LABELS lives in pure react/labels.ts', () => {
    assert.deepEqual(TOAST_LABELS, { dismiss: 'Dismiss' });
  });

  test('react/toast.tsx keeps persistent polite/alert live regions separated, guards Escape behind modals, queues, pauses/resumes, and supports action grammar', () => {
    const src = read('react/toast.tsx');
    assert.ok(src.startsWith("'use client';\n"));
    assert.match(src, /<div className="toastwrap">/);
    assert.match(src, /<div className="sr-only" role="status" aria-live="polite" aria-atomic="true">/);
    assert.match(src, /toast && toast\.tone !== 'err'/);
    assert.match(src, /<div className="sr-only" role="alert" aria-atomic="true">/);
    assert.match(src, /DEFAULT_OK_MS\s*=\s*5000/);
    assert.match(src, /DEFAULT_ACTION_MS\s*=\s*7000/);
    assert.match(src, /Number\.POSITIVE_INFINITY/);
    assert.match(src, /onPointerEnter/);
    assert.match(src, /onPointerLeave/);
    assert.match(src, /className="toast-act"/);
    assert.match(src, /TOAST_LABELS/);
    assert.match(src, /e\.key === 'Escape' && !e\.defaultPrevented && !hasOpenModal\(\)/);
    assert.doesNotMatch(src, /Position the wrap once/);
  });

  test('skeleton drops stale CSS comment, viztip drops role="status", live-activity scopes Retry/Cancel aria-labels', () => {
    assert.doesNotMatch(read('react/skeleton.tsx'), /\.skelstack\s*\{/);
    const viz = read('react/viz.tsx');
    assert.match(viz, /<div className="viztip">/);
    assert.doesNotMatch(viz, /className="viztip"[^>]*role="status"/);
    const la = read('react/live-activity.tsx');
    assert.match(la, /aria-label=\{\`\$\{L\.retry\} \$\{a\.name\}\`\}/);
    assert.match(la, /aria-label=\{\`\$\{L\.cancel\} \$\{a\.name\}\`\}/);
  });
});

describe('VD-06: Switch, Segmented, Menu, Tabs, Tooltip APG compliance', () => {
  test('Switch keeps role="switch" alongside stateful Checkbox indeterminate and RadioGroup', () => {
    const src = read('react/switch.tsx');
    assert.ok(src.startsWith("'use client';\n"));
    assert.match(src, /type="checkbox" role="switch"/);
  });

  test('Segmented supports radiogroup/tablist, roving tabindex, arrow/Home/End navigation, and SSR/RTL-safe gliding .seg-indicator', () => {
    const src = read('react/segmented.tsx');
    assert.match(src, /role\?: 'radiogroup' \| 'tablist'/);
    assert.match(src, /panelId \? 'tablist' : 'radiogroup'/);
    assert.match(src, /tabIndex=\{i === tabStop \? 0 : -1\}/);
    assert.match(src, /ArrowRight/);
    assert.match(src, /ArrowLeft/);
    assert.match(src, /Home/);
    assert.match(src, /End/);
    assert.match(src, /const useIsoLayoutEffect = typeof window !== 'undefined' \? React\.useLayoutEffect : React\.useEffect/);
    assert.match(src, /data-ready=\{indicator \? 'true' : undefined\}/);
    assert.match(src, /className="seg-indicator"/);
    assert.match(src, /translate3d\(\$\{indicator\.offset\}px, 0, 0\)/);
    assert.match(src, /typeof ResizeObserver !== 'undefined'/);
    assert.ok(src.indexOf('className="seg-indicator"') < src.indexOf('{options.map('), '.seg-indicator renders as first child for zero-z-index stacking');
  });

  test('Menu tracks openAt, adds 500ms typeahead, aria-labelledby fallback, role/busy, and grouped entries', () => {
    const src = read('react/menu.tsx');
    assert.match(src, /'checked' \| 'first' \| 'last'/);
    assert.match(src, /TYPEAHEAD_MS\s*=\s*500/);
    assert.match(src, /aria-labelledby=\{label \? undefined : triggerId\}/);
    assert.match(src, /'menuitem' \| 'menuitemradio' \| 'menuitemcheckbox'/);
    assert.match(src, /aria-busy=\{item\.busy \|\| undefined\}/);
    assert.match(src, /interface MenuGroupDef/);
    assert.match(src, /role="group" aria-labelledby=\{groupId\}/);
    assert.match(src, /if \(matched \|\| e\.key === ' '\) e\.preventDefault\(\)/);
  });

  test('Tabs fixes unmatched value fallback, supports automatic/manual activation, and renders SSR/RTL-safe gliding .tabbar-indicator', () => {
    const src = read('react/tabs.tsx');
    assert.match(src, /const tabStop = activeIndex >= 0 \? activeIndex : 0/);
    assert.match(src, /tabIndex=\{i === tabStop \? 0 : -1\}/);
    assert.match(src, /activation\?: 'automatic' \| 'manual'/);
    assert.match(src, /const useIsoLayoutEffect = typeof window !== 'undefined' \? React\.useLayoutEffect : React\.useEffect/);
    assert.match(src, /data-ready=\{indicator \? 'true' : undefined\}/);
    assert.match(src, /className="tabbar-indicator"/);
    assert.match(src, /translate3d\(\$\{indicator\.offset\}px, 0, 0\) scaleX\(\$\{indicator\.width\}\)/);
    assert.match(src, /typeof ResizeObserver !== 'undefined'/);
    assert.ok(src.indexOf('className="tabbar-indicator"') < src.indexOf('{items.map('), '.tabbar-indicator renders as first child for zero-z-index stacking');
  });

  test('Tooltip binds document Escape while visible and merges existing aria-describedby', () => {
    const src = read('react/tooltip.tsx');
    assert.match(src, /document\.addEventListener\('keydown', onKey\)/);
    assert.match(src, /children\.props\['aria-describedby'\]/);
  });
});

describe('VD-08, VD-09, VD-10, VD-14: Stat, Button, WidgetGrid, Motion, Field, SecretField, ConsoleNav, headingLevel, hygiene', () => {
  test('Stat renders .lbl before .num and Button preserves label with inherited gap in invisible span while loading', () => {
    const stat = read('react/stat.tsx');
    assert.ok(stat.indexOf('className="lbl"') < stat.indexOf('className="num"'), '.lbl precedes .num');
    const btn = read('react/button.tsx');
    assert.match(btn, /visibility: 'hidden'/);
    assert.match(btn, /gap: 'inherit'/);
    assert.match(btn, /className="spinner"/);
    assert.match(btn, /className="sr-only"/);
  });

  test('WidgetGrid cancels in-flight WAAPI animations before FLIP and Spotlight bails on reduced motion', () => {
    assert.match(read('react/widget-grid.tsx'), /el\.getAnimations\?\.\(\)/);
    const mo = read('react/motion.tsx');
    const spotIdx = mo.indexOf('export function Spotlight');
    const magIdx = mo.indexOf('export function Magnetic');
    assert.match(mo.slice(spotIdx, magIdx), /if \(reduced\(\)\) return;/);
  });

  test('Field keeps .help alongside .field-err with both IDs in aria-describedby; SecretField avoids orphaned label; ConsoleNav uses one nav landmark', () => {
    const field = read('react/field.tsx');
    assert.match(field, /className="help" id=\{helpId\}/);
    assert.match(field, /className="field-err" id=\{errId\} role="alert"/);
    assert.match(field, /error \? errId : undefined, help \? helpId : undefined/);

    const sf = read('react/secret-field.tsx');
    assert.match(sf, /editing\s*\?\s*<label htmlFor=\{inputId\} id=\{labelId\}>/);
    assert.match(sf, /:\s*<span id=\{labelId\}/);
    assert.match(sf, /<div className="form-ft">/);
    assert.match(sf, /display: 'inline-grid', placeItems: 'center'/);
    assert.match(sf, /disabled=\{!busy && !filled\}/);
    assert.doesNotMatch(sf, /offsetWidth/);

    const nav = read('react/console-nav.tsx');
    assert.match(nav, /const baseId = React\.useId\(\)/);
    assert.match(nav, /React\.useEffect\(\(\) => \{\s*try \{\s*const raw = localStorage\.getItem\(storageKey\)/);
    assert.match(nav, /<nav aria-label=\{label\}>/);
    assert.match(nav, /<div className="snav" role="group" id=\{id\} aria-labelledby=\{labelId\}/);
    assert.doesNotMatch(nav, /<nav className="snav"/);
  });

  test('all 7 headingLevel components expose headingLevel?: 2 | 3 | 4 and .hd-title', () => {
    for (const f of [
      'react/card.tsx',
      'react/modal.tsx',
      'react/whats-new.tsx',
      'react/widget-gallery.tsx',
      'react/date-range.tsx',
      'react/console-topbar.tsx',
      'react/live-activity.tsx',
    ]) {
      const src = read(f);
      assert.match(src, /headingLevel\?:/, `${f} exposes headingLevel`);
      assert.match(src, /className="hd-title"/, `${f} applies .hd-title`);
    }
  });

  test('zero em dashes across react/ files and registry.json', () => {
    const reactFiles = fs.readdirSync(path.join(root, 'react')).map((f) => path.join('react', f));
    for (const f of [...reactFiles, 'registry.json']) {
      assert.doesNotMatch(read(f), /\u2014/, `${f} contains an em dash`);
    }
  });
});
