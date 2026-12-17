// The studio-wide command bar's commands (its own lazy chunk): every route, every section,
// direct CSS token search (Enter copies var(--token)), and quick Studio actions.
import type { Command } from '../../../react/command-bar';
import tokens from '../data/tokens.json';
import { applySurfacePrefs, applyTheme, getSurfacePrefs, getTheme } from '../theme';
import { ROUTES } from './routes';
import { NAV } from './nav';
import { navigate } from './router';

export type StudioCommand = Command & { path: string };

type TokenRow = { name: string; family: string; dark: string; light: string };

function announce(msg: string) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent('verseva:notice', { detail: msg }));
}

function copyCmd(text: string, label: string) {
  const done = () => announce(`Copied ${label}`);
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    void navigator.clipboard.writeText(text).then(done, () => announce('Copy failed'));
    return;
  }
  done();
}

export function studioCommands(go: (href: string) => void = navigate): StudioCommand[] {
  const label = (path: string) => ROUTES.find((r) => r.path === path)?.label ?? path;
  const out: StudioCommand[] = [];
  const seen = new Set<string>();
  for (const g of NAV) for (const i of g.items) {
    seen.add(i.path);
    out.push({ group: g.label, label: i.label, path: i.path, keywords: [label(i.path)], run: () => go(i.path) });
  }
  /* Rows the sidebar leaves out (a gallery example's code page), under their parent's group. */
  for (const r of ROUTES) {
    if (seen.has(r.path)) continue;
    const parent = r.parent ? label(r.parent) : '';
    const group = NAV.find((g) => g.items.some((i) => i.path === r.parent))?.label ?? 'Studio';
    out.push({ group, label: parent ? `${parent}: ${r.label}` : r.label, path: r.path, keywords: ['source'], run: () => go(r.path) });
  }
  for (const r of ROUTES) for (const s of r.sections) {
    const href = `${r.path}#${s.id}`;
    out.push({ group: 'Sections', label: s.label, hint: r.label, path: href, keywords: [r.label], run: () => go(href) });
    for (const child of s.children ?? []) {
      const chref = `${r.path}#${child.id}`;
      out.push({ group: 'Sections', label: child.label, hint: `${r.label} · ${s.label}`, path: chref, keywords: [r.label, s.label], run: () => go(chref) });
    }
  }
  for (const t of tokens as ReadonlyArray<TokenRow>) {
    out.push({
      group: 'Tokens',
      label: t.name,
      hint: t.dark.length <= 22 ? t.dark : 'Copy var()',
      path: `token:${t.name}`,
      keywords: [t.family, t.dark, t.light, 'token', 'var'],
      run: () => copyCmd(`var(${t.name})`, `var(${t.name})`),
    });
  }
  out.push(
    {
      group: 'Actions',
      label: 'Switch to Dark mode',
      hint: 'Theme',
      path: 'action:mode-dark',
      keywords: ['dark', 'theme', 'mode'],
      run: () => { applyTheme({ ...getTheme(), mode: 'dark' }); announce('Theme: dark'); },
    },
    {
      group: 'Actions',
      label: 'Switch to Light mode',
      hint: 'Theme',
      path: 'action:mode-light',
      keywords: ['light', 'theme', 'mode'],
      run: () => { applyTheme({ ...getTheme(), mode: 'light' }); announce('Theme: light'); },
    },
    {
      group: 'Actions',
      label: 'Toggle Compact density',
      hint: 'Surface',
      path: 'action:density',
      keywords: ['compact', 'density', 'spacing'],
      run: () => {
        const cur = getSurfacePrefs();
        const next = cur.density === 'compact' ? 'default' : 'compact';
        applySurfacePrefs({ ...cur, density: next });
        announce(`Density: ${next}`);
      },
    },
    {
      group: 'Actions',
      label: 'Toggle Reduced Transparency',
      hint: 'Material',
      path: 'action:transparency',
      keywords: ['glass', 'matte', 'transparency', 'material'],
      run: () => {
        const cur = getSurfacePrefs();
        const next = !cur.reducedTransparency;
        applySurfacePrefs({ ...cur, reducedTransparency: next });
        announce(next ? 'Material: reduced transparency' : 'Material: Spatial Glass');
      },
    },
    {
      group: 'Actions',
      label: 'Toggle Spatial Gaze',
      hint: 'Material',
      path: 'action:gaze',
      keywords: ['gaze', 'fresnel', 'glass', 'material'],
      run: () => {
        const cur = getSurfacePrefs();
        const next = !cur.gazeOff;
        applySurfacePrefs({ ...cur, gazeOff: next });
        announce(next ? 'Gaze: off' : 'Gaze: on');
      },
    },
    {
      group: 'Actions',
      label: 'Copy npm install command',
      hint: 'CLI',
      path: 'action:copy-npm',
      keywords: ['npm', 'install', 'cli', 'package'],
      run: () => copyCmd('npm i @verseva/design', 'npm i @verseva/design'),
    },
    {
      group: 'Actions',
      label: 'Copy npx verseva init',
      hint: 'CLI',
      path: 'action:copy-init',
      keywords: ['npx', 'init', 'cli', 'setup'],
      run: () => copyCmd('npx verseva init', 'npx verseva init'),
    },
  );
  return out;
}
