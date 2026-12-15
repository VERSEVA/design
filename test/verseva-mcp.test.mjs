import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';
import { DepResolveError, resolveRegistryDeps } from '../bin/cmd-add.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const pkgRoot = path.resolve(here, '..');
const registry = JSON.parse(fs.readFileSync(path.join(pkgRoot, 'registry.json'), 'utf8'));
const bin = path.join(here, '..', 'bin', 'verseva-mcp.mjs');
const fx = (...p) => path.join(here, 'fixtures', ...p);

/**
 * Per-session bound. Generous so a loaded host (parallel gates, agent sessions) does not
 * flake, still finite so a hung server fails. Override with VERSEVA_TEST_TIMEOUT_MS.
 */
const SESSION_TIMEOUT_MS = Number(process.env.VERSEVA_TEST_TIMEOUT_MS) || 120000;

/** Drive the stdio server: send newline-delimited JSON-RPC, collect responses by id. */
function session(requests, { timeoutMs = SESSION_TIMEOUT_MS, cwd, args = [bin] } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, args, { stdio: ['pipe', 'pipe', 'pipe'], cwd });
    const wanted = new Set(requests.filter((r) => r.id !== undefined).map((r) => r.id));
    const got = {};
    let buf = '';
    const timer = setTimeout(() => { child.kill(); reject(new Error(`mcp timeout after ${timeoutMs}ms; got ids ${Object.keys(got)}`)); }, timeoutMs);
    child.stdout.on('data', (d) => {
      buf += d;
      let nl;
      while ((nl = buf.indexOf('\n')) !== -1) {
        const line = buf.slice(0, nl);
        buf = buf.slice(nl + 1);
        if (!line.trim()) continue;
        const msg = JSON.parse(line);
        if (msg.id !== undefined) {
          got[msg.id] = msg;
          wanted.delete(msg.id);
          if (wanted.size === 0) {
            clearTimeout(timer);
            child.kill();
            resolve(got);
          }
        }
      }
    });
    child.on('error', reject);
    for (const r of requests) child.stdin.write(JSON.stringify({ jsonrpc: '2.0', ...r }) + '\n');
  });
}

test('initialize + tools/list expose the eight tools', async () => {
  const got = await session([
    { id: 1, method: 'initialize', params: { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 't', version: '0' } } },
    { method: 'notifications/initialized' },
    { id: 2, method: 'tools/list' },
  ]);
  assert.equal(got[1].result.serverInfo.name, 'verseva');
  const names = got[2].result.tools.map((t) => t.name);
  for (const n of ['list_registry', 'get_component', 'get_brief', 'get_block', 'get_tokens', 'get_laws', 'add_component', 'run_gate']) {
    assert.ok(names.includes(n), `missing tool ${n}`);
  }
});

test('get_component returns real source; unknown names error without crashing', async () => {
  const got = await session([
    { id: 1, method: 'initialize', params: {} },
    { id: 2, method: 'tools/call', params: { name: 'get_component', arguments: { name: 'button' } } },
    { id: 3, method: 'tools/call', params: { name: 'get_component', arguments: { name: 'nope' } } },
  ]);
  assert.match(got[2].result.content[0].text, /forwardRef/);
  assert.equal(got[3].result.isError, true);
});

test('run_gate cannot be rigged: flag smuggling, escapes, and call-time token files are refused', async () => {
  const got = await session([
    { id: 1, method: 'initialize', params: {} },
    { id: 2, method: 'tools/call', params: { name: 'run_gate', arguments: { paths: ['--allow', 'ugly', '.'] } } },
    { id: 3, method: 'tools/call', params: { name: 'run_gate', arguments: { paths: ['/etc'] } } },
    { id: 4, method: 'tools/call', params: { name: 'run_gate', arguments: { paths: [fx('proj-seam', 'inline.html')], extra_tokens: [fx('tokens-modern.css')] } } },
  ]);
  assert.equal(got[2].result.isError, true);
  assert.match(got[2].result.content[0].text, /never flags/);
  assert.equal(got[3].result.isError, true);
  assert.match(got[3].result.content[0].text, /outside the project/);
  assert.equal(got[4].result.isError, true);
  assert.match(got[4].result.content[0].text, /refused token file/);
});

