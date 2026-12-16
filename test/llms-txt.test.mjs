// Deterministic AI-discovery bundle tests: scripts/generate-llms.mjs -> llms.txt + llms-full.txt + llms-components.txt + llms-tokens.txt.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { generateLlms } from '../scripts/generate-llms.mjs';
import { parseLaws } from '../bin/brief.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const script = path.join(root, 'scripts', 'generate-llms.mjs');
const registry = JSON.parse(fs.readFileSync(path.join(root, 'registry.json'), 'utf8'));
const mcpSrc = fs.readFileSync(path.join(root, 'bin', 'verseva-mcp.mjs'), 'utf8');

const decode = (list) => list.map((b) => Buffer.from(b, 'base64').toString());
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const BOUNDED = decode(['YWNi', 'ZXJw', 'aXJpcw==', 'emFyaw==']);
const SUBSTR = decode([
  'dWZpdHJh',
  'Y2FuZHljZXV0aWNhbHM=',
  'bmVtaXhv',
  'c3BlY3RyZQ==',
  'bnV0cmFsb2dpYw==',
  'Z3ltbGV0ZQ==',
  'bmV3aHVlcw==',
  'eGh1bm4=',
  'ZW5naW5lLnhodW5u',
]);
const BOUNDED_RE = new RegExp(`(^|[^a-z0-9])(${BOUNDED.map(esc).join('|')})([^a-z0-9]|$)`, 'i');
const SUBSTR_RE = new RegExp(`(${SUBSTR.map(esc).join('|')})`, 'i');
const ALL_FILES = ['llms.txt', 'llms-full.txt', 'llms-components.txt', 'llms-tokens.txt'];

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'verseva-llms-'));

test('generateLlms writes deterministic byte-identical tiered llms*.txt files', () => {
  const dirA = tmp();
  const dirB = tmp();
  const resA = generateLlms({ root, outDir: dirA });
  const resB = generateLlms({ root, outDir: dirB });
  assert.deepEqual(resA, resB);
  assert.deepEqual(resA.files, ALL_FILES);

  for (const name of ALL_FILES) {
    const a = fs.readFileSync(path.join(dirA, name), 'utf8');
    const b = fs.readFileSync(path.join(dirB, name), 'utf8');
    assert.equal(a, b, `${name} must be byte-deterministic`);
    assert.ok(a.length > 500, `${name} is unexpectedly tiny`);
  }
  const llmsA = fs.readFileSync(path.join(dirA, 'llms.txt'), 'utf8');
  const fullA = fs.readFileSync(path.join(dirA, 'llms-full.txt'), 'utf8');
  assert.ok(fullA.length > llmsA.length * 4, 'llms-full.txt carries the full doctrine docs');
});

test('llms.txt indexes all 14 laws, every registry entry, all 6 gates, all 13 MCP tools, all 4 endpoints, and v2 tokens', () => {
  const dir = tmp();
  generateLlms({ root, outDir: dir });
  const llms = fs.readFileSync(path.join(dir, 'llms.txt'), 'utf8');

  for (const endpoint of ['/llms.txt', '/llms-components.txt', '/llms-tokens.txt', '/llms-full.txt']) {
    assert.ok(llms.includes(endpoint), `endpoint ${endpoint} linked in llms.txt`);
  }

  const lawMap = parseLaws(fs.readFileSync(path.join(root, 'docs', 'laws.md'), 'utf8'));
  assert.equal(lawMap.size, 14);
  for (const num of lawMap.keys()) {
    assert.match(llms, new RegExp(`^${num}\\. \\*\\*`, 'm'), `law ${num} indexed`);
  }

  for (const item of [...registry.components, ...registry.blocks, ...registry.themes]) {
    assert.ok(llms.includes(`\`${item.name}\``), `registry item ${item.name} indexed`);
  }

  for (const gate of [
    'verseva-hex-gate',
    'verseva-contrast-gate',
    'verseva-spacing-gate',
    'verseva-type-gate',
    'verseva-recipe-gate',
    'verseva-a11y-craft-gate',
  ]) {
    assert.ok(llms.includes(`\`${gate}\``), `gate ${gate} indexed`);
  }

  const toolsBlock = mcpSrc.match(/const TOOLS = \[([\s\S]*?)\n\];/)?.[1] ?? '';
  const toolNames = [...toolsBlock.matchAll(/name:\s*'([^']+)'/g)].map((m) => m[1]);
  assert.equal(toolNames.length, 13, 'expected 13 MCP tools');
  for (const name of toolNames) {
    assert.ok(llms.includes(`\`${name}\``), `MCP tool ${name} indexed`);
  }

  for (const tok of ['--glass-rim', '--ease-spring-snappy', '--ease-spring-gentle', '--motion-scale', 'data-density="compact"', 'prefers-contrast: more', '--dir']) {
    assert.ok(llms.includes(tok), `token or capability ${tok} indexed`);
  }
});

