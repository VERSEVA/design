/**
 * verseva add <name...> [--dir d] [--force]: copy registry items, and their deps, into the
 * project as source. Name forms: bare (this package's registry), @ns/name (a namespace from
 * verseva.json "registries"), a full https URL, or a local .json item file.
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

export const match = 'add';
export const order = 30;
export const usage = ['npx verseva add <name | @ns/name | url | file.json ...> [--dir d] [--force]'];

export const MAX_DEP_DEPTH = 10;
export const MAX_DEP_ITEMS = 50;
export const ALLOWED_EXT = new Set(['.tsx', '.ts', '.jsx', '.js', '.css', '.html']);

export class DepResolveError extends Error {}
export class InstallGuardError extends Error {}

function commonAncestor(a, b) {
  const root = path.parse(a).root;
  if (root !== path.parse(b).root) return root;
  const pa = path.resolve(a).slice(root.length).split(path.sep).filter(Boolean);
  const pb = path.resolve(b).slice(root.length).split(path.sep).filter(Boolean);
  const shared = [];
  for (let i = 0; i < Math.min(pa.length, pb.length) && pa[i] === pb[i]; i++) {
    shared.push(pa[i]);
  }
  return shared.length ? path.join(root, ...shared) : root;
}

/**
 * Validate a target directory before creating or writing: optionally enforce containment
 * inside cwd (MCP), and refuse any existing symlink or non-directory ancestor segment.
 */
export function validateTargetDir(destDir, { cwd = process.cwd(), containToCwd = false } = {}) {
  if (typeof destDir !== 'string' || destDir.length === 0) {
    throw new InstallGuardError('refused: dir must be a string');
  }
  const abs = path.resolve(cwd, destDir);
  const cwdPrefix = cwd.endsWith(path.sep) ? cwd : cwd + path.sep;
  const insideCwd = abs === cwd || abs.startsWith(cwdPrefix);
  if (containToCwd && !insideCwd) {
    throw new InstallGuardError(`refused: dir resolves outside the project (${abs}); add_component writes inside the working directory only`);
  }
  const fsRoot = path.parse(abs).root;
  const stopAt = insideCwd ? cwd : commonAncestor(cwd, abs);
  /* When destDir shares no non-root ancestor with cwd, check only the target path itself
     so OS-level root symlinks (such as macOS /tmp -> /private/tmp) are not misflagged. */
  if (!insideCwd && stopAt === fsRoot) {
    let lst = null;
    try { lst = fs.lstatSync(abs); } catch (e) { if (e.code !== 'ENOENT') throw e; }
    if (lst?.isSymbolicLink()) throw new InstallGuardError(`refused: ${abs} is a symlink; will not write through it`);
    if (lst && !lst.isDirectory()) throw new InstallGuardError(`refused: ${abs} is not a directory`);
    return abs;
  }
  const realStop = fs.realpathSync(stopAt);
  const stopPrefix = stopAt.endsWith(path.sep) ? stopAt : stopAt + path.sep;
  let check = abs;
  while (check !== stopAt && check.startsWith(stopPrefix)) {
    let lst = null;
    try { lst = fs.lstatSync(check); } catch (e) { if (e.code !== 'ENOENT') throw e; }
    if (lst) {
      if (lst.isSymbolicLink()) {
        throw new InstallGuardError(`refused: ${check} is a symlink; will not write through it`);
      }
      if (!lst.isDirectory()) {
        throw new InstallGuardError(`refused: ${check} is not a directory`);
      }
      const expectedReal = path.join(realStop, path.relative(stopAt, check));
      if (fs.realpathSync(check) !== expectedReal) {
        throw new InstallGuardError(`refused: ${check} sits behind a symlink; will not write through it`);
      }
      break;
    }
    const parent = path.dirname(check);
    if (parent === check) break;
    check = parent;
  }
  return abs;
}

/** Validate that a package source file is a regular non-symlink file contained inside pkgRoot. */
export function validatePackageSource(pkgRoot, relPath) {
  const realPkgRoot = fs.realpathSync(pkgRoot);
  const src = path.resolve(realPkgRoot, relPath);
  if (!src.startsWith(realPkgRoot + path.sep)) {
    throw new InstallGuardError(`refused: registry file ${relPath} resolves outside the package`);
  }
  let st;
  try { st = fs.lstatSync(src); } catch {
    throw new InstallGuardError(`registry is inconsistent: file ${relPath} does not exist`);
  }
  if (st.isSymbolicLink()) {
    throw new InstallGuardError(`refused: registry file ${relPath} is a symlink`);
  }
  const realSrc = fs.realpathSync(src);
  if (!realSrc.startsWith(realPkgRoot + path.sep) || !st.isFile()) {
    throw new InstallGuardError(`refused: registry file ${relPath} resolves outside the package`);
  }
  return realSrc;
}

/**
 * Two-phase pre-flight for a batch of target files: checks target directory ancestors,
 * extension allowlist, and destination symlinks before any mkdir or write runs.
 */