test('add_component refuses a dir outside the project', async () => {
  const got = await session([
    { id: 1, method: 'initialize', params: {} },
    { id: 2, method: 'tools/call', params: { name: 'add_component', arguments: { name: 'button', dir: '../../escaped' } } },
  ]);
  assert.equal(got[2].result.isError, true);
  assert.match(got[2].result.content[0].text, /outside the project/);
});

test('add_component refuses to write through a dangling symlink', async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'verseva-mcp-'));
  const proj = path.join(root, 'proj');
  const dir = path.join(proj, 'src', 'components', 'verseva');
  fs.mkdirSync(dir, { recursive: true });
  const outside = path.join(root, 'outside.tsx');
  fs.symlinkSync(outside, path.join(dir, 'button.tsx'));
  const got = await session([
    { id: 1, method: 'initialize', params: {} },
    { id: 2, method: 'tools/call', params: { name: 'add_component', arguments: { name: 'button' } } },
  ], { cwd: proj });
  assert.equal(got[2].result.isError, true);
  assert.match(got[2].result.content[0].text, /refused: .*symlink/);
  assert.equal(fs.existsSync(outside), false);
  fs.rmSync(root, { recursive: true, force: true });
});

test('add_component writes the component and its deps into an empty dir', async () => {
  const proj = fs.mkdtempSync(path.join(os.tmpdir(), 'verseva-mcp-'));
  const got = await session([
    { id: 1, method: 'initialize', params: {} },
    { id: 2, method: 'tools/call', params: { name: 'add_component', arguments: { name: 'button' } } },
  ], { cwd: proj });
  assert.notEqual(got[2].result.isError, true);
  for (const f of ['button.tsx', 'cx.ts']) assert.ok(fs.existsSync(path.join(proj, 'src', 'components', 'verseva', f)), f);
  fs.rmSync(proj, { recursive: true, force: true });
});

test('run_gate proves a clean path and fails a dirty one', async () => {
  const got = await session([
    { id: 1, method: 'initialize', params: {} },
    { id: 2, method: 'tools/call', params: { name: 'run_gate', arguments: { paths: [fx('proj-type', 'good.css')] } } },
    { id: 3, method: 'tools/call', params: { name: 'run_gate', arguments: { paths: [fx('proj-seam', 'inline.html')] } } },
  ]);
  assert.match(got[2].result.content[0].text, /ON-SIGNATURE, proven/);
  assert.equal(got[3].result.isError, true);
  assert.match(got[3].result.content[0].text, /GATE FAILED/);
});

test('run_gate on a path that does not exist reports GATE ERRORED, not GATE FAILED', async () => {
  const got = await session([
    { id: 1, method: 'initialize', params: {} },
    { id: 2, method: 'tools/call', params: { name: 'run_gate', arguments: { paths: ['nope'] } } },
  ]);
  assert.equal(got[2].result.isError, true);
  assert.match(got[2].result.content[0].text, /^GATE ERRORED/);
  assert.match(got[2].result.content[0].text, /no such file: nope/);
});

test('a hung server fails the session within its timeout', async () => {
  const hang = ['-e', 'setInterval(() => {}, 1000)'];
  const t0 = Date.now();
  await assert.rejects(session([{ id: 1, method: 'initialize', params: {} }], { timeoutMs: 500, args: hang }), /mcp timeout after 500ms; got ids $/);
  assert.ok(Date.now() - t0 < 5000);
});

/** Write raw lines to the server; resolve with the first `count` responses, in order. */
function rawSession(lines, count) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [bin], { stdio: ['pipe', 'pipe', 'pipe'] });
    const out = [];
    let buf = '';
    const timer = setTimeout(() => { child.kill(); reject(new Error(`mcp timeout; got ${JSON.stringify(out)}`)); }, SESSION_TIMEOUT_MS);
    child.stdout.on('data', (d) => {
      buf += d;
      let nl;
      while ((nl = buf.indexOf('\n')) !== -1) {
        const line = buf.slice(0, nl);
        buf = buf.slice(nl + 1);
        if (line.trim()) out.push(JSON.parse(line));
        if (out.length === count) { clearTimeout(timer); child.kill(); resolve(out); }
      }
    });
    child.on('error', reject);
    for (const l of lines) child.stdin.write(l + '\n');
  });
}

