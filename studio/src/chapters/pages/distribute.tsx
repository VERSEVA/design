// Distribute: 8-tile onboarding, native ports (SwiftPM / React Native / Kotlin), 13-tool MCP server,
// Paste-to-Prove browser gate sandbox, tiered llms*.txt discovery, and interactive contrast-proven
// Theme Presets across 3 hole-free sections ([xl, xl, xl], [xl, xl], [xl, m, m]).
import { useId, useMemo, useState } from 'react';
import registry from '../../../../registry.json';
import { PAIRS } from '../../../../bin/contrast-pairs.mjs';
import { CopyButton } from '../../../../react/copy-button';
import tokens from '../../data/tokens.json';
import { apcaContrast, parseColor, ratio, type RGB } from '../../contrast';
import { applyTheme, resolveMode, useHydrated, useTheme, type Brand } from '../../theme';
import { NativeChapter } from '../NativeChapter';
import { onStudioLink } from '../../shell/router';
import { SpecimenGrid, SpecimenTile, tileIcon } from '../../tiles/SpecimenTile';
import './distribute.css';

/* Count mirrors bin/cmd-build.mjs: components + non-source blocks + themes. */
const COMPONENT_COUNT = registry.components.length;
const BLOCK_COUNT = registry.blocks.filter((b) => !('source' in b && b.source) && !('kind' in b && b.kind === 'template')).length;
const TEMPLATE_COUNT = registry.blocks.filter((b) => 'kind' in b && b.kind === 'template').length;
const REGISTRY_COUNT =
  COMPONENT_COUNT
  + registry.blocks.filter((b) => !('source' in b && b.source)).length
  + registry.themes.length;
const THEME_PAIRS = PAIRS.length * 2;

type TokenRow = { name: string; dark: string; light: string; brands?: Record<string, { dark: string; light: string }> };
const TOKENS = tokens as ReadonlyArray<TokenRow>;
const ACCENT_ROW = TOKENS.find((t) => t.name === '--accent')!;
const presetAccent = (brand: string, mode: 'dark' | 'light') =>
  (brand && ACCENT_ROW.brands?.[brand] ? ACCENT_ROW.brands[brand][mode] : ACCENT_ROW[mode]);