export function preflightTargetFiles(destDir, fileNames, { cwd = process.cwd(), containToCwd = false, displayDir = destDir } = {}) {
  const absDir = validateTargetDir(destDir, { cwd, containToCwd });
  const entries = [];
  for (const name of fileNames) {
    const base = path.basename(name);
    if (!ALLOWED_EXT.has(path.extname(base))) {
      throw new InstallGuardError(`refused: ${base} (${path.extname(base) || 'no extension'} is not an installable type; allowed: ${[...ALLOWED_EXT].join(' ')})`);
    }
    const absDest = path.join(absDir, base);
    const shownDest = path.join(displayDir, base);
    let st = null;
    try { st = fs.lstatSync(absDest); } catch (e) { if (e.code !== 'ENOENT' && e.code !== 'ENOTDIR') throw e; }
    if (st?.isSymbolicLink()) {
      throw new InstallGuardError(`refused: ${shownDest} is a symlink; will not write through it`);
    }
    if (st && !st.isFile()) {
      throw new InstallGuardError(`refused: ${shownDest} is not a regular file`);
    }
    entries.push({ base, absDest, shownDest, exists: Boolean(st) });
  }
  return { absDir, entries };
}

/**
 * Walk transitive dependencies in topological post-order (dependencies before dependents),
 * yielding each spec for the caller to load synchronously or asynchronously.
 * Enforces cycle detection, max depth, and total item cap. Shared by `verseva add` and MCP.
 */
function* walkDeps(specs, { maxDepth = MAX_DEP_DEPTH, maxItems = MAX_DEP_ITEMS } = {}) {
  const seen = new Set();
  const visiting = [];
  const visitingSet = new Set();
  const ordered = [];

  function* visit(spec, depth, parentCtx) {
    if (visitingSet.has(spec)) {
      const start = visiting.indexOf(spec);
      const cycle = [...visiting.slice(start), spec].join(' -> ');
      throw new DepResolveError(`dependency cycle detected: ${cycle}`);
    }
    if (seen.has(spec)) return;
    if (depth > maxDepth) {
      throw new DepResolveError(`dependency chain deeper than ${maxDepth}; refusing (cycle?)`);
    }
    if (seen.size + visiting.length + 1 > maxItems) {
      throw new DepResolveError(`more than ${maxItems} items in one add; refusing`);
    }
    visiting.push(spec);
    visitingSet.add(spec);
    const loaded = yield { spec, depth, parentCtx };
    for (const next of loaded.deps ?? []) {
      yield* visit(next.spec, depth + 1, next.ctx ?? null);
    }
    visiting.pop();
    visitingSet.delete(spec);
    seen.add(spec);
    ordered.push(loaded.entry);
  }

  for (const spec of specs) {
    yield* visit(spec, 0, null);
  }
  return ordered;
}

/** Resolve transitive dependencies synchronously using the shared walker. */
export function resolveDepsSync(specs, load, opts) {
  const gen = walkDeps(specs, opts);
  let step = gen.next();
  while (!step.done) step = gen.next(load(step.value));
  return step.value;
}

/** Resolve transitive dependencies asynchronously using the shared walker. */
export async function resolveDepsAsync(specs, load, opts) {
  const gen = walkDeps(specs, opts);
  let step = gen.next();
  while (!step.done) step = gen.next(await load(step.value));
  return step.value;
}

/** Resolve one registry component and all of its transitive dependencies in install order. */
export function resolveRegistryDeps(registry, name, opts) {
  const byName = new Map(registry.components.map((c) => [c.name, c]));
  return resolveDepsSync([name], ({ spec, depth }) => {
    const item = byName.get(spec);
    if (!item) {
      throw new DepResolveError(depth === 0 ? `unknown component: ${spec}` : `registry is inconsistent: dep ${spec} not found`);
    }
    const deps = (item.deps ?? [])
      .filter((d) => typeof d === 'string')
      .map((d) => ({ spec: d, ctx: null }));
    return { deps, entry: item };
  }, opts);
}

