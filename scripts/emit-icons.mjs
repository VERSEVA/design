#!/usr/bin/env node
/**
 * Deterministic emitter for the VERSEVA Bespoke Icon System (Dual-Plane Volumetric Optical).
 * Reads a validated catalog.json and emits:
 *   - icons/<name>.svg         (standalone currentColor SVGs for Figma/web/native)
 *   - icons/manifest.json      (versioned catalog metadata)
 *   - react/icon-data.ts       (pure, zero 'use client': names, categories, defs, exportIconSvg)
 *   - react/icons.tsx          (pure, zero 'use client': VersevaIcon + named *Icon exports)
 *
 * Usage:
 *   node scripts/emit-icons.mjs --catalog <path/to/catalog.json>
 *   ICON_CATALOG=<path/to/catalog.json> node scripts/emit-icons.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const catFlag = args.indexOf('--catalog');
const catalogArg = catFlag >= 0 && args[catFlag + 1] ? args[catFlag + 1] : (process.env.ICON_CATALOG || '');
if (!catalogArg) {
  console.error('emit-icons: pass --catalog <path/to/catalog.json> or set ICON_CATALOG');
  process.exit(1);
}
const catalogPath = path.resolve(catalogArg);

if (!fs.existsSync(catalogPath)) {
  console.error(`emit-icons: catalog not found at ${catalogPath}`);
  process.exit(1);
}

const catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
if (!Array.isArray(catalog.icons) || catalog.icons.length === 0) {
  console.error('emit-icons: catalog has no icons');
  process.exit(1);
}

const ALLOWED_TAGS = new Set(['path', 'rect', 'circle', 'line', 'polyline', 'polygon', 'ellipse']);
const PLANE_OPACITY = {
  'vi-plane': 0.2,
  'vi-plane-hi': 0.28,
  'vi-plane-lo': 0.11,
  'vi-mark': 0.72,
};

function pascalCase(slug) {
  return slug
    .split(/[^a-zA-Z0-9]+/)
    .filter(Boolean)
    .map((p) => p[0].toUpperCase() + p.slice(1))
    .join('') + 'Icon';
}

function camelAttr(attr) {
  if (attr === 'class') return 'className';
  return attr.replace(/-([a-z])/g, (_, ch) => ch.toUpperCase());
}

/** Parse flat SVG body string into structured [tag, attrs] tuples (zero innerHTML). */
function parseBody(body, name) {
  const els = [];
  const re = /<([a-zA-Z]+)([^>]*?)\s*\/?>/g;
  let m;
  while ((m = re.exec(body)) !== null) {
    const tag = m[1];
    if (tag.startsWith('/')) continue;
    if (!ALLOWED_TAGS.has(tag)) {
      throw new Error(`emit-icons: ${name} uses disallowed tag <${tag}>`);
    }
    const rawAttrs = m[2] || '';
    const attrs = {};
    const attrRe = /([a-zA-Z_:][-a-zA-Z0-9_.:]*)\s*=\s*"([^"]*)"/g;
    let am;
    while ((am = attrRe.exec(rawAttrs)) !== null) {
      attrs[am[1]] = am[2];
    }
    els.push({ tag, attrs });
  }
  if (els.length === 0) {
    throw new Error(`emit-icons: ${name} parsed 0 SVG elements`);
  }
  return els;
}

function standaloneAttrs(attrs) {
  const cls = (attrs.class || '').split(/\s+/).filter(Boolean);
  const out = {};
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') continue;
    out[k] = v;
  }
  if (cls.includes('vi-stroke')) {
    out.fill = 'none';
    out.stroke = 'currentColor';
    out['stroke-width'] = '1.75';
    out['stroke-linecap'] = 'round';
    out['stroke-linejoin'] = 'round';
  } else {
    const planeClass = cls.find((c) => Object.hasOwn(PLANE_OPACITY, c));
    if (planeClass) {
      out.fill = 'currentColor';
      out['fill-opacity'] = String(PLANE_OPACITY[planeClass]);
    }
  }
  return Object.entries(out)
    .map(([k, v]) => `${k}="${v}"`)
    .join(' ');
}

