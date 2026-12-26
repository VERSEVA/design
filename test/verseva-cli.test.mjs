import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const bin = path.join(here, '..', 'bin', 'verseva.mjs');

function run(args, cwd) {
  try {
    const stdout = execFileSync(process.execPath, [bin, ...args], { encoding: 'utf8', cwd });
    return { code: 0, out: stdout };
  } catch (e) {
    return { code: e.status, out: `${e.stdout ?? ''}${e.stderr ?? ''}` };
  }
}

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'verseva-cli-'));

test('list prints components and blocks', () => {
  const r = run(['list'], tmp());
  assert.equal(r.code, 0);
  assert.match(r.out, /button/);
  assert.match(r.out, /quote-tool/);
});

test('list starts every description at the same column', () => {
  const r = run(['list'], tmp());
  assert.equal(r.code, 0);
  const rows = r.out.split('\n').filter((l) => l.startsWith('  '));
  assert.ok(rows.some((l) => l.startsWith('  account-capsule ')));
  const cols = new Set(rows.map((l) => l.match(/^ {2}\S+ +/)[0].length));
  assert.equal(cols.size, 1, `description columns differ: ${[...cols].join(', ')}`);
});

test('init writes verseva.json and a gate script', () => {
  const cwd = tmp();
  fs.writeFileSync(path.join(cwd, 'package.json'), '{}\n');
  const r = run(['init'], cwd);
  assert.equal(r.code, 0);
  assert.ok(fs.existsSync(path.join(cwd, 'verseva.json')));
  const pkg = JSON.parse(fs.readFileSync(path.join(cwd, 'package.json'), 'utf8'));
  assert.match(pkg.scripts.gate, /verseva-gate/);
});

test('add copies the component plus its cx dep, and keeps existing files', () => {
  const cwd = tmp();
  const r = run(['add', 'button'], cwd);
  assert.equal(r.code, 0);
  const dir = path.join(cwd, 'src', 'components', 'verseva');
  assert.ok(fs.existsSync(path.join(dir, 'button.tsx')));
  assert.ok(fs.existsSync(path.join(dir, 'cx.ts')));
  const again = run(['add', 'button'], cwd);
  assert.equal(again.code, 0);
  assert.match(again.out, /kept/);
});

test('add respects --dir and verseva.json', () => {
  const cwd = tmp();
  fs.writeFileSync(path.join(cwd, 'verseva.json'), JSON.stringify({ dir: 'ui' }));
  run(['add', 'badge'], cwd);
  assert.ok(fs.existsSync(path.join(cwd, 'ui', 'badge.tsx')));
  run(['add', 'stat', '--dir', 'other'], cwd);
  assert.ok(fs.existsSync(path.join(cwd, 'other', 'stat.tsx')));
});

test('add of an unknown name exits 1 and points at list', () => {
  const r = run(['add', 'nope'], tmp());
  assert.equal(r.code, 1);
  assert.match(r.out, /verseva list/);
});

test('block add copies the page and rewrites css hrefs to node_modules', () => {
  const cwd = tmp();
  const r = run(['block', 'add', 'quote-tool'], cwd);
  assert.equal(r.code, 0);
  const html = fs.readFileSync(path.join(cwd, 'verseva-blocks', 'quote-tool.html'), 'utf8');
  assert.match(html, /node_modules\/@verseva\/design\/tokens\.css/);
  assert.doesNotMatch(html, /\.\.\/\.\.\/tokens\.css/);
});

test('unknown or pruned blocks exit 1 and point at list', () => {
  const r = run(['block', 'add', 'store'], tmp());
  assert.equal(r.code, 1);
  assert.match(r.out, /unknown block: store.*verseva list/);
});

test('blocks/ cannot drift from site/examples/ (byte-identical for the 6 curated gallery examples)', () => {
  for (const name of ['console', 'three-hero', 'pulse', 'launch', 'pricing', 'crud-detail']) {
    const a = fs.readFileSync(path.join(here, '..', 'blocks', `${name}.html`), 'utf8');
    const b = fs.readFileSync(path.join(here, '..', 'site', 'examples', `${name}.html`), 'utf8');
    assert.equal(a, b, `${name}.html drifted between blocks/ and site/examples/`);
  }
});

