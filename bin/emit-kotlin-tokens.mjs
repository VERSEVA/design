#!/usr/bin/env node
/**
 * emit-kotlin-tokens.mjs: zero-dependency Kotlin + Jetpack Compose token emitter.
 * Consumes bin/token-resolver.mjs directly and emits deterministic Kotlin source
 * (default: kotlin/src/main/kotlin/com/verseva/design/Tokens.generated.kt) covering:
 *   - Color palettes (dark + light ARGB Color(0xAARRGGBBL) per theme across all themes,
 *     skipping web-only z0, glass, navshell, bloom, and surface-body tokens per D12)
 *   - Spacing scale (--s-1..10 as Dp)
 *   - Radius constants (--r-sm, --r-md, --r-bento, --r-inner, --r-lg, --r-btn as Dp; pill uses CircleShape)
 *   - Motion durations (Int milliseconds) and CubicBezierEasing curves
 *   - Tactile haptics intensity presets (default, subtle, expressive, reduced)
 *   - Elevation tokens (--e-1..3 as Dp + shadow metadata)
 *
 * Usage:
 *   node bin/emit-kotlin-tokens.mjs [--tokens <tokens.css> [--tokens <theme.css>]...]
 *                                   [--out <file.kt>] [--stdout] [--check]
 *
 * --check exits 0 when the output file matches byte-for-byte, 1 on drift or missing file.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseColor, resolveTokens, SIGNATURE } from './token-resolver.mjs';

const pkgRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const DEFAULT_OUT = path.join(
  pkgRoot,
  'kotlin',
  'src',
  'main',
  'kotlin',
  'com',
  'verseva',
  'design',
  'Tokens.generated.kt',
);

/* Web-only material tokens omitted on native platforms (D12 Native Platform Boundary). */
const NATIVE_EXCLUDED_COLOR_RE = /^(?:z0-|glass-|nav-|accent-bloom|surface-body)/;

const KOTLIN_KEYWORDS = new Set([
  'as', 'break', 'class', 'continue', 'do', 'else', 'false', 'for', 'fun', 'if', 'in',
  'interface', 'is', 'null', 'object', 'package', 'return', 'super', 'this', 'throw',
  'true', 'try', 'typealias', 'typeof', 'val', 'var', 'when', 'while',
]);

export function kotlinIdent(tokenName) {
  const camel = tokenName
    .replace(/[^a-zA-Z0-9]+(.)/g, (_, ch) => ch.toUpperCase())
    .replace(/[^a-zA-Z0-9]/g, '');
  const safe = /^[0-9]/.test(camel) ? `t${camel}` : camel;
  return KOTLIN_KEYWORDS.has(safe) ? `\`${safe}\`` : safe;
}

const hex2 = (n) => Math.min(255, Math.max(0, Math.round(n))).toString(16).toUpperCase().padStart(2, '0');

/** Convert a resolved { r, g, b, a } color object to a Kotlin ARGB Long literal (0xAARRGGBBL). */
export function toArgbHexLiteral({ r, g, b, a }) {
  const alpha = Math.round(Math.min(1, Math.max(0, a)) * 255);
  return `0x${hex2(alpha)}${hex2(r)}${hex2(g)}${hex2(b)}L`;
}

function fmtFloat(n) {
  const rounded = Number(n.toFixed(4));
  return `${rounded}f`;
}

function fmtDp(n) {
  const rounded = Number(n.toFixed(4));
  return `${rounded}.dp`;
}

function parsePx(token) {
  if (!token || token.type !== 'string') return null;
  const m = token.value.trim().match(/^(-?\d+(?:\.\d+)?)px$/);
  return m ? parseFloat(m[1]) : null;
}

function parseNumber(token) {
  if (!token || token.type !== 'string') return null;
  const m = token.value.trim().match(/^(-?\d+(?:\.\d+)?)$/);
  return m ? parseFloat(m[1]) : null;
}

function parseDurationMs(token) {
  if (!token || token.type !== 'string') return null;
  const ms = token.value.trim().match(/^(\d+(?:\.\d+)?)ms$/);
  if (ms) return Math.round(parseFloat(ms[1]));
  const sec = token.value.trim().match(/^(\d+(?:\.\d+)?)s$/);
  return sec ? Math.round(parseFloat(sec[1]) * 1000) : null;
}

