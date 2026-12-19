#!/usr/bin/env node
/**
 * emit-swift-tokens.mjs: M0a zero-Xcode Swift 6 token emitter.
 * Consumes bin/token-resolver.mjs directly and emits deterministic Swift source
 * (default: swift/Sources/VersevaDesign/Tokens.generated.swift) covering:
 *   - Color palettes (dark + light sRGB + alpha per theme, skipping web-only
 *     z0, glass, navshell, bloom, and surface-body tokens per D12 system material)
 *   - Spacing scale (--s-1..10, 1px = 1pt)
 *   - Radius constants (--r-sm, --r-md, --r-bento, --r-inner, --r-lg, --r-btn; pill uses Capsule)
 *   - Motion durations (ms -> seconds) and cubic-bezier timing curves
 *   - Tactile haptics profiles (--tactile-press-scale, --tactile-icon-scale, --tactile-shake
 *     for standard, subtle, and expressive profiles read from tokens.css)
 *   - Shadow approximations (--e-1..3: y, blur/2 radius, RGBA; spread dropped)
 *
 * Usage:
 *   node bin/emit-swift-tokens.mjs [--tokens <tokens.css> [--tokens <theme.css>]...]
 *                                  [--out <file.swift>] [--stdout] [--check]
 *
 * --check exits 0 when the output file matches byte-for-byte, 1 on drift or missing file.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseColor, resolveTokens, SIGNATURE } from './token-resolver.mjs';

const pkgRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const DEFAULT_OUT = path.join(pkgRoot, 'swift', 'Sources', 'VersevaDesign', 'Tokens.generated.swift');

/* Web-only material tokens omitted on Apple platforms (system Liquid Glass carries chrome, D12). */
const NATIVE_EXCLUDED_COLOR_RE = /^(?:z0-|glass-|nav-|accent-bloom|surface-body)/;

const SWIFT_KEYWORDS = new Set([
  'as', 'break', 'case', 'catch', 'class', 'continue', 'default', 'defer', 'do', 'else', 'enum',
  'extension', 'fallthrough', 'false', 'for', 'func', 'guard', 'if', 'import', 'in', 'init',
  'inout', 'internal', 'is', 'let', 'nil', 'operator', 'private', 'protocol', 'public', 'repeat',
  'rethrows', 'return', 'self', 'Self', 'static', 'struct', 'subscript', 'super', 'switch',
  'throw', 'throws', 'true', 'try', 'typealias', 'var', 'where', 'while',
]);

export function swiftIdent(tokenName) {
  const camel = tokenName
    .replace(/[^a-zA-Z0-9]+(.)/g, (_, ch) => ch.toUpperCase())
    .replace(/[^a-zA-Z0-9]/g, '');
  const safe = /^[0-9]/.test(camel) ? `t${camel}` : camel;
  return SWIFT_KEYWORDS.has(safe) ? `\`${safe}\`` : safe;
}

const fmt = (n) => {
  const rounded = Number(n.toFixed(4));
  return Number.isInteger(rounded) ? `${rounded}.0` : String(rounded);
};