test('llms-components.txt covers every component with install command, exports, props, and Split-End grammar', () => {
  const dir = tmp();
  generateLlms({ root, outDir: dir });
  const comps = fs.readFileSync(path.join(dir, 'llms-components.txt'), 'utf8');
  assert.ok(comps.includes('Action Footer Split-End Grammar'));
  assert.ok(comps.includes('action-footer-order'));
  for (const c of registry.components.filter((x) => x.kind === 'component')) {
    assert.ok(comps.includes(`### \`${c.name}\``), `component section ${c.name} present`);
    assert.ok(comps.includes(`npx verseva add ${c.name}`), `install command for ${c.name} present`);
  }
  for (const b of registry.blocks) {
    assert.ok(comps.includes(`\`${b.name}\``), `block/template ${b.name} present`);
  }
});

test('llms-tokens.txt covers resolved dark/light signature tokens, HC overrides, theme presets, and contrast floors', () => {
  const dir = tmp();
  generateLlms({ root, outDir: dir });
  const toks = fs.readFileSync(path.join(dir, 'llms-tokens.txt'), 'utf8');
  for (const needle of [
    '`--bg`',
    '`--surface`',
    '`--accent`',
    '`--glass-rim`',
    '`--ease-spring-snappy`',
    'High-Contrast Overrides',
    '### `cobalt`',
    '### `forest`',
    '### `violet`',
    '### `slate`',
    'Gated Contrast Floors',
    'emit-swift-tokens.mjs',
  ]) {
    assert.ok(toks.includes(needle), `llms-tokens.txt missing ${needle}`);
  }
});

test('all four llms*.txt bundles contain zero em dashes and zero private names, and llms-full.txt embeds all four docs verbatim', () => {
  const dir = tmp();
  generateLlms({ root, outDir: dir });
  const full = fs.readFileSync(path.join(dir, 'llms-full.txt'), 'utf8');

  for (const rel of ['docs/laws.md', 'docs/tokens.md', 'docs/component-contract.md', 'docs/theming.md']) {
    const raw = fs.readFileSync(path.join(root, rel), 'utf8').trim();
    assert.ok(full.includes(raw), `llms-full.txt includes ${rel} verbatim`);
  }

  for (const name of ALL_FILES) {
    const content = fs.readFileSync(path.join(dir, name), 'utf8');
    assert.equal(content.includes('\u2014'), false, `${name} must contain zero em dashes`);
    assert.equal(BOUNDED_RE.test(content), false, `${name} must contain zero private bounded names`);
    assert.equal(SUBSTR_RE.test(content), false, `${name} must contain zero private names`);
  }
});

test('CLI invocation emits all four matching files into --out', () => {
  const dirCli = tmp();
  const dirFn = tmp();
  const r = spawnSync(process.execPath, [script, '--out', dirCli], { cwd: root, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  generateLlms({ root, outDir: dirFn });
  for (const name of ALL_FILES) {
    assert.equal(
      fs.readFileSync(path.join(dirCli, name), 'utf8'),
      fs.readFileSync(path.join(dirFn, name), 'utf8'),
      `CLI ${name} matches module export`,
    );
  }
});
