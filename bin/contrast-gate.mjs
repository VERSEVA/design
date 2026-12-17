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
import { parseColor, resolveForContrast, SIGNATURE } from './token-resolver.mjs';

const HIGH_CONTRAST_EXTRA_PAIRS = [
  ['hairline', ['bg'], 3],
  ['hairline', ['surface'], 3],
];

const DARK_Z0_STOP_CEILING = 0.19;
const DARK_Z0_COMBINED_CEILING = 0.25;
const SPATIAL_GLASS_TOKENS = ['glass-z1-fill', 'glass-z2-fill', 'glass-well', 'glass-well-nested', 'z0-field'];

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

function splitTopLevel(text, sep = ',') {
  const parts = [];
  let depth = 0;
  let quote = null;
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quote) {
      if (ch === '\\') { i++; continue; }
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") { quote = ch; continue; }
    if (ch === '(') depth++;
    else if (ch === ')') depth--;
    else if (depth === 0 && ch === sep) {
      parts.push(text.slice(start, i).trim());
      start = i + 1;
    }
  }
  const tail = text.slice(start).trim();
  if (tail) parts.push(tail);
  return parts;
}

function extractColorFns(seg) {
  const out = [];
  const fnRe = /(?<![\w-])(?:rgba?|hsla?|oklch|color-mix)\(/gi;
  let m;
  while ((m = fnRe.exec(seg))) {
    const start = m.index;
    const open = start + m[0].length - 1;
    let depth = 0;
    let quote = null;
    let close = -1;
    for (let i = open; i < seg.length; i++) {
      const ch = seg[i];
      if (quote) {
        if (ch === '\\') { i++; continue; }
        if (ch === quote) quote = null;
        continue;
      }
      if (ch === '"' || ch === "'") { quote = ch; continue; }
      if (ch === '(') depth++;
      else if (ch === ')' && --depth === 0) { close = i; break; }
    }
    if (close === -1) break;
    out.push(seg.slice(start, close + 1));
    fnRe.lastIndex = close + 1;
  }
  return out;
}

function extractLayerColors(layer) {
  const direct = parseColor(layer);
  if (direct) return { repeating: false, colors: [direct] };
  const gm = layer.match(/^(repeating-)?(?:linear|radial|conic)-gradient\(([\s\S]*)\)$/i);
  if (!gm) return { repeating: false, colors: [] };
  const repeating = Boolean(gm[1]);
  const colors = [];
  for (const seg of splitTopLevel(gm[2], ',')) {
    const fnMatches = extractColorFns(seg);
    if (fnMatches.length > 0) {
      for (const raw of fnMatches) {
        const c = parseColor(raw);
        if (c) colors.push(c);
      }
      continue;
    }
    for (const tok of seg.split(/\s+/)) {
      const c = parseColor(tok);
      if (c) { colors.push(c); break; }
    }
  }
  return { repeating, colors };
}

function parsePaintLayers(tok) {
  if (!tok) return [];
  if (tok.type === 'color') {
    return [{ repeating: false, colors: [{ r: tok.r, g: tok.g, b: tok.b, a: tok.a }] }];
  }
  if (tok.type !== 'string') return [];
  const val = tok.value.trim();
  if (!val || val.toLowerCase() === 'none') return [];
  return splitTopLevel(val, ',').map(extractLayerColors).filter((l) => l.colors.length > 0);
}

function parseBackdropFilter(tok) {
  if (!tok || tok.type !== 'string') return { contrast: 1, brightness: 1 };
  const val = tok.value.trim();
  if (!val || val.toLowerCase() === 'none') return { contrast: 1, brightness: 1 };
  const num = (re) => {
    const m = val.match(re);
    if (!m) return 1;
    const n = parseFloat(m[1]);
    if (!Number.isFinite(n)) return 1;
    return m[2] === '%' ? n / 100 : n;
  };
  return {
    contrast: num(/\bcontrast\(\s*(\d+(?:\.\d+)?|\.\d+)(%?)\s*\)/i),
    brightness: num(/\bbrightness\(\s*(\d+(?:\.\d+)?|\.\d+)(%?)\s*\)/i),
  };
}

function applyBackdropFilter(c, { contrast = 1, brightness = 1 }) {
  const clamp = (v) => Math.min(255, Math.max(0, v));
  const f = (ch) => clamp(((ch - 127.5) * contrast + 127.5) * brightness);
  return { r: f(c.r), g: f(c.g), b: f(c.b), a: 1 };
}

function worstStopOver(stops, bg, isDark) {
  let best = null;
  for (const stop of stops) {
    const result = stop.a > 0 ? compose(stop, bg) : bg;
    const l = luminance(result);
    if (!best || (isDark ? l > best.lum : l < best.lum)) {
      best = { stop, result, lum: l };
    }
  }
  return best ?? { stop: { r: 0, g: 0, b: 0, a: 0 }, result: bg, lum: luminance(bg) };
}

function computeZ0Worst(canvas, z0Tok, isDark) {
  const layers = parsePaintLayers(z0Tok);
  if (layers.length === 0) {
    return { backdrop: canvas, peakStopAlpha: 0, combinedAlpha: 0, checkedCeiling: false };
  }
  const baseLum = luminance(canvas);
  const scored = [];
  let peakStopAlpha = 0;

  for (const layer of layers) {
    let worstStop = null;
    let worstDelta = 0;
    for (const stop of layer.colors) {
      if (stop.a <= 0) continue;
      const compLum = luminance(compose(stop, canvas));
      const delta = isDark ? compLum - baseLum : baseLum - compLum;
      if (isDark && delta > 0 && stop.a > peakStopAlpha) peakStopAlpha = stop.a;
      if (delta > worstDelta) {
        worstDelta = delta;
        worstStop = stop;
      }
    }
    if (worstStop) scored.push({ repeating: layer.repeating, stop: worstStop, delta: worstDelta });
  }

  const nonGrid = scored.filter((s) => !s.repeating).sort((a, b) => b.delta - a.delta).slice(0, 2);
  const grid = scored.filter((s) => s.repeating).sort((a, b) => b.delta - a.delta).slice(0, 1);
  const selected = [...grid, ...nonGrid.reverse()];

  let backdrop = canvas;
  let remaining = 1;
  for (const item of selected) {
    backdrop = compose(item.stop, backdrop);
    remaining *= (1 - item.stop.a);
  }
  return {
    backdrop,
    peakStopAlpha,
    combinedAlpha: 1 - remaining,
    checkedCeiling: isDark && scored.length > 0,
  };
}

function compositeGlassSurface(z0Backdrop, fillTok, blurTok, gazeTok, isDark) {
  let surface = applyBackdropFilter(z0Backdrop, parseBackdropFilter(blurTok));
  const fillLayers = parsePaintLayers(fillTok);
  for (const layer of [...fillLayers].reverse()) {
    surface = worstStopOver(layer.colors, surface, isDark).result;
  }
  const gazeLayers = parsePaintLayers(gazeTok);
  for (const layer of [...gazeLayers].reverse()) {
    surface = worstStopOver(layer.colors, surface, isDark).result;
  }
  return surface;
}

function measureSpatialGlass(themeEntries, { file = null } = {}) {
  const failures = [];
  const findings = [];
  let measured = 0;

  for (const [baseLabel, theme] of themeEntries) {
    if (!SPATIAL_GLASS_TOKENS.some((k) => Boolean(theme?.[k]))) continue;
    const canvas = colorOf(theme, 'bg');
    if (!canvas) continue;
    const themeName = `${baseLabel} (spatial-glass)`;
    const isDark = luminance(canvas) < 0.25;
    const z0 = computeZ0Worst(canvas, theme['z0-field'], isDark);

    if (z0.checkedCeiling) {
      measured++;
      if (z0.peakStopAlpha > DARK_Z0_STOP_CEILING || z0.combinedAlpha > DARK_Z0_COMBINED_CEILING) {
        const msg = `[${themeName}] z0-field peak alpha ${z0.peakStopAlpha.toFixed(3)} / combined ${z0.combinedAlpha.toFixed(3)} exceeds Dark ceiling (${DARK_Z0_STOP_CEILING} stop / ${DARK_Z0_COMBINED_CEILING} combined)`;
        failures.push(msg);
        findings.push({
          gate: 'contrast',
          severity: 'error',
          file,
          line: null,
          rule: 'z0-field-ceiling',
          message: msg,
          fixHint: `Keep Dark --z0-field brightening stops <= ${DARK_Z0_STOP_CEILING} individually and <= ${DARK_Z0_COMBINED_CEILING} combined so glass platters retain WCAG AA headroom.`,
        });
      }
    }

    const surfaces = [];
    let z1Surface = null;
    if (theme['glass-z1-fill']) {
      z1Surface = compositeGlassSurface(z0.backdrop, theme['glass-z1-fill'], theme['glass-z1-blur'], theme['glass-gaze-glow'], isDark);
      surfaces.push(['glass-z1+z0+gaze', z1Surface, [['text-1', 4.5], ['text-2', 4.5], ['text-3', 3]]]);
    }
    if (theme['glass-z2-fill']) {
      const z2Surface = compositeGlassSurface(z0.backdrop, theme['glass-z2-fill'], theme['glass-z2-blur'], theme['glass-gaze-glow'], isDark);
      surfaces.push(['glass-z2+z0+gaze', z2Surface, [['text-1', 4.5], ['text-2', 4.5], ['text-3', 3]]]);
    }
    if (theme['glass-well']) {
      const topWellSurface = compositeGlassSurface(z0.backdrop, theme['glass-well'], null, null, isDark);
      surfaces.push(['glass-well+z0', topWellSurface, [['text-1', 4.5], ['text-2', 4.5], ['text-3', 4.5]]]);
      if (!theme['glass-well-nested'] && z1Surface) {
        const legacyNestedWell = compositeGlassSurface(z1Surface, theme['glass-well'], null, null, isDark);
        surfaces.push(['glass-well', legacyNestedWell, [['text-1', 4.5], ['text-2', 4.5], ['text-3', 4.5]]]);
      }
    }
    if (theme['glass-well-nested']) {
      const nestedWellSurface = compositeGlassSurface(z1Surface ?? z0.backdrop, theme['glass-well-nested'], null, null, isDark);
      surfaces.push(['glass-well-nested+z1', nestedWellSurface, [['text-1', 4.5], ['text-2', 4.5], ['text-3', 4.5]]]);
    }

    for (const [surfaceName, backdrop, checks] of surfaces) {
      for (const [fgName, floor] of checks) {
        const fg = colorOf(theme, fgName);
        if (!fg) {
          const msg = `[${themeName}] ${fgName} on ${surfaceName}  UNRESOLVABLE (required Spatial Glass pair)`;
          failures.push(msg);
          findings.push({
            gate: 'contrast',
            severity: 'error',
            file,
            line: null,
            rule: 'unresolvable-pair',
            message: msg,
            fixHint: `Ensure --${fgName} resolves to a valid color in ${baseLabel}.`,
          });
          continue;
        }
        measured++;
        const solidFg = fg.a < 1 ? compose(fg, backdrop) : fg;
        const r = ratio(solidFg, backdrop);
        if (r < floor) {
          const line = `[${themeName}] ${fgName} on ${surfaceName}  ${r.toFixed(2)}:1  (floor ${floor})`;
          failures.push(line);
          findings.push({
            gate: 'contrast',
            severity: 'error',
            file,
            line: null,
            rule: 'spatial-glass-contrast',
            message: line,
            fixHint: `Darken --z0-field / --glass-gaze-glow or raise --${fgName} / glass opacity in ${baseLabel} until worst-case composited contrast reaches at least ${floor}:1.`,
          });
        }
      }
    }
  }
  return { measured, failures, findings };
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
  const glassRes = measureSpatialGlass(baseEntries, { file: primaryFile });
  failures.push(...glassRes.failures);
  findings.push(...glassRes.findings);
  const hcSuffix = hcMeasured > 0 ? ` [+${hcMeasured} prefers-contrast:more pairs]` : '';
  const glassSuffix = glassRes.measured > 0 ? ` [+${glassRes.measured} spatial-glass checks]` : '';
  const summary = failures.length
    ? `${failures.length} failure${failures.length === 1 ? '' : 's'} (${baseRes.measured + hcMeasured + glassRes.measured} pairs measured)`
    : `clean (${baseRes.measured} pairs measured across ${baseEntries.length} themes, 0 skipped)${hcSuffix}${glassSuffix}`;
  return {
    ok: failures.length === 0,
    gate: 'contrast',
    advisory: false,
    measured: baseRes.measured,
    highContrastMeasured: hcMeasured,
    spatialGlassMeasured: glassRes.measured,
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
      spatialGlassMeasured: res.spatialGlassMeasured,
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