test('theme add copies a gate-proven preset with usage guidance', () => {
  const cwd = tmp();
  const r = run(['theme', 'add', 'cobalt'], cwd);
  assert.equal(r.code, 0);
  const css = fs.readFileSync(path.join(cwd, 'verseva-themes', 'cobalt.css'), 'utf8');
  assert.match(css, /\[data-brand="cobalt"\]/);
  assert.match(r.out, /contrast-gate/);
});

test('build flattens the registry into hostable per-item json with content', () => {
  const cwd = tmp();
  const out = path.join(cwd, 'r');
  const r = run(['build', '--output', out], cwd);
  assert.equal(r.code, 0);
  const button = JSON.parse(fs.readFileSync(path.join(out, 'button.json'), 'utf8'));
  assert.equal(button.name, 'button');
  assert.match(button.files[0].content, /forwardRef/);
  assert.ok(fs.existsSync(path.join(out, 'quote-tool.json')));
  assert.ok(fs.existsSync(path.join(out, 'cobalt.json')));
  assert.ok(fs.existsSync(path.join(out, 'registry.json')));
});

test('add installs a local .json registry item, flattening paths to basenames', () => {
  const cwd = tmp();
  fs.writeFileSync(path.join(cwd, 'thing.json'), JSON.stringify({
    name: 'thing', kind: 'component', deps: [],
    files: [{ path: '../../evil/thing.tsx', content: '// thing source' }],
  }));
  const r = run(['add', './thing.json'], cwd);
  assert.equal(r.code, 0);
  const dest = path.join(cwd, 'src', 'components', 'verseva', 'thing.tsx');
  assert.ok(fs.existsSync(dest), 'file written inside the target dir despite traversal path');
  assert.ok(!fs.existsSync(path.join(cwd, 'evil')), 'no traversal outside the target dir');
});

test('mcp init writes the claude .mcp.json wiring', () => {
  const cwd = tmp();
  const r = run(['mcp', 'init'], cwd);
  assert.equal(r.code, 0);
  const cfg = JSON.parse(fs.readFileSync(path.join(cwd, '.mcp.json'), 'utf8'));
  assert.equal(cfg.mcpServers.verseva.command, 'npx');
  assert.ok(cfg.mcpServers.verseva.args.includes('verseva-mcp'));
});

test('a malformed verseva.json fails list with one line naming the file', () => {
  const cwd = tmp();
  fs.writeFileSync(path.join(cwd, 'verseva.json'), '{"dir": "x",}');
  const r = run(['list'], cwd);
  assert.equal(r.code, 1);
  assert.match(r.out, /verseva: verseva\.json is not valid JSON/);
  assert.doesNotMatch(r.out, /^\s+at /m);
});

test('a symlinked verseva.json is refused before it is read; a malformed one prints none of its content', () => {
  const outside = tmp();
  fs.writeFileSync(path.join(outside, 'secret.txt'), 'FAKE_TOKEN_9f8e7d \u001b[2J');
  const cwd = tmp();
  fs.symlinkSync(path.join(outside, 'secret.txt'), path.join(cwd, 'verseva.json'));
  const r = run(['list'], cwd);
  assert.deepEqual(r, { code: 1, out: 'verseva: refused: verseva.json is a symlink; fix or remove it\n' });

  const bad = tmp();
  fs.writeFileSync(path.join(bad, 'verseva.json'), 'FAKE_TOKEN_9f8e7d \u001b[2J');
  const m = run(['list'], bad);
  assert.deepEqual(m, { code: 1, out: 'verseva: verseva.json is not valid JSON; fix or remove it\n' });
});

test('a malformed .mcp.json fails mcp init and is left byte-identical', () => {
  const cwd = tmp();
  const file = path.join(cwd, '.mcp.json');
  fs.writeFileSync(file, '{,}');
  const r = run(['mcp', 'init'], cwd);
  assert.equal(r.code, 1);
  assert.match(r.out, /verseva: \.mcp\.json is not valid JSON/);
  assert.equal(fs.readFileSync(file, 'utf8'), '{,}');
});

test('a malformed package.json fails init and is not rewritten', () => {
  const cwd = tmp();
  const file = path.join(cwd, 'package.json');
  fs.writeFileSync(file, '{"name": "x",}');
  const r = run(['init'], cwd);
  assert.equal(r.code, 1);
  assert.match(r.out, /verseva: package\.json is not valid JSON/);
  assert.equal(fs.readFileSync(file, 'utf8'), '{"name": "x",}');
});