/* Returning without exiting hands over to the help text (exit 2). */
export async function run({ config, dirFlag, rest, localItem, rewriteBlockHrefs, writeFileInto }) {
  if (rest[0] === undefined) return;
  function requireHttps(url) {
    const u = new URL(url);
    if (u.protocol === 'http:' && !['localhost', '127.0.0.1'].includes(u.hostname)) {
      console.error(`refused: ${url} is cleartext http; registries must be https (localhost excepted)`);
      process.exit(1);
    }
    return u;
  }

  async function fetchJson(url) {
    const u = requireHttps(url);
    let res;
    try {
      res = await fetch(url, { signal: AbortSignal.timeout(10000) });
    } catch (e) {
      console.error(`fetch failed: ${url} (${e?.cause?.code ?? e?.name ?? e})`);
      process.exit(1);
    }
    if (!res.ok) {
      console.error(`fetch failed: ${url} (${res.status})`);
      process.exit(1);
    }
    try {
      return { json: await res.json(), origin: u.origin };
    } catch {
      console.error(`not a registry item: ${url} (expected JSON, got ${res.headers.get('content-type') ?? 'unknown'})`);
      process.exit(1);
    }
  }

  /** Resolve a spec to an item + its trust context. Remote deps stay pinned to
      the origin (and template) of the item that declared them. */
  async function fetchItem(spec, parentCtx) {
    if (spec.startsWith('@')) {
      if (parentCtx) {
        console.error(`refused: remote item declared a cross-namespace dep (${spec}); deps must stay in their own registry`);
        process.exit(1);
      }
      const slash = spec.indexOf('/');
      const ns = spec.slice(0, slash);
      const name = spec.slice(slash + 1);
      const template = config.registries?.[ns];
      if (!template) {
        console.error(`unknown namespace ${ns}: add it to verseva.json under "registries", e.g. {"${ns}": "https://host/r/{name}.json"}`);
        process.exit(1);
      }
      const url = template.replace('{name}', name);
      const { json, origin } = await fetchJson(url);
      return { item: json, ctx: { origin, template } };
    }
    if (spec.startsWith('http://') || spec.startsWith('https://')) {
      const origin = requireHttps(spec).origin;
      if (parentCtx && parentCtx.origin !== origin) {
        console.error(`refused: dep ${spec} crosses origins (item came from ${parentCtx.origin})`);
        process.exit(1);
      }
      const { json } = await fetchJson(spec);
      return { item: json, ctx: { origin, template: parentCtx?.template ?? null, url: spec } };
    }
    if (spec.endsWith('.json') && fs.existsSync(spec)) {
      return { item: JSON.parse(fs.readFileSync(spec, 'utf8')), ctx: { origin: 'file', template: null } };
    }
    return null;
  }

  function validateItemFiles(spec, item, isFetched) {
    if (!Array.isArray(item.files) || item.files.length === 0) {
      console.error(`malformed item ${spec}: no files array`);
      process.exit(1);
    }
    for (const f of item.files) {
      if (typeof f?.path !== 'string' || f.path.length === 0) {
        console.error(`malformed item ${spec}: a file entry has no path`);
        process.exit(1);
      }
      if (isFetched && typeof f.content !== 'string') {
        console.error(`refused: ${spec} file ${f.path} does not embed content; fetched and file items must embed content as a string`);
        process.exit(1);
      }
    }
  }

  /* Set when an add copies a file that imports react. */
  let addedReact = false;

  /** The react version installed in the consumer's project (cwd), or null. */
  function installedReact() {
    try {
      const req = createRequire(path.join(process.cwd(), 'package.json'));
      return JSON.parse(fs.readFileSync(req.resolve('react/package.json'), 'utf8')).version ?? null;
    } catch { return null; }
  }

  const dir = dirFlag ?? config.dir ?? 'src/components/verseva';
  let resolved;
  try {
    resolved = await resolveDepsAsync(rest, async ({ spec, parentCtx }) => {
      const fetched = await fetchItem(spec, parentCtx);
      const item = fetched ? fetched.item : localItem(spec);
      if (!item) {
        console.error(`unknown component: ${spec} (try: verseva list)`);
        process.exit(1);
      }
      validateItemFiles(spec, item, !!fetched);
      const deps = (item.deps ?? [])
        .filter((dep) => typeof dep === 'string')
        .map((dep) => {
          let depSpec = dep;
          if (fetched) {
            if (dep.startsWith('http://') || dep.startsWith('https://')) depSpec = dep;
            else if (fetched.ctx.template) depSpec = fetched.ctx.template.replace('{name}', dep);
            else if (fetched.ctx.url) depSpec = new URL(`${dep}.json`, fetched.ctx.url).href;
            else depSpec = dep;
          }
          return { spec: depSpec, ctx: fetched?.ctx ?? null };
        });
      return { deps, entry: item };
    });
  } catch (e) {
    if (e instanceof DepResolveError) {
      console.error(e.message);
      process.exit(1);
    }
    throw e;
  }
  const writes = [];
  for (const item of resolved) {
    for (const f of item.files) {
      const content = f.content;
      if (/from ['"]react['"]/.test(content)) addedReact = true;
      const finalContent = f.path.endsWith('.html') ? rewriteBlockHrefs(content) : content;
      writes.push({ name: f.path, content: finalContent });
    }
  }
  try {
    preflightTargetFiles(dir, writes.map((w) => w.name), { displayDir: dir });
  } catch (e) {
    if (e instanceof InstallGuardError) {
      console.error(e.message);
      process.exit(1);
    }
    throw e;
  }
  for (const w of writes) {
    writeFileInto(dir, w.name, w.content);
  }
  const react = addedReact ? installedReact() : null;
  if (react && Number.parseInt(react, 10) < 18) console.error(`verseva: react ${react} is installed; the React parts need React 18 or later.`);
  console.log(`\nYours now. Edit freely; re-run with --force to reset to the kit's cut.`);
  process.exit(0);
}
