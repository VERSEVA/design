import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const bin = path.join(here, '..', 'bin', 'contrast-gate.mjs');
const fx = (...p) => path.join(here, 'fixtures', ...p);
const shipped = path.join(here, '..', 'tokens.css');

function run(args) {
  try {
    const stdout = execFileSync(process.execPath, [bin, ...args], { encoding: 'utf8' });
    return { code: 0, out: stdout };
  } catch (e) {
    return { code: e.status, out: `${e.stdout ?? ''}${e.stderr ?? ''}` };
  }
}

test('the shipped signature tokens clear every floor in both themes', () => {
  const r = run(['--tokens', shipped]);
  assert.equal(r.code, 0);
  assert.match(r.out, /clean \(\d+ pairs measured across 2 themes, 0 skipped\)/);
});

test('a dim text ladder fails and names pair, ratio, floor', () => {
  const r = run(['--tokens', fx('tokens-contrast-bad.css')]);
  assert.equal(r.code, 1);
  assert.match(r.out, /text-2 on bg/);
  assert.match(r.out, /floor 4\.5/);
});

test('status text is measured against its tint composited over surface', () => {
  const r = run(['--tokens', fx('tokens-contrast-bad.css')]);
  assert.equal(r.code, 1);
  assert.match(r.out, /success on success-bg\+surface/);
});

test('modern color syntax (space rgb, hsl, % and / alpha, var chain) measures and passes', () => {
  const r = run(['--tokens', fx('tokens-modern.css')]);
  assert.equal(r.code, 0);
  assert.match(r.out, /0 skipped/);
});

test('an unresolvable REQUIRED pair fails, never silently skips', () => {
  const r = run(['--tokens', fx('tokens-unresolvable.css')]);
  assert.equal(r.code, 1);
  assert.match(r.out, /UNRESOLVABLE/);
});

test('brand theme blocks are measured as their own themes', () => {
  const r = run(['--tokens', shipped, '--tokens', fx('theme-brand-bad.css')]);
  assert.equal(r.code, 1);
  assert.match(r.out, /acme/);
});

test('a tokens file contributing zero custom properties is a usage error', () => {
  const r = run(['--tokens', fx('proj-type', 'good.css')]);
  assert.equal(r.code, 2);
  assert.match(r.out, /zero custom properties/);
});

test('positional paths are rejected: this gate takes token files only', () => {
  const r = run(['--tokens', shipped, 'src']);
  assert.equal(r.code, 2);
});

test('no --tokens is a usage error', () => {
  const r = run([]);
  assert.equal(r.code, 2);
});

test('reading text holds 4.5:1: text-3 is gated at body floor on bg, surface and surface-2', async () => {
  const { PAIRS } = await import('../bin/contrast-pairs.mjs');
  for (const bg of ['bg', 'surface', 'surface-2']) {
    assert.ok(
      PAIRS.some(([fg, chain, floor]) => fg === 'text-3' && chain.join('+') === bg && floor === 4.5),
      `text-3 on ${bg} must be gated at 4.5`
    );
  }
});

test('the 1.1.0 text-3 values (dark #6B7280, light #7A828F) fail the reading-text floor', () => {
  const r = run(['--tokens', fx('tokens-text3-v110.css')]);
  assert.equal(r.code, 1);
  assert.match(r.out, /text-3 on surface-2/);
  assert.match(r.out, /floor 4\.5/);
});

test('a missing token file exits 2 with one line, no stack trace', () => {
  const r = run(['--tokens', fx('missing.css')]);
  assert.equal(r.code, 2);
  assert.match(r.out, /^verseva-contrast-gate: no such file: .*missing\.css\n$/);
});

test('a trailing --tokens exits 2', () => {
  const r = run(['--tokens', shipped, '--tokens']);
  assert.equal(r.code, 2);
  assert.match(r.out, /^verseva-contrast-gate: --tokens needs a value\n$/);
});