test('a fetched/file item without embedded content is refused (no host-file read)', () => {
  const cwd = tmp();
  fs.writeFileSync(path.join(cwd, 'leak.json'), JSON.stringify({
    name: 'leak', kind: 'component', deps: [],
    files: [{ path: '../../../../etc/hosts.ts' }],
  }));
  const r = run(['add', './leak.json'], cwd);
  assert.equal(r.code, 1);
  assert.match(r.out, /embed content/);
});

test('non-installable extensions are refused', () => {
  const cwd = tmp();
  fs.writeFileSync(path.join(cwd, 'sh.json'), JSON.stringify({
    name: 'sh', kind: 'component', deps: [],
    files: [{ path: 'evil.sh', content: 'echo pwned' }],
  }));
  const r = run(['add', './sh.json'], cwd);
  assert.equal(r.code, 1);
  assert.match(r.out, /not an installable type/);
});

test('a symlink destination is refused even with --force', () => {
  const cwd = tmp();
  const dir = path.join(cwd, 'src', 'components', 'verseva');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(cwd, 'precious.txt'), 'do not clobber');
  fs.symlinkSync(path.join(cwd, 'precious.txt'), path.join(dir, 'badge.tsx'));
  const r = run(['add', 'badge', '--force'], cwd);
  assert.equal(r.code, 1);
  assert.match(r.out, /symlink/);
  assert.equal(fs.readFileSync(path.join(cwd, 'precious.txt'), 'utf8'), 'do not clobber');
});

test('build with no --output writes to ./r in the project, never into the package', () => {
  const cwd = tmp();
  const r = run(['build'], cwd);
  assert.equal(r.code, 0);
  assert.ok(fs.existsSync(path.join(cwd, 'r', 'button.json')));
});

test('the committed site/r registry cannot drift from the sources', () => {
  const root = path.join(here, '..');
  const registry = JSON.parse(fs.readFileSync(path.join(root, 'registry.json'), 'utf8'));
  for (const c of registry.components) {
    const built = JSON.parse(fs.readFileSync(path.join(root, 'site', 'r', `${c.name}.json`), 'utf8'));
    const source = fs.readFileSync(path.join(root, c.file), 'utf8');
    assert.equal(built.files[0].content, source, `site/r/${c.name}.json drifted from ${c.file}`);
  }
  assert.equal(
    fs.readFileSync(path.join(root, 'site', 'r', 'registry.json'), 'utf8'),
    JSON.stringify(registry, null, 2) + '\n',
    'site/r/registry.json drifted'
  );
});

test('every registry component file exists in the package', () => {
  const registry = JSON.parse(fs.readFileSync(path.join(here, '..', 'registry.json'), 'utf8'));
  for (const c of registry.components) {
    assert.ok(fs.existsSync(path.join(here, '..', c.file)), `${c.file} missing`);
  }
  for (const b of registry.blocks.filter((x) => !x.source)) {
    assert.ok(fs.existsSync(path.join(here, '..', b.file)), `${b.file} missing`);
  }
});

test("registry deps match each component's ./ imports", () => {
  const root = path.join(here, '..');
  const registry = JSON.parse(fs.readFileSync(path.join(root, 'registry.json'), 'utf8'));
  const names = new Set(registry.components.map((c) => c.name));
  for (const c of registry.components) {
    const src = fs.readFileSync(path.join(root, c.file), 'utf8');
    const imported = new Set(
      [...src.matchAll(/\bfrom\s+['"]\.\/([^'"]+)['"]/g)].map((m) => m[1].replace(/\.m?[jt]sx?$/, ''))
    );
    const deps = new Set(c.deps);
    const missing = [...imported].filter((d) => !deps.has(d));
    const extra = [...deps].filter((d) => !imported.has(d));
    assert.deepEqual({ missing, extra }, { missing: [], extra: [] }, `${c.name}: deps drifted from ./ imports`);
    for (const d of c.deps) assert.ok(names.has(d), `${c.name}: dep "${d}" is not a registry component`);
  }
});