function toStandaloneSvg(icon, elements) {
  const body = elements.map((el) => `  <${el.tag} ${standaloneAttrs(el.attrs)}/>`).join('\n');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="none">\n${body}\n</svg>\n`;
}

// Emit standalone SVGs + manifest
const iconsDir = path.join(root, 'icons');
fs.rmSync(iconsDir, { recursive: true, force: true });
fs.mkdirSync(iconsDir, { recursive: true });

const parsed = catalog.icons.map((ic) => {
  const elements = parseBody(ic.body, ic.name);
  fs.writeFileSync(path.join(iconsDir, `${ic.name}.svg`), toStandaloneSvg(ic, elements));
  return {
    name: ic.name,
    component: pascalCase(ic.name),
    category: ic.category,
    tags: ic.tags || [],
    rtlFlip: Boolean(ic.rtlFlip),
    elements,
  };
});

const categories = [...new Set(parsed.map((i) => i.category))];
const manifest = {
  version: '1.0.0',
  grid: 24,
  strokeWidth: 1.75,
  count: parsed.length,
  categories: categories.map((label) => ({
    label,
    count: parsed.filter((i) => i.category === label).length,
  })),
  icons: parsed.map((i) => ({
    name: i.name,
    component: i.component,
    category: i.category,
    tags: i.tags,
    rtlFlip: i.rtlFlip,
    file: `icons/${i.name}.svg`,
  })),
};
fs.writeFileSync(path.join(iconsDir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');

// Emit pure react/icon-data.ts (zero 'use client')
const defsLines = parsed.map((i) => {
  const els = i.elements
    .map((el) => {
      const a = Object.entries(el.attrs)
        .map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)}`)
        .join(', ');
      return `{ tag: ${JSON.stringify(el.tag)}, attrs: { ${a} } }`;
    })
    .join(', ');
  return `  ${JSON.stringify(i.name)}: { name: ${JSON.stringify(i.name)}, component: ${JSON.stringify(i.component)}, category: ${JSON.stringify(i.category)}, tags: ${JSON.stringify(i.tags)}, rtlFlip: ${i.rtlFlip}, elements: [${els}] }`;
});

const namesLiteral = parsed.map((i) => JSON.stringify(i.name)).join(',\n  ');
const catsLiteral = categories.map((c) => JSON.stringify(c)).join(', ');

const iconDataTs = `/**
 * VERSEVA Bespoke Icon System data (Dual-Plane Volumetric Optical, 24x24 grid).
 * Generated by scripts/emit-icons.mjs. Pure and React-free (zero 'use client').
 */

export type IconTag = 'path' | 'rect' | 'circle' | 'line' | 'polyline' | 'polygon' | 'ellipse';

export interface IconElement {
  readonly tag: IconTag;
  readonly attrs: Readonly<Record<string, string>>;
}

export interface IconDef {
  readonly name: string;
  readonly component: string;
  readonly category: string;
  readonly tags: readonly string[];
  readonly rtlFlip: boolean;
  readonly elements: readonly IconElement[];
}

export const ICON_CATEGORIES = [${catsLiteral}] as const;
export type IconCategory = (typeof ICON_CATEGORIES)[number];

export const ICON_NAMES = [
  ${namesLiteral},
] as const;

export type IconName = (typeof ICON_NAMES)[number];

export const ICON_DEFINITIONS: Readonly<Record<IconName, IconDef>> = {
${defsLines.join(',\n')},
};

const PLANE_OPACITY_DARK: Readonly<Record<string, string>> = {
  'vi-plane': '0.20',
  'vi-plane-hi': '0.28',
  'vi-plane-lo': '0.11',
  'vi-mark': '0.72',
};

const PLANE_OPACITY_LIGHT: Readonly<Record<string, string>> = {
  'vi-plane': '0.16',
  'vi-plane-hi': '0.23',
  'vi-plane-lo': '0.09',
  'vi-mark': '0.72',
};

/** Serialize a standalone SVG string using currentColor and inline plane opacities. */
export function exportIconSvg(
  name: IconName,
  opts: { size?: number; theme?: 'dark' | 'light'; compact?: boolean } = {},
): string {
  const def = ICON_DEFINITIONS[name];
  const size = opts.size ?? 24;
  const compact = opts.compact ?? size <= 16;
  const table = opts.theme === 'light' ? PLANE_OPACITY_LIGHT : PLANE_OPACITY_DARK;
  const body = def.elements.map((el) => {
    const cls = (el.attrs.class ?? '').split(/\\s+/).filter(Boolean);
    const out: string[] = [];
    for (const [k, v] of Object.entries(el.attrs)) {
      if (k !== 'class') out.push(\`\${k}="\${v}"\`);
    }
    if (cls.includes('vi-stroke')) {
      out.push('fill="none"', 'stroke="currentColor"', 'stroke-width="1.75"', 'stroke-linecap="round"', 'stroke-linejoin="round"');
    } else {
      const planeClass = cls.find((c) => Object.hasOwn(table, c));
      if (planeClass) {
        const op = compact && cls.includes('vi-plane-compact') ? '0' : table[planeClass];
        out.push('fill="currentColor"', \`fill-opacity="\${op}"\`);
      }
    }
    return \`  <\${el.tag} \${out.join(' ')}/>\`;
  }).join('\\n');
  return \`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="\${size}" height="\${size}" fill="none">\\n\${body}\\n</svg>\`;
}
`;
fs.writeFileSync(path.join(root, 'react/icon-data.ts'), iconDataTs);