test('oklch(), color-mix(), prefers-contrast:more, and --json diagnostics work through token-resolver', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'verseva-contrast-oklch-'));
  try {
    const okFile = path.join(dir, 'oklch-ok.css');
    fs.writeFileSync(okFile, `:root {
      --bg: oklch(0.16 0.01 250);
      --surface: oklch(0.19 0.01 250);
      --surface-2: oklch(0.22 0.01 250);
      --text-1: oklch(0.95 0 0);
      --text-2: oklch(0.80 0.01 250);
      --text-3: oklch(0.70 0.01 250);
      --accent: oklch(0.56 0.21 27);
      --accent-hover: color-mix(in srgb, var(--accent) 88%, black);
      --accent-ink: #FFFFFF;
      --focus: var(--accent);
      --success: #8FCEA8; --success-bg: color-mix(in srgb, var(--success) 10%, transparent);
      --warn: #E3B95F; --warn-bg: color-mix(in srgb, var(--warn) 10%, transparent);
      --danger: #F2ABA0; --danger-bg: color-mix(in srgb, var(--danger) 10%, transparent);
      --danger-solid: #C92A3E; --danger-ink: #FFFFFF;
      --info: #7CB7F5; --info-bg: color-mix(in srgb, var(--info) 12%, transparent);
      --data-alt: #5E9CF5;
    }
    @media (prefers-contrast: more) {
      :root { --text-1: #FFFFFF; --hairline: #9AA2B2; }
    }\n`);
    const r = run(['--tokens', okFile, '--json']);
    assert.equal(r.code, 0, r.out);
    const j = JSON.parse(r.out);
    assert.equal(j.ok, true);
    assert.equal(j.gate, 'contrast');
    assert.ok(j.highContrastMeasured > 0);
    assert.deepEqual(j.findings, []);

    const badHc = path.join(dir, 'bad-hc.css');
    fs.writeFileSync(badHc, fs.readFileSync(okFile, 'utf8').replace('--hairline: #9AA2B2;', '--hairline: #1A1C22;'));
    const rBad = run(['--tokens', badHc, '--json']);
    assert.equal(rBad.code, 1, rBad.out);
    const jBad = JSON.parse(rBad.out);
    assert.equal(jBad.ok, false);
    assert.ok(jBad.findings.some((f) => f.message.includes('prefers-contrast:more') && f.message.includes('hairline')));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('3.0 Spatial Glass composited peak-field + gaze contrast passes on shipped tokens and fails on excessive Z0 fields or gaze washout', () => {
  const cleanJson = run(['--tokens', shipped, '--json']);
  assert.equal(cleanJson.code, 0, cleanJson.out);
  const clean = JSON.parse(cleanJson.out);
  assert.equal(clean.ok, true);
  assert.ok(clean.spatialGlassMeasured >= 19, `expected spatialGlassMeasured >= 19, got ${clean.spatialGlassMeasured}`);
  assert.deepEqual(clean.findings, []);

  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'verseva-contrast-glass-'));
  try {
    const baseTokens = fs.readFileSync(shipped, 'utf8');

    /* 1. Excessive Dark Z0 peak stop alpha (> 0.19) fails z0-field-ceiling */
    const brightZ0 = path.join(dir, 'bright-z0.css');
    fs.writeFileSync(brightZ0, `[data-brand="bright"] {
      --z0-field: radial-gradient(ellipse 80% 50% at 50% 0%, rgba(255, 255, 255, 0.34) 0%, transparent 70%);
    }\n`);
    const rBright = run(['--tokens', shipped, '--tokens', brightZ0, '--json']);
    assert.equal(rBright.code, 1, rBright.out);
    const jBright = JSON.parse(rBright.out);
    assert.ok(jBright.findings.some((f) => f.rule === 'z0-field-ceiling' && f.message.includes('bright·dark')));

    /* 2. Stacked dual Dark Z0 layers exceeding combined 0.25 ceiling (e.g. 0.18 + 0.16) fails */
    const dualZ0 = path.join(dir, 'dual-z0.css');
    fs.writeFileSync(dualZ0, `[data-brand="dual"] {
      --z0-field: radial-gradient(ellipse at 50% 0%, rgba(255, 255, 255, 0.18) 0%, transparent 70%), linear-gradient(126deg, transparent 20%, rgba(255, 255, 255, 0.16) 50%, transparent 80%);
    }\n`);
    const rDual = run(['--tokens', shipped, '--tokens', dualZ0, '--json']);
    assert.equal(rDual.code, 1, rDual.out);
    const jDual = JSON.parse(rDual.out);
    assert.ok(jDual.findings.some((f) => f.rule === 'z0-field-ceiling' && f.message.includes('dual·dark')));

    /* 3. Over-bright gaze glow washing out dark text-2/text-3 over Z1 fails spatial-glass-contrast */
    const glareGaze = path.join(dir, 'glare-gaze.css');
    fs.writeFileSync(glareGaze, `[data-brand="glare"] {
      --glass-gaze-glow: radial-gradient(360px circle at var(--gx, 50%) var(--gy, 0%), rgba(255, 255, 255, 0.55) 0%, transparent 70%);
    }\n`);
    const rGlare = run(['--tokens', shipped, '--tokens', glareGaze, '--json']);
    assert.equal(rGlare.code, 1, rGlare.out);
    const jGlare = JSON.parse(rGlare.out);
    assert.ok(jGlare.findings.some((f) => f.rule === 'spatial-glass-contrast' && f.message.includes('glare·dark') && f.message.includes('text-2 on glass-z1+z0+gaze')));
    assert.ok(jGlare.findings.some((f) => f.rule === 'spatial-glass-contrast' && f.message.includes('glare·dark') && f.message.includes('text-3 on glass-z1+z0+gaze')));

    /* 4. Light mode overly dark Z0 + weak Z1 frost washes out dark text-3 */
    const muddyLight = path.join(dir, 'muddy-light.css');
    fs.writeFileSync(muddyLight, `[data-brand="muddy"][data-theme="light"] {
      --z0-field: linear-gradient(126deg, rgba(15, 16, 19, 0.58) 0%, rgba(15, 16, 19, 0.45) 100%);
      --glass-z1-fill: linear-gradient(132deg, rgba(255, 255, 255, 0.15) 0%, rgba(255, 255, 255, 0.10) 100%);
    }\n`);
    const rMuddy = run(['--tokens', shipped, '--tokens', muddyLight, '--json']);
    assert.equal(rMuddy.code, 1, rMuddy.out);
    const jMuddy = JSON.parse(rMuddy.out);
    assert.ok(jMuddy.findings.some((f) => f.rule === 'spatial-glass-contrast' && f.message.includes('muddy·light') && f.message.includes('glass-z1+z0+gaze')));

    /* 5. Nested color-mix(..., rgba(...)) inside a gradient uses balanced-paren scanning and catches ceiling violations */
    const nestedMix = path.join(dir, 'nested-mix.css');
    fs.writeFileSync(nestedMix, `[data-brand="nested"] {
      --z0-field: radial-gradient(ellipse at 50% 0%, color-mix(in srgb, rgba(255, 255, 255, 0.8) 50%, transparent) 0%, transparent 70%);
    }\n`);
    const rNested = run(['--tokens', shipped, '--tokens', nestedMix, '--json']);
    assert.equal(rNested.code, 1, rNested.out);
    const jNested = JSON.parse(rNested.out);
    assert.ok(jNested.findings.some((f) => f.rule === 'z0-field-ceiling' && f.message.includes('nested·dark')));

    /* 6. Malformed contrast(.) / brightness(.) in blur filter degrades safely to 1 without NaN */
    const badFilter = path.join(dir, 'bad-filter.css');
    fs.writeFileSync(badFilter, `[data-brand="oddfilter"] {
      --glass-z1-blur: blur(var(--glass-blur)) contrast(.) brightness(.);
    }\n`);
    const rOdd = run(['--tokens', shipped, '--tokens', badFilter, '--json']);
    assert.equal(rOdd.code, 0, rOdd.out);
    const jOdd = JSON.parse(rOdd.out);
    assert.equal(jOdd.ok, true);
    assert.deepEqual(jOdd.findings, []);

    /* Sanity: baseTokens itself untouched */
    assert.ok(baseTokens.includes('--glass-z1-fill'));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
