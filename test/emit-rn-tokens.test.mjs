import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { emitRnTokens, rnIdent } from '../bin/emit-rn-tokens.mjs';
import { parseColor, resolveTokens } from '../bin/token-resolver.mjs';
import { PAIRS } from '../bin/contrast-pairs.mjs';
import {
  VERSEVA_ELEVATION,
  VERSEVA_MATERIALS,
  VERSEVA_MOTION,
  VERSEVA_OPACITY,
  VERSEVA_RADIUS,
  VERSEVA_SPACING,
  VERSEVA_TACTILE,
  VERSEVA_THEME_NAMES,
  VERSEVA_THEMES,
  VERSEVA_TYPOGRAPHY,
} from '../packages/react-native/src/tokens.generated.ts';
import {
  concentricRadius,
  compareVersions,
  createMemoryStore,
  filterComboboxOptions,
  placeAll,
  readSeen,
  writeSeen,
} from '../packages/react-native/src/state.ts';
import {
  HAPTIC_PATTERNS,
  configureNativeHaptics,
  detectHapticBackend,
  setGlobalReducedMotion,
  triggerNativeHaptic,
} from '../packages/react-native/src/haptics.ts';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, '..');
const bin = path.join(root, 'bin', 'emit-rn-tokens.mjs');
const rnDir = path.join(root, 'packages', 'react-native');
const read = (...p) => fs.readFileSync(path.join(root, ...p), 'utf8');
const themeFiles = fs.readdirSync(path.join(root, 'themes')).filter((f) => f.endsWith('.css')).sort();

