import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const bin = path.join(here, '..', 'bin', 'hex-gate.mjs');
const fx = (...p) => path.join(here, 'fixtures', ...p);

function run(args) {
  try {
    const stdout = execFileSync(process.execPath, [bin, ...args], { encoding: 'utf8' });
    return { code: 0, out: stdout };
  } catch (e) {
    return { code: e.status, out: `${e.stdout ?? ''}${e.stderr ?? ''}` };
  }
}

const TOKENS = ['--tokens', fx('tokens.css')];

test('off-token hex in css fails and names file, line, hex', () => {
  const r = run([...TOKENS, fx('proj', 'bad.css')]);
  assert.equal(r.code, 1);
  assert.match(r.out, /bad\.css:2/);
  assert.match(r.out, /#FF00AA/i);
});

test('hex drawn from tokens passes', () => {
  const r = run([...TOKENS, fx('proj', 'good.css')]);
  assert.equal(r.code, 0);
});

test('tailwind arbitrary value in tsx is caught', () => {
  const r = run([...TOKENS, fx('proj', 'page.tsx')]);
  assert.equal(r.code, 1);
  assert.match(r.out, /page\.tsx/);
  assert.match(r.out, /#12E4B0/i);
});

test('hex-ok marker suppresses the line', () => {
  const r = run([...TOKENS, fx('proj', 'marked.css')]);
  assert.equal(r.code, 0);
});

test('3-digit token authorizes its 6-digit form and vice versa', () => {
  const r = run([...TOKENS, fx('proj', 'short.css')]);
  assert.equal(r.code, 0);
});

test('all-digit short sequences (issue refs) are ignored', () => {
  const r = run([...TOKENS, fx('proj', 'issue-ref.ts')]);
  assert.equal(r.code, 0);
});

test('--allow skips the file', () => {
  const r = run([...TOKENS, '--allow', 'legacy', fx('proj-allow')]);
  assert.equal(r.code, 0);
});

test('directory scan walks and skips node_modules', () => {
  const r = run([...TOKENS, fx('proj')]);
  assert.equal(r.code, 1);
  assert.match(r.out, /bad\.css/);
  assert.doesNotMatch(r.out, /node_modules/);
});

test('a missing scan path exits 2 with one line, no stack trace', () => {
  const r = run([...TOKENS, fx('nope')]);
  assert.equal(r.code, 2);
  assert.match(r.out, /^verseva-hex-gate: no such file: .*nope\n$/);
});

test('a missing token file exits 2', () => {
  const r = run(['--tokens', fx('missing.css'), fx('proj', 'good.css')]);
  assert.equal(r.code, 2);
  assert.match(r.out, /^verseva-hex-gate: no such file: .*missing\.css\n$/);
});

test('a trailing --tokens exits 2', () => {
  const r = run([fx('proj', 'good.css'), '--tokens']);
  assert.equal(r.code, 2);
  assert.match(r.out, /^verseva-hex-gate: --tokens needs a value\n$/);
});

test('hardcoded rgb(), rgba(), hsl(), hsla(), and oklch() literals are caught unless token-authorized or hex-ok', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'verseva-hex-fn-'));
  try {
    const tok = path.join(dir, 'tokens.css');
    fs.writeFileSync(tok, ':root { --bg: #0B0D10; --scrim: rgba(7, 9, 12, .56); }\n');
    const bad = path.join(dir, 'bad.css');
    fs.writeFileSync(bad, [
      '.a { color: rgb(255, 0, 170); }',
      '.b { color: hsl(300 100% 50%); }',
      '.c { color: oklch(0.65 0.25 140); }',
      '.d { background: rgba(7, 9, 12, 0.56); }',
      '.e { color: rgba(12, 34, 56, 0.5); /* hex-ok: vendor brand mark */ }',
    ].join('\n'));
    const r = run(['--tokens', tok, '--json', bad]);
    assert.equal(r.code, 1, r.out);
    const j = JSON.parse(r.out);
    assert.equal(j.ok, false);
    assert.equal(j.gate, 'hex');
    assert.equal(j.findings.length, 3);
    assert.deepEqual(j.findings.map((f) => f.line), [1, 2, 3]);
    assert.ok(j.findings.every((f) => f.rule === 'off-token-color-fn' && f.fixHint.length > 0));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
