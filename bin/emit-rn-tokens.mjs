#!/usr/bin/env node
/**
 * emit-rn-tokens.mjs: zero-dependency React Native TypeScript token emitter.
 * Consumes bin/token-resolver.mjs directly and emits deterministic TypeScript
 * (default: packages/react-native/src/tokens.generated.ts) covering:
 *   - Color palettes (all themes x dark/light, omitting web-only CSS gradient/nav
 *     mechanics per D12 Native Platform Boundary)
 *   - D12 native material tokens (solid fallbacks, quartz/obsidian well surfaces,
 *     blur tier constants for optional expo-glass-effect / expo-blur)
 *   - Spacing scale (--s-1..10, --row-h, --control-h; 1px = 1dp/pt)
 *   - Radius constants (--r-sm, --r-md, --r-bento, --r-lg, --r-btn, --r-pill)
 *   - Typography sizes, line-height ratios, and weights
 *   - Motion durations (ms), cubic-bezier curves, and critically damped springs
 *   - 5-Layer Tactile Haptics presets (subtle, crisp, expressive, reduced)
 *   - Elevation shadows (--e-1..3 for iOS shadow props + Android elevation)
 *
 * Usage:
 *   node bin/emit-rn-tokens.mjs [--tokens <tokens.css> [--tokens <theme.css>]...]
 *                               [--out <file.ts>] [--stdout] [--check]
 *
 * --check exits 0 when the output file matches byte-for-byte, 1 on drift or missing file.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseColor, resolveTokens, SIGNATURE } from './token-resolver.mjs';

const pkgRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const DEFAULT_OUT = path.join(pkgRoot, 'packages', 'react-native', 'src', 'tokens.generated.ts');

/* Web-only CSS material tokens omitted from the D12 platform-invariant craft color palette. */
const NATIVE_EXCLUDED_COLOR_RE = /^(?:z0-|glass-|nav-|accent-bloom|surface-body)/;

const ANDROID_ELEVATION = { 'e-1': 1, 'e-2': 4, 'e-3': 10 };

export function rnIdent(tokenName) {
  const camel = tokenName
    .replace(/[^a-zA-Z0-9]+(.)/g, (_, ch) => ch.toUpperCase())
    .replace(/[^a-zA-Z0-9]/g, '');
  return /^[0-9]/.test(camel) ? `t${camel}` : camel;
}

const fmtNum = (n) => {
  const rounded = Number(n.toFixed(4));
  return Object.is(rounded, -0) ? '0' : String(rounded);
};

function toHex2(n) {
  return Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0').toUpperCase();
}

export function formatColor(color) {
  if (!color || color.type !== 'color') return 'transparent';
  const { r, g, b, a } = color;
  if (a === 0 && r === 0 && g === 0 && b === 0) return 'transparent';
  if (a >= 1) return `#${toHex2(r)}${toHex2(g)}${toHex2(b)}`;
  return `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${fmtNum(a)})`;
}

function parsePx(token) {
  if (!token || token.type !== 'string') return null;
  const m = token.value.trim().match(/^(-?\d+(?:\.\d+)?)px$/);
  return m ? parseFloat(m[1]) : null;
}