function fmtRgba({ r, g, b, a }) {
  return `VersevaRGBA(r: ${fmt(r / 255)}, g: ${fmt(g / 255)}, b: ${fmt(b / 255)}, a: ${fmt(a)})`;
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

function parseRawPx(raw) {
  if (typeof raw !== 'string') return null;
  const m = raw.trim().match(/^(-?\d+(?:\.\d+)?)px$/);
  return m ? parseFloat(m[1]) : null;
}

function parseRawNumber(raw) {
  if (typeof raw !== 'string') return null;
  const m = raw.trim().match(/^(-?\d+(?:\.\d+)?)$/);
  return m ? parseFloat(m[1]) : null;
}

/** Extract `[data-tactile="subtle"]` and `[data-tactile="expressive"]` blocks from raw CSS texts. */
function parseTactileModifiers(cssTexts) {
  const profiles = {};
  for (const raw of cssTexts) {
    const clean = raw.replace(/\/\*[\s\S]*?\*\//g, '');
    const blockRe = /\[data-tactile=["']?(subtle|expressive)["']?\]\s*\{([^}]*)\}/g;
    let m;
    while ((m = blockRe.exec(clean)) !== null) {
      const name = m[1];
      const body = m[2];
      const entry = profiles[name] ?? (profiles[name] = {});
      for (const decl of body.split(';')) {
        const d = decl.match(/^\s*--(tactile-[a-z0-9-]+)\s*:\s*([^;]+)$/);
        if (!d) continue;
        const prop = d[1];
        const val = d[2].trim();
        if (prop === 'tactile-press-scale') {
          const n = parseRawNumber(val);
          if (n !== null) entry.pressScale = n;
        } else if (prop === 'tactile-icon-scale') {
          const n = parseRawNumber(val);
          if (n !== null) entry.iconScale = n;
        } else if (prop === 'tactile-shake') {
          const n = parseRawPx(val);
          if (n !== null) entry.shake = n;
        }
      }
    }
  }
  return profiles;
}

function parseMsToSeconds(token) {
  if (!token || token.type !== 'string') return null;
  const ms = token.value.trim().match(/^(\d+(?:\.\d+)?)ms$/);
  if (ms) return parseFloat(ms[1]) / 1000;
  const sec = token.value.trim().match(/^(\d+(?:\.\d+)?)s$/);
  return sec ? parseFloat(sec[1]) : null;
}

function parseCubicBezier(token) {
  if (!token || token.type !== 'string') return null;
  const m = token.value.trim().match(/^cubic-bezier\(\s*([+-]?\d*\.?\d+)\s*,\s*([+-]?\d*\.?\d+)\s*,\s*([+-]?\d*\.?\d+)\s*,\s*([+-]?\d*\.?\d+)\s*\)$/);
  if (!m) return null;
  return m.slice(1, 5).map(parseFloat);
}

/** Parse first CSS box-shadow layer into { y, radius, color } per Swift spec (blur halved, spread dropped). */
function parseShadow(token) {
  if (!token || token.type !== 'string') return null;
  const first = token.value.split(/,(?![^(]*\))/)[0].trim();
  const colorMatch = first.match(/(rgba?\([^)]+\)|hsla?\([^)]+\)|oklch\([^)]+\)|#[0-9a-fA-F]{3,8})\s*$/);
  if (!colorMatch) return null;
  const color = parseColor(colorMatch[1]);
  if (!color) return null;
  const nums = [...first.slice(0, colorMatch.index).matchAll(/(-?\d+(?:\.\d+)?)(?:px)?/g)].map((m) => parseFloat(m[1]));
  if (nums.length < 3) return null;
  const y = nums[1];
  const blur = Math.max(0, nums[2]);
  return { y, radius: blur / 2, color };
}

/** Generate deterministic Swift 6 token declarations from `resolveTokens()` output. */
export function emitSwiftTokens(resolved, options = {}) {
  if (!resolved?.themes?.[SIGNATURE]?.dark || !resolved?.themes?.[SIGNATURE]?.light) {
    throw new Error('emit-swift-tokens: resolved output is missing signature dark/light themes');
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

  const radiusTokens = ['r-sm', 'r-md', 'r-bento', 'r-lg', 'r-btn'].filter((name) => parsePx(sigDark[name]) !== null);
  const rBentoPx = parsePx(sigDark['r-bento']);
  const s2Px = parsePx(sigDark['s-2']);
  const rInnerPx = parsePx(sigDark['r-inner']) ?? (rBentoPx !== null && s2Px !== null ? Math.max(rBentoPx / 2, rBentoPx - s2Px) : null);

  const durTokens = Object.keys(sigDark)
    .filter((name) => name.startsWith('dur-') && parseMsToSeconds(sigDark[name]) !== null)
    .sort();

  const easeTokens = Object.keys(sigDark)
    .filter((name) => name.startsWith('ease-') && parseCubicBezier(sigDark[name]) !== null)
    .sort();

  const shadowTokens = ['e-1', 'e-2', 'e-3'].filter((name) => parseShadow(sigDark[name]) !== null && parseShadow(sigLight[name]) !== null);

  const standardTactile = {
    pressScale: parseNumber(sigDark['tactile-press-scale']),
    iconScale: parseNumber(sigDark['tactile-icon-scale']),
    shake: parsePx(sigDark['tactile-shake']),
  };
  let cssTexts = options.cssTexts;
  if (!cssTexts) {
    const defaultTokensPath = path.join(pkgRoot, 'tokens.css');
    cssTexts = fs.existsSync(defaultTokensPath) ? [fs.readFileSync(defaultTokensPath, 'utf8')] : [];
  }
  const tactileMods = parseTactileModifiers(cssTexts);
  const hasTactile =
    standardTactile.pressScale !== null &&
    standardTactile.iconScale !== null &&
    standardTactile.shake !== null;
  const subtleTactile = hasTactile
    ? {
        pressScale: tactileMods.subtle?.pressScale ?? standardTactile.pressScale,
        iconScale: tactileMods.subtle?.iconScale ?? standardTactile.iconScale,
        shake: tactileMods.subtle?.shake ?? standardTactile.shake,
      }
    : null;
  const expressiveTactile = hasTactile
    ? {
        pressScale: tactileMods.expressive?.pressScale ?? standardTactile.pressScale,
        iconScale: tactileMods.expressive?.iconScale ?? standardTactile.iconScale,
        shake: tactileMods.expressive?.shake ?? standardTactile.shake,
      }
    : null;

  const lines = [
    '// Generated by bin/emit-swift-tokens.mjs from tokens.css and themes/*.css.',
    '// Do not edit by hand. Regenerate with: node bin/emit-swift-tokens.mjs',
    '',
    'import Foundation',
    '#if canImport(SwiftUI)',
    'import SwiftUI',
    '#endif',
    '',
    'public struct VersevaRGBA: Sendable, Equatable, Hashable {',
    '  public let r: Double',
    '  public let g: Double',
    '  public let b: Double',
    '  public let a: Double',
    '',
    '  public init(r: Double, g: Double, b: Double, a: Double = 1.0) {',
    '    self.r = r',
    '    self.g = g',
    '    self.b = b',
    '    self.a = a',
    '  }',
    '}',
    '',
    '#if canImport(SwiftUI)',
    'public extension VersevaRGBA {',
    '  var color: Color {',
    '    Color(.sRGB, red: r, green: g, blue: b, opacity: a)',
    '  }',
    '}',
    '#endif',
    '',
    'public struct VersevaColorPair: Sendable, Equatable, Hashable {',
    '  public let dark: VersevaRGBA',
    '  public let light: VersevaRGBA',
    '',
    '  public init(dark: VersevaRGBA, light: VersevaRGBA) {',
    '    self.dark = dark',
    '    self.light = light',
    '  }',
    '}',
    '',
    'public struct VersevaCubicBezier: Sendable, Equatable, Hashable {',
    '  public let x1: Double',
    '  public let y1: Double',
    '  public let x2: Double',
    '  public let y2: Double',
    '',
    '  public init(x1: Double, y1: Double, x2: Double, y2: Double) {',
    '    self.x1 = x1',
    '    self.y1 = y1',
    '    self.x2 = x2',
    '    self.y2 = y2',
    '  }',
    '}',
    '',
    'public struct VersevaShadow: Sendable, Equatable, Hashable {',
    '  public let y: Double',
    '  public let radius: Double',
    '  public let color: VersevaRGBA',
    '',
    '  public init(y: Double, radius: Double, color: VersevaRGBA) {',
    '    self.y = y',
    '    self.radius = radius',
    '    self.color = color',
    '  }',
    '}',
    '',
    'public struct VersevaShadowPair: Sendable, Equatable, Hashable {',
    '  public let dark: VersevaShadow',
    '  public let light: VersevaShadow',
    '',
    '  public init(dark: VersevaShadow, light: VersevaShadow) {',
    '    self.dark = dark',
    '    self.light = light',
    '  }',
    '}',
    '',
    'public struct VersevaTactileProfile: Sendable, Equatable, Hashable {',
    '  public let pressScale: Double',
    '  public let iconScale: Double',
    '  public let shake: Double',
    '',
    '  public init(pressScale: Double, iconScale: Double, shake: Double) {',
    '    self.pressScale = pressScale',
    '    self.iconScale = iconScale',
    '    self.shake = shake',
    '  }',
    '}',
    '',
    'public struct VersevaColorPalette: Sendable, Equatable, Hashable {',
    ...colorTokens.map((name) => `  public let ${swiftIdent(name)}: VersevaColorPair`),
    '',
    '  public init(',
    ...colorTokens.map((name, idx) => `    ${swiftIdent(name)}: VersevaColorPair${idx === colorTokens.length - 1 ? '' : ','}`),
    '  ) {',
    ...colorTokens.map((name) => `    self.${swiftIdent(name)} = ${swiftIdent(name)}`),
    '  }',
    '}',
    '',
    'public enum VersevaTheme: String, CaseIterable, Sendable {',
    ...themeNames.map((t) => `  case ${swiftIdent(t)} = "${t}"`),
    '',
    '  public var colors: VersevaColorPalette {',
    '    switch self {',
    ...themeNames.map((t) => `    case .${swiftIdent(t)}: return VersevaPalettes.${swiftIdent(t)}`),
    '    }',
    '  }',
    '}',
    '',
    'public enum VersevaPalettes {',
  ];

  for (const theme of themeNames) {
    const dark = resolved.themes[theme].dark;
    const light = resolved.themes[theme].light;
    lines.push(`  public static let ${swiftIdent(theme)} = VersevaColorPalette(`);
    colorTokens.forEach((name, idx) => {
      const comma = idx === colorTokens.length - 1 ? '' : ',';
      const d = dark[name]?.type === 'color' ? dark[name] : sigDark[name];
      const l = light[name]?.type === 'color' ? light[name] : sigLight[name];
      lines.push(`    ${swiftIdent(name)}: VersevaColorPair(dark: ${fmtRgba(d)}, light: ${fmtRgba(l)})${comma}`);
    });
    lines.push('  )');
  }
  lines.push('}', '');

  lines.push('public enum VersevaSpacing {');
  for (const name of spacingTokens) {
    lines.push(`  public static let ${swiftIdent(name)}: Double = ${fmt(parsePx(sigDark[name]))}`);
  }
  lines.push('}', '');

  lines.push('public enum VersevaRadius {');
  for (const name of radiusTokens) {
    lines.push(`  public static let ${swiftIdent(name)}: Double = ${fmt(parsePx(sigDark[name]))}`);
    if (name === 'r-bento' && rInnerPx !== null) {
      lines.push(`  public static let rInner: Double = ${fmt(rInnerPx)}`);
    }
  }
  if (!radiusTokens.includes('r-bento') && rInnerPx !== null) {
    lines.push(`  public static let rInner: Double = ${fmt(rInnerPx)}`);
  }
  lines.push('}', '');

  lines.push('public enum VersevaMotion {');
  for (const name of durTokens) {
    lines.push(`  public static let ${swiftIdent(name)}: Double = ${fmt(parseMsToSeconds(sigDark[name]))}`);
  }
  for (const name of easeTokens) {
    const [x1, y1, x2, y2] = parseCubicBezier(sigDark[name]);
    lines.push(`  public static let ${swiftIdent(name)} = VersevaCubicBezier(x1: ${fmt(x1)}, y1: ${fmt(y1)}, x2: ${fmt(x2)}, y2: ${fmt(y2)})`);
  }
  lines.push('}', '');

  lines.push('public enum VersevaElevation {');
  for (const name of shadowTokens) {
    const sd = parseShadow(sigDark[name]);
    const sl = parseShadow(sigLight[name]);
    const fmtS = (s) => `VersevaShadow(y: ${fmt(s.y)}, radius: ${fmt(s.radius)}, color: ${fmtRgba(s.color)})`;
    lines.push(`  public static let ${swiftIdent(name)} = VersevaShadowPair(dark: ${fmtS(sd)}, light: ${fmtS(sl)})`);
  }
  lines.push('}', '');

  if (hasTactile) {
    const fmtT = (t) => `VersevaTactileProfile(pressScale: ${fmt(t.pressScale)}, iconScale: ${fmt(t.iconScale)}, shake: ${fmt(t.shake)})`;
    lines.push('public enum VersevaTactile {');
    lines.push(`  public static let pressScale: Double = ${fmt(standardTactile.pressScale)}`);
    lines.push(`  public static let iconScale: Double = ${fmt(standardTactile.iconScale)}`);
    lines.push(`  public static let shake: Double = ${fmt(standardTactile.shake)}`);
    lines.push(`  public static let standard = ${fmtT(standardTactile)}`);
    lines.push(`  public static let subtle = ${fmtT(subtleTactile)}`);
    lines.push(`  public static let expressive = ${fmtT(expressiveTactile)}`);
    lines.push('}', '');
  }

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
    console.error('emit-swift-tokens: --tokens and --out need a value');
    process.exit(2);
  }
  if (extras.length > 0) {
    console.error('usage: node bin/emit-swift-tokens.mjs [--tokens <tokens.css> ...] [--out <file.swift>] [--stdout] [--check]');
    process.exit(2);
  }
  let tokens = givenTokens;
  if (tokens.length === 0) {
    const themesDir = path.join(pkgRoot, 'themes');
    const themes = fs.readdirSync(themesDir).filter((f) => f.endsWith('.css')).sort();
    tokens = [path.join(pkgRoot, 'tokens.css'), ...themes.map((f) => path.join(themesDir, f))];
  }
  for (const p of tokens) {
    if (!fs.existsSync(p)) { console.error(`emit-swift-tokens: no such file: ${p}`); process.exit(2); }
  }
  let resolved;
  const cssTexts = tokens.map((p) => fs.readFileSync(p, 'utf8'));
  try {
    resolved = resolveTokens(cssTexts, tokens);
  } catch (e) {
    console.error(`emit-swift-tokens: ${e.message}`);
    process.exit(1);
  }
  if (resolved.unresolved.length > 0) {
    console.error(`emit-swift-tokens: ${resolved.unresolved.length} unresolved token value(s)`);
    process.exit(1);
  }
  const swift = emitSwiftTokens(resolved, { cssTexts });
  if (stdout) {
    process.stdout.write(swift);
    process.exit(0);
  }
  if (check) {
    if (!fs.existsSync(out)) {
      console.error(`emit-swift-tokens: ${out} is missing; regenerate with: node bin/emit-swift-tokens.mjs`);
      process.exit(1);
    }
    const current = fs.readFileSync(out, 'utf8');
    if (current !== swift) {
      console.error(`emit-swift-tokens: ${out} drifted from tokens.css / themes/*.css; regenerate with: node bin/emit-swift-tokens.mjs`);
      process.exit(1);
    }
    console.log(`emit-swift-tokens: clean (${out} matches resolved tokens)`);
    process.exit(0);
  }
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, swift);
  console.log(`emit-swift-tokens: wrote ${out} (${Object.keys(resolved.themes).length} themes)`);
}