/* Authorized token hexes collected from tokens.json so the browser sandbox mirrors verseva-hex-gate. */
const ALLOWED_HEXES: ReadonlySet<string> = (() => {
  const out = new Set<string>();
  const add = (v: string | undefined) => {
    if (!v) return;
    const m = v.trim().match(/^#([0-9a-fA-F]{3,8})$/);
    if (!m) return;
    let h = m[1].toLowerCase();
    if (h.length <= 4) h = [...h].map((c) => c + c).join('');
    out.add(h);
  };
  for (const row of TOKENS) {
    add(row.dark);
    add(row.light);
    if (row.brands) {
      for (const b of Object.values(row.brands)) { add(b.dark); add(b.light); }
    }
  }
  return out;
})();

const ICON = {
  cli: tileIcon(<><rect x="3" y="4" width="18" height="16" rx="3" /><path d="m7 9 3 3-3 3M13 15h4" /></>),
  native: tileIcon(<><rect x="6" y="2.5" width="12" height="19" rx="2.5" /><path d="M10 18h4" /></>),
  shield: tileIcon(<><path d="M12 3 5 6v6c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6z" /><path d="m9 12 2 2 4-4" /></>),
  mcp: tileIcon(<><circle cx="6" cy="12" r="2.5" /><circle cx="18" cy="7" r="2.5" /><circle cx="18" cy="17" r="2.5" /><path d="m8.3 11 7.4-3M8.3 13l7.4 3" /></>),
  ai: tileIcon(<><path d="M4 6h16M4 12h10M4 18h13" /></>),
  theme: tileIcon(<><circle cx="12" cy="12" r="8" /><path d="M12 4v16" /></>),
};

type FrameworkKey = 'next' | 'vite' | 'astro' | 'tailwind';
const FRAMEWORKS: ReadonlyArray<{ key: FrameworkKey; label: string; note: string; steps: ReadonlyArray<{ title: string; cmd: string }> }> = [
  {
    key: 'next',
    label: 'Next.js',
    note: 'Wires app/globals.css, verseva.json, package.json gate script, and .mcp.json.',
    steps: [
      { title: 'Install & initialize', cmd: 'npm i @verseva/design\nnpx verseva init --framework next' },
      { title: 'Add source parts', cmd: 'npx verseva add button field toast modal' },
      { title: 'Prove with 6 gates', cmd: 'npm run gate' },
    ],
  },
  {
    key: 'vite',
    label: 'Vite',
    note: 'Wires src/index.css, verseva.json, package.json gate script, and .mcp.json.',
    steps: [
      { title: 'Install & initialize', cmd: 'npm i @verseva/design\nnpx verseva init --framework vite' },
      { title: 'Add source parts', cmd: 'npx verseva add button field toast modal' },
      { title: 'Prove with 6 gates', cmd: 'npm run gate' },
    ],
  },
  {
    key: 'astro',
    label: 'Astro',
    note: 'Wires src/styles/global.css, verseva.json, package.json gate script, and .mcp.json.',
    steps: [
      { title: 'Install & initialize', cmd: 'npm i @verseva/design\nnpx verseva init --framework astro' },
      { title: 'Add source parts', cmd: 'npx verseva add button field toast modal' },
      { title: 'Prove with 6 gates', cmd: 'npm run gate' },
    ],
  },
  {
    key: 'tailwind',
    label: 'Tailwind / HTML',
    note: 'Direct CSS bridge for Tailwind v4 or static HTML pages with zero build lock-in.',
    steps: [
      { title: 'Import bridge & contract', cmd: '@import "tailwindcss";\n@import "@verseva/design/tailwind.css";\n@import "@verseva/design/components.css";' },
      { title: 'Copy a working block', cmd: 'npx verseva block add quote-tool' },
      { title: 'Run full gate suite', cmd: 'npx verseva-gate --tokens node_modules/@verseva/design/tokens.css src' },
    ],
  },
];

const CLI_COMMANDS: ReadonlyArray<{ cmd: string; desc: string }> = [
  { cmd: 'npx verseva init', desc: 'Create verseva.json and wire npm run gate' },
  { cmd: 'npx verseva add button field toast', desc: `Copy React source + transitive deps (${COMPONENT_COUNT} parts)` },
  { cmd: 'npx verseva block add quote-tool', desc: `Install HTML blocks (${BLOCK_COUNT}) and templates (${TEMPLATE_COUNT})` },
  { cmd: 'npx verseva doctor --strict', desc: 'Report version lag, copied component drift, and CSS overrides' },
  { cmd: 'npx verseva brief modal', desc: 'Emit source, binding laws, and contract bans for one part' },
  { cmd: 'npx verseva list', desc: 'Inspect every component, block, template, and theme slug' },
];

type NativePortKey = 'swift' | 'rn' | 'kotlin';
const NATIVE_PORTS: ReadonlyArray<{
  key: NativePortKey;
  label: string;
  route: string;
  routeLabel: string;
  badges: ReadonlyArray<string>;
  steps: ReadonlyArray<{ title: string; cmd: string }>;
}> = [
  {
    key: 'swift',
    label: 'SwiftPM',
    route: '/swift',
    routeLabel: 'Open SwiftUI page',
    badges: ['Swift 6.0', 'iOS 17+ / macOS 14+', 'VersevaDesign'],
    steps: [
      {
        title: 'Package.swift',
        cmd: '.package(\n  url: "https://github.com/VERSEVA/design",\n  from: "3.4.0"\n)',
      },
      {
        title: 'Apply theme',
        cmd: 'import VersevaDesign\n\nContentView()\n  .versevaTheme(brand: .signature)',
      },
      {
        title: 'Check & test',
        cmd: 'npm run tokens:check:all\nswift test',
      },
    ],
  },
  {
    key: 'rn',
    label: 'React Native',
    route: '/react-native',
    routeLabel: 'Open React Native page',
    badges: ['React 18+', 'Expo / Bare RN', '@verseva/design-native'],
    steps: [
      {
        title: 'Install package',
        cmd: 'npm i @verseva/design-native\nnpx expo install expo-haptics expo-blur',
      },
      {
        title: 'Wrap provider',
        cmd: 'import {\n  VersevaProvider,\n} from \'@verseva/design-native\';\n\n<VersevaProvider\n  brand="signature"\n  mode="system"\n/>',
      },
      {
        title: 'Check tokens',
        cmd: 'npm run tokens:check:all',
      },
    ],
  },
  {
    key: 'kotlin',
    label: 'Kotlin',
    route: '/kotlin',
    routeLabel: 'Open Kotlin page',
    badges: ['API 26+', 'Jetpack Compose', 'com.verseva:design'],
    steps: [
      {
        title: 'build.gradle.kts',
        cmd: 'dependencies {\n  implementation(\n    "com.verseva:design:3.4.0"\n  )\n}',
      },
      {
        title: 'Wrap theme',
        cmd: 'import com.verseva.design.VersevaTheme\n\nVersevaTheme {\n  SettingsScreen()\n}',
      },
      {
        title: 'Check & test',
        cmd: 'npm run tokens:check:all\ngradle -p kotlin testDebugUnitTest',
      },
    ],
  },
];

const SIX_GATES: ReadonlyArray<{ id: string; mode: 'Enforcing' | 'Advisory'; desc: string }> = [
  { id: 'hex', mode: 'Enforcing', desc: 'Blocks off-token hex, rgb, hsl, and oklch color literals' },
  { id: 'contrast', mode: 'Enforcing', desc: `Verifies ${THEME_PAIRS} WCAG AA + APCA pairs across dark, light, and themes` },
  { id: 'spacing', mode: 'Enforcing', desc: 'Blocks inline margin, padding, and gap styles' },
  { id: 'type', mode: 'Enforcing', desc: 'Enforces type trio, 11px floor, and bans uppercase mono' },
  { id: 'recipe', mode: 'Advisory', desc: 'Flags hand-built controls and missing material (--strict-recipe)' },
  { id: 'a11y-craft', mode: 'Advisory', desc: 'Checks focus rings, undefined tokens, em dashes, Split-End footers' },
];

type McpClientKey = 'claude' | 'cursor' | 'windsurf' | 'vscode';
const MCP_CLIENTS: ReadonlyArray<{ key: McpClientKey; label: string; file: string; cli?: string; json: string }> = [
  {
    key: 'claude',
    label: 'Claude',
    file: '.mcp.json',
    cli: 'npx verseva mcp init --client claude',
    json: JSON.stringify({ mcpServers: { verseva: { command: 'npx', args: ['-y', '-p', '@verseva/design', 'verseva-mcp'] } } }, null, 2),
  },
  {
    key: 'cursor',
    label: 'Cursor',
    file: '.cursor/mcp.json',
    cli: 'npx verseva mcp init --client cursor',
    json: JSON.stringify({ mcpServers: { verseva: { command: 'npx', args: ['-y', '-p', '@verseva/design', 'verseva-mcp'] } } }, null, 2),
  },
  {
    key: 'windsurf',
    label: 'Windsurf',
    file: '~/.codeium/windsurf/mcp_config.json',
    json: JSON.stringify({ mcpServers: { verseva: { command: 'npx', args: ['-y', '-p', '@verseva/design', 'verseva-mcp'] } } }, null, 2),
  },
  {
    key: 'vscode',
    label: 'VS Code',
    file: '.vscode/mcp.json',
    cli: 'npx verseva mcp init --client vscode',
    json: JSON.stringify({ servers: { verseva: { type: 'stdio', command: 'npx', args: ['-y', '-p', '@verseva/design', 'verseva-mcp'] } } }, null, 2),
  },
];

/* Exact 13 tools declared in bin/verseva-mcp.mjs (TOOLS). */
const MCP_TOOLS: ReadonlyArray<{ name: string; group: string; desc: string }> = [
  { name: 'list_registry', group: 'Discover', desc: 'Lists installable components, blocks, templates, and theme presets' },
  { name: 'search_components', group: 'Discover', desc: 'Intent and keyword search returning ranked JSON matches' },
  { name: 'get_component', group: 'Inspect', desc: 'Returns full TSX source of a component plus its dependencies' },
  { name: 'get_component_schema', group: 'Inspect', desc: 'Structured JSON props, ARIA, keys, states, classes, tokens, and rules' },
  { name: 'get_block', group: 'Inspect', desc: 'Returns complete HTML of a working page block' },
  { name: 'get_tokens', group: 'Inspect', desc: 'tokens.css verbatim: ladders, accent, type trio, spacing, motion' },
  { name: 'get_laws', group: 'Inspect', desc: 'Dated laws binding every surface built on the package' },
  { name: 'get_theming', group: 'Inspect', desc: 'Theming guide, shipped presets, and contrast-pair floor table' },
  { name: 'get_brief', group: 'Inspect', desc: 'Single component build brief: source, binding laws, contract, bans' },
  { name: 'add_component', group: 'Install', desc: 'Copies component and transitive dependencies into project source' },
  { name: 'audit_snippet', group: 'Audit & Gate', desc: 'In-memory hex, spacing, type, recipe, and a11y-craft check with fixHints' },
  { name: 'run_doctor', group: 'Audit & Gate', desc: 'Structured JSON report on version lag, drift, overrides, and gate wiring' },
  { name: 'run_gate', group: 'Audit & Gate', desc: 'Runs full 6-gate suite on project paths and returns verdict' },
];

const LLMS_ENDPOINTS: ReadonlyArray<{ href: string; desc: string }> = [
  { href: '/llms.txt', desc: 'Compact index, laws summary, CLI & MCP catalog' },
  { href: '/llms-full.txt', desc: 'Full combined documentation, tokens, and component reference' },
  { href: '/llms-components.txt', desc: 'Split-End grammar plus props, ARIA, keys, and classes per part' },
  { href: '/llms-tokens.txt', desc: 'Dark/light token tables, contrast floors, and native parity' },
];

/* ---- Breakthrough #3: Paste-to-Prove Browser Gate Sandbox ---- */
type GateId = 'hex' | 'contrast' | 'spacing' | 'type' | 'recipe' | 'a11y-craft';
const GATE_ORDER: ReadonlyArray<GateId> = ['hex', 'contrast', 'spacing', 'type', 'recipe', 'a11y-craft'];

interface SandboxFinding {
  gate: GateId;
  line: number;
  message: string;
  fixHint: string;
}

/* Sample strings built dynamically so esbuild/prerender never emit raw fixture violations into dist/. */
const LT = '<';
function brokenFixture(): string {
  const hash = String.fromCharCode(35);
  const st = ['st', 'yle'].join('');
  const pad = ['pad', 'ding'].join('');
  const fs = ['font', 'size'].join('-');
  const fg = [hash, '9ca', '3af'].join('');
  const bg = [hash, 'e5e', '7eb'].join('');
  return [
    `${LT}div class="modal" ${st}="${pad}: 18px; ${fs}: 13px; color: ${fg}; background: ${bg}">`,
    `  ${LT}h3>Delete project?${LT}/h3>`,
    `  ${LT}input type="text" placeholder="Project name" />`,
    `  ${LT}div class="ft">`,
    `    ${LT}button class="btn btn-destructive">Delete project${LT}/button>`,
    `    ${LT}button class="btn btn-ghost">Cancel${LT}/button>`,
    `  ${LT}/div>`,
    `${LT}/div>`,
  ].join('\n');
}

const CLEAN_FIXTURE = [
  `${LT}div class="modal">`,
  `  ${LT}div class="hd">${LT}h3>Delete project?${LT}/h3>${LT}/div>`,
  `  ${LT}div class="bd">`,
  `    ${LT}div class="field">`,
  `      ${LT}label for="proj">Project name${LT}/label>`,
  `      ${LT}input id="proj" type="text" placeholder="Northline" />`,
  `    ${LT}/div>`,
  `  ${LT}/div>`,
  `  ${LT}div class="ft">`,
  `    ${LT}button type="button" class="btn btn-secondary">Cancel${LT}/button>`,
  `    ${LT}button type="button" class="btn btn-destructive">Delete project${LT}/button>`,
  `  ${LT}/div>`,
  `${LT}/div>`,
].join('\n');

const CONTRACT_ROOTS: Record<string, ReadonlySet<string>> = {
  button: new Set(['btn', 'ibtn', 'fchip', 'copy-btn', 'bulkscope-btn', 'combo-clear', 'menu-item', 'sgroup-head', 'railbtn', 'swatchbtn', 'stile-tab', 'collapse-row', 'switcher', 'acct', 'notif']),
  input: new Set(['chk', 'sw', 'combo-input']),
  textarea: new Set([]),
  select: new Set([]),
  table: new Set(['table', 'ttable']),
  dialog: new Set(['modal', 'sheet', 'drawer']),
};
const CONTRACT_PARENTS: Record<string, ReadonlySet<string>> = {
  button: new Set(['seg', 'tabbar', 'pager', 'menu', 'toast', 'range-ctl', 'wtile-sizes', 'wtile-move', 'wgal-sizes']),
  input: new Set(['field', 'sel', 'searchbox', 'pick', 'combo', 'cmdk-field']),
  textarea: new Set(['field']),
  select: new Set(['field']),
  table: new Set(['tscroll', 'doc-scroll']),
  dialog: new Set([]),
};
const CANCEL_WORD_RE = /^(?:cancel|close|keep\b|dismiss|back$|not\s+now|never\s*mind)/i;

function runBrowserGates(code: string): SandboxFinding[] {
  const findings: SandboxFinding[] = [];
  const lines = code.split(/\r?\n/);
  const hexRe = /#([0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b/g;
  const fnRe = /\b(?:rgba?|hsla?|oklch)\(\s*(?:\d|\.\d)[^)]*\)/gi;
  const inlineSpaceAttrRe = /(?<![\w-])style\s*=\s*(["'])[^"']*(?:margin|padding|gap)\s*[-:][^"']*\1/i;
  const inlineSpaceJsxRe = /\b(?:margin|padding)(?:-[a-z]+|[A-Z][A-Za-z]*)?\s*:|(?<![\w-])(?:gap|rowGap|columnGap)\s*:/;
  const colorDeclRe = /(?:^|[;{"'\s])color\s*:\s*([^;}"']+)/i;
  const bgDeclRe = /(?:^|[;{"'\s])background(?:-color)?\s*:\s*([^;}"']+)/i;

  let jsxStyleDepth = 0;
  lines.forEach((line, idx) => {
    const lineNo = idx + 1;

    /* 1. hex gate */
    if (!line.includes('hex-ok')) {
      for (const m of line.matchAll(hexRe)) {
        const raw = m[1];
        if (raw.length <= 4 && /^[0-9]+$/.test(raw)) continue;
        const norm = raw.length <= 4 ? [...raw.toLowerCase()].map((c) => c + c).join('') : raw.toLowerCase();
        if (!ALLOWED_HEXES.has(norm)) {
          findings.push({
            gate: 'hex',
            line: lineNo,
            message: `Off-token hex literal ${m[0]}`,
            fixHint: `Replace ${m[0]} with a semantic token from tokens.css (e.g. var(--text-1), var(--surface), var(--accent)).`,
          });
        }
      }
      for (const m of line.matchAll(fnRe)) {
        findings.push({
          gate: 'hex',
          line: lineNo,
          message: `Off-token color function ${m[0]}`,
          fixHint: `Replace ${m[0]} with a tokens.css custom property or color-mix() over a token.`,
        });
      }
    }

    /* 2. contrast gate (foreground + background pair in same rule/style) */
    const fgMatch = line.match(colorDeclRe);
    const bgMatch = line.match(bgDeclRe);
    if (fgMatch && bgMatch) {
      const fg = parseColor(fgMatch[1].trim());
      const bg = parseColor(bgMatch[1].trim());
      if (fg && bg) {
        const fgRgb: RGB = [fg[0], fg[1], fg[2]];
        const bgRgb: RGB = [bg[0], bg[1], bg[2]];
        const r = ratio(fgRgb, bgRgb);
        const lc = apcaContrast(fgRgb, bgRgb);
        if (r < 4.5 || Math.abs(lc) < 60) {
          findings.push({
            gate: 'contrast',
            line: lineNo,
            message: `Low contrast pair (${r.toFixed(2)}:1 WCAG, Lc ${Math.round(Math.abs(lc))} APCA)`,
            fixHint: 'Use calibrated token pairs (--text-1 / --text-2 over --bg / --surface) clearing >= 4.5:1 and |Lc| >= 60.',
          });
        }
      }
    }

    /* 3. spacing gate */
    if (!line.includes('sp-ok')) {
      const openJsx = line.match(/(?<![\w-])style=\{\{/);
      const scanJsx = jsxStyleDepth > 0 ? line : openJsx ? line.slice(openJsx.index) : null;
      if (scanJsx !== null) {
        if (inlineSpaceJsxRe.test(scanJsx)) {
          findings.push({
            gate: 'spacing',
            line: lineNo,
            message: 'Inline spacing in JSX style object',
            fixHint: 'Move margin, padding, or gap into a class on the --s-1..10 spacing scale.',
          });
        }
        jsxStyleDepth = Math.max(0, jsxStyleDepth + (scanJsx.match(/\{/g)?.length ?? 0) - (scanJsx.match(/\}/g)?.length ?? 0));
      } else if (inlineSpaceAttrRe.test(line)) {
        findings.push({
          gate: 'spacing',
          line: lineNo,
          message: 'Inline spacing in style attribute',
          fixHint: 'Move margin, padding, or gap into a class on the --s-1..10 spacing scale.',
        });
      }
    }

    /* 4. type gate (body floor < 15px, off-token font-family, uppercase mono) */
    if (!line.includes('type-ok')) {
      if (/font-family\s*:/.test(line) && !/var\(--font-|inherit/.test(line)) {
        findings.push({
          gate: 'type',
          line: lineNo,
          message: 'Off-token font-family declaration',
          fixHint: 'Use var(--font-sans), var(--font-display), or var(--font-mono).',
        });
      }
      for (const m of line.matchAll(/\bfont-size\s*:\s*([\d.]+)(px|rem|em|pt)\b/gi)) {
        const val = parseFloat(m[1]);
        const unit = m[2].toLowerCase();
        const px = unit === 'px' ? val : unit === 'pt' ? val * (96 / 72) : val * 16;
        if (px < 15) {
          findings.push({
            gate: 'type',
            line: lineNo,
            message: `Body font-size ${m[1]}${m[2]} (${px.toFixed(1)}px) below 15px UI floor`,
            fixHint: 'Raise body/UI text to >= 15px (--fs-ui / --fs-body) or use --fs-caption (12px) for quiet metadata only.',
          });
        }
      }
      if (/font-mono/.test(line) && /uppercase/.test(line)) {
        findings.push({
          gate: 'type',
          line: lineNo,
          message: 'Uppercase monospace is disallowed on UI headings and labels',
          fixHint: 'Keep monospace sentence-case for machine IDs; use var(--font-sans) for headings.',
        });
      }
    }

    /* 6a. a11y-craft line-level checks */
    if (line.includes('\u2014')) {
      findings.push({
        gate: 'a11y-craft',
        line: lineNo,
        message: 'Em dash character found in copy',
        fixHint: 'Replace the em dash with a colon, comma, parentheses, or period.',
      });
    }
    if (/\bare\s+you\s+sure\b/i.test(line)) {
      findings.push({
        gate: 'a11y-craft',
        line: lineNo,
        message: 'Generic confirmation copy',
        fixHint: 'State the verb and object directly (e.g. "Delete project?").',
      });
    }
  });

  /* 2b. Multi-line CSS rule block contrast check ({ ... color: ... background: ... }) */
  const lineStartsForCss = [0];
  for (let i = 0; i < code.length; i++) if (code[i] === '\n') lineStartsForCss.push(i + 1);
  const cssLineOf = (offset: number) => {
    let lo = 0, hi = lineStartsForCss.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (lineStartsForCss[mid] <= offset) lo = mid; else hi = mid - 1;
    }
    return lo + 1;
  };
  for (const bm of code.matchAll(/\{([^{}]+)\}/g)) {
    const body = bm[1];
    if (!body.includes('\n')) continue;
    const fgM = body.match(/(?:^|[;\s])color\s*:\s*([^;}\n]+)/i);
    const bgM = body.match(/(?:^|[;\s])background(?:-color)?\s*:\s*([^;}\n]+)/i);
    if (!fgM || !bgM) continue;
    const fg = parseColor(fgM[1].trim());
    const bg = parseColor(bgM[1].trim());
    if (!fg || !bg) continue;
    const r = ratio([fg[0], fg[1], fg[2]], [bg[0], bg[1], bg[2]]);
    const lc = apcaContrast([fg[0], fg[1], fg[2]], [bg[0], bg[1], bg[2]]);
    if (r < 4.5 || Math.abs(lc) < 60) {
      findings.push({
        gate: 'contrast',
        line: cssLineOf(bm.index! + 1),
        message: `Low contrast rule (${r.toFixed(2)}:1 WCAG, Lc ${Math.round(Math.abs(lc))} APCA)`,
        fixHint: 'Use calibrated token pairs (--text-1 / --text-2 over --bg / --surface) clearing >= 4.5:1 and |Lc| >= 60.',
      });
    }
  }

  /* 5. recipe gate: hand-built contract elements outside contract classes */
  const stack: Array<{ tag: string; classes: string[] }> = [];
  const lineStarts = [0];
  for (let i = 0; i < code.length; i++) if (code[i] === '\n') lineStarts.push(i + 1);
  const lineOf = (offset: number) => {
    let lo = 0, hi = lineStarts.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (lineStarts[mid] <= offset) lo = mid; else hi = mid - 1;
    }
    return lo + 1;
  };
  const tagRe = /<(\/?)([a-z][a-z0-9-]*)\b([^>]*)>/gi;
  let tm: RegExpExecArray | null;
  while ((tm = tagRe.exec(code))) {
    const closing = tm[1] === '/';
    const tag = tm[2].toLowerCase();
    const attrs = tm[3] ?? '';
    const selfClosed = attrs.trimEnd().endsWith('/') || tag === 'input';
    if (closing) {
      const ix = stack.map((s) => s.tag).lastIndexOf(tag);
      if (ix !== -1) stack.length = ix;
      continue;
    }
    const clsMatch = attrs.match(/\b(?:class|className)\s*=\s*(?:"([^"]*)"|'([^']*)')/);
    const classes = (clsMatch?.[1] ?? clsMatch?.[2] ?? '').split(/\s+/).filter(Boolean);
    if (tag in CONTRACT_ROOTS) {
      const isHidden = tag === 'input' && /\btype\s*=\s*["']hidden["']/i.test(attrs);
      if (!isHidden) {
        const ownOk = classes.some((c) => CONTRACT_ROOTS[tag].has(c));
        const parentOk = stack.some((s) => s.classes.some((c) => CONTRACT_PARENTS[tag].has(c)));
        if (!ownOk && !parentOk) {
          findings.push({
            gate: 'recipe',
            line: lineOf(tm.index),
            message: `Hand-built <${tag}> without a contract class`,
            fixHint: tag === 'button'
              ? 'Apply .btn plus .btn-primary / .btn-secondary / .btn-ghost / .btn-destructive.'
              : tag === 'table'
                ? 'Apply class="table" on <table>.'
                : tag === 'dialog'
                  ? 'Apply .modal, .sheet, or .drawer on <dialog>.'
                  : 'Wrap form inputs inside a .field container with an explicit <label>.',
          });
        }
      }
    }
    if (!selfClosed) stack.push({ tag, classes });
  }

  /* 6b. a11y-craft: Split-End action footer order & overlay Cancel .btn-secondary weight */
  const ftRe = /<(?:div|footer)\b[^>]*\b(?:class|className)\s*=\s*["'][^"']*\b(?:ft|drawer-ft|popover-ft|form-ft)\b[^"']*["'][^>]*>([\s\S]*?)<\/(?:div|footer)>/gi;
  let fm: RegExpExecArray | null;
  while ((fm = ftRe.exec(code))) {
    const body = fm[1];
    const bodyOffset = fm.index + fm[0].indexOf('>') + 1;
    const btns: Array<{ isMain: boolean; isGhost: boolean; isSecondary: boolean; isCancel: boolean; offset: number }> = [];
    const btnRe = new RegExp(`${LT}button\\b([^>]*)>([\\s\\S]*?)${LT}/button>`, 'gi');
    let bm: RegExpExecArray | null;
    while ((bm = btnRe.exec(body))) {
      const bCls = (bm[1].match(/\b(?:class|className)\s*=\s*(?:"([^"]*)"|'([^']*)')/)?.[1] ?? '').split(/\s+/);
      let labelRaw = '';
      for (let i = 0, tagDepth = 0; i < bm[2].length; i++) {
        const ch = bm[2][i];
        if (ch === '<') tagDepth++;
        else if (ch === '>' && tagDepth > 0) tagDepth--;
        else if (tagDepth === 0) labelRaw += ch;
      }
      const label = labelRaw.trim();
      const isMain = bCls.includes('btn-primary') || bCls.includes('btn-destructive');
      const isGhost = bCls.includes('btn-ghost');
      const isSecondary = bCls.includes('btn-secondary');
      const isCancel = !isMain && CANCEL_WORD_RE.test(label);
      btns.push({ isMain, isGhost, isSecondary, isCancel, offset: bodyOffset + bm.index });
    }
    const firstMain = btns.findIndex((b) => b.isMain);
    if (firstMain !== -1) {
      const trailingCancel = btns.slice(firstMain + 1).find((b) => b.isCancel);
      if (trailingCancel) {
        findings.push({
          gate: 'a11y-craft',
          line: lineOf(btns[firstMain].offset),
          message: 'Primary/destructive CTA precedes Cancel in footer DOM order',
          fixHint: 'Put Cancel (.btn-secondary) first and primary/destructive last so Split-End footers separate them.',
        });
      }
      for (const b of btns) {
        if (b.isCancel && (b.isGhost || !b.isSecondary)) {
          findings.push({
            gate: 'a11y-craft',
            line: lineOf(b.offset),
            message: 'Modal/overlay Cancel must use .btn-secondary, not .btn-ghost',
            fixHint: 'Use class="btn btn-secondary" on Cancel beside a primary or destructive CTA.',
          });
        }
      }
    }
  }

  findings.sort((a, b) => a.line - b.line || a.gate.localeCompare(b.gate));
  return findings;
}

function buildFixPrompt(code: string, findings: ReadonlyArray<SandboxFinding>): string {
  const list = findings.map((f) => `- L${f.line} [${f.gate}] ${f.message}. Fix: ${f.fixHint}`).join('\n');
  return [
    '# Fix VERSEVA Design Gate Violations',
    '',
    'Update the snippet below to comply with `@verseva/design` 3.4.0 tokens, contract classes, and Split-End action footers:',
    '',
    '## Findings',
    list || '- No violations found.',
    '',
    '## Input Snippet',
    '```html',
    code.trim(),
    '```',
    '',
    '## Required Verification',
    '```sh',
    'npx verseva-gate --tokens node_modules/@verseva/design/tokens.css src',
    '```',
  ].join('\n');
}

export function Page() {
  const [fw, setFw] = useState<FrameworkKey>('next');
  const [nativePort, setNativePort] = useState<NativePortKey>('swift');
  const [client, setClient] = useState<McpClientKey>('claude');
  const [snippet, setSnippet] = useState(CLEAN_FIXTURE);
  const [preset, setPreset] = useState<'broken' | 'clean' | 'custom'>('clean');
  const sandboxId = useId();
  const theme = useTheme();
  const hydrated = useHydrated();
  const mode = hydrated ? resolveMode(theme.mode) : 'dark';

  const activeFw = FRAMEWORKS.find((f) => f.key === fw) ?? FRAMEWORKS[0];
  const activePort = NATIVE_PORTS.find((p) => p.key === nativePort) ?? NATIVE_PORTS[0];
  const activeClient = MCP_CLIENTS.find((c) => c.key === client) ?? MCP_CLIENTS[0];
  const findings = useMemo(() => runBrowserGates(snippet), [snippet]);
  const failedGates = useMemo(() => new Set(findings.map((f) => f.gate)), [findings]);
  const passedCount = GATE_ORDER.length - failedGates.size;
  const fixPrompt = useMemo(() => buildFixPrompt(snippet, findings), [snippet, findings]);

  const loadPreset = (kind: 'broken' | 'clean') => {
    setPreset(kind);
    setSnippet(kind === 'broken' ? brokenFixture() : CLEAN_FIXTURE);
  };

  return (
    <NativeChapter slug="distribute">
      <section className="hero">
        <h1>Distribute</h1>
      </section>
      <section className="ch dist-section" id="dist-install" data-icon="dist-install">
        <header className="cwb-sec-hd">
          <h2>Install &amp; CLI<span className="sr-only"> · </span><span className="badge neutral">3</span></h2>
          <span className="cwb-sec-rule" aria-hidden="true" />
        </header>
        <SpecimenGrid>
          {/* 1. #quickstart (xl) */}
          <SpecimenTile id="quickstart" name="Framework quickstarts" level={3} icon={ICON.cli} size="xl" meta="4 frameworks">
            <div className="ds-bar">
              <div className="seg" role="radiogroup" aria-label="Framework">
                {FRAMEWORKS.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    role="radio"
                    aria-checked={fw === item.key}
                    onClick={() => setFw(item.key)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <span className="ds-note">{activeFw.note}</span>
            </div>
            <div className="ds-steps">
              {activeFw.steps.map((step, i) => (
                <div className="ds-step" key={step.title}>
                  <div className="ds-step-hd">
                    <span className="ds-step-num" aria-hidden="true">{i + 1}</span>
                    <span className="ds-step-title">{step.title}</span>
                    <CopyButton value={step.cmd} label="Copy" aria-label={`Copy ${step.title}`} />
                  </div>
                  <pre className="cmd">{step.cmd}</pre>
                </div>
              ))}
            </div>
          </SpecimenTile>

          {/* 2. #cli (xl) */}
          <SpecimenTile id="cli" name="Source CLI & diagnostics" level={3} icon={ICON.cli} size="xl" meta={`${REGISTRY_COUNT} items`}>
            <div className="ds-stats">
              <span className="badge neutral">{`${COMPONENT_COUNT} components`}</span>
              <span className="badge neutral">{`${BLOCK_COUNT} blocks`}</span>
              <span className="badge neutral">{`${TEMPLATE_COUNT} templates`}</span>
              <span className="badge neutral">{`${registry.themes.length} themes`}</span>
            </div>
            <div className="ds-cmdlist">
              {CLI_COMMANDS.map((item) => (
                <div className="ds-cmdrow" key={item.cmd}>
                  <div className="ds-cmdrow-text">
                    <code>{item.cmd}</code>
                    <span>{item.desc}</span>
                  </div>
                  <CopyButton value={item.cmd} label="Copy" aria-label={`Copy ${item.cmd}`} />
                </div>
              ))}
            </div>
          </SpecimenTile>

          {/* 3. #native-ports (xl) */}
          <SpecimenTile id="native-ports" name="Native ports" level={3} icon={ICON.native} size="xl" meta="3 platforms">
            <div className="ds-bar">
              <div className="seg" role="radiogroup" aria-label="Native platform">
                {NATIVE_PORTS.map((port) => (
                  <button
                    key={port.key}
                    type="button"
                    role="radio"
                    aria-checked={nativePort === port.key}
                    onClick={() => setNativePort(port.key)}
                  >
                    {port.label}
                  </button>
                ))}
              </div>
              <div className="ds-stats">
                {activePort.badges.map((badge) => (
                  <span className="badge neutral" key={badge}>{badge}</span>
                ))}
                <a className="btn btn-secondary sm" href="/docs/native.md" target="_blank" rel="noopener">
                  docs/native.md
                </a>
                <a className="btn btn-primary sm" href={activePort.route} onClick={onStudioLink}>
                  {activePort.routeLabel}
                </a>
              </div>
            </div>
            <div className="ds-steps">
              {activePort.steps.map((step, i) => (
                <div className="ds-step" key={`${activePort.key}-${step.title}`}>
                  <div className="ds-step-hd">
                    <span className="ds-step-num" aria-hidden="true">{i + 1}</span>
                    <span className="ds-step-title">{step.title}</span>
                    <CopyButton value={step.cmd} label="Copy" aria-label={`Copy ${activePort.label} ${step.title}`} />
                  </div>
                  <pre className="cmd">{step.cmd}</pre>
                </div>
              ))}
            </div>
          </SpecimenTile>
        </SpecimenGrid>
      </section>

      <section className="ch dist-section" id="dist-govern" data-icon="dist-govern">
        <header className="cwb-sec-hd">
          <h2>Governance &amp; gates<span className="sr-only"> · </span><span className="badge neutral">2</span></h2>
          <span className="cwb-sec-rule" aria-hidden="true" />
        </header>
        <SpecimenGrid>
          {/* 3. #registries (xl) */}
          <SpecimenTile id="registries" name="Self-hosted registry & gates" level={3} icon={ICON.shield} size="xl" meta="6 gates">
            <div className="ds-cmdrow">
              <div className="ds-cmdrow-text">
                <code>npx verseva build</code>
                <span>{`Emits ${REGISTRY_COUNT} items + registry.json -> site/r`}</span>
              </div>
              <CopyButton value="npx verseva build" label="Copy" aria-label="Copy npx verseva build" />
            </div>
            <ul className="ds-gatelist">
              {SIX_GATES.map((g) => (
                <li className="ds-gaterow" key={g.id}>
                  <code>{g.id}</code>
                  <span>{g.desc}</span>
                  <span className="badge neutral">{g.mode}</span>
                </li>
              ))}
            </ul>
          </SpecimenTile>

          {/* 4. #paste-to-prove (xl): Breakthrough #3 */}
          <SpecimenTile id="paste-to-prove" name="Paste to prove" level={3} icon={ICON.shield} size="xl" meta="6 checks">
            <div className="ds-bar">
              <div className="seg" role="radiogroup" aria-label="Gate sandbox preset">
                <button
                  type="button"
                  role="radio"
                  aria-checked={preset === 'broken'}
                  onClick={() => loadPreset('broken')}
                >
                  Broken AI slop
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={preset === 'clean'}
                  onClick={() => loadPreset('clean')}
                >
                  Clean VERSEVA
                </button>
              </div>
              <CopyButton
                value={fixPrompt}
                label="Copy Fix Prompt for AI"
                copiedLabel="Prompt copied"
                aria-label="Copy Fix Prompt for AI"
              />
            </div>
            <div className="ds-p2p">
              <div className="ds-p2p-input field">
                <label htmlFor={sandboxId}>Paste HTML, CSS, or JSX snippet</label>
                <textarea
                  id={sandboxId}
                  spellCheck={false}
                  value={snippet}
                  onChange={(e) => { setSnippet(e.target.value); setPreset('custom'); }}
                />
              </div>
              <div className="ds-p2p-out" aria-live="polite">
                <div className="ds-p2p-head">
                  <span className={`badge ${findings.length === 0 ? 'ok' : 'err'}`}>
                    {findings.length === 0
                      ? `${passedCount} / ${GATE_ORDER.length} checks passed`
                      : `${findings.length} ${findings.length === 1 ? 'finding' : 'findings'} · ${passedCount}/${GATE_ORDER.length} clean`}
                  </span>
                  <div className="ds-p2p-gates">
                    {GATE_ORDER.map((g) => {
                      const fail = failedGates.has(g);
                      return (
                        <span key={g} className={`badge ${fail ? 'err' : 'ok'}`}>
                          {`${fail ? '×' : '✓'} ${g}`}
                        </span>
                      );
                    })}
                  </div>
                </div>
                {findings.length === 0 ? (
                  <div className="ds-clean">
                    <b>Clean on all 6 client checks.</b>
                    <span>Run npx verseva-gate in CI for full multi-theme contrast proof.</span>
                  </div>
                ) : (
                  <ul className="ds-findings">
                    {findings.map((f, i) => (
                      <li className="ds-finding" key={`${f.gate}-${f.line}-${i}`}>
                        <div className="ds-finding-top">
                          <span className="ds-finding-line">{`L${f.line}`}</span>
                          <span className="badge err">{f.gate}</span>
                          <span className="ds-finding-msg">{f.message}</span>
                        </div>
                        <span className="ds-finding-fix">{f.fixHint}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </SpecimenTile>
        </SpecimenGrid>
      </section>

      <section className="ch dist-section" id="dist-ai" data-icon="dist-ai">
        <header className="cwb-sec-hd">
          <h2>AI &amp; themes<span className="sr-only"> · </span><span className="badge neutral">3</span></h2>
          <span className="cwb-sec-rule" aria-hidden="true" />
        </header>
        <SpecimenGrid>
          {/* 5. #agents (xl) */}
          <SpecimenTile id="agents" name="MCP server" level={3} icon={ICON.mcp} size="xl" meta="13 tools">
            <div className="ds-mcp-cfg">
              <div className="ds-mcp-side">
                <div className="seg" role="radiogroup" aria-label="MCP client">
                  {MCP_CLIENTS.map((c) => (
                    <button
                      key={c.key}
                      type="button"
                      role="radio"
                      aria-checked={client === c.key}
                      onClick={() => setClient(c.key)}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
                {activeClient.cli && (
                  <div className="ds-cmdrow">
                    <div className="ds-cmdrow-text">
                      <code>{activeClient.cli}</code>
                      <span>{`Writes ${activeClient.file}`}</span>
                    </div>
                    <CopyButton value={activeClient.cli} label="Copy" aria-label={`Copy ${activeClient.cli}`} />
                  </div>
                )}
              </div>
              <div className="ds-codebox">
                <div className="ds-codebox-hd">
                  <code>{activeClient.file}</code>
                  <CopyButton value={activeClient.json} label="Copy JSON" aria-label={`Copy ${activeClient.label} MCP JSON`} />
                </div>
                <pre className="cmd">{activeClient.json}</pre>
              </div>
            </div>
            <div className="tscroll">
              <table
                // recipe-ok: native.css chapter reference table (.ttable)
                className="ttable ds-tools-table"
              >
                <thead>
                  <tr>
                    <th>Tool</th>
                    <th>Group</th>
                    <th>What the agent gets</th>
                  </tr>
                </thead>
                <tbody>
                  {MCP_TOOLS.map((t) => (
                    <tr key={t.name}>
                      <td>{t.name}</td>
                      <td><span className="badge neutral">{t.group}</span></td>
                      <td>{t.desc}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </SpecimenTile>

          {/* 7. #ai-native (m) */}
          <SpecimenTile id="ai-native" name="AI discovery & native" level={3} icon={ICON.ai} size="m" meta="4 endpoints">
            <div className="ds-endpoints">
              {LLMS_ENDPOINTS.map((ep) => (
                <a key={ep.href} className="ds-ep" href={ep.href} target="_blank" rel="noopener">
                  <div className="ds-ep-info">
                    <code>{ep.href}</code>
                    <span>{ep.desc}</span>
                  </div>
                  <span className="badge neutral">Open</span>
                </a>
              ))}
            </div>
            <div className="ds-swift">
              <span className="ds-swift-lbl">Multi-platform token drift check</span>
              <div className="ds-cmdrow">
                <div className="ds-cmdrow-text">
                  <code>npm run tokens:check:all</code>
                  <span>Verifies Swift 6, React Native, and Kotlin tokens</span>
                </div>
                <CopyButton value="npm run tokens:check:all" label="Copy" aria-label="Copy token drift check command" />
              </div>
            </div>
          </SpecimenTile>

          {/* 7. #theme-presets (m) */}
          <SpecimenTile id="theme-presets" name="Theme presets" level={3} icon={ICON.theme} size="m" meta={`${registry.themes.length} presets`}>
            <div className="ds-bar">
              <span className="ds-note">
                {theme.brand ? `Previewing ${theme.brand}` : 'Active: Signature'}
              </span>
              <button
                type="button"
                className="btn btn-secondary sm"
                disabled={!theme.brand}
                onClick={() => applyTheme({ ...theme, brand: '' })}
              >
                Reset
              </button>
            </div>
            <div className="ds-presets">
              {registry.themes.map((t) => {
                const active = theme.brand === t.name;
                const swatch = presetAccent(t.name, mode);
                const cmd = `npx verseva theme add ${t.name}`;
                return (
                  <div className="ds-preset" key={t.name} data-active={active ? 'true' : undefined}>
                    <div className="ds-preset-id">
                      <span className="ds-preset-dot" style={{ background: swatch }} aria-hidden="true" />
                      <div className="ds-preset-meta">
                        <b>{t.name}</b>
                        <span>{`${THEME_PAIRS} pairs proven`}</span>
                      </div>
                    </div>
                    <div className="ds-preset-acts">
                      <button
                        type="button"
                        className={active ? 'btn btn-primary sm' : 'btn btn-secondary sm'}
                        aria-pressed={active}
                        onClick={() => applyTheme({ ...theme, brand: (active ? '' : t.name) as Brand })}
                      >
                        {active ? 'Active' : 'Preview'}
                      </button>
                      <CopyButton value={cmd} label="Copy" aria-label={`Copy ${cmd}`} />
                    </div>
                  </div>
                );
              })}
            </div>
          </SpecimenTile>
        </SpecimenGrid>
      </section>
      <footer className="site">
        <span>VERSEVA · open source · MIT</span>
        {' '}
        <span className="badge-line">Built on VERSEVA Design</span>
      </footer>
    </NativeChapter>
  );
}
