// Freezes the console shell's server markup as a past commit rendered it, so a test can hold
// today's shell to it byte for byte (studio/test/tenant-dock.test.tsx, issue 251: with no dock
// the shell is the 1.8.0 shell). Reads react/ from git, never from the working tree.
//
//   node studio/scripts/freeze-shell-markup.mjs            # 1.8.0, staging at ae3acc7
//   node studio/scripts/freeze-shell-markup.mjs <commit> <out.json>
//
// The tree below is the test's <Shell />; keep the two the same. Ids come from React's useId,
// so re-run this after a React upgrade that changes their format.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const studio = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const repo = path.resolve(studio, '..');
const commit = process.argv[2] ?? 'ae3acc7f1deae956292859b8c4e339e2e530307c';
const outFile = path.resolve(process.argv[3] ?? path.join(studio, 'test/fixtures/console-shell-1.8.0.json'));

const ENTRY = `
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ConsoleShell } from './react/console-shell';
import { ConsoleNav } from './react/console-nav';
import { OrgSwitcher } from './react/org-switcher';

const groups = [{ label: 'Operate', items: [{ label: 'Overview', href: '#overview' }, { label: 'Quotes', href: '#quotes', count: 18 }] }];
const orgs = [{ id: 'nw', name: 'Northwind Labs', role: 'Owner' }, { id: 'kc', name: 'Kestrel Co', role: 'Admin' }];
const Shell = (props: Record<string, unknown>) => (
  <ConsoleShell
    storageKey={null}
    head={<OrgSwitcher orgs={orgs} currentId="nw" onSwitch={() => {}} />}
    nav={(s) => <ConsoleNav groups={groups} activeHref="#overview" collapsed={s.collapsed} />}
    {...props}
  >
    <h1>Overview</h1>
  </ConsoleShell>
);
process.stdout.write(JSON.stringify({
  shell: renderToStaticMarkup(<Shell />),
  noSkipLink: renderToStaticMarkup(<Shell skipLabel={null} />),
  collapsed: renderToStaticMarkup(<Shell defaultCollapsed />),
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
