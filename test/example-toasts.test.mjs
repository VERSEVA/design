import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const FILES = [
  'blocks/quote-tool.html',
  'site/examples/pricing.html',
  'site/examples/crud-detail.html',
  'site/examples/three-hero.html',
];

for (const rel of FILES) {
  test(`${rel} contains no innerHTML`, () => {
    const src = fs.readFileSync(path.join(root, rel), 'utf8');
    assert.doesNotMatch(src, /innerHTML/, `${rel} must build toasts with DOM text nodes, not innerHTML`);
  });
}

test('site/r/quote-tool.json source contains no innerHTML and matches blocks/quote-tool.html', () => {
  const block = fs.readFileSync(path.join(root, 'blocks/quote-tool.html'), 'utf8');
  const raw = fs.readFileSync(path.join(root, 'site/r/quote-tool.json'), 'utf8');
  assert.doesNotMatch(raw, /innerHTML/, 'site/r/quote-tool.json must not contain innerHTML');
  const entry = JSON.parse(raw);
  assert.equal(entry.files[0].content, block, 'site/r/quote-tool.json files[0].content drifted from blocks/quote-tool.html');
});