function parseRemOrClampPx(token) {
  if (!token || token.type !== 'string') return null;
  const v = token.value.trim();
  const rem = v.match(/^(\d+(?:\.\d+)?)rem$/);
  if (rem) return Number((parseFloat(rem[1]) * 16).toFixed(2));
  const px = v.match(/^(\d+(?:\.\d+)?)px$/);
  if (px) return parseFloat(px[1]);
  const clamp = v.match(/^clamp\(\s*(\d+(?:\.\d+)?)(rem|px)/);
  if (clamp) {
    const val = parseFloat(clamp[1]);
    return Number((clamp[2] === 'rem' ? val * 16 : val).toFixed(2));
  }
  return null;
}

function parsePlainNumber(token) {
  if (!token || token.type !== 'string') return null;
  const m = token.value.trim().match(/^([+-]?\d+(?:\.\d+)?)$/);
  return m ? parseFloat(m[1]) : null;
}

function parseMs(token) {
  if (!token || token.type !== 'string') return null;
  const ms = token.value.trim().match(/^(\d+(?:\.\d+)?)ms$/);
  if (ms) return parseFloat(ms[1]);
  const sec = token.value.trim().match(/^(\d+(?:\.\d+)?)s$/);
  return sec ? parseFloat(sec[1]) * 1000 : null;
}

function parseCubicBezier(token) {
  if (!token || token.type !== 'string') return null;
  const m = token.value
    .trim()
    .match(/^cubic-bezier\(\s*([+-]?\d*\.?\d+)\s*,\s*([+-]?\d*\.?\d+)\s*,\s*([+-]?\d*\.?\d+)\s*,\s*([+-]?\d*\.?\d+)\s*\)$/);
  if (!m) return null;
  return m.slice(1, 5).map(parseFloat);
}

function parseShadow(token) {
  if (!token || token.type !== 'string') return null;
  const first = token.value.split(/,(?![^(]*\))/)[0].trim();
  const colorMatch = first.match(/(rgba?\([^)]+\)|hsla?\([^)]+\)|oklch\([^)]+\)|#[0-9a-fA-F]{3,8})\s*$/);
  if (!colorMatch) return null;
  const color = parseColor(colorMatch[1]);
  if (!color) return null;
  const nums = [...first.slice(0, colorMatch.index).matchAll(/(-?\d+(?:\.\d+)?)(?:px)?/g)].map((m) => parseFloat(m[1]));
  if (nums.length < 3) return null;
  return {
    width: nums[0],
    height: nums[1],
    radius: Math.max(0, nums[2]) / 2,
    opacity: Number(color.a.toFixed(4)),
    colorHex: `#${toHex2(color.r)}${toHex2(color.g)}${toHex2(color.b)}`,
  };
}

/** Parse [data-tactile="subtle"] and [data-tactile="expressive"] blocks from tokens.css when available. */
function parseTactileOverrides(rawCss, modeName, fallback) {
  if (!rawCss) return fallback;
  const re = new RegExp(`\\[data-tactile=["']?${modeName}["']?\\]\\s*\\{([^}]*)\\}`, 'i');
  const m = rawCss.match(re);
  if (!m) return fallback;
  const body = m[1];
  const getNum = (prop, def) => {
    const pm = body.match(new RegExp(`--${prop}\\s*:\\s*([+-]?\\d+(?:\\.\\d+)?)(?:px)?`));
    return pm ? parseFloat(pm[1]) : def;
  };
  return {
    pressScale: getNum('tactile-press-scale', fallback.pressScale),
    iconScale: getNum('tactile-icon-scale', fallback.iconScale),
    shakePx: getNum('tactile-shake', fallback.shakePx),
  };
}

function nearestRnFontWeight(weight) {
  const clamped = Math.max(100, Math.min(900, Math.round(weight / 100) * 100));
  return String(clamped);
}