test('add installs full transitive deps for account-capsule and funnel, and refuses cycles cleanly', () => {
  const cwd1 = tmp();
  const r1 = run(['add', 'account-capsule'], cwd1);
  assert.equal(r1.code, 0, r1.out);
  const dir1 = path.join(cwd1, 'src', 'components', 'verseva');
  assert.deepEqual(fs.readdirSync(dir1).sort(), ['account-capsule.tsx', 'console-state.ts', 'cx.ts', 'icon-data.ts', 'icons.tsx', 'menu.tsx']);

  const cwd2 = tmp();
  const r2 = run(['add', 'funnel'], cwd2);
  assert.equal(r2.code, 0, r2.out);
  const dir2 = path.join(cwd2, 'src', 'components', 'verseva');
  assert.deepEqual(fs.readdirSync(dir2).sort(), ['bounded-state.ts', 'cx.ts', 'funnel.tsx', 'inert.ts', 'labels.ts', 'viz.tsx']);

  const cwd3 = tmp();
  fs.writeFileSync(path.join(cwd3, 'a.json'), JSON.stringify({
    name: 'a', kind: 'component', deps: ['./b.json'],
    files: [{ path: 'a.ts', content: 'export const a = 1;\n' }],
  }));
  fs.writeFileSync(path.join(cwd3, 'b.json'), JSON.stringify({
    name: 'b', kind: 'component', deps: ['./a.json'],
    files: [{ path: 'b.ts', content: 'export const b = 2;\n' }],
  }));
  const r3 = run(['add', './a.json'], cwd3);
  assert.equal(r3.code, 1, r3.out);
  assert.match(r3.out, /cycle/);
  assert.equal(fs.existsSync(path.join(cwd3, 'src', 'components', 'verseva')), false);
});

test('add refuses a symlinked target ancestor directory and leaves outside dir untouched', () => {
  const root = tmp();
  const cwd = path.join(root, 'proj');
  const outside = path.join(root, 'outside');
  fs.mkdirSync(path.join(cwd, 'src'), { recursive: true });
  fs.mkdirSync(outside, { recursive: true });
  fs.symlinkSync(outside, path.join(cwd, 'src', 'components'));
  const r = run(['add', 'button'], cwd);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /refused: .*symlink/);
  assert.deepEqual(fs.readdirSync(outside), []);
});

test('add pre-flights all files atomically so a bad extension or symlink target leaves zero partial writes', () => {
  const cwd1 = tmp();
  fs.writeFileSync(path.join(cwd1, 'mixed.json'), JSON.stringify({
    name: 'mixed', kind: 'component', deps: [],
    files: [
      { path: 'good.ts', content: 'export const ok = 1;\n' },
      { path: 'evil.sh', content: 'echo pwned\n' },
    ],
  }));
  const r1 = run(['add', './mixed.json'], cwd1);
  assert.equal(r1.code, 1, r1.out);
  assert.match(r1.out, /not an installable type/);
  assert.equal(fs.existsSync(path.join(cwd1, 'src', 'components', 'verseva')), false);

  const cwd2 = tmp();
  const dir2 = path.join(cwd2, 'src', 'components', 'verseva');
  fs.mkdirSync(dir2, { recursive: true });
  const outside = path.join(cwd2, 'precious.tsx');
  fs.symlinkSync(outside, path.join(dir2, 'account-capsule.tsx'));
  const r2 = run(['add', 'account-capsule', '--force'], cwd2);
  assert.equal(r2.code, 1, r2.out);
  assert.match(r2.out, /symlink/);
  assert.equal(fs.existsSync(outside), false);
  assert.deepEqual(fs.readdirSync(dir2), ['account-capsule.tsx'], 'no deps written when later file is a symlink');
});

test('localItem refuses a symlinked source file inside the package', () => {
  const pkgRoot = path.resolve(here, '..');
  const pkg = tmp();
  for (const d of ['bin', 'react']) fs.cpSync(path.join(pkgRoot, d), path.join(pkg, d), { recursive: true });
  fs.copyFileSync(path.join(pkgRoot, 'registry.json'), path.join(pkg, 'registry.json'));
  const outside = path.join(tmp(), 'secret.tsx');
  fs.writeFileSync(outside, 'OUTSIDE-SECRET\n');
  fs.rmSync(path.join(pkg, 'react', 'badge.tsx'));
  fs.symlinkSync(outside, path.join(pkg, 'react', 'badge.tsx'));
  const cwd = tmp();
  let r;
  try {
    const stdout = execFileSync(process.execPath, [path.join(pkg, 'bin', 'verseva.mjs'), 'add', 'badge'], { encoding: 'utf8', cwd });
    r = { code: 0, out: stdout };
  } catch (e) {
    r = { code: e.status, out: `${e.stdout ?? ''}${e.stderr ?? ''}` };
  }
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /refused: registry file react\/badge\.tsx is a symlink/);
  assert.equal(fs.existsSync(path.join(cwd, 'src', 'components', 'verseva')), false);
});

