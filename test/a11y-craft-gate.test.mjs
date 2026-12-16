import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, '..');
const bin = path.join(root, 'bin', 'a11y-craft-gate.mjs');
const tokens = path.join(root, 'tokens.css');

function run(args, cwd = root) {
  const r = spawnSync(process.execPath, [bin, ...args], { encoding: 'utf8', cwd });
  return { code: r.status, stdout: r.stdout, stderr: r.stderr, out: `${r.stdout}${r.stderr}` };
}

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'verseva-craft-'));

test('bin is registered in package.json', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  assert.equal(pkg.bin['verseva-a11y-craft-gate'], 'bin/a11y-craft-gate.mjs');
});

test('flags all seven a11y and craft rules with concrete fixHints and exits 0 advisory / 1 --strict', () => {
  const dir = tmp();
  try {
    const css = path.join(dir, 'bad.css');
    fs.writeFileSync(css, [
      '.bad-btn:focus { outline: none; }',
      '.ghost { color: var(--not-a-real-token); }',
      '.stop { color: var(--accent); }',
      '.spin { animation: spin 1s linear infinite; }',
      '.frosted { backdrop-filter: blur(16px); }',
    ].join('\n'));
    const tsx = path.join(dir, 'Bad.tsx');
    const em = '\u2014';
    fs.writeFileSync(tsx, [
      'export function Bad() {',
      '  return (',
      '    <div onClick={() => {}}>',
      `      <h1>Title<span className="stop">.</span> ${em} sub</h1>`,
      '      <p>Are you sure?</p>',
      '    </div>',
      '  );',
      '}',
    ].join('\n'));

    const adv = run(['--tokens', tokens, '--json', dir], dir);
    assert.equal(adv.code, 0, adv.out);
    const j = JSON.parse(adv.stdout);
    assert.equal(j.ok, false);
    assert.equal(j.advisory, true);
    const rules = new Set(j.findings.map((f) => f.rule));
    for (const expected of [
      'outline-none',
      'undefined-token',
      'retired-stop',
      'missing-motion-guard',
      'missing-transparency-guard',
      'non-semantic-click',
      'em-dash',
      'lazy-confirm',
    ]) {
      assert.ok(rules.has(expected), `missing rule ${expected} in ${JSON.stringify([...rules])}`);
    }
    assert.ok(j.findings.every((f) => f.fixHint && f.fixHint.length > 10));

    const strict = run(['--tokens', tokens, '--strict', dir], dir);
    assert.equal(strict.code, 1, strict.out);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('passes paired :focus-visible, defined or fallback tokens, guarded media queries, semantic clicks, and craft-ok waivers', () => {
  const dir = tmp();
  try {
    const css = path.join(dir, 'good.css');
    fs.writeFileSync(css, [
      ':root { --local-gap: 12px; }',
      '.good-btn:focus-visible { outline: none; box-shadow: 0 0 0 2px var(--focus); }',
      '.good-box { color: var(--text-1); gap: var(--local-gap); padding: var(--host-pad, 8px); }',
      '.good-anim { animation: fade 180ms ease; backdrop-filter: blur(12px); }',
      '@media (prefers-reduced-motion: reduce) { .good-anim { animation: none; } }',
      '@media (prefers-reduced-transparency: reduce) { .good-anim { backdrop-filter: none; } }',
    ].join('\n'));
    const tsx = path.join(dir, 'Good.tsx');
    fs.writeFileSync(tsx, [
      'export function Good() {',
      '  return (',
      '    <div>',
      '      <button type="button" className="btn btn-primary">Delete project</button>',
      '      <div role="button" tabIndex={0} onClick={() => {}} onKeyDown={() => {}}>Action</div>',
      '      {/* craft-ok: legacy prose quote */}',
      '      <p>Waived line</p>',
      '    </div>',
      '  );',
      '}',
    ].join('\n'));
    const r = run(['--tokens', tokens, '--strict', '--json', dir], dir);
    assert.equal(r.code, 0, r.out);
    const j = JSON.parse(r.stdout);
    assert.equal(j.ok, true);
    assert.deepEqual(j.findings, []);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('walks nested CSS rules inside @media/@layer and CSS nesting for outline-none and paired :focus-visible', () => {
  const dir = tmp();
  try {
    const css = path.join(dir, 'nested.css');
    fs.writeFileSync(css, [
      '@import "tokens.css";',
      '.after-import:focus { outline: none; }',
      '@layer components {',
      '  @media (min-width: 640px) {',
      '    .bad-media:focus { outline: none; }',
      '  }',
      '  .paired-layer:focus-visible { outline: 2px solid var(--focus); }',
      '}',
      '.paired-layer:focus { outline: none; }',
      '.nested-bad {',
      '  outline: none;',
      '  &:hover { color: var(--text-1); }',
      '}',
      '.nested-good {',
      '  outline: none;',
      '  &:focus-visible { outline: 2px solid var(--focus); }',
      '}',
    ].join('\n'));
    const r = run(['--tokens', tokens, '--json', dir], dir);
    assert.equal(r.code, 0, r.out);
    const j = JSON.parse(r.stdout);
    const outlineLines = j.findings.filter((f) => f.rule === 'outline-none').map((f) => f.line);
    assert.deepEqual(outlineLines, [2, 5, 11], JSON.stringify(j.findings));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('action-footer-order flags primary/destructive before Cancel and overlay .btn-ghost Cancel while allowing Split-End, .ft-start/.ft-end, .ft-cluster, and inline .form-ft', () => {
  const dir = tmp();
  try {
    const html = path.join(dir, 'footers.html');
    fs.writeFileSync(html, [
      '<div class="modal">',
      '  <div class="ft">',
      '    <button class="btn btn-destructive" type="button">Delete project</button>',
      '    <button class="btn btn-secondary" type="button">Cancel</button>',
      '  </div>',
      '</div>',
      '<div class="modal">',
      '  <div class="ft">',
      '    <button class="btn btn-ghost" type="button">Cancel</button>',
      '    <button class="btn btn-primary" type="button">Create workspace</button>',
      '  </div>',
      '</div>',
      '<div class="drawer">',
      '  <div class="drawer-ft">',
      '    <button class="btn btn-primary" type="button">Save</button>',
      '    <button class="btn btn-ghost" type="button">Keep editing</button>',
      '  </div>',
      '</div>',
      '<div class="modal">',
      '  <div class="ft">',
      '    <button class="btn btn-secondary" type="button">Cancel</button>',
      '    <button class="btn btn-destructive" type="button">Delete project</button>',
      '  </div>',
      '</div>',
      '<div class="modal">',
      '  <div class="ft">',
      '    <div class="ft-start"><button class="btn btn-destructive" type="button">Delete</button></div>',
      '    <div class="ft-end">',
      '      <button class="btn btn-secondary" type="button">Cancel</button>',
      '      <button class="btn btn-primary" type="button">Save</button>',
      '    </div>',
      '  </div>',
      '</div>',
      '<div class="modal">',
      '  <div class="ft ft-cluster">',
      '    <button class="btn btn-primary" type="button">Download</button>',
      '    <button class="btn btn-ghost" type="button">Close</button>',
      '  </div>',
      '</div>',
      '<div class="form-ft">',
      '  <button class="btn btn-ghost" type="button">Cancel</button>',
      '  <button class="btn btn-primary" type="button">Save key</button>',
      '</div>',
      '<div class="modal">',
      '  <!-- craft-ok: intentional negative demo -->',
      '  <div class="ft">',
      '    <button class="btn btn-primary" type="button">Confirm</button>',
      '    <button class="btn btn-secondary" type="button">Cancel</button>',
      '  </div>',
      '</div>',
    ].join('\n'));
    const r = run(['--tokens', tokens, '--json', dir], dir);
    assert.equal(r.code, 0, r.out);
    const j = JSON.parse(r.stdout);
    const orderHits = j.findings.filter((f) => f.rule === 'action-footer-order');
    /* Line 3: destructive before Cancel; Line 9: ghost Cancel in modal; Line 15: primary before Keep; Line 16: ghost Keep in drawer. */
    assert.deepEqual(orderHits.map((f) => f.line), [3, 9, 15, 16], JSON.stringify(orderHits));
    assert.ok(orderHits.every((f) => f.fixHint && f.fixHint.length > 10));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('3.0 rules: achromatic-neutrality catches tinted neutral tokens (delta > 6) and clears shipped tokens.css', async () => {
  const { scanA11yCraftText } = await import('../bin/a11y-craft-gate.mjs');
  /* Shipped 3.0 tokens.css must pass with zero findings */
  const shippedFindings = scanA11yCraftText(fs.readFileSync(tokens, 'utf8'), tokens, { strict: true });
  assert.deepEqual(shippedFindings, [], JSON.stringify(shippedFindings));

  const dir = tmp();
  try {
    const css = path.join(dir, 'neutrals.css');
    fs.writeFileSync(css, [
      ':root {',
      '  --bg: #070809;',
      '  --surface: #111318;',
      '  --text-2: #5E6573;',
      '  --glass-shadow: 0 2px 5px rgba(40, 46, 70, 0.18);',
      '  --nav-frame: rgba(26, 32, 52, 0.10); /* craft-ok: legacy demo waiver */',
      '  --accent: #D92B24;',
      '  --info: #7CB7F5;',
      '  --data-alt: #3B82C4;',
      '}',
      '[data-brand="cobalt"] {',
      '  --accent: #4D9FFF;',
      '  --bg: #0A1020;',
      '}',
    ].join('\n'));
    const r = run(['--tokens', tokens, '--strict', '--json', css], dir);
    assert.equal(r.code, 1, r.out);
    const j = JSON.parse(r.stdout);
    const hits = j.findings.filter((f) => f.rule === 'achromatic-neutrality');
    /* Line 3 (#111318 delta 7), Line 4 (#5E6573 delta 21), Line 5 (rgba(40,46,70,.18) delta 30); Line 6 waived; accent/info/data-alt/cobalt skipped */
    assert.deepEqual(hits.map((f) => f.line), [3, 4, 5], JSON.stringify(hits));
    assert.ok(hits.every((f) => f.fixHint && f.fixHint.length > 10));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('3.0 rules: hover-blur-jank flags backdrop-filter blur() in :hover/:focus/:focus-within/:active while allowing constant blur and waivers', () => {
  const dir = tmp();
  try {
    const css = path.join(dir, 'blur-jank.css');
    fs.writeFileSync(css, [
      '.tile { backdrop-filter: blur(20px); }',
      '.tile:hover { backdrop-filter: blur(24px); }',
      '.tile:focus-within { -webkit-backdrop-filter: blur(22px); backdrop-filter: blur(22px); }',
      '.tile:active { backdrop-filter: var(--glass-z2-blur); }',
      '.tile:focus { backdrop-filter: none; }',
      '.nested {',
      '  backdrop-filter: blur(20px);',
      '  &:hover { backdrop-filter: blur(26px); }',
      '}',
      '.waived:hover { backdrop-filter: blur(24px); /* craft-ok: intentional benchmark fixture */ }',
      '@media (prefers-reduced-transparency: reduce) { .tile { backdrop-filter: none; } }',
    ].join('\n'));
    const r = run(['--tokens', tokens, '--strict', '--json', css], dir);
    assert.equal(r.code, 1, r.out);
    const j = JSON.parse(r.stdout);
    const hits = j.findings.filter((f) => f.rule === 'hover-blur-jank');
    /* Line 2 (:hover), Line 3 (:focus-within deduped to 1), Line 4 (:active var blur), Line 8 (nested &:hover); Line 5 (none) & Line 10 (waived) clean */
    assert.deepEqual(hits.map((f) => f.line), [2, 3, 4, 8], JSON.stringify(hits));
    assert.ok(hits.every((f) => f.fixHint && f.fixHint.length > 10));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
