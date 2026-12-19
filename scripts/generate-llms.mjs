#!/usr/bin/env node
/**
 * generate-llms.mjs: emits deterministic tiered AI-discovery bundles
 * (`llms.txt`, `llms-full.txt`, `llms-components.txt`, `llms-tokens.txt`)
 * from the package's live docs, tokens, registry, contrast pairs, and MCP server.
 *
 * Usage:
 *   node scripts/generate-llms.mjs [--out <dir>] [--root <dir>]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseLaws } from '../bin/brief.mjs';
import { resolveForContrast } from '../bin/token-resolver.mjs';
import { PAIRS } from '../bin/contrast-pairs.mjs';

const defaultRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const GATES = [
  ['verseva-hex-gate', 'Enforcing', 'Blocks hardcoded hex, rgb(), rgba(), hsl(), hsla(), and oklch() literals not drawn from tokens.'],
  ['verseva-contrast-gate', 'Enforcing', 'Measures WCAG AA contrast across dark, light, prefers-contrast: more, every [data-brand] theme, and composited Spatial Glass worst-case Z0 peak-light + live gaze surfaces and optical wells.'],
  ['verseva-spacing-gate', 'Enforcing', 'Blocks inline margin, padding, and gap styles (Law 6 Seam Law).'],
  ['verseva-type-gate', 'Enforcing', 'Enforces the type trio, 11px consumer floor (9.5-10.5px mono microlabels), Tailwind text-[Npx], and bans uppercase mono.'],
  ['verseva-recipe-gate', 'Advisory (--strict-recipe)', 'Flags hand-built buttons, tables, fields, selects, dialogs, alertdialogs, and projects consuming no signature material.'],
  ['verseva-a11y-craft-gate', 'Advisory (--strict)', 'Checks outline:none without :focus-visible, undefined var(--*), non-semantic clicks, missing motion/transparency guards, em dashes, retired .stop, lazy confirms, Split-End action-footer-order, achromatic-neutrality (non-accent delta <= 6), and hover-blur-jank (no backdrop-filter blur mutation on hover/focus/active).'],
];

const CLI_COMMANDS = [
  ['npx verseva init [--framework next|vite|astro]', 'Initialize verseva.json, gate script, framework stylesheet imports, and .mcp.json.'],
  ['npx verseva add <name...> [--dir d] [--force]', 'Install React components or self-contained templates (deck, document, email) with transitive deps.'],
  ['npx verseva block add <name> [--dir d]', 'Copy a full working HTML block with stylesheet links aimed at node_modules.'],
  ['npx verseva theme add <cobalt|forest|violet|slate>', 'Install a contrast-proven accent preset.'],
  ['npx verseva brief <component>', 'Emit component source, binding laws, and contract section in one brief.'],
  ['npx verseva doctor [--json] [--strict]', 'Report version lag, copied component drift, gate wiring, and local CSS/SCSS overrides of contract classes.'],
  ['npx verseva board --manifest themes.json', 'Serve live specimen board with computed contrast and material-ban verification.'],
  ['npx verseva mcp init --client claude|cursor|vscode', 'Configure the zero-dependency stdio MCP server.'],
  ['npm run tokens:emit:all', 'Emit deterministic Swift 6, React Native, and Kotlin tokens from bin/token-resolver.mjs.'],
  ['npm run tokens:check:all', 'Verify zero token drift across Swift 6, React Native, and Kotlin generated files.'],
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

function formatTokenValue(tok) {
  if (!tok) return '-';
  if (tok.type === 'color') {
    if (tok.a === 1) {
      const hex = [tok.r, tok.g, tok.b].map((n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0')).join('').toUpperCase();
      return `#${hex}`;
    }
    return `rgba(${tok.r}, ${tok.g}, ${tok.b}, ${tok.a})`;
  }
  return String(tok.value ?? '').replace(/\\/g, '\\\\').replace(/\|/g, '\\|');
}

function parseComponentInspect(source) {
  const exports = [...new Set([...source.matchAll(/export\s+(?:function|const|class)\s+([A-Z][\w]*|use[A-Z][\w]*)\b/g)].map((m) => m[1]))];
  const props = [];
  for (const m of source.matchAll(/export\s+interface\s+(\w*Props)\b[^{]*\{([\s\S]*?)\n\}/g)) {
    for (const rawLine of m[2].split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith('/') || line.startsWith('*')) continue;
      const pm = line.match(/^([A-Za-z_][\w]*)(\?)?\s*:\s*([^;]+);?$/);
      if (pm) props.push(`${pm[1]}${pm[2] ?? ''}: ${pm[3].trim()}`);
    }
  }
  const classes = new Set();
  for (const m of source.matchAll(/\bclassName\s*=\s*["']([^"']+)["']/g)) {
    for (const c of m[1].split(/\s+/).filter(Boolean)) classes.add(c);
  }
  for (const m of source.matchAll(/\bcx\(([^)]+)\)/g)) {
    for (const lit of m[1].matchAll(/['"]([^'"]+)['"]/g)) {
      for (const c of lit[1].split(/\s+/).filter(Boolean)) classes.add(c);
    }
  }
  const roles = [...new Set([...source.matchAll(/\brole\s*=\s*(?:["']([^"']+)["']|\{[^}]*['"]([a-z]+)['"][^}]*\})/g)]
    .map((m) => m[1] ?? m[2]).filter(Boolean))].sort();
  const aria = [...new Set([...source.matchAll(/\b(aria-[a-z-]+)\b/g)].map((m) => m[1]))].sort();
  const keys = new Set();
  for (const m of source.matchAll(/['"](Escape|Enter|Tab|Home|End|ArrowUp|ArrowDown|ArrowLeft|ArrowRight|Backspace|Delete|PageUp|PageDown)['"]/g)) {
    keys.add(m[1]);
  }
  if (/e\.key\s*===\s*['"] ['"]/.test(source)) keys.add('Space');
  return {
    exports,
    props,
    classes: [...classes].sort(),
    roles,
    aria,
    keys: [...keys].sort(),
  };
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
    '> VERSEVA Spatial Glass (Monochrome Volumetric Glass) design system, fourteen dated craft laws, modular Bento and zero-dependency React source components, native ports (Swift 6 + SwiftUI, React Native, Kotlin + Jetpack Compose), six-gate static enforcement suite, 13-tool MCP server, and tiered llms*.txt endpoints.',
    '',
    '## Quickstart',
    '',
    '- Install package: `npm i @verseva/design`',
    '- Initialize project: `npx verseva init --framework next` (`next | vite | astro`)',
    '- Add components: `npx verseva add button field toast confirm-dialog data-table drawer`',
    '- Verify before shipping: `npx verseva-gate --tokens node_modules/@verseva/design/tokens.css src`',
    '',
    '## AI Context Endpoints',
    '',
    `- [Concise Index](${home}/llms.txt): Compact map of laws, token families, registry entries, CLI, gates, and 13 MCP tools.`,
    `- [Components Reference](${home}/llms-components.txt): Structured props, exports, classes, ARIA, keyboard keys, deps, and binding laws for all ${components.length} components, ${utils.length} utilities, ${blocks.length} blocks, and ${templates.length} templates.`,
    `- [Tokens Reference](${home}/llms-tokens.txt): Complete resolved dark/light/high-contrast token tables, shipped theme presets, contrast-pair floors, runtime modifiers, and multi-platform native parity.`,
    `- [Full Context Bundle](${home}/llms-full.txt): Single-file bundle combining all five doctrine documents and the full registry.`,
    '',
    '## Primary Documentation',
    '',
    `- [Laws](${home}/docs/laws.md): The 14 dated laws governing material, color ladders, accent budget, type, seams, corners, states, perceived speed, and native boundaries.`,
    `- [Token Architecture](${home}/docs/tokens.md): Achromatic optical Z-plane color ladders, Monochrome Volumetric Glass (--z0-field, --glass-z1-*, --glass-z2-*, --glass-pill-*, --glass-gaze-glow, --glass-fresnel-ring, --glass-well, --glass-grain, aliased --glass-rim), --r-bento + concentric --r-inner, matte button roles, fluid type ramp, 4px spacing, compact density, RTL --dir scalar, 11-step --z-* stacking, --motion-scale, precision linear() springs, data-viz scales, and assistive media.`,
    `- [Component Contract](${home}/docs/component-contract.md): Accessibility floor, Split-End action footer grammar, RTL mirroring matrix, choice budgets, UX microcopy rules, and per-component state/ARIA contracts.`,
    `- [Theming Guide](${home}/docs/theming.md): [data-brand] scoping, --data-alt hue separation, banning/nulling material tokens, and enforcement.`,
    `- [Native Ports](${home}/docs/native.md): D12 multi-platform guide for Swift 6 + SwiftUI (VersevaDesign), React Native (@verseva/design-native), Kotlin + Jetpack Compose (com.verseva:design), token emitters, and 5-Layer Tactile Haptics parity.`,
    `- [SwiftUI Showcase](${home}/swift): Live Swift 6 and SwiftUI UI/UX playground, iOS 26 Liquid Glass surfaces, 5-layer tactile haptics, generated symbols, and SwiftPM setup.`,
    `- [React Native Showcase](${home}/react-native): Live Expo and bare React Native UI/UX playground, expo-glass-effect surfaces, 5-layer tactile haptics, subpath exports, and Metro setup.`,
    `- [Kotlin Compose Showcase](${home}/kotlin): Live Jetpack Compose UI/UX playground with zero Material 3 dependency, 5-layer tactile haptics, generated WCAG tokens, and Gradle setup.`,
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
    '- **Radius, stacking & motion:** `--r-sm/md/bento/lg/pill/btn`, concentric `--r-inner`, `--ratio-*`, 11-step `--z-base..--z-skip`, `--motion-scale`, `--dur-1..4`, `--dur-exit`, `--dur-fade`, `--stagger-step`, `--stagger-max`, and precision springs `--ease-spring-snappy` / `--ease-spring-gentle`.',
    '- **Spatial Glass material & assistive media:** `--z0-field`, `--glass-z1-*`, `--glass-z2-*`, `--glass-pill-*`, `--glass-gaze-glow`, `--glass-fresnel-ring`, `--glass-well*`, `--glass-grain`, plus legacy 2.0 aliases (`--glass-fill-3`, `--glass-border`, `--glass-blur`, `--glass-sat`, `--glass-shadow`, `--glass-glow`, `--glass-inset`, `--glass-rim`, `--surface-body`), `--nav-*`, `--accent-bloom`; plus `prefers-reduced-motion: reduce`, `prefers-reduced-transparency: reduce` (`[data-reduced-transparency="true"]`), `[data-gaze="off"]`, `prefers-contrast: more` (AAA 7:1 text / 3:1 hairlines), and `forced-colors: active`.',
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

/** Build structured component, utility, block, and template reference (llms-components.txt). */
export function buildLlmsComponentsTxt(root = defaultRoot) {
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  const registry = JSON.parse(fs.readFileSync(path.join(root, 'registry.json'), 'utf8'));
  const components = registry.components.filter((c) => c.kind === 'component');
  const utils = registry.components.filter((c) => c.kind === 'util');
  const blocks = registry.blocks.filter((b) => b.kind !== 'template');
  const templates = registry.blocks.filter((b) => b.kind === 'template');

  const lines = [
    `# VERSEVA Design Components & Blocks (${pkg.name} v${pkg.version})`,
    '',
    '> Zero-dependency React source components, pure state utilities, full-page HTML blocks, and self-contained templates. Every component carries its binding laws, contract anchor, parsed TypeScript props, CSS classes, ARIA attributes, and keyboard keys.',
    '',
    '## Action Footer Split-End Grammar',
    '',
    '- Footers (`.card .ft`, `.modal .ft`, `.sheet .ft`, `.drawer-ft`, `.popover-ft`, `.form-ft`) split actions across inline edges automatically (`margin-inline-end: auto` on `:first-child:not(:last-child)`).',
    '- DOM order is always Cancel first (`.btn.btn-secondary` in overlays), Primary or Destructive last; stacks `column-reverse` (primary on top, 44px full-width) below 560px and in containers <= 360px.',
    '- Use `.ft-start` / `.ft-end` for explicit 3-button groups (danger+pair or wizard) and `.ft-cluster` for non-cancel download/tool rows.',
    '- Enforced by `verseva-a11y-craft-gate` (`action-footer-order`).',
    '',
    `## React Components (${components.length})`,
    '',
  ];

  for (const c of components) {
    const src = fs.readFileSync(path.join(root, c.file), 'utf8');
    const info = parseComponentInspect(src);
    lines.push(`### \`${c.name}\``);
    lines.push(`- File: \`${c.file}\` | Install: \`npx verseva add ${c.name}\` | Contract: \`docs/component-contract.md#${c.contract}\``);
    lines.push(`- Laws: ${(c.laws ?? []).join(', ') || 'none'} | Deps: ${(c.deps ?? []).length ? c.deps.map((d) => `\`${d}\``).join(', ') : 'none'}`);
    lines.push(`- Summary: ${c.description}`);
    if (info.exports.length) lines.push(`- Exports: ${info.exports.map((e) => `\`${e}\``).join(', ')}`);
    if (info.props.length) lines.push(`- Props: ${info.props.map((p) => `\`${p}\``).join(', ')}`);
    if (info.classes.length) lines.push(`- Classes: ${info.classes.map((cl) => `\`.${cl}\``).join(', ')}`);
    if (info.roles.length || info.aria.length) {
      const parts = [];
      if (info.roles.length) parts.push(`roles: ${info.roles.map((r) => `\`${r}\``).join(', ')}`);
      if (info.aria.length) parts.push(`attrs: ${info.aria.map((a) => `\`${a}\``).join(', ')}`);
      lines.push(`- ARIA: ${parts.join(' | ')}`);
    }
    if (info.keys.length) lines.push(`- Keyboard: ${info.keys.map((k) => `\`${k}\``).join(', ')}`);
    lines.push('');
  }

  lines.push(`## Pure Utilities (${utils.length})`, '');
  for (const u of utils) {
    lines.push(`- \`${u.name}\` (\`${u.file}\`): ${u.description}`);
  }

  lines.push('', `## Full-Page Blocks (${blocks.length})`, '');
  for (const b of blocks) {
    const loc = b.file ?? `site/examples/${b.name}.html`;
    const install = b.source === 'repo' ? `repo-only (\`${loc}\`)` : `\`npx verseva block add ${b.name}\``;
    lines.push(`- \`${b.name}\` (${install}): ${b.description}`);
  }

  lines.push('', `## Self-Contained Templates (${templates.length})`, '');
  for (const t of templates) {
    lines.push(`- \`${t.name}\` (\`npx verseva add ${t.name}\`, \`${t.file}\`): ${t.description}`);
  }

  return stripEmDashes(lines.join('\n').trimEnd() + '\n');
}

