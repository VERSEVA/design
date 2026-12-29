#!/usr/bin/env node
/**
 * verseva-mcp: the design system as an MCP server, zero dependencies.
 * Agents can list and search the registry, inspect component schemas and briefs,
 * read tokens/laws/theming, install components with full transitive deps,
 * audit inline snippets, run doctor diagnostics, and RUN THE GATE SUITE to
 * prove their output stayed on-signature.
 *
 * Wire it: npx verseva mcp init --client claude|cursor|vscode
 * Transport: stdio, newline-delimited JSON-RPC 2.0 (the MCP stdio framing).
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { buildBrief, headings } from './brief.mjs';
import { DepResolveError, InstallGuardError, preflightTargetFiles, resolveRegistryDeps, validatePackageSource } from './cmd-add.mjs';
import { PAIRS } from './contrast-pairs.mjs';
import { loadAllowedColors, scanHexText } from './hex-gate.mjs';
import { scanSpacingText } from './spacing-gate.mjs';
import { scanTypeText } from './type-gate.mjs';
import { scanRecipeText } from './recipe-gate.mjs';
import { collectDefinedTokens, scanA11yCraftText } from './a11y-craft-gate.mjs';

const pkgRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const registry = JSON.parse(fs.readFileSync(path.join(pkgRoot, 'registry.json'), 'utf8'));
const pkg = JSON.parse(fs.readFileSync(path.join(pkgRoot, 'package.json'), 'utf8'));

const NAME_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MAX_SNIPPET_BYTES = 256 * 1024;
const FORMAT_EXT = { html: '.html', tsx: '.tsx', jsx: '.jsx', css: '.css', scss: '.scss', ts: '.ts', js: '.js' };

const INTENT_SYNONYMS = {
  dialog: ['modal', 'confirm-dialog', 'drawer', 'sheet'],
  confirm: ['confirm-dialog', 'modal', 'hold-button'],
  delete: ['confirm-dialog', 'modal', 'hold-button'],
  erase: ['confirm-dialog', 'modal', 'hold-button'],
  drawer: ['drawer', 'sheet', 'modal'],
  sheet: ['sheet', 'drawer', 'modal'],
  popup: ['popover', 'modal', 'menu', 'tooltip'],
  popover: ['popover', 'menu', 'tooltip'],
  dropdown: ['select', 'combobox', 'menu', 'org-switcher', 'account-capsule'],
  combobox: ['combobox', 'field', 'chips'],
  autocomplete: ['combobox', 'field'],
  select: ['select', 'combobox', 'field', 'segmented'],
  icon: ['icons', 'icon-data'],
  icons: ['icons', 'icon-data'],
  svg: ['icons', 'icon-data'],
  glyph: ['icons', 'icon-data'],
  alert: ['callout', 'toast', 'confirm-dialog', 'badge'],
  callout: ['callout', 'toast', 'state-view'],
  banner: ['callout', 'console-shell', 'toast'],
  empty: ['state-view', 'skeleton'],
  offline: ['state-view', 'callout'],
  error: ['state-view', 'callout', 'field'],
  notification: ['toast', 'feedback-pill', 'console-topbar', 'live-activity'],
  table: ['data-table', 'table-state', 'pagination'],
  tables: ['data-table', 'table-state', 'pagination'],
  align: ['data-table', 'table-state'],
  alignment: ['data-table', 'table-state'],
  columns: ['data-table', 'table-state'],
  grouped: ['data-table', 'table-state'],
  datatable: ['data-table', 'table-state', 'pagination'],
  copy: ['copy-button', 'secret-field'],
  clipboard: ['copy-button', 'secret-field'],
  pagination: ['pagination', 'data-table'],
  pager: ['pagination', 'data-table'],
  chart: ['viz', 'funnel', 'pulse'],
  graph: ['viz', 'funnel', 'pulse'],
  analytics: ['viz', 'funnel', 'pulse', 'stat'],
  nav: ['console-nav', 'console-shell', 'tenant-dock'],
  sidebar: ['console-shell', 'console-nav', 'tenant-dock'],
  search: ['command-bar', 'combobox', 'console-topbar'],
  palette: ['command-bar'],
  calendar: ['date-range'],
  date: ['date-range'],
  password: ['secret-field', 'field'],
  secret: ['secret-field'],
  key: ['secret-field'],
  toggle: ['switch', 'segmented'],
  checkbox: ['switch', 'data-table'],
  radio: ['switch', 'segmented'],
  filter: ['chips', 'segmented', 'combobox'],
  tabs: ['tabs', 'segmented'],
  loading: ['skeleton', 'progress', 'live-activity', 'button', 'action-button', 'feedback-pill'],
  progress: ['progress', 'live-activity', 'viz'],
  dashboard: ['widget-grid', 'console', 'pulse'],
  widgets: ['widget-grid', 'widget-gallery', 'smart-stack'],
  spatial: ['spatial-glass', 'widget-grid', 'console-shell'],
  glass: ['spatial-glass', 'card', 'modal', 'popover', 'drawer'],
  bento: ['spatial-glass', 'widget-grid', 'card'],
  platter: ['spatial-glass', 'card', 'widget-grid'],
  gaze: ['spatial-glass', 'motion'],
  fresnel: ['spatial-glass'],
  well: ['spatial-glass', 'card', 'field'],
  dock: ['tenant-dock', 'spatial-glass', 'console-shell'],
  volumetric: ['spatial-glass', 'card', 'modal'],
  pill: ['feedback-pill', 'spatial-glass', 'badge', 'chips'],
  capsule: ['tenant-dock', 'spatial-glass', 'account-capsule', 'live-activity', 'feedback-pill'],
  morph: ['tenant-dock', 'action-button', 'spatial-glass'],
  bloom: ['tenant-dock', 'spatial-glass'],
  pin: ['tenant-dock', 'data-table'],
  tactile: ['haptics', 'action-button', 'hold-button', 'feedback-pill', 'toast'],
  haptic: ['haptics', 'action-button', 'hold-button', 'feedback-pill'],
  haptics: ['haptics', 'action-button', 'hold-button', 'feedback-pill'],
  vibrate: ['haptics', 'action-button', 'hold-button'],
  caustic: ['haptics', 'action-button', 'hold-button'],
  sound: ['haptics', 'action-button', 'hold-button'],
  audio: ['haptics', 'action-button', 'hold-button'],
  hold: ['hold-button', 'confirm-dialog'],
  destructive: ['hold-button', 'confirm-dialog', 'button'],
  async: ['action-button', 'toast', 'feedback-pill'],
  promise: ['toast', 'action-button', 'feedback-pill'],
  save: ['action-button', 'feedback-pill', 'toast'],
  submit: ['action-button', 'button'],
  optimistic: ['action-button', 'feedback-pill', 'toast'],
  feedback: ['feedback-pill', 'toast', 'action-button', 'callout'],
  acknowledgement: ['feedback-pill', 'toast'],
  snow: ['spatial-glass'],
  pricing: ['pricing'],
  crud: ['crud-detail', 'data-table', 'drawer'],
  email: ['email'],
  receipt: ['email', 'document'],
  slides: ['deck'],
  presentation: ['deck'],
  report: ['document'],
  print: ['document', 'deck'],
  theme: ['cobalt', 'forest', 'violet', 'slate'],
  color: ['cobalt', 'forest', 'violet', 'slate'],
  native: ['haptics', 'action-button', 'hold-button', 'feedback-pill', 'spatial-glass'],
  swift: ['haptics', 'action-button', 'hold-button', 'feedback-pill', 'spatial-glass'],
  ios: ['haptics', 'action-button', 'hold-button', 'feedback-pill', 'spatial-glass'],
  kotlin: ['haptics', 'action-button', 'hold-button', 'feedback-pill', 'spatial-glass'],
  android: ['haptics', 'action-button', 'hold-button', 'feedback-pill', 'spatial-glass'],
  compose: ['haptics', 'action-button', 'hold-button', 'feedback-pill', 'spatial-glass'],
  mobile: ['haptics', 'action-button', 'hold-button', 'feedback-pill', 'spatial-glass'],
};

const TOOLS = [
  {
    name: 'list_registry',
    description: 'Everything installable: components (typed React source), blocks (full working pages), and gate-proven theme presets.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
  },
  {
    name: 'get_component',
    description: 'The full source of one registry component, plus its dependencies. Read before installing or imitating.',
    inputSchema: { type: 'object', properties: { name: { type: 'string' } }, required: ['name'], additionalProperties: false },
  },
  {
    name: 'get_component_schema',
    description: 'Structured JSON metadata for one registry component: props and types parsed from .tsx, transitive deps, binding laws, contract anchor, ARIA roles/attributes, keyboard keys, states, contract classes, tokens, and Do/Dont rules.',
    inputSchema: { type: 'object', properties: { name: { type: 'string', description: 'a registry component name, e.g. modal' } }, required: ['name'], additionalProperties: false },
  },
  {
    name: 'search_components',
    description: 'Intent and keyword search across components, utilities, blocks, templates, and theme presets. Returns ranked JSON matches.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'intent or keywords, e.g. "destructive delete modal" or "date filter"' },
        kind: { type: 'string', enum: ['all', 'component', 'util', 'block', 'template', 'theme'] },
      },
      required: ['query'],
      additionalProperties: false,
    },
  },
  {
    name: 'get_block',
    description: 'The full HTML of one block: a complete working page on the signature.',
    inputSchema: { type: 'object', properties: { name: { type: 'string' } }, required: ['name'], additionalProperties: false },
  },
  {
    name: 'get_tokens',
    description: 'tokens.css verbatim (208 signature tokens in 3.5.0): Dark #070809 and Studio Snow #F6F7F8 Light Z0 ladders, one accent, type trio, spacing scale, radius posture, motion, Spatial Glass tiers, 4 --tactile-* tokens, unified Z2 select & 240 Dual-Plane Volumetric Optical icons. Synced to SwiftPM VersevaDesign, React Native @verseva/design-native, and Kotlin/Compose com.verseva:design via npm run tokens:check:all.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
  },
  {
    name: 'get_laws',
    description: 'The 14 laws of the signature, dated and amended in the open (including Law 13 D12 Native Platform Boundary across Web, Apple SwiftUI, React Native, and Android Jetpack Compose). Binding on every surface built on the package.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
  },
  {
    name: 'get_theming',
    description: 'docs/theming.md (including Studio Snow #F6F7F8 Light mode and [data-tactile] intensity modes) plus the shipped theme presets and the contrast-pair floor table from bin/contrast-pairs.mjs.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
  },
  {
    name: 'get_brief',
    description: 'One component as a build brief: its source, only the laws that bind it (in full), and its contract section with its bans. Read this before building or changing that component. Takes a registry name only.',
    inputSchema: { type: 'object', properties: { name: { type: 'string', description: 'a registry component name, e.g. button' } }, required: ['name'], additionalProperties: false },
  },
  {
    name: 'add_component',
    description: 'Copy a component (all transitive dependencies resolved) into the project as source the user owns. dir defaults to src/components/verseva.',
    inputSchema: { type: 'object', properties: { name: { type: 'string' }, dir: { type: 'string' } }, required: ['name'], additionalProperties: false },
  },
  {
    name: 'audit_snippet',
    description: 'Run hex, spacing, type, recipe, and a11y-craft static checks in-memory on an inline HTML, TSX, JSX, or CSS snippet and return structured JSON diagnostics with fixHints.',
    inputSchema: {
      type: 'object',
      properties: {
        code: { type: 'string', description: 'inline HTML, TSX, JSX, or CSS source to audit' },
        filename: { type: 'string', description: 'virtual filename whose extension selects scanning rules, e.g. Card.tsx' },
        format: { type: 'string', enum: ['html', 'tsx', 'jsx', 'css', 'scss', 'ts', 'js'] },
        theme: { type: 'string', description: 'optional shipped theme preset slug (e.g. cobalt) whose tokens are authorized' },
      },
      required: ['code'],
      additionalProperties: false,
    },
  },
  {
    name: 'run_doctor',
    description: 'Run verseva doctor in the project working directory and return structured JSON covering installed vs latest version lag, CSS/SCSS overrides, copied component drift, and gate script wiring.',
    inputSchema: {
      type: 'object',
      properties: {
        strict: { type: 'boolean', description: 'fail when any contract class override is present' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'run_gate',
    description: 'Run the gate suite (enforcing hex, contrast, spacing, type plus advisory recipe and a11y-craft) on project paths and return the verdict. Exit-clean output means the work is provably on-signature; violations come back as file:line or structured JSON. Use this to prove your own output before telling the user it is done.',
    inputSchema: {
      type: 'object',
      properties: {
        paths: { type: 'array', items: { type: 'string' }, description: 'files or directories to gate; default ["."]' },
        extra_tokens: { type: 'array', items: { type: 'string' }, description: 'additional token/theme css files (e.g. a brand theme) to authorize and measure' },
        strict_recipe: { type: 'boolean', description: 'promote recipe gate from advisory to enforcing' },
        json: { type: 'boolean', description: 'return machine-readable JSON diagnostics ({ ok, gates, findings })' },
      },
      additionalProperties: false,
    },
  },
];

const text = (s) => ({ content: [{ type: 'text', text: s }] });
const errText = (s) => ({ content: [{ type: 'text', text: s }], isError: true });

/* ---- Schema extraction helpers (zero-dependency static TypeScript/Markdown parsers) ---- */

