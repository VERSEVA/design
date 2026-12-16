// Public-repo guard: no private/partner/client/personal names and no em dashes in
// any tracked, untracked non-ignored, or generated public text artifact.
// Terms are stored base64-encoded so this file does not itself carry them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const decode = (list) => list.map((b) => Buffer.from(b, 'base64').toString());
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Word-bounded private/internal acronyms and short names.
const BOUNDED = decode(['YWNi', 'ZXJw', 'aXJpcw==', 'emFyaw==']);
// Substring-matched private/partner/holding/personal names and private hosts.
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
const TEXT = /\.(m?js|cjs|ts|tsx|css|html|json|md|txt|yml|yaml|svg|swift)$/i;
const EXTRA_ARTIFACTS = ['out/llms.txt', 'out/llms-full.txt'];

/* Read every tracked + untracked non-ignored path (including binaries) and generated public llms files once. */
const REPO_PATHS = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { cwd: root, encoding: 'utf8' })
  .split('\n')
  .filter((f) => f && fs.existsSync(path.join(root, f)));
const PATHS = [...new Set([...REPO_PATHS, ...EXTRA_ARTIFACTS.filter((f) => fs.existsSync(path.join(root, f)))])];
const TEXT_FILES = PATHS
  .filter((f) => TEXT.test(f))
  .map((f) => [f, fs.readFileSync(path.join(root, f), 'utf8')]);

test('no private names in any repo or public artifact file path (zero exemptions)', () => {
  const hits = [];
  for (const f of PATHS) {
    if (BOUNDED_RE.test(f) || SUBSTR_RE.test(f)) hits.push(`${f}: private name in path`);
  }
  assert.deepEqual(hits, []);
});

test('no private names or em dashes in repo text files, Swift/CJS sources, or llms artifacts (zero exemptions)', () => {
  const hits = [];
  for (const [f, text] of TEXT_FILES) {
    if (text.includes('\u2014')) hits.push(`${f}: em dash`);
    if (BOUNDED_RE.test(text) || SUBSTR_RE.test(text)) hits.push(`${f}: private name`);
  }
  assert.deepEqual(hits, []);
});