function parseCubicBezier(token) {
  if (!token || token.type !== 'string') return null;
  const m = token.value.trim().match(
    /^cubic-bezier\(\s*([+-]?\d*\.?\d+)\s*,\s*([+-]?\d*\.?\d+)\s*,\s*([+-]?\d*\.?\d+)\s*,\s*([+-]?\d*\.?\d+)\s*\)$/,
  );
  if (!m) return null;
  return m.slice(1, 5).map(parseFloat);
}

/** Parse first CSS box-shadow layer into { y, blur, color } for Android elevation metadata. */
function parseShadow(token) {
  if (!token || token.type !== 'string') return null;
  const first = token.value.split(/,(?![^(]*\))/)[0].trim();
  const colorMatch = first.match(/(rgba?\([^)]+\)|hsla?\([^)]+\)|oklch\([^)]+\)|#[0-9a-fA-F]{3,8})\s*$/);
  if (!colorMatch) return null;
  const color = parseColor(colorMatch[1]);
  if (!color) return null;
  const nums = [...first.slice(0, colorMatch.index).matchAll(/(-?\d+(?:\.\d+)?)(?:px)?/g)].map((m) => parseFloat(m[1]));
  if (nums.length < 3) return null;
  return { y: Math.max(0, nums[1]), blur: Math.max(0, nums[2]), color };
}

/** Compute --r-inner in px from either a plain px literal or Bento concentric (rBento - s2 = 12px, Law 7). */
function resolveInnerRadiusPx(sigDark) {
  const direct = parsePx(sigDark['r-inner']);
  if (direct !== null) return direct;
  const rBento = parsePx(sigDark['r-bento']);
  const s2 = parsePx(sigDark['s-2']);
  if (rBento === null || s2 === null) return null;
  return Math.max(rBento / 2, rBento - s2);
}

/** Extract [data-tactile="subtle"|"expressive"] modifier blocks from raw CSS texts. */
export function extractTactilePresets(cssTexts, fallbackDefault) {
  const presets = {
    subtle: { pressScale: 0.986, iconScale: 0.96, shakeDp: 2.5 },
    expressive: { pressScale: 0.955, iconScale: 0.89, shakeDp: 5.5 },
  };
  if (!Array.isArray(cssTexts)) return presets;
  const combined = cssTexts.join('\n');
  for (const mode of ['subtle', 'expressive']) {
    const blockRe = new RegExp(`\\[data-tactile=["']${mode}["']\\]\\s*\\{([^}]*)\\}`, 'g');
    for (const match of combined.matchAll(blockRe)) {
      const body = match[1];
      const press = body.match(/--tactile-press-scale\s*:\s*([0-9.]+)/);
      const icon = body.match(/--tactile-icon-scale\s*:\s*([0-9.]+)/);
      const shake = body.match(/--tactile-shake\s*:\s*([0-9.]+)px/);
      if (press) presets[mode].pressScale = parseFloat(press[1]);
      if (icon) presets[mode].iconScale = parseFloat(icon[1]);
      if (shake) presets[mode].shakeDp = parseFloat(shake[1]);
    }
  }
  if (fallbackDefault) {
    for (const mode of ['subtle', 'expressive']) {
      if (!Number.isFinite(presets[mode].pressScale)) presets[mode].pressScale = fallbackDefault.pressScale;
      if (!Number.isFinite(presets[mode].iconScale)) presets[mode].iconScale = fallbackDefault.iconScale;
      if (!Number.isFinite(presets[mode].shakeDp)) presets[mode].shakeDp = fallbackDefault.shakeDp;
    }
  }
  return presets;
}