function parsePropsFromSource(source) {
  const props = [];
  const ifaceRe = /export\s+interface\s+(\w*Props)\b[^{]*\{([\s\S]*?)\n\}/g;
  for (const m of source.matchAll(ifaceRe)) {
    const iface = m[1];
    const body = m[2];
    let pendingDoc = '';
    for (const rawLine of body.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line) { pendingDoc = ''; continue; }
      const docMatch = line.match(/^\/\*\*([\s\S]*?)\*\/$/);
      if (docMatch) { pendingDoc = docMatch[1].replace(/^\s*\*\s?/gm, '').trim(); continue; }
      if (line.startsWith('/**') || line.startsWith('*') || line.startsWith('//')) {
        pendingDoc = `${pendingDoc} ${line.replace(/^\/?\*+\/?|^\/\//, '').trim()}`.trim();
        continue;
      }
      const propMatch = line.match(/^([A-Za-z_][\w]*)(\?)?\s*:\s*([^;]+);?$/);
      if (propMatch) {
        props.push({
          interface: iface,
          name: propMatch[1],
          type: propMatch[3].trim(),
          required: !propMatch[2],
          ...(pendingDoc ? { description: pendingDoc } : {}),
        });
        pendingDoc = '';
      }
    }
  }
  return props;
}