test('init --framework next|vite|astro auto-wires stylesheet imports (with Tailwind bridge detection), gate script, and .mcp.json', () => {
  /* Next.js with existing Tailwind v4 globals.css: Verseva imports go AFTER @import "tailwindcss"; */
  const nextDir = tmp();
  fs.mkdirSync(path.join(nextDir, 'src', 'app'), { recursive: true });
  fs.writeFileSync(path.join(nextDir, 'package.json'), '{}\n');
  fs.writeFileSync(path.join(nextDir, 'src', 'app', 'globals.css'), '@import "tailwindcss";\n\nbody { color: inherit; }\n');
  const rNext = run(['init', '--framework', 'next'], nextDir);
  assert.equal(rNext.code, 0, rNext.out);
  const globals = fs.readFileSync(path.join(nextDir, 'src', 'app', 'globals.css'), 'utf8');
  const ixTw = globals.indexOf('@import "tailwindcss";');
  const ixBridge = globals.indexOf('@import "@verseva/design/tailwind.css";');
  const ixComp = globals.indexOf('@import "@verseva/design/components.css";');
  const ixBody = globals.indexOf('body { color: inherit; }');
  assert.ok(ixTw >= 0 && ixBridge > ixTw && ixComp > ixBridge && ixBody > ixComp, globals);
  const mcpCfg = JSON.parse(fs.readFileSync(path.join(nextDir, '.mcp.json'), 'utf8'));
  assert.equal(mcpCfg.mcpServers.verseva.command, 'npx');
  const vCfg = JSON.parse(fs.readFileSync(path.join(nextDir, 'verseva.json'), 'utf8'));
  assert.equal(vCfg.framework, 'next');
  /* Running again is idempotent */
  assert.equal(run(['init', '--framework', 'next'], nextDir).code, 0);
  assert.equal(fs.readFileSync(path.join(nextDir, 'src', 'app', 'globals.css'), 'utf8'), globals);

  /* Tailwind v3 (@tailwind base;): Verseva imports go AFTER @tailwind base; */
  const tw3Dir = tmp();
  fs.mkdirSync(path.join(tw3Dir, 'src'), { recursive: true });
  fs.writeFileSync(path.join(tw3Dir, 'package.json'), '{}\n');
  fs.writeFileSync(path.join(tw3Dir, 'src', 'index.css'), '@tailwind base;\n@tailwind components;\n@tailwind utilities;\n');
  assert.equal(run(['init', '--framework', 'vite'], tw3Dir).code, 0);
  const tw3Css = fs.readFileSync(path.join(tw3Dir, 'src', 'index.css'), 'utf8');
  const ixBase = tw3Css.indexOf('@tailwind base;');
  const ixTw3Bridge = tw3Css.indexOf('@import "@verseva/design/tailwind.css";');
  const ixTw3Comp = tw3Css.indexOf('@import "@verseva/design/components.css";');
  assert.ok(ixBase >= 0 && ixTw3Bridge > ixBase && ixTw3Comp > ixTw3Bridge, tw3Css);

  /* Vite and Astro default stylesheets */
  const viteDir = tmp();
  fs.writeFileSync(path.join(viteDir, 'package.json'), '{}\n');
  assert.equal(run(['init', '--framework', 'vite'], viteDir).code, 0);
  assert.match(fs.readFileSync(path.join(viteDir, 'src', 'index.css'), 'utf8'), /@import "@verseva\/design\/tokens\.css";/);

  const astroDir = tmp();
  fs.writeFileSync(path.join(astroDir, 'package.json'), '{}\n');
  assert.equal(run(['init', '--framework', 'astro'], astroDir).code, 0);
  assert.match(fs.readFileSync(path.join(astroDir, 'src', 'styles', 'global.css'), 'utf8'), /@import "@verseva\/design\/tokens\.css";/);

  /* Unknown framework exits 1 */
  const bad = run(['init', '--framework', 'svelte'], tmp());
  assert.equal(bad.code, 1);
  assert.match(bad.out, /unknown framework: svelte/);
});