/** Generate deterministic React Native TypeScript token declarations from `resolveTokens()` output. */
export function emitRnTokens(resolved, rawTokensCss = '') {
  if (!resolved?.themes?.[SIGNATURE]?.dark || !resolved?.themes?.[SIGNATURE]?.light) {
    throw new Error('emit-rn-tokens: resolved output is missing signature dark/light themes');
  }
  const sigDark = resolved.themes[SIGNATURE].dark;
  const sigLight = resolved.themes[SIGNATURE].light;

  const themeNames = [SIGNATURE, ...Object.keys(resolved.themes).filter((t) => t !== SIGNATURE).sort()];

  const colorTokens = Object.keys(sigDark)
    .filter((name) => !NATIVE_EXCLUDED_COLOR_RE.test(name) && sigDark[name]?.type === 'color' && sigLight[name]?.type === 'color')
    .sort();

  const spacingTokens = Object.keys(sigDark)
    .filter((name) => /^s-\d+$/.test(name) && parsePx(sigDark[name]) !== null)
    .sort((a, b) => Number(a.slice(2)) - Number(b.slice(2)));
  const rowH = parsePx(sigDark['row-h']) ?? 44;
  const controlH = parsePx(sigDark['control-h']) ?? 40;

  const radiusMap = [
    ['sm', 'r-sm'],
    ['md', 'r-md'],
    ['bento', 'r-bento'],
    ['lg', 'r-lg'],
    ['btn', 'r-btn'],
    ['pill', 'r-pill'],
  ].filter(([, cssName]) => parsePx(sigDark[cssName]) !== null);
  const rBentoPx = parsePx(sigDark['r-bento']);
  const s2Px = parsePx(sigDark['s-2']);
  const rInnerPx = rBentoPx !== null && s2Px !== null ? Math.max(rBentoPx / 2, rBentoPx - s2Px) : null;

  const durTokens = Object.keys(sigDark)
    .filter((name) => (name.startsWith('dur-') || name.startsWith('stagger-')) && parseMs(sigDark[name]) !== null)
    .sort();

  const easeTokens = Object.keys(sigDark)
    .filter((name) => name.startsWith('ease-') && parseCubicBezier(sigDark[name]) !== null)
    .sort();

  const shadowTokens = ['e-1', 'e-2', 'e-3'].filter(
    (name) => parseShadow(sigDark[name]) !== null && parseShadow(sigLight[name]) !== null,
  );

  const glassBlurBase = parsePx(sigDark['glass-blur']) ?? 20;

  const crispTactile = {
    pressScale: parsePlainNumber(sigDark['tactile-press-scale']) ?? 0.972,
    iconScale: parsePlainNumber(sigDark['tactile-icon-scale']) ?? 0.92,
    shakePx: parsePx(sigDark['tactile-shake']) ?? 4,
  };
  const subtleTactile = parseTactileOverrides(rawTokensCss, 'subtle', {
    pressScale: 0.986,
    iconScale: 0.96,
    shakePx: 2.5,
  });
  const expressiveTactile = parseTactileOverrides(rawTokensCss, 'expressive', {
    pressScale: 0.955,
    iconScale: 0.89,
    shakePx: 5.5,
  });

  const disabledOpacity = parsePlainNumber(sigDark['disabled-opacity']) ?? 0.48;

  const fontSizeEntries = [
    ['display', 'fs-display'],
    ['h1', 'fs-h1'],
    ['h2', 'fs-h2'],
    ['h3', 'fs-h3'],
    ['bodyLg', 'fs-body-lg'],
    ['body', 'fs-body'],
    ['ui', 'fs-ui'],
    ['sm', 'fs-sm'],
    ['xs', 'fs-xs'],
    ['caption', 'fs-caption'],
    ['label', 'fs-label'],
    ['micro', 'fs-micro'],
  ].map(([key, cssName]) => [key, parseRemOrClampPx(sigDark[cssName]) ?? 14]);

  const lineHeightEntries = [
    ['display', 'lh-display'],
    ['h1', 'lh-h1'],
    ['h2', 'lh-h2'],
    ['h3', 'lh-h3'],
    ['bodyLg', 'lh-body-lg'],
    ['body', 'lh-body'],
    ['ui', 'lh-ui'],
    ['sm', 'lh-sm'],
    ['caption', 'lh-caption'],
    ['label', 'lh-label'],
  ].map(([key, cssName]) => [key, parsePlainNumber(sigDark[cssName]) ?? 1.4]);

  const displayWeightNum = parsePlainNumber(sigDark['display-weight']) ?? 650;
  const headingWeightNum = parsePlainNumber(sigDark['heading-weight']) ?? 620;
  const btnWeightNum = parsePlainNumber(sigDark['btn-weight']) ?? 600;

  const materialColor = (modeTokens, name, fallbackName) => {
    const tok = modeTokens[name]?.type === 'color' ? modeTokens[name] : modeTokens[fallbackName];
    return formatColor(tok);
  };

  const lines = [
    '// Generated by bin/emit-rn-tokens.mjs from tokens.css and themes/*.css.',
    '// Do not edit by hand. Regenerate with: node bin/emit-rn-tokens.mjs',
    '',
    `export const VERSEVA_THEME_NAMES = [${themeNames.map((t) => `'${t}'`).join(', ')}] as const;`,
    'export type VersevaThemeName = (typeof VERSEVA_THEME_NAMES)[number];',
    "export type VersevaColorMode = 'dark' | 'light';",
    "export type VersevaTactileIntensity = 'subtle' | 'crisp' | 'expressive';",
    '',
    'export interface VersevaColorPalette {',
    ...colorTokens.map((name) => `  readonly ${rnIdent(name)}: string;`),
    '}',
    '',
    'export interface VersevaMaterialTokens {',
    '  readonly z1Solid: string;',
    '  readonly z2Solid: string;',
    '  readonly z1Tint: string;',
    '  readonly z1Border: string;',
    '  readonly z1BorderHover: string;',
    '  readonly z2Border: string;',
    '  readonly pillBorder: string;',
    '  readonly glassBorder: string;',
    '  readonly well: string;',
    '  readonly wellBorder: string;',
    '  readonly wellNested: string;',
    '  readonly wellNestedBorder: string;',
    '  readonly wellSolid: string;',
    '  readonly wellNestedSolid: string;',
    '  readonly blurZ1: number;',
    '  readonly blurZ2: number;',
    '  readonly blurPill: number;',
    '}',
    '',
    'export interface VersevaShadow {',
    '  readonly shadowColor: string;',
    '  readonly shadowOffset: { readonly width: number; readonly height: number };',
    '  readonly shadowOpacity: number;',
    '  readonly shadowRadius: number;',
    '  readonly elevation: number;',
    '}',
    '',
    'export interface VersevaElevationScale {',
    '  readonly e1: VersevaShadow;',
    '  readonly e2: VersevaShadow;',
    '  readonly e3: VersevaShadow;',
    '}',
    '',
    'export interface VersevaTactileProfile {',
    '  readonly pressScale: number;',
    '  readonly iconScale: number;',
    '  readonly shakePx: number;',
    '}',
    '',
    'export type VersevaCubicBezier = readonly [number, number, number, number];',
    '',
    'export const VERSEVA_THEMES: Readonly<Record<VersevaThemeName, Readonly<Record<VersevaColorMode, VersevaColorPalette>>>> = {',
  ];

  for (const theme of themeNames) {
    lines.push(`  ${rnIdent(theme)}: {`);
    for (const mode of ['dark', 'light']) {
      const modeTokens = resolved.themes[theme][mode];
      const sigTokens = mode === 'dark' ? sigDark : sigLight;
      lines.push(`    ${mode}: {`);
      for (const name of colorTokens) {
        const val = modeTokens[name]?.type === 'color' ? modeTokens[name] : sigTokens[name];
        lines.push(`      ${rnIdent(name)}: '${formatColor(val)}', // hex-ok: emitted from tokens.css`);
      }
      lines.push('    },');
    }
    lines.push('  },');
  }
  lines.push('} as const;', '');

  lines.push('export const VERSEVA_MATERIALS: Readonly<Record<VersevaColorMode, VersevaMaterialTokens>> = {');
  for (const mode of ['dark', 'light']) {
    const mt = mode === 'dark' ? sigDark : sigLight;
    lines.push(`  ${mode}: {`);
    lines.push(`    z1Solid: '${materialColor(mt, 'glass-z1-solid', 'surface')}', // hex-ok: emitted from tokens.css`);
    lines.push(`    z2Solid: '${materialColor(mt, 'glass-z2-solid', 'surface-2')}', // hex-ok: emitted from tokens.css`);
    lines.push(`    z1Tint: '${materialColor(mt, 'glass-fill-3', 'surface')}', // hex-ok: emitted from tokens.css`);
    lines.push(`    z1Border: '${materialColor(mt, 'glass-z1-border', 'hairline')}', // hex-ok: emitted from tokens.css`);
    lines.push(`    z1BorderHover: '${materialColor(mt, 'glass-z1-border-hover', 'hairline-strong')}', // hex-ok: emitted from tokens.css`);
    lines.push(`    z2Border: '${materialColor(mt, 'glass-z2-border', 'hairline-strong')}', // hex-ok: emitted from tokens.css`);
    lines.push(`    pillBorder: '${materialColor(mt, 'glass-pill-border', 'hairline-strong')}', // hex-ok: emitted from tokens.css`);
    lines.push(`    glassBorder: '${materialColor(mt, 'glass-border', 'hairline')}', // hex-ok: emitted from tokens.css`);
    lines.push(`    well: '${materialColor(mt, 'glass-well', 'surface')}', // hex-ok: emitted from tokens.css`);
    lines.push(`    wellBorder: '${materialColor(mt, 'glass-well-border', 'hairline')}', // hex-ok: emitted from tokens.css`);
    lines.push(`    wellNested: '${materialColor(mt, 'glass-well-nested', 'surface-2')}', // hex-ok: emitted from tokens.css`);
    lines.push(`    wellNestedBorder: '${materialColor(mt, 'glass-well-nested-border', 'hairline')}', // hex-ok: emitted from tokens.css`);
    lines.push(`    wellSolid: '${materialColor(mt, 'surface', 'bg')}', // hex-ok: emitted from tokens.css`);
    lines.push(`    wellNestedSolid: '${materialColor(mt, 'surface-2', 'surface')}', // hex-ok: emitted from tokens.css`);
    lines.push(`    blurZ1: ${fmtNum(glassBlurBase)},`);
    lines.push(`    blurZ2: ${fmtNum(glassBlurBase * 1.5)},`);
    lines.push(`    blurPill: ${fmtNum(glassBlurBase * 0.6)},`);
    lines.push('  },');
  }
  lines.push('} as const;', '');

  lines.push('export const VERSEVA_SPACING = {');
  for (const name of spacingTokens) {
    lines.push(`  ${rnIdent(name)}: ${fmtNum(parsePx(sigDark[name]))},`);
  }
  lines.push(`  rowH: ${fmtNum(rowH)},`);
  lines.push(`  controlH: ${fmtNum(controlH)},`);
  lines.push('} as const;', '');

  lines.push('export const VERSEVA_RADIUS = {');
  for (const [key, cssName] of radiusMap) {
    lines.push(`  ${key}: ${fmtNum(parsePx(sigDark[cssName]))},`);
    if (key === 'bento' && rInnerPx !== null) {
      lines.push(`  inner: ${fmtNum(rInnerPx)},`);
    }
  }
  lines.push('} as const;', '');

  lines.push('export const VERSEVA_TYPOGRAPHY = {');
  lines.push('  size: {');
  for (const [key, val] of fontSizeEntries) {
    lines.push(`    ${key}: ${fmtNum(val)},`);
  }
  lines.push('  },');
  lines.push('  lineHeight: {');
  for (const [key, val] of lineHeightEntries) {
    lines.push(`    ${key}: ${fmtNum(val)},`);
  }
  lines.push('  },');
  lines.push('  weight: {');
  lines.push(`    display: '${nearestRnFontWeight(displayWeightNum)}' as const,`);
  lines.push(`    heading: '${nearestRnFontWeight(headingWeightNum)}' as const,`);
  lines.push(`    button: '${nearestRnFontWeight(btnWeightNum)}' as const,`);
  lines.push(`    displayNumeric: ${fmtNum(displayWeightNum)},`);
  lines.push(`    headingNumeric: ${fmtNum(headingWeightNum)},`);
  lines.push(`    buttonNumeric: ${fmtNum(btnWeightNum)},`);
  lines.push('  },');
  lines.push('} as const;', '');

  lines.push('export const VERSEVA_MOTION = {');
  lines.push('  durations: {');
  for (const name of durTokens) {
    lines.push(`    ${rnIdent(name)}: ${fmtNum(parseMs(sigDark[name]))},`);
  }
  lines.push('  },');
  lines.push('  easing: {');
  for (const name of easeTokens) {
    const [x1, y1, x2, y2] = parseCubicBezier(sigDark[name]);
    const shortName = rnIdent(name.replace(/^ease-/, ''));
    lines.push(`    ${shortName}: [${fmtNum(x1)}, ${fmtNum(y1)}, ${fmtNum(x2)}, ${fmtNum(y2)}] as VersevaCubicBezier,`);
  }
  lines.push('  },');
  lines.push('  spring: {');
  lines.push('    snappy: { stiffness: 420, damping: 32, mass: 1 },');
  lines.push('    gentle: { stiffness: 260, damping: 28, mass: 1 },');
  lines.push('  },');
  lines.push('} as const;', '');

  lines.push('export const VERSEVA_TACTILE: Readonly<Record<VersevaTactileIntensity | \'reduced\', VersevaTactileProfile>> = {');
  lines.push(`  subtle: { pressScale: ${fmtNum(subtleTactile.pressScale)}, iconScale: ${fmtNum(subtleTactile.iconScale)}, shakePx: ${fmtNum(subtleTactile.shakePx)} },`);
  lines.push(`  crisp: { pressScale: ${fmtNum(crispTactile.pressScale)}, iconScale: ${fmtNum(crispTactile.iconScale)}, shakePx: ${fmtNum(crispTactile.shakePx)} },`);
  lines.push(`  expressive: { pressScale: ${fmtNum(expressiveTactile.pressScale)}, iconScale: ${fmtNum(expressiveTactile.iconScale)}, shakePx: ${fmtNum(expressiveTactile.shakePx)} },`);
  lines.push('  reduced: { pressScale: 1, iconScale: 1, shakePx: 0 },');
  lines.push('} as const;', '');

  lines.push('export const VERSEVA_ELEVATION: Readonly<Record<VersevaColorMode, VersevaElevationScale>> = {');
  for (const mode of ['dark', 'light']) {
    const src = mode === 'dark' ? sigDark : sigLight;
    lines.push(`  ${mode}: {`);
    for (const name of shadowTokens) {
      const s = parseShadow(src[name]);
      lines.push(
        `    ${rnIdent(name)}: { shadowColor: '${s.colorHex}', shadowOffset: { width: ${fmtNum(s.width)}, height: ${fmtNum(s.height)} }, shadowOpacity: ${fmtNum(s.opacity)}, shadowRadius: ${fmtNum(s.radius)}, elevation: ${ANDROID_ELEVATION[name] ?? 2} }, // hex-ok: emitted from tokens.css`,
      );
    }
    lines.push('  },');
  }
  lines.push('} as const;', '');

  lines.push('export const VERSEVA_OPACITY = {');
  lines.push(`  disabled: ${fmtNum(disabledOpacity)},`);
  lines.push('} as const;', '');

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
    console.error('emit-rn-tokens: --tokens and --out need a value');
    process.exit(2);
  }
  if (extras.length > 0) {
    console.error('usage: node bin/emit-rn-tokens.mjs [--tokens <tokens.css> ...] [--out <file.ts>] [--stdout] [--check]');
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
      console.error(`emit-rn-tokens: no such file: ${p}`);
      process.exit(2);
    }
  }
  const cssTexts = tokens.map((p) => fs.readFileSync(p, 'utf8'));
  let resolved;
  try {
    resolved = resolveTokens(cssTexts, tokens);
  } catch (e) {
    console.error(`emit-rn-tokens: ${e.message}`);
    process.exit(1);
  }
  if (resolved.unresolved.length > 0) {
    console.error(`emit-rn-tokens: ${resolved.unresolved.length} unresolved token value(s)`);
    process.exit(1);
  }
  const output = emitRnTokens(resolved, cssTexts[0] ?? '');
  if (stdout) {
    process.stdout.write(output);
    process.exit(0);
  }
  if (check) {
    if (!fs.existsSync(out)) {
      console.error(`emit-rn-tokens: ${out} is missing; regenerate with: node bin/emit-rn-tokens.mjs`);
      process.exit(1);
    }
    const current = fs.readFileSync(out, 'utf8');
    if (current !== output) {
      console.error(`emit-rn-tokens: ${out} drifted from tokens.css / themes/*.css; regenerate with: node bin/emit-rn-tokens.mjs`);
      process.exit(1);
    }
    console.log(`emit-rn-tokens: clean (${out} matches resolved tokens)`);
    process.exit(0);
  }
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, output);
  console.log(`emit-rn-tokens: wrote ${out} (${Object.keys(resolved.themes).length} themes)`);
}
