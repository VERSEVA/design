import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { emitSwiftTokens, swiftIdent } from '../bin/emit-swift-tokens.mjs';
import { resolveTokens } from '../bin/token-resolver.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, '..');
const bin = path.join(root, 'bin', 'emit-swift-tokens.mjs');
const read = (...p) => fs.readFileSync(path.join(root, ...p), 'utf8');
const themeFiles = fs.readdirSync(path.join(root, 'themes')).filter((f) => f.endsWith('.css')).sort();

test('swiftIdent produces valid camelCase Swift identifiers and escapes keywords', () => {
  assert.equal(swiftIdent('text-1'), 'text1');
  assert.equal(swiftIdent('accent-ink'), 'accentInk');
  assert.equal(swiftIdent('default'), '`default`');
});

test('emitSwiftTokens emits deterministic Swift 6 source excluding web-only z0/glass/nav/bloom tokens (D12)', () => {
  const resolved = resolveTokens([read('tokens.css'), ...themeFiles.map((f) => read('themes', f))]);
  const a = emitSwiftTokens(resolved);
  const b = emitSwiftTokens(resolved);
  assert.equal(a, b, 'output must be deterministic');
  assert.doesNotMatch(a, /\u2014/, 'zero em dashes');
  assert.match(a, /public enum VersevaTheme: String, CaseIterable, Sendable/);
  assert.match(a, /case signature = "signature"/);
  assert.match(a, /case cobalt = "cobalt"/);
  assert.match(a, /public enum VersevaSpacing/);
  assert.match(a, /public static let s4: Double = 16\.0/);
  assert.match(a, /public enum VersevaRadius/);
  assert.match(a, /public static let rMd: Double = 14\.0/);
  assert.match(a, /public static let rBento: Double = 20\.0/);
  assert.match(a, /public static let rInner: Double = 12\.0/);
  assert.match(a, /public enum VersevaMotion/);
  assert.match(a, /public static let dur1: Double = 0\.12/);
  assert.match(a, /public enum VersevaElevation/);
  assert.match(a, /public struct VersevaTactileProfile: Sendable, Equatable, Hashable/);
  assert.match(a, /public enum VersevaTactile/);
  assert.match(a, /public static let pressScale: Double = 0\.972/);
  assert.match(a, /public static let iconScale: Double = 0\.92/);
  assert.match(a, /public static let shake: Double = 4\.0/);
  assert.match(a, /public static let standard = VersevaTactileProfile\(pressScale: 0\.972, iconScale: 0\.92, shake: 4\.0\)/);
  assert.match(a, /public static let subtle = VersevaTactileProfile\(pressScale: 0\.986, iconScale: 0\.96, shake: 2\.5\)/);
  assert.match(a, /public static let expressive = VersevaTactileProfile\(pressScale: 0\.955, iconScale: 0\.89, shake: 5\.5\)/);
  assert.match(a, /#if canImport\(SwiftUI\)/);
  /* D12: web-only z0, glass, navshell, bloom, and surface-body tokens are omitted on Apple platforms */
  for (const excluded of ['z0Field', 'glassFill3', 'glassBorder', 'glassZ1Fill', 'glassZ1Solid', 'glassZ2Solid', 'glassWell', 'glassGrain', 'navMain', 'accentBloom', 'surfaceBody', 'rPill']) {
    assert.ok(!a.includes(`public let ${excluded}:`), `excluded token ${excluded} leaked into Swift`);
    assert.ok(!a.includes(`public static let ${excluded}:`), `excluded token ${excluded} leaked into Swift`);
  }
  /* Checked-in Swift tokens file matches current emitter output byte-for-byte */
  const checkedIn = spawnSync(process.execPath, [bin, '--check'], { encoding: 'utf8' });
  assert.equal(checkedIn.status, 0, checkedIn.stderr);
});

test('CLI emits to --out and --check passes when matching and fails when drifted or missing', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'verseva-swift-'));
  const out = path.join(dir, 'Tokens.generated.swift');
  try {
    const missing = spawnSync(process.execPath, [bin, '--out', out, '--check'], { encoding: 'utf8' });
    assert.equal(missing.status, 1);
    assert.match(missing.stderr, /is missing/);

    const wrote = execFileSync(process.execPath, [bin, '--out', out], { encoding: 'utf8' });
    assert.match(wrote, /wrote/);
    assert.ok(fs.existsSync(out));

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

test('emitSwiftTokens parses tactile profiles dynamically from CSS modifier blocks', () => {
  const customCss = `
    :root {
      --bg: #070809;
      --text-1: #F4F5F7;
      --s-2: 8px;
      --r-bento: 20px;
      --tactile-press-scale: 0.97;
      --tactile-icon-scale: 0.91;
      --tactile-shake: 3px;
    }
    [data-theme="light"] {
      --bg: #F6F7F8;
      --text-1: #0C0D0F;
    }
    [data-tactile="subtle"] {
      --tactile-press-scale: 0.99;
      --tactile-icon-scale: 0.97;
      --tactile-shake: 1.5px;
    }
    [data-tactile="expressive"] {
      --tactile-press-scale: 0.94;
      --tactile-icon-scale: 0.87;
      --tactile-shake: 6px;
    }
  `;
  const resolved = resolveTokens([customCss]);
  const swift = emitSwiftTokens(resolved, { cssTexts: [customCss] });
  assert.match(swift, /public static let rInner: Double = 12\.0/);
  assert.match(swift, /public static let pressScale: Double = 0\.97/);
  assert.match(swift, /public static let subtle = VersevaTactileProfile\(pressScale: 0\.99, iconScale: 0\.97, shake: 1\.5\)/);
  assert.match(swift, /public static let expressive = VersevaTactileProfile\(pressScale: 0\.94, iconScale: 0\.87, shake: 6\.0\)/);
});