function relativeLuminance({ r, g, b }) {
  const lin = (v) => {
    const s = v / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

function compositeOver(fg, bg) {
  const a = fg.a;
  return {
    r: fg.r * a + bg.r * (1 - a),
    g: fg.g * a + bg.g * (1 - a),
    b: fg.b * a + bg.b * (1 - a),
    a: 1,
  };
}

function contrastRatio(c1, c2) {
  const l1 = relativeLuminance(c1);
  const l2 = relativeLuminance(c2);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

test('rnIdent produces camelCase TypeScript identifiers', () => {
  assert.equal(rnIdent('text-1'), 'text1');
  assert.equal(rnIdent('accent-ink'), 'accentInk');
  assert.equal(rnIdent('surface-sunken'), 'surfaceSunken');
});

test('emitRnTokens is deterministic, clean under --check, and has zero em dashes', () => {
  const tokensCss = read('tokens.css');
  const resolved = resolveTokens([tokensCss, ...themeFiles.map((f) => read('themes', f))]);
  const a = emitRnTokens(resolved, tokensCss);
  const b = emitRnTokens(resolved, tokensCss);
  assert.equal(a, b, 'emitter output must be deterministic');
  assert.doesNotMatch(a, /\u2014/, 'zero em dashes in generated RN tokens');

  const checkedIn = spawnSync(process.execPath, [bin, '--check'], { encoding: 'utf8' });
  assert.equal(checkedIn.status, 0, checkedIn.stderr);
  assert.match(checkedIn.stdout, /clean/);
});

test('CLI emits to --out and --check catches missing or drifted files', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'verseva-rn-'));
  const out = path.join(dir, 'tokens.generated.ts');
  try {
    const missing = spawnSync(process.execPath, [bin, '--out', out, '--check'], { encoding: 'utf8' });
    assert.equal(missing.status, 1);
    assert.match(missing.stderr, /is missing/);

    const wrote = execFileSync(process.execPath, [bin, '--out', out], { encoding: 'utf8' });
    assert.match(wrote, /wrote/);
    assert.ok(fs.existsSync(out));

    const clean = spawnSync(process.execPath, [bin, '--out', out, '--check'], { encoding: 'utf8' });
    assert.equal(clean.status, 0, clean.stderr);

    fs.appendFileSync(out, '// manual drift\n');
    const drifted = spawnSync(process.execPath, [bin, '--out', out, '--check'], { encoding: 'utf8' });
    assert.equal(drifted.status, 1);
    assert.match(drifted.stderr, /drifted/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('all 5 themes x dark/light preserve Studio Snow #F6F7F8, Dark #070809, and full token parity', () => {
  assert.deepEqual([...VERSEVA_THEME_NAMES], ['signature', 'cobalt', 'forest', 'slate', 'violet']);
  const baseKeys = Object.keys(VERSEVA_THEMES.signature.dark).sort();
  assert.ok(baseKeys.length >= 50, 'expected full craft color palette');

  for (const name of VERSEVA_THEME_NAMES) {
    const dark = VERSEVA_THEMES[name].dark;
    const light = VERSEVA_THEMES[name].light;
    assert.deepEqual(Object.keys(dark).sort(), baseKeys, `${name}.dark keys must match signature`);
    assert.deepEqual(Object.keys(light).sort(), baseKeys, `${name}.light keys must match signature`);
    assert.equal(dark.bg, '#070809', `${name}.dark.bg must be Dark Carbon #070809`);
    assert.equal(light.bg, '#F6F7F8', `${name}.light.bg must be Light Studio Snow #F6F7F8`);
  }

  /* Distinct brand accents across all 5 presets. */
  assert.equal(VERSEVA_THEMES.signature.dark.accent, '#D92B24');
  assert.equal(VERSEVA_THEMES.signature.light.accent, '#C42B21');
  assert.equal(VERSEVA_THEMES.cobalt.dark.accent, '#4D9FFF');
  assert.equal(VERSEVA_THEMES.cobalt.light.accent, '#1D4ED8');
  assert.equal(VERSEVA_THEMES.forest.dark.accent, '#3ECF8E');
  assert.equal(VERSEVA_THEMES.forest.light.accent, '#0E7A46');
  assert.equal(VERSEVA_THEMES.slate.dark.accent, '#9FB0C3');
  assert.equal(VERSEVA_THEMES.slate.light.accent, '#49566B');
  assert.equal(VERSEVA_THEMES.violet.dark.accent, '#A78BFA');
  assert.equal(VERSEVA_THEMES.violet.light.accent, '#6D28D9');

  /* Top-level matte quartz vs nested recess well tokens. */
  assert.equal(VERSEVA_MATERIALS.light.well, 'rgba(255, 255, 255, 0.88)');
  assert.equal(VERSEVA_MATERIALS.light.wellNested, 'rgba(15, 16, 19, 0.055)');
  assert.equal(VERSEVA_MATERIALS.dark.z1Solid, '#131417');
  assert.equal(VERSEVA_MATERIALS.light.z1Solid, '#F8F9FA');
  assert.equal(VERSEVA_MATERIALS.light.z2Solid, '#FFFFFF');
});

test('tactile presets, spacing, radius, motion, typography, and elevation match tokens.css', () => {
  assert.deepEqual(VERSEVA_TACTILE.crisp, { pressScale: 0.972, iconScale: 0.92, shakePx: 4 });
  assert.deepEqual(VERSEVA_TACTILE.subtle, { pressScale: 0.986, iconScale: 0.96, shakePx: 2.5 });
  assert.deepEqual(VERSEVA_TACTILE.expressive, { pressScale: 0.955, iconScale: 0.89, shakePx: 5.5 });
  assert.deepEqual(VERSEVA_TACTILE.reduced, { pressScale: 1, iconScale: 1, shakePx: 0 });

  assert.equal(VERSEVA_SPACING.s4, 16);
  assert.equal(VERSEVA_SPACING.rowH, 44);
  assert.equal(VERSEVA_RADIUS.md, 14);
  assert.equal(VERSEVA_RADIUS.bento, 20);
  assert.equal(VERSEVA_RADIUS.inner, 12);
  assert.equal(VERSEVA_RADIUS.pill, 999);
  assert.equal(VERSEVA_MOTION.durations.dur1, 120);
  assert.equal(VERSEVA_MOTION.durations.dur3, 320);
  assert.equal(VERSEVA_TYPOGRAPHY.size.sm, 14);
  assert.equal(VERSEVA_OPACITY.disabled, 0.48);
  assert.equal(VERSEVA_ELEVATION.dark.e2.elevation, 4);
  assert.equal(VERSEVA_ELEVATION.light.e1.shadowOpacity, 0.1);
});

test('WCAG AA contrast floors hold across all 10 theme x mode combinations', () => {
  const failures = [];
  for (const themeName of VERSEVA_THEME_NAMES) {
    for (const mode of ['dark', 'light']) {
      const palette = VERSEVA_THEMES[themeName][mode];
      for (const [fgName, bgChain, floor] of PAIRS) {
        const fgKey = rnIdent(fgName);
        const fgRaw = palette[fgKey];
        assert.ok(fgRaw, `missing ${fgKey} on ${themeName}.${mode}`);
        const fg = parseColor(fgRaw);
        assert.ok(fg, `unparseable fg color ${fgRaw}`);

        let backdrop = parseColor(palette.bg);
        for (let i = bgChain.length - 1; i >= 0; i--) {
          const [layerName, scaleStr] = bgChain[i].split('*');
          const layerColor = parseColor(palette[rnIdent(layerName)]);
          assert.ok(layerColor, `unparseable bg layer ${layerName}`);
          const scaled = scaleStr ? { ...layerColor, a: layerColor.a * parseFloat(scaleStr) } : layerColor;
          backdrop = compositeOver(scaled, backdrop);
        }
        const effectiveFg = fg.a < 1 ? compositeOver(fg, backdrop) : fg;
        const ratio = contrastRatio(effectiveFg, backdrop);
        if (ratio < floor) {
          failures.push(`${themeName}.${mode} ${fgName} on ${bgChain.join('/')}: ${ratio.toFixed(2)} < ${floor}`);
        }
      }
    }
  }
  assert.deepEqual(failures, []);
});

test('concentricRadius implements canonical nested corner subtraction, half floor, and natural ease', () => {
  /* Direct subtraction: inner = outer - border - padding when >= outer / 2 */
  assert.equal(concentricRadius(12, 0, 4), 8);
  assert.equal(concentricRadius(12, 1, 4), 7);
  assert.equal(concentricRadius(20, 1, 7), 12);
  assert.equal(concentricRadius(12, 1, 5), 6);

  /* Floor at outer / 2 when no natural radius is passed */
  assert.equal(concentricRadius(12, 1, 10), 6);

  /* Large-padding exception eases smoothly from half (6) to natural (10) at padding = 2 * outer (24) */
  assert.equal(concentricRadius(12, 0, 6, 10), 6);
  assert.equal(concentricRadius(12, 0, 15, 10), 8);
  assert.equal(concentricRadius(12, 0, 24, 10), 10);
  assert.equal(concentricRadius(12, 0, 40, 10), 10);

  /* Zero/invalid guards */
  assert.equal(concentricRadius(0, 1, 4), 0);
  assert.equal(concentricRadius(-8, 1, 4), 0);
});

test('triggerNativeHaptic respects reducedMotion and falls back cleanly expo -> rn-haptic -> vibration -> none', () => {
  try {
    setGlobalReducedMotion(false);

    /* 1. Priority: expo-haptics wins when present */
    const expoCalls = [];
    configureNativeHaptics({
      expoHaptics: {
        ImpactFeedbackStyle: { Light: 'light', Medium: 'medium', Heavy: 'heavy' },
        NotificationFeedbackType: { Success: 'success', Warning: 'warning', Error: 'error' },
        impactAsync: (style) => { expoCalls.push(['impact', style]); },
        notificationAsync: (type) => { expoCalls.push(['notification', type]); },
        selectionAsync: () => { expoCalls.push(['selection']); },
      },
      rnHapticFeedback: null,
      vibration: null,
    });
    assert.equal(detectHapticBackend(), 'expo-haptics');
    assert.equal(triggerNativeHaptic('tap', { weight: 'subtle' }), 'expo-haptics');
    assert.equal(triggerNativeHaptic('tap', { weight: 'expressive' }), 'expo-haptics');
    assert.equal(triggerNativeHaptic('tick'), 'expo-haptics');
    assert.equal(triggerNativeHaptic('success'), 'expo-haptics');
    assert.equal(triggerNativeHaptic('error'), 'expo-haptics');
    assert.deepEqual(expoCalls, [
      ['impact', 'light'],
      ['impact', 'heavy'],
      ['selection'],
      ['notification', 'success'],
      ['notification', 'error'],
    ]);

    /* Reduced motion suppresses haptics completely */
    assert.equal(triggerNativeHaptic('tap', { reducedMotion: true }), 'none');
    setGlobalReducedMotion(true);
    assert.equal(triggerNativeHaptic('success'), 'none');
    setGlobalReducedMotion(false);
    assert.equal(expoCalls.length, 5);

    /* 2. Fallback: react-native-haptic-feedback */
    const rnCalls = [];
    configureNativeHaptics({
      expoHaptics: null,
      rnHapticFeedback: { trigger: (type) => rnCalls.push(type) },
      vibration: null,
    });
    assert.equal(detectHapticBackend(), 'react-native-haptic-feedback');
    assert.equal(triggerNativeHaptic('tick'), 'react-native-haptic-feedback');
    assert.equal(triggerNativeHaptic('warning'), 'react-native-haptic-feedback');
    assert.deepEqual(rnCalls, ['clockTick', 'notificationWarning']);

    /* 3. Fallback: RN Vibration.vibrate (Android prepends 0ms initial delay on multi-step arrays) */
    const vibCalls = [];
    configureNativeHaptics({
      expoHaptics: null,
      rnHapticFeedback: null,
      vibration: { vibrate: (pattern) => vibCalls.push(pattern) },
      platformOS: 'android',
    });
    assert.equal(detectHapticBackend(), 'vibration');
    assert.equal(triggerNativeHaptic('tap'), 'vibration');
    assert.equal(triggerNativeHaptic('success'), 'vibration');
    assert.deepEqual(vibCalls, [8, [0, ...HAPTIC_PATTERNS.success]]);

    /* 3b. fallbackOnly populates defaults without clobbering explicit user overrides */
    configureNativeHaptics(null);
    configureNativeHaptics(null, { fallbackOnly: true });
    const defaultVibCalls = [];
    configureNativeHaptics(
      { vibration: { vibrate: (p) => defaultVibCalls.push(p) }, platformOS: 'ios' },
      { fallbackOnly: true },
    );
    assert.equal(detectHapticBackend(), 'vibration');
    assert.equal(triggerNativeHaptic('tap'), 'vibration');
    assert.deepEqual(defaultVibCalls, [8]);

    const userExpoCalls = [];
    configureNativeHaptics({
      expoHaptics: { impactAsync: (style) => { userExpoCalls.push(style); } },
    });
    /* Re-applying fallbackOnly defaults (as theme.tsx / VersevaProvider does) must never overwrite user expo override */
    configureNativeHaptics(
      { vibration: { vibrate: (p) => defaultVibCalls.push(p) }, platformOS: 'android' },
      { fallbackOnly: true },
    );
    assert.equal(detectHapticBackend(), 'expo-haptics');
    assert.equal(triggerNativeHaptic('tap'), 'expo-haptics');
    assert.deepEqual(userExpoCalls, ['medium']);

    /* 4. SSR / Node safe no-op when no engine is available */
    configureNativeHaptics({ expoHaptics: null, rnHapticFeedback: null, vibration: null });
    assert.equal(detectHapticBackend(), 'none');
    assert.equal(triggerNativeHaptic('error'), 'none');
  } finally {
    setGlobalReducedMotion(false);
    configureNativeHaptics(null);
    configureNativeHaptics(null, { fallbackOnly: true });
  }
});

test('pure state module runs in Node with zero DOM dependencies', () => {
  const store = createMemoryStore();
  assert.equal(readSeen(store), null);
  writeSeen(store, '3.4.0');
  assert.equal(readSeen(store), '3.4.0');
  assert.equal(compareVersions('3.3.0', '3.4.0'), -1);

  const opts = [
    { value: 'sig', label: 'Signature' },
    { value: 'cob', label: 'Cobalt' },
  ];
  assert.equal(filterComboboxOptions(opts, 'cob').length, 1);

  const places = placeAll(
    [{ id: 'a', kind: 'kpi', size: 'm' }],
    2,
    [{ kind: 'kpi', sizes: ['s', 'm'] }],
  );
  assert.equal(places[0].cols, 2);
});

test('RN component sources have zero hardcoded color literals and package.json excludes ambient types', () => {
  const srcDir = path.join(rnDir, 'src');
  const hexRe = /#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b/;
  const fnRe = /\b(?:rgba?|hsla?|oklch)\(\s*(?:\d|\.\d)/i;

  for (const file of fs.readdirSync(srcDir)) {
    if (file === 'tokens.generated.ts') continue;
    const text = fs.readFileSync(path.join(srcDir, file), 'utf8');
    assert.doesNotMatch(text, /\u2014/, `${file} must not contain em dashes`);
    assert.doesNotMatch(text, hexRe, `${file} must not hardcode color hex literals`);
    assert.doesNotMatch(text, fnRe, `${file} must not hardcode rgb/rgba/hsl/oklch color literals`);
  }

  const pkg = JSON.parse(fs.readFileSync(path.join(rnDir, 'package.json'), 'utf8'));
  assert.equal(pkg.name, '@verseva/design-native');
  assert.equal(pkg.version, '3.4.0');
  assert.ok(!pkg.files.some((f) => f.includes('types') || f.includes('ambient')), 'ambient types must not be published');
});

test('strict TypeScript check passes on packages/react-native/tsconfig.json', (t) => {
  const tsc = path.join(root, 'studio', 'node_modules', 'typescript', 'bin', 'tsc');
  if (!fs.existsSync(tsc)) {
    t.skip('studio/node_modules/typescript not installed; verified by npm run typecheck after studio:build');
    return;
  }
  const tsconfig = path.join(rnDir, 'tsconfig.json');
  const res = spawnSync(process.execPath, [tsc, '--noEmit', '-p', tsconfig], { encoding: 'utf8' });
  assert.equal(res.status, 0, `tsc failed:\n${res.stdout}\n${res.stderr}`);
});
