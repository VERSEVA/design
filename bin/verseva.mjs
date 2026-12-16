#!/usr/bin/env node
/**
 * verseva: the source-distribution CLI. Like the shadcn model, components land
 * in YOUR project as source you own; unlike anything else, the gate suite can
 * prove the result stayed on-signature.
 *
 * Commands: one module each, bin/cmd-<name>.mjs, discovered at startup. A module exports
 *   match   the command word, or an array of them
 *   run     (ctx) => void; it exits when done, or returns to fall through to the help
 *   usage   its help lines
 *   order   a number; the help lists commands in ascending order
 * Adding a command is adding one file. Nothing in this file changes.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { InstallGuardError, preflightTargetFiles, validatePackageSource } from './cmd-add.mjs';

const binDir = path.dirname(fileURLToPath(import.meta.url));
const pkgRoot = path.join(binDir, '..');
const registry = JSON.parse(fs.readFileSync(path.join(pkgRoot, 'registry.json'), 'utf8'));

const args = process.argv.slice(2);
const flags = { force: args.includes('--force') };
const valueOf = (flag) => {
  const ix = args.indexOf(flag);
  return ix !== -1 ? args[ix + 1] : null;
};
const flagValueIxs = new Set(['--dir', '--output', '--client', '--framework'].map((f) => {
  const ix = args.indexOf(f);
  return ix === -1 ? -1 : ix + 1;
}));
const dirFlag = valueOf('--dir');
const words = args.filter((a, i) => !a.startsWith('--') && !flagValueIxs.has(i));
const [cmd, ...rest] = words;

/** Parse a project JSON file, or exit 1 with one line naming it (never rewritten). */
function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    console.error(`verseva: ${file} is not valid JSON; fix or remove it`);
    process.exit(1);
  }
}

/* A symlinked verseva.json is refused before it is read: its target's content never reaches the output. */
if (fs.lstatSync('verseva.json', { throwIfNoEntry: false })?.isSymbolicLink()) {
  console.error('verseva: refused: verseva.json is a symlink; fix or remove it');
  process.exit(1);
}
const config = fs.existsSync('verseva.json') ? readJson('verseva.json') : {};

/** Containment: written filenames flatten to basenames, extensions are allowlisted,
    and symlinked ancestors or destinations are refused before any directory or file write. */
function writeFileInto(destDir, name, content) {
  let entry;
  try {
    const { entries } = preflightTargetFiles(destDir, [name], { displayDir: destDir });
    entry = entries[0];
  } catch (e) {
    if (e instanceof InstallGuardError) {
      console.error(e.message);
      process.exit(1);
    }
    throw e;
  }
  const { absDest, shownDest, exists } = entry;
  if (exists && !flags.force) {
    console.log(`  kept    ${shownDest} (exists; --force overwrites)`);
    return shownDest;
  }
  fs.mkdirSync(path.dirname(absDest), { recursive: true });
  fs.writeFileSync(absDest, content);
  console.log(`  wrote   ${shownDest}`);
  return shownDest;
}

const rewriteBlockHrefs = (html) => html
  .replace(/href="(?:\.\.\/)+tokens\.css[^"]*"/g, 'href="node_modules/@verseva/design/tokens.css"')
  .replace(/href="(?:\.\.\/)+components\.css[^"]*"/g, 'href="node_modules/@verseva/design/components.css"');

function readPackageFile(relPath) {
  let src;
  try { src = validatePackageSource(pkgRoot, relPath); } catch (e) {
    if (e instanceof InstallGuardError) {
      console.error(e.message);
      process.exit(1);
    }
    throw e;
  }
  return fs.readFileSync(src, 'utf8');
}

/* A template installs as one file that opens from file://: each link to the package's
   tokens.css or components.css becomes a <style> holding that file, in the link's place.
   A function replacer, so a "$" in the CSS is never read as a replacement pattern. */
function inlineTemplate(html) {
  return html.replace(/<link rel="stylesheet" href="(?:\.\.\/)+(tokens|components)\.css(?:\?[^"]*)?">/g,
    (_, name) => `<style>\n${readPackageFile(`${name}.css`).trim()}\n</style>`);
}

/* A registry block with kind "template", as an installable item with its CSS inlined. */
function templateItem(name) {
  const block = registry.blocks.find((b) => b.name === name && b.kind === 'template');
  if (!block) return null;
  return {
    name: block.name,
    kind: 'template',
    description: block.description,
    deps: [],
    files: [{ path: `${block.name}.html`, content: inlineTemplate(readPackageFile(block.file)) }],
  };
}

/* A component by name; failing that, a template (add falls back to blocks for template names). */
function localItem(name) {
  const comp = registry.components.find((c) => c.name === name);
  if (!comp) return templateItem(name);
  return {
    name: comp.name,
    kind: comp.kind,
    description: comp.description,
    deps: comp.deps,
    files: [{ path: comp.file, content: readPackageFile(comp.file) }],
  };
}

/* Discovery reads this file's own directory and nothing else: regular files named
   cmd-<name>.mjs. A symlink is not a regular file, so nothing outside bin/ is ever loaded,
   and no path from the arguments or the working directory is imported. */
const RESERVED = new Set(['help', '--help', '-h', '--version']);
const isLines = (v) => Array.isArray(v) && v.every((l) => typeof l === 'string');
const isWords = (v) => v.length > 0 && v.every((w) => typeof w === 'string' && w.length > 0);
const stop = (line) => {
  console.error(`verseva: ${line}`);
  process.exit(1);
};

/* A module that fails to load, lacks one of its four exports, or claims a word that is
   reserved or already taken stops every command with one line naming the file. */
const commands = [];
const claimed = new Map();
const found = fs.readdirSync(binDir, { withFileTypes: true })
  .filter((ent) => ent.isFile() && /^cmd-[a-z0-9-]+\.mjs$/.test(ent.name))
  .map((ent) => ent.name)
  .sort();
for (const name of found) {
  const file = `bin/${name}`;
  let mod;
  try {
    mod = await import(pathToFileURL(path.join(binDir, name)).href);
  } catch (e) {
    stop(`${file} failed to load (${String(e?.message ?? e).split('\n')[0]})`);
  }
  const claims = [mod.match].flat();
  const bad = [
    !isWords(claims) && 'match',
    typeof mod.run !== 'function' && 'run',
    !isLines(mod.usage) && 'usage',
    !Number.isFinite(mod.order) && 'order',
  ].filter(Boolean);
  if (bad.length) stop(`${file} is not a command module (missing or invalid export: ${bad.join(', ')})`);
  for (const word of claims) {
    if (RESERVED.has(word)) stop(`${file} claims the reserved word "${word}"`);
    if (claimed.has(word)) stop(`command "${word}" is claimed by both ${claimed.get(word)} and ${file}`);
    claimed.set(word, file);
  }
  commands.push({ file, claims, run: mod.run, usage: mod.usage, order: mod.order });
}
commands.sort((a, b) => a.order - b.order || a.file.localeCompare(b.file));

const ctx = { pkgRoot, registry, config, rest, dirFlag, valueOf, readJson, writeFileInto, rewriteBlockHrefs, localItem, templateItem };
const command = commands.find((c) => c.claims.includes(cmd));
if (command) await command.run(ctx);

console.log(['verseva · the source-distribution CLI', '', ...commands.flatMap((c) => c.usage).map((l) => `  ${l}`)].join('\n'));
process.exit(cmd === undefined || cmd === 'help' ? 0 : 2);