test('a raw U+2028 or U+2029 inside a request string does not split the line; the call gets its reply', async () => {
  const call = (id, name) => `{"jsonrpc":"2.0","id":${id},"method":"tools/call","params":{"name":"get_brief","arguments":{"name":"${name}"}}}`;
  const got = await rawSession([call(1, 'button x'), call(2, 'card y'), '{"jsonrpc":"2.0","id":3,"method":"ping"}'], 3);
  assert.deepEqual(got.map((m) => m.id), [1, 2, 3]);
  assert.equal(got[0].result.isError, true);
  assert.match(got[0].result.content[0].text, /^refused: "button\?x" is not a registry name/);
  assert.equal(got[1].result.isError, true);
  assert.deepEqual(got[2].result, {});
});

test('a line that does not parse gets -32700 with id null, and the server keeps answering', async () => {
  const got = await rawSession(['{nope', '{"jsonrpc":"2.0","id":7,"method":"ping"}'], 2);
  assert.deepEqual(got[0], { jsonrpc: '2.0', id: null, error: { code: -32700, message: 'parse error' } });
  assert.equal(got[1].id, 7);
});

test('a JSON null, number or string line gets -32600 with id null instead of crashing the server', async () => {
  const got = await rawSession(['null', '42', '"tools/list"', '{"jsonrpc":"2.0","id":8,"method":"ping"}'], 4);
  for (const m of got.slice(0, 3)) assert.deepEqual(m, { jsonrpc: '2.0', id: null, error: { code: -32600, message: 'invalid request' } });
  assert.equal(got[3].id, 8);
});

/** Every relative `./foo` import in a source file, normalized to its bare module stem. */
const localImports = (file) => [...fs.readFileSync(file, 'utf8').matchAll(/\bfrom\s+['"]\.\/([^'"]+)['"]/g)]
  .map((m) => m[1].replace(/\.m?[jt]sx?$/, ''));

test('resolveRegistryDeps resolves transitive closures in dependency-first order and enforces cycle, depth, and item caps', () => {
  for (const comp of registry.components) {
    const resolved = resolveRegistryDeps(registry, comp.name);
    const indexByName = new Map(resolved.map((item, idx) => [item.name, idx]));
    assert.equal(resolved.at(-1).name, comp.name, `${comp.name} lands last`);
    for (const item of resolved) {
      for (const imp of localImports(path.join(pkgRoot, item.file))) {
        assert.ok(indexByName.has(imp), `${comp.name}: missing transitive dep "${imp}" imported by ${item.name}`);
        assert.ok(indexByName.get(imp) < indexByName.get(item.name), `${comp.name}: "${imp}" must resolve before ${item.name}`);
      }
    }
  }

  const cycleReg = {
    components: [
      { name: 'a', file: 'react/cx.ts', deps: ['b'] },
      { name: 'b', file: 'react/cx.ts', deps: ['a'] },
    ],
  };
  assert.throws(() => resolveRegistryDeps(cycleReg, 'a'), (e) => e instanceof DepResolveError && /cycle/.test(e.message));

  const exactDepthReg = {
    components: Array.from({ length: 11 }, (_, i) => ({
      name: `d${i}`, file: 'react/cx.ts', deps: i < 10 ? [`d${i + 1}`] : [],
    })),
  };
  assert.equal(resolveRegistryDeps(exactDepthReg, 'd0').length, 11);

  const deepReg = {
    components: Array.from({ length: 12 }, (_, i) => ({
      name: `n${i}`, file: 'react/cx.ts', deps: i < 11 ? [`n${i + 1}`] : [],
    })),
  };
  assert.throws(() => resolveRegistryDeps(deepReg, 'n0'), (e) => e instanceof DepResolveError && /deeper than 10/.test(e.message));

  const exact50Reg = {
    components: [
      { name: 'root', file: 'react/cx.ts', deps: Array.from({ length: 49 }, (_, i) => `leaf${i}`) },
      ...Array.from({ length: 49 }, (_, i) => ({ name: `leaf${i}`, file: 'react/cx.ts', deps: [] })),
    ],
  };
  const resolved50 = resolveRegistryDeps(exact50Reg, 'root');
  assert.equal(resolved50.length, 50);
  assert.equal(resolved50.at(-1).name, 'root');

  const wideReg = {
    components: [
      { name: 'root', file: 'react/cx.ts', deps: Array.from({ length: 50 }, (_, i) => `leaf${i}`) },
      ...Array.from({ length: 50 }, (_, i) => ({ name: `leaf${i}`, file: 'react/cx.ts', deps: [] })),
    ],
  };
  assert.throws(() => resolveRegistryDeps(wideReg, 'root'), (e) => e instanceof DepResolveError && /more than 50/.test(e.message));
});