/** Generate deterministic Kotlin + Jetpack Compose token declarations from `resolveTokens()` output. */
export function emitKotlinTokens(resolved, cssTexts = null) {
  if (!resolved?.themes?.[SIGNATURE]?.dark || !resolved?.themes?.[SIGNATURE]?.light) {
    throw new Error('emit-kotlin-tokens: resolved output is missing signature dark/light themes');
  }
  const sigDark = resolved.themes[SIGNATURE].dark;
  const sigLight = resolved.themes[SIGNATURE].light;

  const themeNames = [SIGNATURE, ...Object.keys(resolved.themes).filter((t) => t !== SIGNATURE).sort()];

  /* Color roles present as colors in BOTH dark and light of the signature, excluding web-only material roles. */
  const colorTokens = Object.keys(sigDark)
    .filter((name) => !NATIVE_EXCLUDED_COLOR_RE.test(name) && sigDark[name]?.type === 'color' && sigLight[name]?.type === 'color')
    .sort();

  const spacingTokens = Object.keys(sigDark)
    .filter((name) => /^s-\d+$/.test(name) && parsePx(sigDark[name]) !== null)
    .sort((a, b) => Number(a.slice(2)) - Number(b.slice(2)));

  const radiusEntries = [];
  for (const name of ['r-sm', 'r-md', 'r-bento', 'r-inner', 'r-lg', 'r-btn']) {
    const px = name === 'r-inner' ? resolveInnerRadiusPx(sigDark) : parsePx(sigDark[name]);
    if (px !== null) radiusEntries.push([name, px]);
  }

  const durTokens = Object.keys(sigDark)
    .filter((name) => (name.startsWith('dur-') || name.startsWith('stagger-')) && parseDurationMs(sigDark[name]) !== null)
    .sort();

  const easeTokens = Object.keys(sigDark)
    .filter((name) => name.startsWith('ease-') && parseCubicBezier(sigDark[name]) !== null)
    .sort();

  const defaultPressScale = parseNumber(sigDark['tactile-press-scale']) ?? 0.972;
  const defaultIconScale = parseNumber(sigDark['tactile-icon-scale']) ?? 0.92;
  const defaultShakeDp = parsePx(sigDark['tactile-shake']) ?? 4;
  const tactilePresets = extractTactilePresets(cssTexts, {
    pressScale: defaultPressScale,
    iconScale: defaultIconScale,
    shakeDp: defaultShakeDp,
  });

  const shadowTokens = ['e-1', 'e-2', 'e-3'].filter(
    (name) => parseShadow(sigDark[name]) !== null && parseShadow(sigLight[name]) !== null,
  );

  const lines = [
    '// Generated by bin/emit-kotlin-tokens.mjs from tokens.css and themes/*.css.',
    '// Do not edit by hand. Regenerate with: node bin/emit-kotlin-tokens.mjs',
    '',
    'package com.verseva.design',
    '',
    'import androidx.compose.animation.core.CubicBezierEasing',
    'import androidx.compose.runtime.Immutable',
    'import androidx.compose.ui.graphics.Color',
    'import androidx.compose.ui.graphics.toArgb',
    'import androidx.compose.ui.unit.Dp',
    'import androidx.compose.ui.unit.dp',
    '',
    '@Immutable',
    'data class VersevaColor(val argb: Long) {',
    '  val color: Color',
    '    get() = Color(argb)',
    '',
    '  val alpha: Int',
    '    get() = ((argb ushr 24) and 0xFFL).toInt()',
    '',
    '  val red: Int',
    '    get() = ((argb ushr 16) and 0xFFL).toInt()',
    '',
    '  val green: Int',
    '    get() = ((argb ushr 8) and 0xFFL).toInt()',
    '',
    '  val blue: Int',
    '    get() = (argb and 0xFFL).toInt()',
    '',
    '  companion object {',
    '    fun from(color: Color): VersevaColor = VersevaColor(color.toArgb().toLong() and 0xFFFFFFFFL)',
    '  }',
    '}',
    '',
    '@Immutable',
    'data class VersevaPalette(',
    ...colorTokens.map((name) => `  val ${kotlinIdent(name)}: Color,`),
    ')',
    '',
    '@Immutable',
    'data class VersevaThemePalettes(',
    '  val dark: VersevaPalette,',
    '  val light: VersevaPalette,',
    ') {',
    '  fun resolve(darkTheme: Boolean): VersevaPalette = if (darkTheme) dark else light',
    '}',
    '',
    'object VersevaPalettes {',
  ];

  const emitPaletteBlock = (modeTokens, fallbackTokens, indent) => {
    const out = [];
    for (const name of colorTokens) {
      const c = modeTokens[name]?.type === 'color' ? modeTokens[name] : fallbackTokens[name];
      out.push(`${indent}${kotlinIdent(name)} = Color(${toArgbHexLiteral(c)}),`);
    }
    return out;
  };

  for (const theme of themeNames) {
    const dark = resolved.themes[theme].dark;
    const light = resolved.themes[theme].light;
    lines.push(`  val ${kotlinIdent(theme)}: VersevaThemePalettes = VersevaThemePalettes(`);
    lines.push('    dark = VersevaPalette(');
    lines.push(...emitPaletteBlock(dark, sigDark, '      '));
    lines.push('    ),');
    lines.push('    light = VersevaPalette(');
    lines.push(...emitPaletteBlock(light, sigLight, '      '));
    lines.push('    ),');
    lines.push('  )');
    lines.push('');
  }

  lines.push('  val all: Map<String, VersevaThemePalettes> = mapOf(');
  for (const theme of themeNames) {
    lines.push(`    "${theme}" to ${kotlinIdent(theme)},`);
  }
  lines.push('  )');
  lines.push('}', '');

  lines.push('object VersevaSpacing {');
  for (const name of spacingTokens) {
    lines.push(`  val ${kotlinIdent(name)}: Dp = ${fmtDp(parsePx(sigDark[name]))}`);
  }
  lines.push('}', '');

  lines.push('object VersevaRadius {');
  for (const [name, px] of radiusEntries) {
    lines.push(`  val ${kotlinIdent(name)}: Dp = ${fmtDp(px)}`);
  }
  lines.push('}', '');

  lines.push('object VersevaMotion {');
  for (const name of durTokens) {
    lines.push(`  const val ${kotlinIdent(name)}: Int = ${parseDurationMs(sigDark[name])}`);
  }
  if (durTokens.length > 0 && easeTokens.length > 0) lines.push('');
  for (const name of easeTokens) {
    const [x1, y1, x2, y2] = parseCubicBezier(sigDark[name]);
    lines.push(
      `  val ${kotlinIdent(name)}: CubicBezierEasing = CubicBezierEasing(${fmtFloat(x1)}, ${fmtFloat(y1)}, ${fmtFloat(x2)}, ${fmtFloat(y2)})`,
    );
  }
  lines.push('}', '');

  lines.push('@Immutable');
  lines.push('data class VersevaTactileProfile(');
  lines.push('  val pressScale: Float,');
  lines.push('  val iconScale: Float,');
  lines.push('  val shakeDp: Dp,');
  lines.push(')', '');

  lines.push('object VersevaTactile {');
  lines.push(`  const val pressScale: Float = ${fmtFloat(defaultPressScale)}`);
  lines.push(`  const val iconScale: Float = ${fmtFloat(defaultIconScale)}`);
  lines.push(`  val shakeDp: Dp = ${fmtDp(defaultShakeDp)}`);
  lines.push('');
  lines.push('  val default: VersevaTactileProfile = VersevaTactileProfile(');
  lines.push('    pressScale = pressScale,');
  lines.push('    iconScale = iconScale,');
  lines.push('    shakeDp = shakeDp,');
  lines.push('  )');
  lines.push('');
  lines.push('  val subtle: VersevaTactileProfile = VersevaTactileProfile(');
  lines.push(`    pressScale = ${fmtFloat(tactilePresets.subtle.pressScale)},`);
  lines.push(`    iconScale = ${fmtFloat(tactilePresets.subtle.iconScale)},`);
  lines.push(`    shakeDp = ${fmtDp(tactilePresets.subtle.shakeDp)},`);
  lines.push('  )');
  lines.push('');
  lines.push('  val expressive: VersevaTactileProfile = VersevaTactileProfile(');
  lines.push(`    pressScale = ${fmtFloat(tactilePresets.expressive.pressScale)},`);
  lines.push(`    iconScale = ${fmtFloat(tactilePresets.expressive.iconScale)},`);
  lines.push(`    shakeDp = ${fmtDp(tactilePresets.expressive.shakeDp)},`);
  lines.push('  )');
  lines.push('');
  lines.push('  val reduced: VersevaTactileProfile = VersevaTactileProfile(');
  lines.push('    pressScale = 1f,');
  lines.push('    iconScale = 1f,');
  lines.push('    shakeDp = 0.dp,');
  lines.push('  )');
  lines.push('}', '');

  lines.push('@Immutable');
  lines.push('data class VersevaShadowSpec(');
  lines.push('  val y: Dp,');
  lines.push('  val blur: Dp,');
  lines.push('  val darkColor: Color,');
  lines.push('  val lightColor: Color,');
  lines.push(')', '');

  lines.push('object VersevaElevation {');
  for (const name of shadowTokens) {
    const sd = parseShadow(sigDark[name]);
    lines.push(`  val ${kotlinIdent(name)}: Dp = ${fmtDp(sd.y)}`);
  }
  if (shadowTokens.length > 0) lines.push('');
  for (const name of shadowTokens) {
    const sd = parseShadow(sigDark[name]);
    const sl = parseShadow(sigLight[name]);
    lines.push(`  val ${kotlinIdent(name)}Shadow: VersevaShadowSpec = VersevaShadowSpec(`);
    lines.push(`    y = ${fmtDp(sd.y)},`);
    lines.push(`    blur = ${fmtDp(sd.blur)},`);
    lines.push(`    darkColor = Color(${toArgbHexLiteral(sd.color)}),`);
    lines.push(`    lightColor = Color(${toArgbHexLiteral(sl.color)}),`);
    lines.push('  )');
  }
  lines.push('}', '');

  return `${lines.join('\n')}`;
}

