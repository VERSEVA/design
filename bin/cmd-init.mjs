/**
 * verseva init [--framework next|vite|astro]: initialize verseva.json, a "gate"
 * script, and (when --framework is specified) auto-wire CSS imports, Tailwind bridge,
 * and .mcp.json for the framework.
 */
import fs from 'node:fs';
import path from 'node:path';
import { InstallGuardError, validateTargetDir } from './cmd-add.mjs';

export const match = 'init';
export const order = 20;
export const usage = ['npx verseva init [--framework next|vite|astro]'];

const FRAMEWORKS = {
  next: {
    cssCandidates: ['src/app/globals.css', 'app/globals.css'],
    defaultCss: () => (fs.existsSync('app') && !fs.existsSync('src') ? 'app/globals.css' : 'src/app/globals.css'),
    srcDir: () => (fs.existsSync('src') ? 'src' : fs.existsSync('app') ? 'app' : 'src'),
  },
  vite: {
    cssCandidates: ['src/index.css', 'src/main.css', 'src/App.css'],
    defaultCss: () => 'src/index.css',
    srcDir: () => 'src',
  },
  astro: {
    cssCandidates: ['src/styles/global.css', 'src/styles/main.css'],
    defaultCss: () => 'src/styles/global.css',
    srcDir: () => 'src',
  },
};

function wireStylesheet(framework) {
  const spec = FRAMEWORKS[framework];
  const target = spec.cssCandidates.find((p) => fs.existsSync(p)) ?? spec.defaultCss();
  const absDir = validateTargetDir(path.dirname(target), { cwd: process.cwd(), containToCwd: true });
  const absFile = path.join(absDir, path.basename(target));
  let st = null;
  try { st = fs.lstatSync(absFile); } catch (e) { if (e.code !== 'ENOENT') throw e; }
  if (st?.isSymbolicLink()) throw new InstallGuardError(`refused: ${target} is a symlink; will not write through it`);
  const existing = st ? fs.readFileSync(absFile, 'utf8') : '';
  const twLine = existing.match(/^[ \t]*(?:@import\s+["']tailwindcss["'][^;\n]*;|@tailwind\s+[\w-]+\s*;)[ \t]*(?:\/\*[^\n]*\*\/[ \t]*)?(?:\r?\n|$)/m);
  const usesTailwind = twLine !== null;
  const wanted = usesTailwind
    ? ['@import "@verseva/design/tailwind.css";', '@import "@verseva/design/components.css";']
    : ['@import "@verseva/design/tokens.css";', '@import "@verseva/design/components.css";'];
  const missing = wanted.filter((line) => !existing.includes(line.replace(/"/g, "'")) && !existing.includes(line));
  if (missing.length === 0 && st) {
    console.log(`  kept    ${target} (signature imports present)`);
    return target;
  }
  fs.mkdirSync(absDir, { recursive: true });
  let next;
  if (!existing) {
    next = `${missing.join('\n')}\n`;
  } else if (twLine) {
    const existingBridge = existing.match(/^[ \t]*@import\s+["']@verseva\/design\/tailwind\.css["'][^;\n]*;[ \t]*(?:\r?\n|$)/m);
    const anchor = existingBridge && !missing.some((l) => l.includes('tailwind.css')) ? existingBridge : twLine;
    const at = anchor.index + anchor[0].length;
    const before = existing.slice(0, at);
    const after = existing.slice(at);
    const sep = before.endsWith('\n') ? '' : '\n';
    next = `${before}${sep}${missing.join('\n')}\n${after}`;
  } else {
    next = `${missing.join('\n')}\n${existing}`;
  }
  fs.writeFileSync(absFile, next);
  console.log(`  ${st ? 'updated' : 'wrote  '} ${target}`);
  return target;
}

function wireMcp(readJson) {
  const file = '.mcp.json';
  const st = fs.lstatSync(file, { throwIfNoEntry: false });
  if (st?.isSymbolicLink()) throw new InstallGuardError('refused: .mcp.json is a symlink; will not write through it');
  const existing = st ? readJson(file) : {};
  existing.mcpServers = {
    ...existing.mcpServers,
    verseva: { command: 'npx', args: ['-y', '-p', '@verseva/design', 'verseva-mcp'] },
  };
  fs.writeFileSync(file, JSON.stringify(existing, null, 2) + '\n');
  console.log(`  ${st ? 'updated' : 'wrote  '} ${file}`);
}

export function run({ readJson, valueOf }) {
  const framework = valueOf('--framework');
  if (framework !== null && !Object.hasOwn(FRAMEWORKS, framework)) {
    console.error(`unknown framework: ${framework} (next | vite | astro)`);
    process.exit(1);
  }
  const srcDir = framework ? FRAMEWORKS[framework].srcDir() : 'src';
  const defaultDir = `${srcDir}/components/verseva`;

  if (!fs.existsSync('verseva.json')) {
    const cfg = framework
      ? { dir: defaultDir, framework, registries: {} }
      : { dir: 'src/components/verseva', registries: {} };
    fs.writeFileSync('verseva.json', JSON.stringify(cfg, null, 2) + '\n');
    console.log('  wrote   verseva.json');
  }
  if (fs.existsSync('package.json')) {
    const pkg = readJson('package.json');
    pkg.scripts ??= {};
    if (!pkg.scripts.gate) {
      pkg.scripts.gate = `verseva-gate --tokens node_modules/@verseva/design/tokens.css ${srcDir}`;
      fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n');
      console.log('  added   "gate" script to package.json');
    }
  }
  if (framework) {
    try {
      wireStylesheet(framework);
      wireMcp(readJson);
    } catch (e) {
      if (e instanceof InstallGuardError) {
        console.error(e.message);
        process.exit(1);
      }
      throw e;
    }
    console.log(`\nInitialized for ${framework}.`);
    console.log('Next: npx verseva add button field toast');
    console.log('Verify: npm run gate');
    process.exit(0);
  }
  console.log('\nImport the signature once, near your app root:');
  console.log("  import '@verseva/design/tokens.css';");
  console.log("  import '@verseva/design/components.css';");
  console.log('\nThen: npx verseva add button field toast');
  console.log('Agents: npx verseva mcp init');
  console.log('Ship only what passes: npm run gate');
  process.exit(0);
}
