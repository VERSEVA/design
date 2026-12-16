// Parity contract for studio/src/chapters/pages/components.inspect.ts and the standing-rule
// Do / Don't showcase in components.tsx: every documented React import, prop, CSS class, token,
// and CLI slug must match the real react/*.tsx, components.css, tokens.css, and registry.json.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { COMPONENT_INSPECT } from '../src/chapters/pages/components.inspect';
import { MOTION_INSPECT } from '../src/chapters/pages/motion.inspect';
import { DATA_VIZ_INSPECT } from '../src/chapters/pages/data-viz.inspect';
import { SAMPLED } from '../src/chapters/pages/components';
import { SAMPLED as MOTION_SAMPLED } from '../src/chapters/pages/motion';
import { SAMPLED as VIZ_SAMPLED } from '../src/chapters/pages/data-viz';
import type { SpecimenInspect } from '../src/tiles/SpecimenTile';

const repo = path.resolve(__dirname, '../..');
const COMPONENTS_CSS = fs.readFileSync(path.join(repo, 'components.css'), 'utf8');
const TOKENS_CSS = fs.readFileSync(path.join(repo, 'tokens.css'), 'utf8');
const REGISTRY = JSON.parse(fs.readFileSync(path.join(repo, 'registry.json'), 'utf8')) as {
  components: ReadonlyArray<{ name: string }>;
};
const COMPONENTS_TSX = fs.readFileSync(path.join(repo, 'studio/src/chapters/pages/components.tsx'), 'utf8');
const INSPECT_SRC = fs.readFileSync(path.join(repo, 'studio/src/chapters/pages/components.inspect.ts'), 'utf8');

const REGISTRY_SLUGS = new Set(REGISTRY.components.map((item) => item.name));
const DEFINED_TOKENS = new Set([...TOKENS_CSS.matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1]));
const hasCssClass = (cls: string) => new RegExp(`\\.${cls.replace(/-/g, '\\-')}(?![\\w-])`).test(COMPONENTS_CSS);

describe('components.inspect.ts parity with package sources', () => {
  it('lists only CSS classes that actually exist in components.css', () => {
    const missing: string[] = [];
    for (const [id, spec] of Object.entries(COMPONENT_INSPECT)) {
      const line = spec.aiSpec?.split('\n').find((l) => l.startsWith('classes:'));
      if (!line) continue;
      for (const m of line.matchAll(/\.([a-z][\w-]*)/g)) {
        if (!hasCssClass(m[1])) missing.push(`${id}: .${m[1]}`);
      }
    }
    expect(missing).toEqual([]);
  });

  it('lists only CSS custom properties that actually exist in tokens.css', () => {
    const missing: string[] = [];
    for (const [id, spec] of Object.entries(COMPONENT_INSPECT)) {
      const line = spec.aiSpec?.split('\n').find((l) => l.startsWith('tokens:'));
      if (!line) continue;
      for (const m of line.matchAll(/(--[a-z][\w-]*)/g)) {
        if (!DEFINED_TOKENS.has(m[1])) missing.push(`${id}: ${m[1]}`);
      }
    }
    expect(missing).toEqual([]);
  });

  it('lists only CLI slugs registered in registry.json', () => {
    const missing: string[] = [];
    for (const [id, spec] of Object.entries(COMPONENT_INSPECT)) {
      const line = spec.aiSpec?.split('\n').find((l) => l.startsWith('install:'));
      if (!line) continue;
      const slugs = line.replace(/^install:\s*npx verseva add\s+/, '').trim().split(/\s+/).filter(Boolean);
      for (const slug of slugs) {
        if (!REGISTRY_SLUGS.has(slug)) missing.push(`${id}: ${slug}`);
      }
    }
    expect(missing).toEqual([]);
  });

  it('imports only real React modules and exported symbols from react/*.tsx', () => {
    const missing: string[] = [];
    for (const [id, spec] of Object.entries(COMPONENT_INSPECT)) {
      if (!spec.react) continue;
      for (const m of spec.react.matchAll(/import\s+\{([^}]+)\}\s+from\s+'@verseva\/design\/react\/([\w-]+)'/g)) {
        const modFile = path.join(repo, 'react', `${m[2]}.tsx`);
        if (!fs.existsSync(modFile)) {
          missing.push(`${id}: missing react/${m[2]}.tsx`);
          continue;
        }
        const modSrc = fs.readFileSync(modFile, 'utf8');
        const symbols = m[1].split(',').map((s) => s.trim()).filter(Boolean);
        for (const sym of symbols) {
          const exported = new RegExp(`export\\s+(?:function|const|class)\\s+${sym}\\b`).test(modSrc);
          if (!exported) missing.push(`${id}: ${sym} not exported from react/${m[2]}.tsx`);
        }
      }
    }
    expect(missing).toEqual([]);
  });

  it('contains zero nonexistent CSS classes or stale React prop APIs in inspect specs and Do/Don\'t showcase', () => {
    for (const bad of ['.btn-danger', '.tscroll', '.drange', '.tdock', '.checkrow', '.toast-stack', '.tbar-start', '.wn-item']) {
      expect(INSPECT_SRC, `inspect ${bad}`).not.toContain(bad);
      expect(COMPONENTS_TSX, `components.tsx ${bad}`).not.toContain(bad);
    }
    expect(COMPONENTS_TSX).toContain('className="btn btn-destructive sm">Delete project<');
    expect(COMPONENT_INSPECT.button.react).toContain('variant="destructive"');
    expect(COMPONENT_INSPECT.field.react).toContain('help=');
    expect(COMPONENT_INSPECT.badge.react).not.toContain('tone="info"');
    expect(COMPONENT_INSPECT.toast.react).toContain("text: 'Saved'");
    expect(COMPONENT_INSPECT.modal.react).toContain('body=');
    expect(COMPONENT_INSPECT.modal.react).toContain('destructive');
    expect(COMPONENT_INSPECT.modal.react).toContain('onClose=');
    expect(COMPONENT_INSPECT.erase.react).toContain('confirmPhrase=');
    expect(COMPONENT_INSPECT.erase.react).toContain('onClose=');
    expect(COMPONENT_INSPECT.table.react).toContain('getRowId=');
    expect(COMPONENT_INSPECT['table-pin'].react).toContain('pin="box"');
    expect(COMPONENT_INSPECT.bulk.react).toContain('selectedIds=');
    expect(COMPONENT_INSPECT.bulk.react).toContain('onSelectionChange=');
    expect(COMPONENT_INSPECT.bounded.react).toContain('name=');
    expect(COMPONENT_INSPECT.seg.react).toContain("options={['7d', '30d', '90d']}");
    expect(COMPONENT_INSPECT.pagerdoc.react).toContain('onPageChange=');
    expect(COMPONENT_INSPECT.emptydoc.react).toContain('primaryAction=');
    expect(COMPONENT_INSPECT.shell.react).toContain('nav={nav}');
    expect(COMPONENT_INSPECT.range.react).toContain('presets={presets}');
    expect(COMPONENT_INSPECT.menu.react).toContain('danger: true');
    for (const stale of ['variant="danger"', 'hint=', 'tone="info"', 'message:', 'onCancel=', 'expected=', 'rowKey=', 'pinFirst', 'onSelectChange=', 'sidebar=', "tone: 'danger'"]) {
      expect(INSPECT_SRC, `stale API ${stale}`).not.toContain(stale);
    }
    for (const id of Object.keys(COMPONENT_INSPECT)) {
      expect(SAMPLED, `unknown tile id ${id}`).toContain(id);
    }
    expect(INSPECT_SRC).not.toContain(String.fromCharCode(0x2014));
  });
});