function parseArgs(argv) {
  const tokens = [];
  let out = DEFAULT_OUT;
  let stdout = false;
  let check = false;
  const extras = [];
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--tokens') tokens.push(argv[++i]);
    else if (argv[i] === '--out') out = argv[++i];
    else if (argv[i] === '--stdout') stdout = true;
    else if (argv[i] === '--check') check = true;
    else extras.push(argv[i]);
  }
  return { tokens, out, stdout, check, extras };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const { tokens: givenTokens, out, stdout, check, extras } = parseArgs(process.argv.slice(2));
  if (givenTokens.includes(undefined) || out === undefined) {
    console.error('emit-kotlin-tokens: --tokens and --out need a value');
    process.exit(2);
  }
  if (extras.length > 0) {
    console.error('usage: node bin/emit-kotlin-tokens.mjs [--tokens <tokens.css> ...] [--out <file.kt>] [--stdout] [--check]');
    process.exit(2);
  }
  let tokens = givenTokens;
  if (tokens.length === 0) {
    const themesDir = path.join(pkgRoot, 'themes');
    const themes = fs.readdirSync(themesDir).filter((f) => f.endsWith('.css')).sort();
    tokens = [path.join(pkgRoot, 'tokens.css'), ...themes.map((f) => path.join(themesDir, f))];
  }
  for (const p of tokens) {
    if (!fs.existsSync(p)) {
      console.error(`emit-kotlin-tokens: no such file: ${p}`);
      process.exit(2);
    }
  }
  const cssTexts = tokens.map((p) => fs.readFileSync(p, 'utf8'));
  let resolved;
  try {
    resolved = resolveTokens(cssTexts, tokens);
  } catch (e) {
    console.error(`emit-kotlin-tokens: ${e.message}`);
    process.exit(1);
  }
  if (resolved.unresolved.length > 0) {
    console.error(`emit-kotlin-tokens: ${resolved.unresolved.length} unresolved token value(s)`);
    process.exit(1);
  }
  const kotlin = emitKotlinTokens(resolved, cssTexts);
  if (stdout) {
    process.stdout.write(kotlin);
    process.exit(0);
  }
  if (check) {
    if (!fs.existsSync(out)) {
      console.error(`emit-kotlin-tokens: ${out} is missing; regenerate with: node bin/emit-kotlin-tokens.mjs`);
      process.exit(1);
    }
    const current = fs.readFileSync(out, 'utf8');
    if (current !== kotlin) {
      console.error(`emit-kotlin-tokens: ${out} drifted from tokens.css / themes/*.css; regenerate with: node bin/emit-kotlin-tokens.mjs`);
      process.exit(1);
    }
    console.log(`emit-kotlin-tokens: clean (${out} matches resolved tokens)`);
    process.exit(0);
  }
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, kotlin);
  console.log(`emit-kotlin-tokens: wrote ${out} (${Object.keys(resolved.themes).length} themes)`);
}
