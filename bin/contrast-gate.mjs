#!/usr/bin/env node
/**
 * verseva-contrast-gate: fails when a token pair breaks the contract's
 * contrast floors (4.5:1 body text, 3:1 large text and UI parts). Craft
 * law, not deviable (docs/laws.md); a failing pair is a defect, never a
 * calibration target.
 *
 * Usage:
 *   verseva-contrast-gate --tokens <tokens.css> [--tokens <theme.css>]... [--json]
 *
 * Rules:
 * - Resolves every --tokens file through bin/token-resolver.mjs (full CSS
 *   cascade across :root, [data-theme="light"], [data-brand="slug"], var()
 *   chains, color-mix(in srgb, ...), hex, rgb/rgba, hsl/hsla, and oklch).
 * - Checks the role pairs in bin/contrast-pairs.mjs across every theme and
 *   mode, plus @media (prefers-contrast: more) overrides when present.
 *   Alpha composites over the real backdrop before measuring.
 * - A REQUIRED pair that cannot be resolved is a FAILURE, never a skip.
 * - A --tokens file contributing zero custom properties is a usage error
 *   (exit 2), as are positional arguments: this gate takes token files only.
 * - Exit 1 with failing pairs and ratios; exit 0 clean.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PAIRS } from './contrast-pairs.mjs';
import { resolveForContrast, SIGNATURE } from './token-resolver.mjs';

const HIGH_CONTRAST_EXTRA_PAIRS = [
  ['hairline', ['bg'], 3],
  ['hairline', ['surface'], 3],
];

const compose = (fg, bg) => ({
  r: fg.a * fg.r + (1 - fg.a) * bg.r,
  g: fg.a * fg.g + (1 - fg.a) * bg.g,
  b: fg.a * fg.b + (1 - fg.a) * bg.b,
  a: 1,
});

function luminance({ r, g, b }) {
  const lin = (c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

function ratio(fg, bg) {
  const [hi, lo] = [luminance(fg), luminance(bg)].sort((a, b) => b - a);
  return (hi + 0.05) / (lo + 0.05);
}

function colorOf(theme, name) {
  const tok = theme?.[name];
  if (!tok || tok.type !== 'color') return null;
  return { r: tok.r, g: tok.g, b: tok.b, a: tok.a };
}

function flattenThemes(resolvedThemes) {
  const out = [];
  for (const [slug, modes] of Object.entries(resolvedThemes)) {
    for (const mode of ['dark', 'light']) {
      const label = slug === SIGNATURE ? mode : `${slug}·${mode}`;
      out.push([label, modes[mode]]);
    }
  }
  return out;
}

function measureSet(themeEntries, pairs, { labelSuffix = '', file = null, verbose = false } = {}) {
  const failures = [];
  const findings = [];
  let measured = 0;
  for (const [baseLabel, theme] of themeEntries) {
    const themeName = labelSuffix ? `${baseLabel}${labelSuffix}` : baseLabel;
    const canvas = colorOf(theme, 'bg');
    if (!canvas) {
      const msg = `[${themeName}] --bg is unresolvable; nothing can be measured`;
      failures.push(msg);
      findings.push({
        gate: 'contrast',
        severity: 'error',
        file,
        line: null,
        rule: 'unresolvable-token',
        message: msg,
        fixHint: 'Define --bg as a resolvable sRGB/HSL/OKLCH color in the token file.',
      });
      continue;
    }
    for (const [fgName, bgChain, floor] of pairs) {
      const fg = colorOf(theme, fgName);
      let backdrop = canvas;
      let resolvable = true;
      for (const layerName of [...bgChain].reverse()) {
        const [tokenName, alphaFactor] = layerName.split('*');
        const layer = colorOf(theme, tokenName);
        if (!layer) { resolvable = false; break; }
        const scaled = alphaFactor ? { ...layer, a: layer.a * parseFloat(alphaFactor) } : layer;
        backdrop = compose(scaled, backdrop);
      }
      if (!fg || !resolvable) {
        const msg = `[${themeName}] ${fgName} on ${bgChain.join('+')}  UNRESOLVABLE (required pair; the gate must measure it)`;
        failures.push(msg);
        findings.push({
          gate: 'contrast',
          severity: 'error',
          file,
          line: null,
          rule: 'unresolvable-pair',
          message: msg,
          fixHint: `Ensure --${fgName} and backdrop tokens (${bgChain.join(', ')}) resolve to valid colors in ${themeName}.`,
        });
        continue;
      }
      measured++;
      const solidFg = fg.a < 1 ? compose(fg, backdrop) : fg;
      const r = ratio(solidFg, backdrop);
      const line = `[${themeName}] ${fgName} on ${bgChain.join('+')}  ${r.toFixed(2)}:1  (floor ${floor})`;
      if (r < floor) {
        failures.push(line);
        findings.push({
          gate: 'contrast',
          severity: 'error',
          file,
          line: null,
          rule: 'contrast-floor',
          message: line,
          fixHint: `Adjust --${fgName} or ${bgChain.join('+')} in ${themeName} until contrast reaches at least ${floor}:1.`,
        });
      } else if (verbose) {
        console.log(`  ok ${line}`);
      }
    }
  }
  return { measured, failures, findings };
}

export function runContrastGate({ tokens, verbose = false }) {
  const texts = tokens.map((t) => fs.readFileSync(t, 'utf8'));
  const resolved = resolveForContrast(texts, tokens);
  for (let i = 0; i < tokens.length; i++) {
    if (resolved.contributed[i] === 0) {
      return { error: `verseva-contrast-gate: ${tokens[i]} contributed zero custom properties; wrong file?` };
    }
  }
  const primaryFile = tokens[0] ?? null;
  const baseEntries = flattenThemes(resolved.themes);
  const baseRes = measureSet(baseEntries, PAIRS, { file: primaryFile, verbose });
  let hcMeasured = 0;
  const failures = [...baseRes.failures];
  const findings = [...baseRes.findings];
  if (resolved.highContrast) {
    const hcEntries = flattenThemes(resolved.highContrast.themes);
    const hcPairs = [...PAIRS, ...HIGH_CONTRAST_EXTRA_PAIRS.filter(([fg]) => hcEntries.every(([, t]) => Boolean(colorOf(t, fg))))];
    const hcRes = measureSet(hcEntries, hcPairs, { labelSuffix: ' (prefers-contrast:more)', file: primaryFile, verbose: false });
    hcMeasured = hcRes.measured;
    failures.push(...hcRes.failures);
    findings.push(...hcRes.findings);
  }
  const hcSuffix = hcMeasured > 0 ? ` [+${hcMeasured} prefers-contrast:more pairs]` : '';
  const summary = failures.length
    ? `${failures.length} failure${failures.length === 1 ? '' : 's'} (${baseRes.measured + hcMeasured} pairs measured)`
    : `clean (${baseRes.measured} pairs measured across ${baseEntries.length} themes, 0 skipped)${hcSuffix}`;
  return {
    ok: failures.length === 0,
    gate: 'contrast',
    advisory: false,
    measured: baseRes.measured,
    highContrastMeasured: hcMeasured,
    themes: baseEntries.length,
    summary,
    failures,
    findings,
  };
}

function parseArgs(argv) {
  const tokens = [];
  const extras = [];
  let json = false;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--tokens') tokens.push(argv[++i]);
    else if (argv[i] === '--json') json = true;
    else extras.push(argv[i]);
  }
  return { tokens, extras, json };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const { tokens, extras, json } = parseArgs(process.argv.slice(2));
  if (tokens.includes(undefined)) { console.error('verseva-contrast-gate: --tokens needs a value'); process.exit(2); }
  for (const p of tokens) {
    if (!fs.existsSync(p)) { console.error(`verseva-contrast-gate: no such file: ${p}`); process.exit(2); }
  }
  if (tokens.length === 0 || extras.length > 0) {
    console.error('usage: verseva-contrast-gate --tokens <tokens.css> [--tokens ...] [--json]  (no scan paths: this gate measures token files only)');
    process.exit(2);
  }
  let res;
  try {
    res = runContrastGate({ tokens, verbose: !json && Boolean(process.env.VERSEVA_GATE_VERBOSE) });
  } catch (e) {
    console.error(`verseva-contrast-gate: ${e.message}`);
    process.exit(2);
  }
  if (res.error) {
    console.error(res.error);
    process.exit(2);
  }
  if (json) {
    process.stdout.write(`${JSON.stringify({
      ok: res.ok,
      gate: res.gate,
      advisory: false,
      summary: res.summary,
      measured: res.measured,
      highContrastMeasured: res.highContrastMeasured,
      themes: res.themes,
      findings: res.findings,
    }, null, 2)}\n`);
    process.exit(res.ok ? 0 : 1);
  }
  if (!res.ok) {
    console.error(`verseva-contrast-gate: ${res.summary}\n`);
    for (const f of res.failures) console.error(`  ${f}`);
    console.error('\nContrast floors are craft law: lift the token value; never ship the pair.');
    process.exit(1);
  }
  console.log(`verseva-contrast-gate: ${res.summary}`);
}
