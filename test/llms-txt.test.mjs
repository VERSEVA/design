// Deterministic AI-discovery bundle tests: scripts/generate-llms.mjs -> llms.txt + llms-full.txt.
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

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'verseva-llms-'));

test('generateLlms writes deterministic byte-identical llms.txt and llms-full.txt', () => {
  const dirA = tmp();
  const dirB = tmp();
  const resA = generateLlms({ root, outDir: dirA });
  const resB = generateLlms({ root, outDir: dirB });
  assert.deepEqual(resA, resB);

  const llmsA = fs.readFileSync(path.join(dirA, 'llms.txt'), 'utf8');
  const llmsB = fs.readFileSync(path.join(dirB, 'llms.txt'), 'utf8');
  const fullA = fs.readFileSync(path.join(dirA, 'llms-full.txt'), 'utf8');
  const fullB = fs.readFileSync(path.join(dirB, 'llms-full.txt'), 'utf8');
  assert.equal(llmsA, llmsB);
  assert.equal(fullA, fullB);
  assert.ok(fullA.length > llmsA.length * 4, 'llms-full.txt carries the full doctrine docs');
});

test('llms.txt indexes all 14 laws, every registry entry, all 6 gates, all 13 MCP tools, and Stage A/B tokens', () => {
  const dir = tmp();
  generateLlms({ root, outDir: dir });
  const llms = fs.readFileSync(path.join(dir, 'llms.txt'), 'utf8');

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

  for (const tok of ['--glass-rim', '--ease-spring-snappy', '--ease-spring-gentle', 'data-density="compact"', 'prefers-contrast: more', '--dir']) {
    assert.ok(llms.includes(tok), `token or capability ${tok} indexed`);
  }
});

test('llms-full.txt bundles all four doctrine docs with zero em dashes and zero private names', () => {
  const dir = tmp();
  generateLlms({ root, outDir: dir });
  const llms = fs.readFileSync(path.join(dir, 'llms.txt'), 'utf8');
  const full = fs.readFileSync(path.join(dir, 'llms-full.txt'), 'utf8');

  for (const rel of ['docs/laws.md', 'docs/tokens.md', 'docs/component-contract.md', 'docs/theming.md']) {
    const raw = fs.readFileSync(path.join(root, rel), 'utf8').trim();
    assert.ok(full.includes(raw), `llms-full.txt includes ${rel} verbatim`);
  }

  for (const [name, content] of [['llms.txt', llms], ['llms-full.txt', full]]) {
    assert.equal(content.includes('\u2014'), false, `${name} must contain zero em dashes`);
    assert.equal(BOUNDED_RE.test(content), false, `${name} must contain zero private bounded names`);
    assert.equal(SUBSTR_RE.test(content), false, `${name} must contain zero private names`);
  }
});

test('CLI invocation emits matching files into --out', () => {
  const dirCli = tmp();
  const dirFn = tmp();
  const r = spawnSync(process.execPath, [script, '--out', dirCli], { cwd: root, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  generateLlms({ root, outDir: dirFn });
  assert.equal(
    fs.readFileSync(path.join(dirCli, 'llms.txt'), 'utf8'),
    fs.readFileSync(path.join(dirFn, 'llms.txt'), 'utf8'),
  );
  assert.equal(
    fs.readFileSync(path.join(dirCli, 'llms-full.txt'), 'utf8'),
    fs.readFileSync(path.join(dirFn, 'llms-full.txt'), 'utf8'),
  );
});