/** Build resolved dark/light/high-contrast token and contrast-pair reference (llms-tokens.txt). */
export function buildLlmsTokensTxt(root = defaultRoot) {
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  const registry = JSON.parse(fs.readFileSync(path.join(root, 'registry.json'), 'utf8'));
  const tokensCss = fs.readFileSync(path.join(root, 'tokens.css'), 'utf8');
  const themes = registry.themes ?? [];
  const cssTexts = [tokensCss];
  const labels = ['tokens.css'];
  for (const t of themes) {
    cssTexts.push(fs.readFileSync(path.join(root, t.file), 'utf8'));
    labels.push(t.file);
  }
  const resolved = resolveForContrast(cssTexts, labels);
  const sigDark = resolved.themes.signature.dark;
  const sigLight = resolved.themes.signature.light;
  const tokenNames = Object.keys(sigDark);

  const lines = [
    `# VERSEVA Design Tokens (${pkg.name} v${pkg.version})`,
    '',
    '> Resolved signature token values for dark and light modes, prefers-contrast: more AAA overrides, shipped theme presets, runtime modifier hooks, and gated WCAG contrast floors. Source of truth: `tokens.css` and `themes/*.css`.',
    '',
    '## Runtime & Assistive Hooks',
    '',
    '- Dark mode (default): `:root` (no `data-theme` attribute). Light mode: `[data-theme="light"]`.',
    '- Brand themes: `[data-brand="<slug>"]` (`cobalt`, `forest`, `violet`, `slate`, or consumer brand theme).',
    '- Compact density: `[data-density="compact"]` adjusts `--pad-card`, `--pad-cell-y`, `--pad-cell-x`, `--row-h`, `--control-h`.',
    '- RTL mirroring: `[dir="rtl"]` / `:dir(rtl)` flips `--dir` from `1` to `-1` with 100% logical CSS properties.',
    '- Motion playback & assistive media: `--motion-scale: 1`, `@media (prefers-reduced-motion: reduce)`, `@media (prefers-reduced-transparency: reduce)` (`[data-reduced-transparency="true"]` solid `--glass-z1-solid` / `--glass-z2-solid` fallback), `[data-gaze="off"]`, `@media (prefers-contrast: more)` (AAA 7:1 text / 3:1 hairlines), `@media (forced-colors: active)`.',
    '- Multi-platform native parity: `npm run tokens:check:all` runs `bin/emit-swift-tokens.mjs --check`, `bin/emit-rn-tokens.mjs --check`, and `bin/emit-kotlin-tokens.mjs --check` (emitting `rBento`/`bento`, `rInner`/`inner`, and tactile profiles across all 5 themes). Swift 6 and Kotlin exclude web-only `--z0-*`, `--glass-*`, `--nav-*`, `--accent-bloom`, `--surface-body`, and `--r-pill` (inheriting Apple Liquid Glass / `Capsule` and Android Compose `CircleShape`), while React Native emits `VERSEVA_MATERIALS` fallback tokens and `VERSEVA_RADIUS.pill` for `expo-glass-effect` / `expo-blur` (Law 13 / D12).',
    '',
    `## Resolved Signature Tokens (${tokenNames.length})`,
    '',
    '| Token | Dark (`:root`) | Light (`[data-theme="light"]`) |',
    '|---|---|---|',
  ];

  for (const name of tokenNames) {
    lines.push(`| \`--${name}\` | \`${formatTokenValue(sigDark[name])}\` | \`${formatTokenValue(sigLight[name])}\` |`);
  }

  if (resolved.highContrast) {
    const hcDark = resolved.highContrast.themes.signature.dark;
    const hcLight = resolved.highContrast.themes.signature.light;
    const hcDelta = tokenNames.filter((n) => (
      formatTokenValue(hcDark[n]) !== formatTokenValue(sigDark[n])
      || formatTokenValue(hcLight[n]) !== formatTokenValue(sigLight[n])
    ));
    if (hcDelta.length) {
      lines.push('', `## High-Contrast Overrides (\`@media (prefers-contrast: more)\`, ${hcDelta.length} tokens)`, '');
      lines.push('| Token | Dark HC | Light HC |');
      lines.push('|---|---|---|');
      for (const name of hcDelta) {
        lines.push(`| \`--${name}\` | \`${formatTokenValue(hcDark[name])}\` | \`${formatTokenValue(hcLight[name])}\` |`);
      }
    }
  }

  lines.push('', `## Shipped Theme Presets (${themes.length})`, '');
  for (const t of themes) {
    const tDark = resolved.themes[t.name]?.dark ?? {};
    const tLight = resolved.themes[t.name]?.light ?? {};
    const delta = tokenNames.filter((n) => (
      formatTokenValue(tDark[n]) !== formatTokenValue(sigDark[n])
      || formatTokenValue(tLight[n]) !== formatTokenValue(sigLight[n])
    ));
    lines.push(`### \`${t.name}\` (\`${t.file}\`)`);
    lines.push(`${t.description}`);
    lines.push('');
    lines.push('| Token | Dark | Light |');
    lines.push('|---|---|---|');
    for (const name of delta) {
      lines.push(`| \`--${name}\` | \`${formatTokenValue(tDark[name])}\` | \`${formatTokenValue(tLight[name])}\` |`);
    }
    lines.push('');
  }

  lines.push(`## Gated Contrast Floors (${PAIRS.length} pairs per mode)`, '');
  for (const [fg, bg, floor] of PAIRS) {
    lines.push(`- \`--${fg}\` on \`${bg.map((b) => `--${b}`).join(' + ')}\` >= ${floor}:1`);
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
    ['docs/native.md', 'Native Ports (`docs/native.md`)'],
  ];

  const parts = [index];
  for (const [rel, heading] of docs) {
    const content = fs.readFileSync(path.join(root, rel), 'utf8').trim();
    parts.push(`\n---\n\n<!-- source: ${rel} -->\n# ${heading}\n\n${content}`);
  }
  return stripEmDashes(parts.join('\n').trimEnd() + '\n');
}

/** Write llms.txt, llms-full.txt, llms-components.txt, and llms-tokens.txt into outDir. */
export function generateLlms({ root = defaultRoot, outDir = path.join(root, 'out') } = {}) {
  const outputs = [
    ['llms.txt', buildLlmsTxt(root)],
    ['llms-full.txt', buildLlmsFullTxt(root)],
    ['llms-components.txt', buildLlmsComponentsTxt(root)],
    ['llms-tokens.txt', buildLlmsTokensTxt(root)],
  ];
  fs.mkdirSync(outDir, { recursive: true });
  const sizes = {};
  for (const [name, content] of outputs) {
    fs.writeFileSync(path.join(outDir, name), content, 'utf8');
    sizes[name] = Buffer.byteLength(content, 'utf8');
  }
  return {
    files: outputs.map(([name]) => name),
    sizes,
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
  const summary = res.files.map((f) => `${f} (${res.sizes[f]} B)`).join(', ');
  console.log(`generate-llms: wrote ${summary}`);
}
