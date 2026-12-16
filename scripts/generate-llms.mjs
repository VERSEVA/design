#!/usr/bin/env node
/**
 * generate-llms.mjs: emits deterministic AI-discovery bundles (`llms.txt` and
 * `llms-full.txt`) from the package's live docs, registry, and MCP server.
 *
 * Usage:
 *   node scripts/generate-llms.mjs [--out <dir>] [--root <dir>]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseLaws } from '../bin/brief.mjs';

const defaultRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const GATES = [
  ['verseva-hex-gate', 'Enforcing', 'Blocks hardcoded hex, rgb(), rgba(), hsl(), hsla(), and oklch() literals not drawn from tokens.'],
  ['verseva-contrast-gate', 'Enforcing', 'Measures WCAG AA contrast across dark, light, prefers-contrast: more, and every [data-brand] theme.'],
  ['verseva-spacing-gate', 'Enforcing', 'Blocks inline margin, padding, and gap styles (Law 6 Seam Law).'],
  ['verseva-type-gate', 'Enforcing', 'Enforces the type trio, 11px consumer floor (9.5-10.5px mono microlabels), Tailwind text-[Npx], and bans uppercase mono.'],
  ['verseva-recipe-gate', 'Advisory (--strict-recipe)', 'Flags hand-built buttons, tables, fields, selects, dialogs, alertdialogs, and projects consuming no signature material.'],
  ['verseva-a11y-craft-gate', 'Advisory (--strict)', 'Checks outline:none without :focus-visible, undefined var(--*), non-semantic clicks, missing motion/transparency guards, em dashes, retired .stop, and lazy confirms.'],
];

const CLI_COMMANDS = [
  ['npx verseva init [--framework next|vite|astro]', 'Initialize verseva.json, gate script, framework stylesheet imports, and .mcp.json.'],
  ['npx verseva add <name...> [--dir d] [--force]', 'Install React components or self-contained templates (deck, document, email) with transitive deps.'],
  ['npx verseva block add <name> [--dir d]', 'Copy a full working HTML block with stylesheet links aimed at node_modules.'],
  ['npx verseva theme add <cobalt|forest|violet|slate>', 'Install a contrast-proven accent preset.'],
  ['npx verseva brief <component>', 'Emit component source, binding laws, and contract section in one brief.'],
  ['npx verseva doctor [--json] [--strict]', 'Report version lag and local CSS overrides of contract classes.'],
  ['npx verseva board --manifest themes.json', 'Serve live specimen board with computed contrast and material-ban verification.'],
  ['npx verseva mcp init --client claude|cursor|vscode', 'Configure the zero-dependency stdio MCP server.'],
  ['node bin/emit-swift-tokens.mjs [--check]', 'Emit deterministic Swift 6 token declarations from bin/token-resolver.mjs.'],
];

function stripEmDashes(text) {
  return text.replaceAll('\u2014', ': ');
}

function readMcpTools(root) {
  const mcpPath = path.join(root, 'bin', 'verseva-mcp.mjs');
  const src = fs.readFileSync(mcpPath, 'utf8');
  const blockMatch = src.match(/const TOOLS = \[([\s\S]*?)\n\];/);
  if (!blockMatch) return [];
  const tools = [];
  for (const m of blockMatch[1].matchAll(/name:\s*'([^']+)'[\s\S]*?description:\s*'([^']+)'/g)) {
    tools.push({ name: m[1], description: m[2] });
  }
  return tools;
}

function summarizeLaw(body) {
  const firstLine = body.split('\n')[0].trim();
  const titleMatch = firstLine.match(/^\d+\.\s+\*\*([^*]+)\*\*\s*(.*)$/);
  if (!titleMatch) return firstLine;
  const title = titleMatch[1].replace(/\.$/, '');
  const rest = titleMatch[2].trim();
  const sentence = rest.split(/(?<=\.)\s+/)[0] ?? '';
  return sentence ? `**${title}:** ${sentence}` : `**${title}**`;
}

/** Build concise llms.txt index deterministically from repo source files. */
export function buildLlmsTxt(root = defaultRoot) {
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  const registry = JSON.parse(fs.readFileSync(path.join(root, 'registry.json'), 'utf8'));
  const lawsText = fs.readFileSync(path.join(root, 'docs', 'laws.md'), 'utf8');
  const parsedLaws = parseLaws(lawsText);
  const mcpTools = readMcpTools(root);
  const home = registry.homepage ?? 'https://design.verseva.com';

  const components = registry.components.filter((c) => c.kind === 'component');
  const utils = registry.components.filter((c) => c.kind === 'util');
  const blocks = registry.blocks.filter((b) => b.kind !== 'template');
  const templates = registry.blocks.filter((b) => b.kind === 'template');
  const themes = registry.themes ?? [];

  const lines = [
    `# VERSEVA Design (${pkg.name} v${pkg.version})`,
    '',
    '> Soft-glass design system, fourteen dated craft laws, zero-dependency React source components, six-gate static enforcement suite, 13-tool MCP server, and Swift 6 native token emitter.',
    '',
    '## Quickstart',
    '',
    '- Install package: `npm i @verseva/design`',
    '- Initialize project: `npx verseva init --framework next` (`next | vite | astro`)',
    '- Add components: `npx verseva add button field toast confirm-dialog data-table drawer`',
    '- Verify before shipping: `npx verseva-gate --tokens node_modules/@verseva/design/tokens.css src`',
    '',
    '## Primary Documentation',
    '',
    `- [Laws](${home}/docs/laws.md): The 14 dated laws governing material, color ladders, accent budget, type, seams, corners, states, perceived speed, and native boundaries.`,
    `- [Token Architecture](${home}/docs/tokens.md): Color ladders, matte button roles, fluid type ramp, 4px spacing, compact density, RTL --dir scalar, concentric --r-inner, 11-step --z-* stacking, precision linear() springs, data-viz scales, Sculpted Whisper-Glass (--glass-rim), and assistive media.`,
    `- [Component Contract](${home}/docs/component-contract.md): Accessibility floor, RTL mirroring matrix, choice budgets, UX microcopy rules, and per-component state/ARIA contracts.`,
    `- [Theming Guide](${home}/docs/theming.md): [data-brand] scoping, --data-alt hue separation, banning/nulling material tokens, and enforcement.`,
    `- [Full Context Bundle](${home}/llms-full.txt): Single-file bundle combining all four doctrine documents and the full registry.`,
    '',
    `## Laws (1-${parsedLaws.size})`,
    '',
  ];

  for (const [num, body] of parsedLaws.entries()) {
    lines.push(`${num}. ${summarizeLaw(body)}`);
  }

  lines.push(
    '',
    '## Core Token Families (`tokens.css`)',
    '',
    '- **Canvas & ink ladders:** `--surface-sunken`, `--bg`, `--surface`, `--surface-2`, `--surface-3`, `--scrim`, `--hairline-soft/default/strong`, `--text-1..3`, `--disabled-*`, `--wash-hover/active`, `--selected-bg`.',
    '- **Accent & matte buttons:** `--accent`, `--accent-hover`, `--accent-active`, `--accent-ink`, `--focus`, `--accent-fill`, `--accent-fill-hover`, `--btn-inset`, `--btn-shadow`, `--sec-fill`, `--sec-border`.',
    '- **Status roles:** `--success`, `--warn`, `--danger`, `--info` (each with `-bg` and `-border`), plus `--danger-solid` and `--danger-ink`.',
    '- **Type, spacing, density & RTL:** `--font-sans/display/mono`, fluid `--fs-*` / `--lh-*` / `--ls-*`, 4px `--s-1..10`, `[data-density="compact"]` (`--pad-card`, `--pad-cell-y`, `--pad-cell-x`, `--row-h`, `--control-h`), and `--dir` (`1` LTR / `-1` RTL).',
    '- **Radius, stacking & motion:** `--r-sm/md/lg/pill/btn`, concentric `--r-inner`, `--ratio-*`, 11-step `--z-base..--z-skip`, `--dur-1..4`, `--dur-exit`, `--dur-fade`, `--stagger-step`, `--stagger-max`, and precision springs `--ease-spring-snappy` / `--ease-spring-gentle`.',
    '- **Material & assistive media:** `--glass-fill-3`, `--glass-border`, `--glass-blur`, `--glass-sat`, `--glass-shadow`, `--glass-glow`, `--glass-inset`, `--glass-rim`, `--surface-body`, `--nav-*`, `--accent-bloom`; plus `prefers-reduced-motion: reduce`, `prefers-reduced-transparency: reduce`, `prefers-contrast: more` (AAA 7:1 text / 3:1 hairlines), and `forced-colors: active`.',
    '',
    `## React Components (${components.length})`,
    '',
  );

  for (const c of components) {
    lines.push(`- \`${c.name}\` (\`${c.file}\`, contract \`#${c.contract}\`): ${c.description}`);
  }

  lines.push('', `## Pure Utilities (${utils.length})`, '');
  for (const u of utils) {
    lines.push(`- \`${u.name}\` (\`${u.file}\`): ${u.description}`);
  }

  lines.push('', `## Full-Page Blocks (${blocks.length})`, '');
  for (const b of blocks) {
    const loc = b.file ?? `site/examples/${b.name}.html`;
    lines.push(`- \`${b.name}\` (\`${loc}\`): ${b.description}`);
  }

  lines.push('', `## Self-Contained Templates (${templates.length})`, '');
  for (const t of templates) {
    lines.push(`- \`${t.name}\` (\`${t.file}\`): ${t.description}`);
  }

  lines.push('', `## Shipped Theme Presets (${themes.length})`, '');
  for (const t of themes) {
    lines.push(`- \`${t.name}\` (\`${t.file}\`): ${t.description}`);
  }

  lines.push('', `## Gate Suite (${GATES.length} Gates)`, '');
  for (const [name, mode, desc] of GATES) {
    lines.push(`- \`${name}\` (${mode}): ${desc}`);
  }
  lines.push('- All gates accept `--json` for structured `{ ok, gates, findings }` diagnostics with `fixHint`.');

  lines.push('', '## CLI Commands', '');
  for (const [cmd, desc] of CLI_COMMANDS) {
    lines.push(`- \`${cmd}\`: ${desc}`);
  }

  lines.push('', `## MCP Server Tools (${mcpTools.length})`, '');
  for (const tool of mcpTools) {
    lines.push(`- \`${tool.name}\`: ${tool.description}`);
  }

  return stripEmDashes(lines.join('\n').trimEnd() + '\n');
}

