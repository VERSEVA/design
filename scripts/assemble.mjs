#!/usr/bin/env node
// Builds out/, the folder Vercel serves for design.verseva.com:
//   1. the repo tree as Vercel served it before (package files, docs, registry, site/...)
//   2. site/** again at the root (the old catch-all rewrite, now real files): site/r/**,
//      site/examples/**, site.css, theme.js and DEPLOY.md
//   3. the studio build over the top (its index.html owns /)
// The legacy chapter pages (site/*.html) are left out of both copies: vercel.json 308s
// /<page>.html and /site/<page>.html to their studio routes, so no file may sit behind a
// redirect. The sources stay in the repo, frozen.
// Every path in test/fixtures/served-paths.json must resolve as its kind (npm run test:served).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { generateLlms } from './generate-llms.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'out');
const studio = path.join(root, 'studio/dist');

const SKIP_TOP = new Set(['node_modules', '.git', '.github', '.vercel', '.claude', 'out', 'studio', 'test', 'scripts', 'swift', 'kotlin', 'packages']);
const SKIP_PATH = [/^board\/_themes(\/|$)/, /^board\/theme-manifest\.json$/, /^site\/[^/]+\.html$/, /^Package\.(swift|resolved)$/];

function guard(rel, abs) {
  if (/Brand Assets/i.test(rel)) throw new Error(`assemble: refusing brand asset path ${rel}`);
  if (fs.lstatSync(abs).isSymbolicLink()) throw new Error(`assemble: refusing symlink ${rel}`);
}

function walk(dir, rel = '', filterRepo = true) {
  const files = [];
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const r = rel ? `${rel}/${ent.name}` : ent.name;
    if (ent.name.startsWith('.')) continue;
    if (filterRepo && !rel && SKIP_TOP.has(ent.name)) continue;
    if (filterRepo && SKIP_PATH.some((re) => re.test(r))) continue;
    const abs = path.join(dir, ent.name);
    guard(r, abs);
    if (ent.isDirectory()) files.push(...walk(abs, r, filterRepo));
    else if (ent.isFile()) files.push(r);
  }
  return files;
}

function copy(from, to) {
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(from, to);
}

if (!fs.existsSync(path.join(studio, 'index.html'))) {
  console.error('assemble: studio/dist/index.html missing, run npm run studio:build first');
  process.exit(1);
}

fs.rmSync(out, { recursive: true, force: true });
const tree = walk(root);
for (const rel of tree) copy(path.join(root, rel), path.join(out, rel));
let flat = 0;
for (const rel of tree.filter((r) => r.startsWith('site/'))) {
  copy(path.join(root, rel), path.join(out, rel.slice('site/'.length)));
  flat++;
}
const built = walk(studio, '', false);
/* The studio owns / (index.html); any other overlap would silently replace a served file. */
const clash = built.filter((rel) => rel !== 'index.html' && fs.existsSync(path.join(out, rel)));
if (clash.length) throw new Error(`assemble: studio build would overwrite served files: ${clash.join(', ')}`);
for (const rel of built) copy(path.join(studio, rel), path.join(out, rel));
const llms = generateLlms({ root, outDir: out });
fs.writeFileSync(path.join(out, '.assembled'), new Date().toISOString() + '\n');
console.log(`assemble: ${tree.length} repo files, ${flat} site files at root, ${built.length} studio files, ${llms.files.length} llms files -> out/`);
