// Freezes the tenant dock's server markup as a past commit rendered it, so a test can hold
// today's dock to it byte for byte (studio/test/tenant-dock.test.tsx, issue 259: a list with no
// sections is the 1.9.0 dock). Reads react/ from git, never from the working tree.
//
//   node studio/scripts/freeze-dock-markup.mjs            # 1.9.0, staging at d78bfff
//   node studio/scripts/freeze-dock-markup.mjs <commit> <out.json>
//
// The trees below are the test's; keep the two the same.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const studio = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const repo = path.resolve(studio, '..');
const commit = process.argv[2] ?? 'd78bfffa5dca26517eb489d4076a0a67f34d17e9';
const outFile = path.resolve(process.argv[3] ?? path.join(studio, 'test/fixtures/tenant-dock-1.9.0.json'));

const ENTRY = `
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { TenantDock } from './react/tenant-dock';

const GLYPH = <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M3.5 19 9.5 6l4.2 9 2.3-5 4.5 9z" /></svg>;
const TENANTS = [
  { id: 'halden', name: 'Halden Group', logo: GLYPH },
  { id: 'meridian', name: 'Meridian Holdings' },
  { id: 'saltmarsh', name: 'Saltmarsh Partners' },
];
const noop = () => {};
process.stdout.write(JSON.stringify({
  dock: renderToStaticMarkup(<TenantDock tenants={TENANTS} currentId="halden" onSwitch={noop} />),
  noCurrent: renderToStaticMarkup(<TenantDock tenants={TENANTS} currentId={null} onSwitch={noop} />),
  labelled: renderToStaticMarkup(<TenantDock tenants={TENANTS} currentId="meridian" onSwitch={noop} labels={{ nav: 'Places' }} className="x" />),
}));
`;

const sha = execFileSync('git', ['rev-parse', `${commit}^{commit}`], { cwd: repo, encoding: 'utf8' }).trim();
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vsv-freeze-'));
try {
  const tar = execFileSync('git', ['archive', sha, 'react'], { cwd: repo, maxBuffer: 64 * 1024 * 1024 });
  execFileSync('tar', ['-x', '-C', tmp], { input: tar });
  fs.writeFileSync(path.join(tmp, 'entry.tsx'), ENTRY);
  const { build } = await import(path.join(studio, 'node_modules/esbuild/lib/main.js'));
  await build({ entryPoints: [path.join(tmp, 'entry.tsx')], bundle: true, platform: 'node', format: 'cjs', jsx: 'automatic', nodePaths: [path.join(studio, 'node_modules')], outfile: path.join(tmp, 'entry.cjs'), logLevel: 'error' });
  const markup = JSON.parse(execFileSync('node', [path.join(tmp, 'entry.cjs')], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }));
  const react = JSON.parse(fs.readFileSync(path.join(studio, 'node_modules/react/package.json'), 'utf8')).version;
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, `${JSON.stringify({ commit: sha, react, ...markup }, null, 2)}\n`);
  console.log(`froze ${Object.keys(markup).join(', ')} from ${sha.slice(0, 7)} (react ${react}) into ${path.relative(repo, outFile)}`);
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