/** Build full single-file markdown context bundle (llms-full.txt). */
export function buildLlmsFullTxt(root = defaultRoot) {
  const index = buildLlmsTxt(root).trimEnd();
  const docs = [
    ['docs/laws.md', 'Laws (`docs/laws.md`)'],
    ['docs/tokens.md', 'Token Architecture (`docs/tokens.md`)'],
    ['docs/component-contract.md', 'Component Contract (`docs/component-contract.md`)'],
    ['docs/theming.md', 'Theming (`docs/theming.md`)'],
  ];

  const parts = [index];
  for (const [rel, heading] of docs) {
    const content = fs.readFileSync(path.join(root, rel), 'utf8').trim();
    parts.push(`\n---\n\n<!-- source: ${rel} -->\n# ${heading}\n\n${content}`);
  }
  return stripEmDashes(parts.join('\n').trimEnd() + '\n');
}

/** Write llms.txt and llms-full.txt into outDir. */
export function generateLlms({ root = defaultRoot, outDir = path.join(root, 'out') } = {}) {
  const llms = buildLlmsTxt(root);
  const full = buildLlmsFullTxt(root);
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'llms.txt'), llms, 'utf8');
  fs.writeFileSync(path.join(outDir, 'llms-full.txt'), full, 'utf8');
  return {
    files: ['llms.txt', 'llms-full.txt'],
    sizes: {
      'llms.txt': Buffer.byteLength(llms, 'utf8'),
      'llms-full.txt': Buffer.byteLength(full, 'utf8'),
    },
  };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const argv = process.argv.slice(2);
  let outDir = null;
  let rootDir = defaultRoot;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--out') outDir = path.resolve(argv[++i]);
    else if (argv[i] === '--root') rootDir = path.resolve(argv[++i]);
    else {
      console.error(`generate-llms: unknown argument ${argv[i]}`);
      process.exit(2);
    }
  }
  const res = generateLlms({ root: rootDir, outDir: outDir ?? path.join(rootDir, 'out') });
  console.log(`generate-llms: wrote llms.txt (${res.sizes['llms.txt']} B) and llms-full.txt (${res.sizes['llms-full.txt']} B)`);
}
