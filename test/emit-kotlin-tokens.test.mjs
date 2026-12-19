import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { emitKotlinTokens, kotlinIdent, toArgbHexLiteral } from '../bin/emit-kotlin-tokens.mjs';
import { resolveTokens, SIGNATURE } from '../bin/token-resolver.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, '..');
const bin = path.join(root, 'bin', 'emit-kotlin-tokens.mjs');
const kotlinRoot = path.join(root, 'kotlin');
const generatedKtPath = path.join(
  kotlinRoot,
  'src',
  'main',
  'kotlin',
  'com',
  'verseva',
  'design',
  'Tokens.generated.kt',
);

const read = (...p) => fs.readFileSync(path.join(root, ...p), 'utf8');
const themeFiles = fs.readdirSync(path.join(root, 'themes')).filter((f) => f.endsWith('.css')).sort();

function walkKtFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkKtFiles(full));
    else if (entry.isFile() && entry.name.endsWith('.kt')) out.push(full);
  }
  return out.sort();
}

function srgbLinear(byteVal) {
  const c = byteVal / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function argbToRgba(argb) {
  return {
    a: ((argb >>> 24) & 0xff) / 255,
    r: (argb >>> 16) & 0xff,
    g: (argb >>> 8) & 0xff,
    b: argb & 0xff,
  };
}

function compositeRgba(fg, bg) {
  const outA = fg.a + bg.a * (1 - fg.a);
  if (outA <= 0) return { r: 0, g: 0, b: 0, a: 0 };
  return {
    r: Math.round((fg.r * fg.a + bg.r * bg.a * (1 - fg.a)) / outA),
    g: Math.round((fg.g * fg.a + bg.g * bg.a * (1 - fg.a)) / outA),
    b: Math.round((fg.b * fg.a + bg.b * bg.a * (1 - fg.a)) / outA),
    a: outA,
  };
}

function luminance(rgb) {
  return 0.2126 * srgbLinear(rgb.r) + 0.7152 * srgbLinear(rgb.g) + 0.0722 * srgbLinear(rgb.b);
}

function contrastFromArgb(fgArgb, bgArgb) {
  const bg = argbToRgba(bgArgb);
  const fgRaw = argbToRgba(fgArgb);
  const fg = fgRaw.a < 1 ? compositeRgba(fgRaw, bg) : fgRaw;
  const l1 = luminance(fg);
  const l2 = luminance(bg);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

/** Parse emitted theme/mode ARGB map from Tokens.generated.kt. */
function parseEmittedPalettes(ktSource) {
  const result = {};
  const themeRe = /val\s+(\w+):\s+VersevaThemePalettes\s*=\s*VersevaThemePalettes\(\s*dark\s*=\s*VersevaPalette\(([\s\S]*?)\n\s{4}\),\s*light\s*=\s*VersevaPalette\(([\s\S]*?)\n\s{4}\),\s*\)/g;
  for (const m of ktSource.matchAll(themeRe)) {
    const [, themeName, darkBody, lightBody] = m;
    const parseBody = (body) => {
      const map = {};
      for (const prop of body.matchAll(/(\w+)\s*=\s*Color\(0x([0-9A-F]{8})L\)/g)) {
        map[prop[1]] = parseInt(prop[2], 16) >>> 0;
      }
      return map;
    };
    result[themeName] = { dark: parseBody(darkBody), light: parseBody(lightBody) };
  }
  return result;
}

/** Check balanced {}, (), [] outside strings, char literals, and line/block comments. */
function assertBalancedKotlinDelimiters(source, label) {
  const stack = [];
  const pairs = { '{': '}', '(': ')', '[': ']' };
  const closers = new Set(['}', ')', ']']);
  let i = 0;
  let line = 1;
  while (i < source.length) {
    const ch = source[i];
    const next = source[i + 1];
    if (ch === '\n') { line++; i++; continue; }
    if (ch === '/' && next === '/') {
      while (i < source.length && source[i] !== '\n') i++;
      continue;
    }
    if (ch === '/' && next === '*') {
      let depth = 1;
      i += 2;
      while (i < source.length && depth > 0) {
        if (source[i] === '\n') line++;
        if (source[i] === '/' && source[i + 1] === '*') { depth++; i += 2; continue; }
        if (source[i] === '*' && source[i + 1] === '/') { depth--; i += 2; continue; }
        i++;
      }
      assert.equal(depth, 0, `${label}: unclosed block comment`);
      continue;
    }
    if (ch === '"' && source[i + 1] === '"' && source[i + 2] === '"') {
      i += 3;
      while (i < source.length && !(source[i] === '"' && source[i + 1] === '"' && source[i + 2] === '"')) {
        if (source[i] === '\n') line++;
        i++;
      }
      i += 3;
      continue;
    }
    if (ch === '"') {
      i++;
      while (i < source.length && source[i] !== '"') {
        if (source[i] === '\\') i += 2;
        else { if (source[i] === '\n') line++; i++; }
      }
      assert.equal(source[i], '"', `${label}:${line}: unclosed string literal`);
      i++;
      continue;
    }
    if (ch === "'") {
      i++;
      if (source[i] === '\\') i += 2;
      else i++;
      assert.equal(source[i], "'", `${label}:${line}: unclosed char literal`);
      i++;
      continue;
    }
    if (pairs[ch]) {
      stack.push({ expected: pairs[ch], line });
    } else if (closers.has(ch)) {
      assert.ok(stack.length > 0, `${label}:${line}: unexpected '${ch}'`);
      const top = stack.pop();
      assert.equal(ch, top.expected, `${label}:${line}: expected '${top.expected}' (opened line ${top.line}), got '${ch}'`);
    }
    i++;
  }
  assert.equal(stack.length, 0, `${label}: unclosed delimiter(s): ${JSON.stringify(stack)}`);
}

test('kotlinIdent produces valid camelCase Kotlin identifiers and escapes keywords', () => {
  assert.equal(kotlinIdent('text-1'), 'text1');
  assert.equal(kotlinIdent('accent-ink'), 'accentInk');
  assert.equal(kotlinIdent('r-bento'), 'rBento');
  assert.equal(kotlinIdent('object'), '`object`');
  assert.equal(kotlinIdent('when'), '`when`');
});

test('emitKotlinTokens emits deterministic Kotlin + Compose source excluding D12 web-only tokens', () => {
  const cssTexts = [read('tokens.css'), ...themeFiles.map((f) => read('themes', f))];
  const resolved = resolveTokens(cssTexts);
  const a = emitKotlinTokens(resolved, cssTexts);
  const b = emitKotlinTokens(resolved, cssTexts);

  assert.equal(a, b, 'output must be deterministic');
  assert.doesNotMatch(a, /\u2014/, 'zero em dashes');
  assert.match(a, /^package com\.verseva\.design/m);
  assert.match(a, /data class VersevaColor\(val argb: Long\)/);
  assert.match(a, /data class VersevaPalette\(/);
  assert.match(a, /object VersevaPalettes/);
  assert.match(a, /object VersevaSpacing/);
  assert.match(a, /val s4: Dp = 16\.dp/);
  assert.match(a, /object VersevaRadius/);
  assert.match(a, /val rBento: Dp = 20\.dp/);
  assert.match(a, /val rInner: Dp = 12\.dp/);
  assert.match(a, /object VersevaMotion/);
  assert.match(a, /const val dur1: Int = 120/);
  assert.match(a, /CubicBezierEasing\(/);
  assert.match(a, /object VersevaTactile/);
  assert.match(a, /const val pressScale: Float = 0\.972f/);
  assert.match(a, /object VersevaElevation/);
  assert.match(a, /val e1: Dp = 1\.dp/);

  /* D12: web-only z0, glass, navshell, bloom, surface-body, and r-pill tokens are omitted */
  for (const excluded of [
    'z0Field',
    'glassFill3',
    'glassBorder',
    'glassZ1Fill',
    'glassZ1Solid',
    'glassZ2Solid',
    'glassWell',
    'glassGrain',
    'navMain',
    'accentBloom',
    'surfaceBody',
    'rPill',
  ]) {
    assert.ok(!a.includes(`val ${excluded}:`), `excluded token ${excluded} leaked into Kotlin`);
  }

  /* Checked-in Kotlin tokens file matches current emitter output byte-for-byte */
  const checkedIn = spawnSync(process.execPath, [bin, '--check'], { encoding: 'utf8' });
  assert.equal(checkedIn.status, 0, checkedIn.stderr);
});

test('emitted ARGB color parity holds across all 5 themes x dark/light including Snow #F6F7F8 and WCAG AA >= 4.5:1', () => {
  const cssTexts = [read('tokens.css'), ...themeFiles.map((f) => read('themes', f))];
  const resolved = resolveTokens(cssTexts);
  const ktSource = fs.readFileSync(generatedKtPath, 'utf8');
  const palettes = parseEmittedPalettes(ktSource);

  const expectedThemes = [SIGNATURE, ...themeFiles.map((f) => f.replace(/\.css$/, ''))];
  assert.equal(Object.keys(palettes).length, 5);
  for (const theme of expectedThemes) {
    assert.ok(palettes[theme], `missing emitted theme ${theme}`);
  }

  /* Studio Snow light & Dark Carbon background exact ARGB */
  assert.equal(palettes.signature.light.bg, 0xfff6f7f8);
  assert.equal(palettes.signature.dark.bg, 0xff070809);
  assert.equal(palettes.signature.light.surfaceSunken, 0xffeceef0);

  const excludedRe = /^(?:z0-|glass-|nav-|accent-bloom|surface-body)/;
  const sigDark = resolved.themes[SIGNATURE].dark;
  const sigLight = resolved.themes[SIGNATURE].light;
  const colorTokens = Object.keys(sigDark)
    .filter((k) => !excludedRe.test(k) && sigDark[k]?.type === 'color' && sigLight[k]?.type === 'color')
    .sort();

  for (const theme of expectedThemes) {
    for (const mode of ['dark', 'light']) {
      const expectedMode = resolved.themes[theme][mode];
      const fallbackMode = resolved.themes[SIGNATURE][mode];
      const actualMode = palettes[theme][mode];
      assert.equal(Object.keys(actualMode).length, colorTokens.length, `${theme}/${mode} token count mismatch`);

      for (const token of colorTokens) {
        const c = expectedMode[token]?.type === 'color' ? expectedMode[token] : fallbackMode[token];
        const expectedHex = toArgbHexLiteral(c);
        const expectedInt = parseInt(expectedHex.slice(2, 10), 16) >>> 0;
        const prop = kotlinIdent(token);
        assert.equal(actualMode[prop], expectedInt, `${theme}/${mode}.${prop} ARGB mismatch`);
      }

      /* WCAG AA >= 4.5:1 body & semantic pairs on emitted ARGB integers */
      const aaPairs = [
        ['text1', 'bg'],
        ['text1', 'surface'],
        ['text1', 'surface2'],
        ['text2', 'bg'],
        ['text2', 'surface'],
        ['text2', 'surface2'],
        ['text3', 'bg'],
        ['text3', 'surface'],
        ['text3', 'surface2'],
        ['accentInk', 'accent'],
        ['accentInk', 'accentHover'],
        ['dangerInk', 'dangerSolid'],
        ['success', 'bg'],
        ['success', 'surface'],
        ['warn', 'bg'],
        ['warn', 'surface'],
        ['danger', 'bg'],
        ['danger', 'surface'],
        ['info', 'bg'],
        ['info', 'surface'],
      ];
      for (const [fg, bg] of aaPairs) {
        const ratio = contrastFromArgb(actualMode[fg], actualMode[bg]);
        assert.ok(ratio >= 4.5, `${theme}/${mode} ${fg} on ${bg} contrast ${ratio.toFixed(2)} < 4.5`);
      }
    }
  }
});

test('all Kotlin sources have valid package declarations, balanced delimiters, zero hardcoded colors outside Tokens.generated.kt, and zero em dashes', () => {
  const ktFiles = walkKtFiles(path.join(kotlinRoot, 'src'));
  assert.ok(ktFiles.length >= 8, `expected at least 8 .kt files, found ${ktFiles.length}`);

  const gradleAndDocs = [
    path.join(kotlinRoot, 'settings.gradle.kts'),
    path.join(kotlinRoot, 'build.gradle.kts'),
    path.join(kotlinRoot, 'gradle.properties'),
    path.join(kotlinRoot, 'src', 'main', 'AndroidManifest.xml'),
    path.join(kotlinRoot, 'README.md'),
  ];

  for (const file of [...ktFiles, ...gradleAndDocs]) {
    assert.ok(fs.existsSync(file), `missing required file: ${file}`);
    const text = fs.readFileSync(file, 'utf8');
    assert.ok(!text.includes('\u2014'), `${path.relative(root, file)} contains an em dash`);
  }

  for (const file of ktFiles) {
    const rel = path.relative(root, file);
    const text = fs.readFileSync(file, 'utf8');
    assert.match(text, /^package com\.verseva\.design\b/m, `${rel}: missing package com.verseva.design`);
    assertBalancedKotlinDelimiters(text, rel);

    const isGenerated = path.resolve(file) === path.resolve(generatedKtPath);
    const isTest = rel.includes(`${path.sep}test${path.sep}`);
    if (!isGenerated && !isTest) {
      assert.doesNotMatch(
        text,
        /\bColor\(\s*0x[0-9a-fA-F]+/g,
        `${rel}: hardcoded ARGB Color(0x...) literal forbidden outside Tokens.generated.kt`,
      );
      assert.doesNotMatch(
        text,
        /\bColor\.(White|Black|Red|Blue|Green|Gray|DarkGray|LightGray|Cyan|Magenta|Yellow|Transparent)\b/g,
        `${rel}: hardcoded Color.<Named> literal forbidden; consume LocalVersevaPalette.current`,
      );
      assert.doesNotMatch(
        text,
        /#[0-9a-fA-F]{6}\b/g,
        `${rel}: hardcoded hex color forbidden outside Tokens.generated.kt`,
      );
    }
  }
});

test('CLI emits to --out, prints to --stdout, and --check detects missing and drifted files', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'verseva-kotlin-'));
  const out = path.join(dir, 'Tokens.generated.kt');
  try {
    const missing = spawnSync(process.execPath, [bin, '--out', out, '--check'], { encoding: 'utf8' });
    assert.equal(missing.status, 1);
    assert.match(missing.stderr, /is missing/);

    const wrote = execFileSync(process.execPath, [bin, '--out', out], { encoding: 'utf8' });
    assert.match(wrote, /wrote/);
    assert.ok(fs.existsSync(out));

    const stdout = execFileSync(process.execPath, [bin, '--stdout'], { encoding: 'utf8' });
    assert.equal(stdout, fs.readFileSync(out, 'utf8'));

    const clean = spawnSync(process.execPath, [bin, '--out', out, '--check'], { encoding: 'utf8' });
    assert.equal(clean.status, 0, clean.stderr);
    assert.match(clean.stdout, /clean/);

    fs.appendFileSync(out, '// manual drift\n');
    const drifted = spawnSync(process.execPath, [bin, '--out', out, '--check'], { encoding: 'utf8' });
    assert.equal(drifted.status, 1);
    assert.match(drifted.stderr, /drifted/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