test('add_component installs all transitive deps for account-capsule, funnel, and widget-grid', async () => {
  const cases = [
    ['account-capsule', ['account-capsule.tsx', 'menu.tsx', 'console-state.ts', 'cx.ts']],
    ['funnel', ['funnel.tsx', 'viz.tsx', 'bounded-state.ts', 'labels.ts', 'cx.ts']],
    ['widget-grid', ['widget-grid.tsx', 'widget-gallery.tsx', 'widget-state.ts', 'inert.ts', 'cx.ts']],
  ];
  for (const [name, expectedFiles] of cases) {
    const proj = fs.mkdtempSync(path.join(os.tmpdir(), `verseva-mcp-${name}-`));
    try {
      const got = await session([
        { id: 1, method: 'initialize', params: {} },
        { id: 2, method: 'tools/call', params: { name: 'add_component', arguments: { name } } },
      ], { cwd: proj });
      assert.notEqual(got[2].result.isError, true, `${name}: ${got[2].result.content[0].text}`);
      const dir = path.join(proj, 'src', 'components', 'verseva');
      const present = new Set(fs.readdirSync(dir));
      assert.deepEqual([...present].sort(), [...expectedFiles].sort(), `${name}: installed file set`);
      const stems = new Set([...present].map((f) => f.replace(/\.m?[jt]sx?$/, '')));
      for (const f of present) {
        for (const imp of localImports(path.join(dir, f))) {
          assert.ok(stems.has(imp), `${name}: ${f} imports missing ./${imp}`);
        }
      }
    } finally {
      fs.rmSync(proj, { recursive: true, force: true });
    }
  }
});

test('add_component refuses a symlinked transitive dep or symlinked target dir without leaving partial writes', async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'verseva-mcp-sym-'));
  try {
    const proj1 = path.join(root, 'proj1');
    const dir1 = path.join(proj1, 'src', 'components', 'verseva');
    fs.mkdirSync(dir1, { recursive: true });
    const outsideFile = path.join(root, 'outside-cx.ts');
    fs.symlinkSync(outsideFile, path.join(dir1, 'cx.ts'));
    const got1 = await session([
      { id: 1, method: 'initialize', params: {} },
      { id: 2, method: 'tools/call', params: { name: 'add_component', arguments: { name: 'account-capsule' } } },
    ], { cwd: proj1 });
    assert.equal(got1[2].result.isError, true);
    assert.match(got1[2].result.content[0].text, /refused: .*symlink/);
    assert.equal(fs.existsSync(outsideFile), false);
    assert.deepEqual(fs.readdirSync(dir1), ['cx.ts'], 'no partial files written on symlink refusal');

    const proj2 = path.join(root, 'proj2');
    const outsideDir = path.join(root, 'outside-dir');
    fs.mkdirSync(path.join(proj2, 'src'), { recursive: true });
    fs.mkdirSync(outsideDir, { recursive: true });
    fs.symlinkSync(outsideDir, path.join(proj2, 'src', 'components'));
    const got2 = await session([
      { id: 1, method: 'initialize', params: {} },
      { id: 2, method: 'tools/call', params: { name: 'add_component', arguments: { name: 'button' } } },
    ], { cwd: proj2 });
    assert.equal(got2[2].result.isError, true);
    assert.match(got2[2].result.content[0].text, /refused: .*symlink/);
    assert.deepEqual(fs.readdirSync(outsideDir), []);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