describe.each<[string, Record<string, SpecimenInspect>, readonly string[]]>([
  ['motion.inspect.ts', MOTION_INSPECT, MOTION_SAMPLED],
  ['data-viz.inspect.ts', DATA_VIZ_INSPECT, VIZ_SAMPLED],
])('%s parity with package sources', (_label, map, sampled) => {
  it('covers every sampled tile with verified classes, tokens, CLI slugs, React exports, and zero em dashes', () => {
    expect(Object.keys(map).sort()).toEqual([...sampled].sort());
    const missing: string[] = [];
    for (const [id, spec] of Object.entries(map)) {
      const clsLine = spec.aiSpec?.split('\n').find((l) => l.startsWith('classes:'));
      if (clsLine) {
        for (const m of clsLine.matchAll(/\.([a-z][\w-]*)/g)) {
          if (!hasCssClass(m[1])) missing.push(`${id}: .${m[1]}`);
        }
      }
      const tokLine = spec.aiSpec?.split('\n').find((l) => l.startsWith('tokens:'));
      if (tokLine) {
        for (const m of tokLine.matchAll(/(--[a-z][\w-]*)/g)) {
          if (!DEFINED_TOKENS.has(m[1])) missing.push(`${id}: ${m[1]}`);
        }
      }
      const instLine = spec.aiSpec?.split('\n').find((l) => l.startsWith('install:'));
      if (instLine) {
        const slugs = instLine.replace(/^install:\s*npx verseva add\s+/, '').trim().split(/\s+/).filter(Boolean);
        for (const slug of slugs) {
          if (!REGISTRY_SLUGS.has(slug)) missing.push(`${id}: slug ${slug}`);
        }
      }
      if (spec.react) {
        for (const m of spec.react.matchAll(/import\s+\{([^}]+)\}\s+from\s+'@verseva\/design\/react\/([\w-]+)'/g)) {
          const modFile = path.join(repo, 'react', `${m[2]}.tsx`);
          if (!fs.existsSync(modFile)) { missing.push(`${id}: missing react/${m[2]}.tsx`); continue; }
          const modSrc = fs.readFileSync(modFile, 'utf8');
          for (const sym of m[1].split(',').map((s) => s.trim()).filter(Boolean)) {
            if (!new RegExp(`export\\s+(?:function|const|class)\\s+${sym}\\b`).test(modSrc)) missing.push(`${id}: ${sym} not in react/${m[2]}.tsx`);
          }
        }
      }
      expect(JSON.stringify(spec), id).not.toContain(String.fromCharCode(0x2014));
    }
    expect(missing).toEqual([]);
  });
});