// Emit pure react/icons.tsx (zero 'use client', zero hooks, zero innerHTML)
// Each named *Icon owns its own element array so bundlers tree-shake unused icons without pulling ICON_DEFINITIONS.
function constName(slug) {
  return slug
    .split(/[^a-zA-Z0-9]+/)
    .filter(Boolean)
    .map((p) => p.toUpperCase())
    .join('_') + '_EL';
}

function serializeElements(elements) {
  return elements
    .map((el) => {
      const a = Object.entries(el.attrs)
        .map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)}`)
        .join(', ');
      return `{ tag: ${JSON.stringify(el.tag)}, attrs: { ${a} } }`;
    })
    .join(', ');
}

const namedExports = parsed.map((i) => {
  const cid = constName(i.name);
  return `const ${cid}: readonly IconElement[] = [${serializeElements(i.elements)}];\nexport const ${i.component} = (props: Omit<VersevaIconProps, 'name'>) => renderIcon(${cid}, ${i.rtlFlip}, props);`;
}).join('\n');

const iconsTsx = `/**
 * VERSEVA Bespoke Icon System React components (Dual-Plane Volumetric Optical).
 * Generated by scripts/emit-icons.mjs. Pure (zero 'use client', zero innerHTML).
 */
import * as React from 'react';
import { cx } from './cx';
import {
  ICON_CATEGORIES, ICON_DEFINITIONS, ICON_NAMES, exportIconSvg,
  type IconCategory, type IconDef, type IconElement, type IconName, type IconTag,
} from './icon-data';

export type { IconCategory, IconDef, IconElement, IconName, IconTag };
export { ICON_CATEGORIES, ICON_DEFINITIONS, ICON_NAMES, exportIconSvg };

export interface VersevaIconProps extends Omit<React.SVGProps<SVGSVGElement>, 'name'> {
  name: IconName;
  /** Icon edge size in px. Sizes <= 16 automatically suppress compact backing planes. */
  size?: number;
  /** Optional accessible title; omit for decorative aria-hidden icons. */
  title?: string;
}

function renderEl(el: IconElement, idx: number): React.ReactElement {
  const props: Record<string, string | number> = { key: idx };
  for (const [k, v] of Object.entries(el.attrs)) {
    if (k === 'class') props.className = v;
    else props[k.replace(/-([a-z])/g, (_, ch: string) => ch.toUpperCase())] = v;
  }
  return React.createElement(el.tag, props);
}

function renderIcon(
  elements: readonly IconElement[],
  rtlFlip: boolean,
  { size = 20, title, className, ...rest }: Omit<VersevaIconProps, 'name'>,
) {
  const decorative = !title && !rest['aria-label'];
  return (
    <svg
      className={cx('vsv-icon', rtlFlip && 'icon-dir', className)}
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      data-compact={size <= 16 ? 'true' : undefined}
      role={decorative ? undefined : 'img'}
      aria-hidden={decorative ? true : undefined}
      focusable="false"
      {...rest}
    >
      {title ? <title>{title}</title> : null}
      {elements.map(renderEl)}
    </svg>
  );
}

/** Pure React renderer for any of the ${parsed.length} VERSEVA bespoke icons. */
export function VersevaIcon({ name, ...rest }: VersevaIconProps) {
  const def = ICON_DEFINITIONS[name];
  return renderIcon(def.elements, def.rtlFlip, rest);
}

${namedExports}
`;
fs.writeFileSync(path.join(root, 'react/icons.tsx'), iconsTsx);

console.log(`emit-icons: wrote ${parsed.length} SVGs, manifest.json, react/icon-data.ts, react/icons.tsx`);