function parseExportsFromSource(source, kind = 'component') {
  const names = new Set();
  const re = kind === 'util'
    ? /export\s+(?:function|const|class)\s+([A-Za-z][\w]*)\b/g
    : /export\s+(?:function|const|class)\s+([A-Z][\w]*|use[A-Z][\w]*)\b/g;
  for (const m of source.matchAll(re)) {
    names.add(m[1]);
  }
  return [...names];
}

function parseComponentMetadata(source, contractBody) {
  const roles = [...new Set([...source.matchAll(/\brole\s*=\s*(?:["']([^"']+)["']|\{[^}]*['"]([a-z]+)['"][^}]*\})/g)]
    .map((m) => m[1] ?? m[2]).filter(Boolean))].sort();
  const ariaAttrs = [...new Set([...source.matchAll(/\b(aria-[a-z-]+)\b/g)].map((m) => m[1]))].sort();
  const keyNames = new Set();
  for (const m of source.matchAll(/['"](Escape|Enter|Tab|Home|End|ArrowUp|ArrowDown|ArrowLeft|ArrowRight|Backspace|Delete|PageUp|PageDown)['"]/g)) {
    keyNames.add(m[1]);
  }
  if (/e\.key\s*===\s*['"] ['"]/.test(source)) keyNames.add('Space');
  const states = [...new Set([
    ...(source.includes('disabled') ? ['disabled'] : []),
    ...(source.includes('loading') ? ['loading'] : []),
    ...(source.includes('pending') ? ['pending'] : []),
    ...(source.includes('success') ? ['success'] : []),
    ...(source.includes('holding') ? ['holding'] : []),
    ...(source.includes('confirmed') ? ['confirmed'] : []),
    ...(source.includes('error') ? ['error'] : []),
    ...(source.includes('empty') ? ['empty'] : []),
    ...(source.includes('open') ? ['open'] : []),
    ...(source.includes('aria-busy') ? ['aria-busy'] : []),
    ...(source.includes('aria-invalid') ? ['aria-invalid'] : []),
    ...(source.includes('aria-checked') ? ['aria-checked'] : []),
    ...(source.includes('aria-selected') ? ['aria-selected'] : []),
    ...(source.includes('aria-expanded') ? ['aria-expanded'] : []),
    ...(source.includes('aria-pressed') ? ['aria-pressed'] : []),
  ])].sort();
  const classes = new Set();
  for (const m of source.matchAll(/\bclassName\s*=\s*["']([^"']+)["']/g)) {
    for (const c of m[1].split(/\s+/).filter(Boolean)) classes.add(c);
  }
  for (const m of source.matchAll(/\bcx\(([^)]+)\)/g)) {
    for (const lit of m[1].matchAll(/['"]([^'"]+)['"]/g)) {
      for (const c of lit[1].split(/\s+/).filter(Boolean)) classes.add(c);
    }
  }
  const tokens = [...new Set([...source.matchAll(/--([a-z0-9-]+)/g)].map((m) => `--${m[1]}`))].sort();

  const doRules = [];
  const dontRules = [];
  if (contractBody) {
    for (const rawLine of contractBody.split(/\r?\n/)) {
      const line = rawLine.trim().replace(/^[-*]\s+/, '');
      if (!line || line.startsWith('#') || line.startsWith('```') || line.startsWith('|')) continue;
      if (/\b(?:never|do not|don't|must not|banned|avoid|forbid)/i.test(line)) {
        if (dontRules.length < 10) dontRules.push(line);
      } else if (rawLine.trim().startsWith('- ') && doRules.length < 10) {
        doRules.push(line);
      }
    }
  }
  return {
    aria: { roles, attributes: ariaAttrs },
    keyboard: [...keyNames].sort(),
    states,
    classes: [...classes].sort(),
    tokens,
    rules: { do: doRules, dont: dontRules },
  };
}

function buildComponentSchema(name) {
  if (typeof name !== 'string' || name.length > 64 || !NAME_RE.test(name)) {
    return { error: 'refused: name must be a registry component name (lowercase letters, digits, hyphens)' };
  }
  const comp = registry.components.find((c) => c.name === name);
  if (!comp) return { error: `unknown component: ${name}` };
  let srcPath;
  try { srcPath = validatePackageSource(pkgRoot, comp.file); } catch (e) { return { error: e.message }; }
  const source = fs.readFileSync(srcPath, 'utf8');
  let transitiveDeps = [];
  try {
    transitiveDeps = resolveRegistryDeps(registry, comp.name).slice(0, -1).map((d) => d.name);
  } catch (e) {
    return { error: e.message };
  }
  let contract = null;
  let contractBody = '';
  if (typeof comp.contract === 'string') {
    const md = fs.readFileSync(path.join(pkgRoot, 'docs', 'component-contract.md'), 'utf8');
    const sec = headings(md).find((h) => h.anchor === comp.contract);
    if (sec) {
      contract = { anchor: comp.contract, heading: sec.text, file: 'docs/component-contract.md' };
      contractBody = sec.body;
    }
  }
  const meta = parseComponentMetadata(source, contractBody);
  return {
    schema: {
      name: comp.name,
      kind: comp.kind,
      file: comp.file,
      description: comp.description,
      deps: comp.deps,
      transitiveDeps,
      laws: comp.laws ?? [],
      contract,
      exports: parseExportsFromSource(source, comp.kind),
      props: parsePropsFromSource(source),
      ...meta,
    },
  };
}

function searchRegistry(query, kind = 'all') {
  if (typeof query !== 'string' || !query.trim()) {
    return { error: 'refused: query must be a non-empty string' };
  }
  const terms = query.toLowerCase().split(/[^a-z0-9-]+/).filter(Boolean);
  const boostedNames = new Set();
  for (const t of terms) {
    for (const target of INTENT_SYNONYMS[t] ?? []) boostedNames.add(target);
  }
  const entries = [
    ...registry.components.map((c) => ({
      name: c.name,
      kind: c.kind,
      description: c.description,
      file: c.file,
      deps: c.deps,
      contract: c.contract ?? null,
    })),
    ...registry.blocks.map((b) => ({
      name: b.name,
      kind: b.kind === 'template' ? 'template' : 'block',
      description: b.description,
      file: b.file ?? null,
      deps: [],
      contract: null,
    })),
    ...registry.themes.map((t) => ({
      name: t.name,
      kind: 'theme',
      description: t.description,
      file: t.file,
      deps: [],
      contract: null,
    })),
  ].filter((e) => kind === 'all' || e.kind === kind);

  const matches = [];
  for (const entry of entries) {
    const nameL = entry.name.toLowerCase();
    const descL = entry.description.toLowerCase();
    const contractL = (entry.contract ?? '').toLowerCase();
    const depsL = (entry.deps ?? []).join(' ').toLowerCase();
    let score = 0;
    if (nameL === query.trim().toLowerCase()) score += 20;
    if (boostedNames.has(nameL)) score += 6;
    for (const t of terms) {
      if (nameL === t) score += 12;
      else if (nameL.includes(t)) score += 6;
      if (descL.includes(t)) score += 3;
      if (contractL.includes(t)) score += 2;
      if (depsL.includes(t)) score += 1;
    }
    if (score > 0) matches.push({ ...entry, score });
  }
  matches.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
  return { result: { query, kind, total: matches.length, matches } };
}

function auditInlineSnippet(args) {
  if (typeof args.code !== 'string') return errText('refused: code must be a string');
  if (Buffer.byteLength(args.code, 'utf8') > MAX_SNIPPET_BYTES) {
    return errText(`refused: snippet exceeds ${MAX_SNIPPET_BYTES} bytes`);
  }
  let file = 'snippet.tsx';
  if (typeof args.filename === 'string' && args.filename.trim()) {
    file = path.basename(args.filename.trim());
    if (!path.extname(file)) file = `${file}.tsx`;
  } else if (typeof args.format === 'string' && FORMAT_EXT[args.format]) {
    file = `snippet${FORMAT_EXT[args.format]}`;
  }
  const tokenPaths = [path.join(pkgRoot, 'tokens.css')];
  if (args.theme !== undefined) {
    if (typeof args.theme !== 'string' || !NAME_RE.test(args.theme)) {
      return errText(`refused: invalid theme slug "${args.theme}"`);
    }
    const preset = registry.themes.find((t) => t.name === args.theme);
    if (!preset) return errText(`unknown theme: ${args.theme}`);
    tokenPaths.push(path.join(pkgRoot, preset.file));
  }
  const allowed = loadAllowedColors(tokenPaths);
  const definedTokens = collectDefinedTokens(tokenPaths);
  const hexFindings = scanHexText(args.code, file, allowed).map(({ raw: _raw, ...rest }) => rest);
  const spacingFindings = scanSpacingText(args.code, file);
  const typeFindings = scanTypeText(args.code, file);
  const recipeFindings = scanRecipeText(args.code, file, { strict: false });
  const craftFindings = scanA11yCraftText(args.code, file, { definedTokens, strict: false });
  const findings = [...hexFindings, ...spacingFindings, ...typeFindings, ...recipeFindings, ...craftFindings]
    .sort((a, b) => (a.line ?? 0) - (b.line ?? 0) || a.gate.localeCompare(b.gate));
  const errors = findings.filter((f) => f.severity === 'error').length;
  const warnings = findings.length - errors;
  const ok = errors === 0;
  const summary = `${errors} error${errors === 1 ? '' : 's'}, ${warnings} warning${warnings === 1 ? '' : 's'} across 5 static checks`;
  return text(JSON.stringify({
    ok,
    filename: file,
    summary,
    counts: { errors, warnings },
    findings,
  }, null, 2));
}

function callTool(name, args = {}) {
  if (name === 'list_registry') {
    const lines = ['components:'];
    for (const c of registry.components) lines.push(`  ${c.name}: ${c.description}`);
    lines.push('blocks:');
    for (const b of registry.blocks) lines.push(`  ${b.name}: ${b.description}${b.source === 'repo' ? ' [repo-only: image assets]' : ''}`);
    lines.push('themes:');
    for (const t of registry.themes) lines.push(`  ${t.name}: ${t.description}`);
    return text(lines.join('\n'));
  }
  if (name === 'get_component') {
    const comp = registry.components.find((c) => c.name === args.name);
    if (!comp) return errText(`unknown component: ${args.name}`);
    const source = fs.readFileSync(path.join(pkgRoot, comp.file), 'utf8');
    const deps = comp.deps.length ? `\n\n// deps: ${comp.deps.join(', ')} (add them too)` : '';
    return text(`// ${comp.file}\n${source}${deps}`);
  }
  if (name === 'get_component_schema') {
    const { schema, error } = buildComponentSchema(args?.name);
    return error ? errText(error) : text(JSON.stringify(schema, null, 2));
  }
  if (name === 'search_components') {
    const { result, error } = searchRegistry(args?.query, args?.kind ?? 'all');
    return error ? errText(error) : text(JSON.stringify(result, null, 2));
  }
  if (name === 'get_block') {
    const block = registry.blocks.find((b) => b.name === args.name);
    if (!block) return errText(`unknown block: ${args.name}`);
    if (block.source === 'repo') return errText(`${block.name} is repo-only: github.com/verseva/design`);
    return text(fs.readFileSync(path.join(pkgRoot, block.file), 'utf8'));
  }
  if (name === 'get_tokens') return text(fs.readFileSync(path.join(pkgRoot, 'tokens.css'), 'utf8'));
  if (name === 'get_laws') return text(fs.readFileSync(path.join(pkgRoot, 'docs', 'laws.md'), 'utf8'));
  if (name === 'get_theming') {
    const themingDoc = fs.readFileSync(path.join(pkgRoot, 'docs', 'theming.md'), 'utf8');
    const presets = registry.themes.map((t) => `- ${t.name} (${t.file}): ${t.description}`).join('\n');
    const pairLines = PAIRS.map(([fg, bg, floor]) => `- ${fg} on ${bg.join('+')} >= ${floor}:1`).join('\n');
    return text([
      themingDoc.trim(),
      '',
      '## Shipped theme presets',
      '',
      presets,
      '',
      `## Gated contrast pairs (${PAIRS.length} pairs per mode)`,
      '',
      pairLines,
      '',
    ].join('\n'));
  }
  if (name === 'get_brief') {
    /* Trust boundary: one argument, a registry name. Anything else is refused in one line. */
    if (args === null || typeof args !== 'object' || Array.isArray(args) || Object.keys(args).some((k) => k !== 'name')) {
      return errText('refused: get_brief takes one argument, name');
    }
    const { text: brief, error } = buildBrief(pkgRoot, registry, args.name);
    return error ? errText(error) : text(brief);
  }
  if (name === 'add_component') {
    const dirArg = args.dir === undefined ? 'src/components/verseva' : args.dir;
    if (typeof dirArg !== 'string') {
      return errText('refused: dir must be a string');
    }
    let items;
    try {
      items = resolveRegistryDeps(registry, args.name);
    } catch (e) {
      if (e instanceof DepResolveError) return errText(e.message);
      throw e;
    }
    let plan;
    let absDir;
    try {
      const sources = items.map((item) => validatePackageSource(pkgRoot, item.file));
      const cwd = process.cwd();
      const pre = preflightTargetFiles(dirArg, items.map((item) => item.file), {
        cwd,
        containToCwd: true,
        displayDir: path.resolve(cwd, dirArg),
      });
      absDir = pre.absDir;
      plan = pre.entries.map((entry, idx) => ({ src: sources[idx], dest: entry.absDest, exists: entry.exists }));
    } catch (e) {
      if (e instanceof InstallGuardError) return errText(e.message);
      throw e;
    }
    const written = [];
    for (const { src, dest, exists } of plan) {
      if (!exists) {
        fs.mkdirSync(absDir, { recursive: true });
        fs.copyFileSync(src, dest);
        written.push(dest);
      }
    }
    return text(written.length ? `wrote:\n${written.join('\n')}` : 'nothing to write (files exist)');
  }
  if (name === 'audit_snippet') {
    return auditInlineSnippet(args ?? {});
  }
  if (name === 'run_doctor') {
    const doctorArgs = [path.join(pkgRoot, 'bin', 'verseva.mjs'), 'doctor', '--json'];
    if (args?.strict === true) doctorArgs.push('--strict');
    try {
      const out = execFileSync(process.execPath, doctorArgs, {
        encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 15000, maxBuffer: 16 * 1024 * 1024,
      });
      return text(out.trim());
    } catch (e) {
      if (e.status === 1 && e.stdout) return errText(e.stdout.trim());
      return errText((e.stderr || e.stdout || e.message || 'doctor failed').trim());
    }
  }
  if (name === 'run_gate') {
    /* The verdict is only worth anything if the caller cannot rig the run:
       no flag smuggling (a `--` separator + leading-dash rejection), paths
       contained to the project, and extra tokens only from the package's own
       shipped themes or the files the project's verseva.json declares. */
    const paths = Array.isArray(args.paths) && args.paths.length ? args.paths : ['.'];
    for (const p of paths) {
      if (typeof p !== 'string' || p.startsWith('-')) return errText(`refused path: ${p} (paths must be plain files/dirs, never flags)`);
      const abs = path.resolve(p);
      if (abs !== process.cwd() && !abs.startsWith(process.cwd() + path.sep)) {
        return errText(`refused path: ${p} resolves outside the project`);
      }
    }
    const allowedTokens = new Set();
    try {
      for (const f of fs.readdirSync(path.join(pkgRoot, 'themes'))) allowedTokens.add(path.join(pkgRoot, 'themes', f));
    } catch { /* no themes dir */ }
    try {
      const projectCfg = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'verseva.json'), 'utf8'));
      for (const t of projectCfg.tokens ?? []) allowedTokens.add(path.resolve(t));
    } catch { /* no verseva.json */ }
    const tokenArgs = ['--tokens', path.join(pkgRoot, 'tokens.css')];
    for (const t of args.extra_tokens ?? []) {
      if (typeof t !== 'string' || t.startsWith('-')) return errText(`refused token file: ${t}`);
      const abs = path.resolve(t);
      if (!allowedTokens.has(abs)) {
        return errText(`refused token file: ${t}. Only the package's shipped themes or files listed under "tokens" in the project's verseva.json can authorize values; a call-time file would let anyone authorize their own hexes.`);
      }
      tokenArgs.push('--tokens', abs);
    }
    const modeArgs = [];
    if (args.strict_recipe === true) modeArgs.push('--strict-recipe');
    if (args.json === true) modeArgs.push('--json');
    try {
      const out = execFileSync(process.execPath, [path.join(pkgRoot, 'bin', 'verseva-gate.mjs'), ...tokenArgs, ...modeArgs, '--', ...paths], {
        encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 60000, maxBuffer: 16 * 1024 * 1024,
      });
      return args.json === true ? text(out.trim()) : text(`ON-SIGNATURE, proven.\n\n${out}`);
    } catch (e) {
      if (e.status === undefined) return errText(`GATE ERRORED (did not run): ${e.message}`);
      if (e.status === 2) return errText(`GATE ERRORED (did not run): usage or config, not a violation.\n\n${e.stderr ?? ''}`);
      if (args.json === true && e.stdout) return errText(e.stdout.trim());
      return errText(`GATE FAILED: fix before shipping.\n\n${e.stdout ?? ''}${e.stderr ?? ''}`);
    }
  }
  return errText(`unknown tool: ${name}`);
}

const send = (msg) => process.stdout.write(JSON.stringify(msg) + '\n');

function onLine(line) {
  if (!line.trim()) return;
  let msg;
  try { msg = JSON.parse(line); } catch {
    send({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'parse error' } });
    return;
  }
  if (Array.isArray(msg)) {
    send({ jsonrpc: '2.0', id: null, error: { code: -32600, message: 'batch requests are not supported' } });
    return;
  }
  if (!msg || typeof msg !== 'object') {
    send({ jsonrpc: '2.0', id: null, error: { code: -32600, message: 'invalid request' } });
    return;
  }
  const { id, method, params } = msg;
  if (method === 'initialize') {
    send({
      jsonrpc: '2.0', id,
      result: {
        protocolVersion: '2024-11-05',
        capabilities: { tools: {} },
        serverInfo: { name: 'verseva', version: pkg.version },
        instructions: 'VERSEVA Design 3.5.0 (Spatial Glass, Studio Snow #F6F7F8 Light Z0, 208 tokens, 240 Dual-Plane Volumetric Optical VERSEVA icons, unified Spatial Glass Z2 SelectField, per-column DataTable with .table-frame & TableActions joined icon .btn-group, Floating Morph-Capsule .cdock, 5-Layer Tactile Haptics, and D12 multi-platform native ports verified by npm run tokens:check:all) as a server. Use search_components + get_component_schema + get_brief before building; add_component for source; audit_snippet for fast inline checks; run_doctor for drift; ALWAYS finish surface work with run_gate: done means proven.',
      },
    });
    return;
  }
  if (method === 'notifications/initialized' || method?.startsWith('notifications/')) return;
  if (method === 'ping') { send({ jsonrpc: '2.0', id, result: {} }); return; }
  if (method === 'tools/list') { send({ jsonrpc: '2.0', id, result: { tools: TOOLS } }); return; }
  if (method === 'tools/call') {
    let result;
    try { result = callTool(params?.name, params?.arguments); }
    catch (e) { result = errText(`tool crashed: ${e?.message ?? e}`); }
    send({ jsonrpc: '2.0', id, result });
    return;
  }
  if (id !== undefined) send({ jsonrpc: '2.0', id, error: { code: -32601, message: `method not found: ${method}` } });
}

/* MCP stdio framing is newline-delimited, so split on \n alone. readline would also split on
   \r, U+2028 and U+2029, cutting a request whose JSON string holds one, and the caller would
   get no reply. setEncoding keeps a multibyte character whole across chunks. */
let pending = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (chunk) => {
  pending += chunk;
  let nl;
  while ((nl = pending.indexOf('\n')) !== -1) {
    const line = pending.slice(0, nl).replace(/\r$/, '');
    pending = pending.slice(nl + 1);
    onLine(line);
  }
});
process.stdin.on('end', () => { if (pending) onLine(pending); });
