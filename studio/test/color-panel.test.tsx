// ColorPanel layout, section ordering, Spatial Glass segmented pill sizing, and surface toggles.
import { describe, it, expect, beforeEach } from 'vitest';
import { render, fireEvent, act } from '@testing-library/react';
import fs from 'node:fs';
import path from 'node:path';
import ColorPanel from '../src/shell/ColorPanel';
import { applySurfacePrefs, applyTheme } from '../src/theme';

const root = document.documentElement;
const studioCss = fs.readFileSync(path.resolve(__dirname, '../src/studio.css'), 'utf8');

beforeEach(() => {
  localStorage.clear();
  applyTheme({ brand: '', mode: 'dark' });
  applySurfacePrefs({ density: 'default', reducedTransparency: false, highContrast: false, gazeOff: false });
  document.getElementById('vsv-custom')?.remove();
});

describe('ColorPanel layout and section order', () => {
  it('renders sections in Accent -> Mode -> Material -> Density -> Gaze optics -> Export tokens order', () => {
    const { container } = render(<ColorPanel id="cpop-test" onClose={() => {}} />);
    const labels = [...container.querySelectorAll('.cpop-group > .grouplabel')].map((el) => el.textContent?.trim());
    expect(labels).toEqual(['Accent', 'Mode', 'Material', 'Density', 'Gaze optics', 'Export tokens']);

    const coreOrder = labels.filter((l) => ['Mode', 'Material', 'Density', 'Gaze optics'].includes(l ?? ''));
    expect(coreOrder).toEqual(['Mode', 'Material', 'Density', 'Gaze optics']);
  });

  it('places Material on its own full-width row and pairs Density with Gaze optics in .cpop-prefs', () => {
    const { container } = render(<ColorPanel id="cpop-test" onClose={() => {}} />);
    const material = container.querySelector('.cpop-group.cpop-material')!;
    expect(material).not.toBeNull();
    expect(material.closest('.cpop-prefs')).toBeNull();
    expect([...material.querySelectorAll('.cpop-seg button')].map((b) => b.textContent?.trim())).toEqual(['Spatial Glass', 'Reduced']);

    const prefs = container.querySelector('.cpop-prefs')!;
    expect(prefs).not.toBeNull();
    const prefGroups = [...prefs.querySelectorAll(':scope > .cpop-group')];
    expect(prefGroups.map((g) => g.querySelector('.grouplabel')?.textContent?.trim())).toEqual(['Density', 'Gaze optics']);
    expect([...prefGroups[0].querySelectorAll('.cpop-seg button')].map((b) => b.textContent?.trim())).toEqual(['Default', 'Compact']);
    expect([...prefGroups[1].querySelectorAll('.cpop-seg button')].map((b) => b.textContent?.trim())).toEqual(['On', 'Off']);
  });

  it('sizes .cpop-seg with minmax(max-content, 1fr) and generous spacing so no pill button clips horizontally', () => {
    expect(studioCss).toMatch(/\.colorwrap \.colorpop \{[^}]*width:\s*min\([^;]*var\(--s-5\)\)\);[^}]*gap:\s*var\(--s-4\);/);
    expect(studioCss).toMatch(/\.cpop-material \{[^}]*padding-block-start:\s*var\(--s-3\);[^}]*border-block-start:\s*1px solid var\(--hairline\);/);
    expect(studioCss).toMatch(/\.cpop-seg \{[^}]*grid-auto-columns:\s*minmax\(max-content,\s*1fr\);[^}]*gap:\s*var\(--s-1\);/);
    expect(studioCss).toMatch(/\.cpop-seg button \{[^}]*padding-inline:\s*var\(--s-3\);[^}]*white-space:\s*nowrap;/);
    expect(studioCss).toMatch(/\.cpop-prefs \{[^}]*grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\);[^}]*gap:\s*var\(--s-3\);/);

    const { container } = render(<ColorPanel id="cpop-test" onClose={() => {}} />);
    const buttons = [...container.querySelectorAll<HTMLButtonElement>('.cpop-seg button')];
    expect(buttons.length).toBeGreaterThanOrEqual(12);
    for (const btn of buttons) {
      expect(btn.textContent?.trim().length).toBeGreaterThan(0);
      expect(btn.scrollWidth).toBeLessThanOrEqual(btn.clientWidth);
    }
  });

  it('wires Mode, Material, Density, Gaze optics, and Reset to <html> dataset attributes', async () => {
    const { container } = render(<ColorPanel id="cpop-test" onClose={() => {}} />);
    const btn = (groupLabel: string, label: string) =>
      [...container.querySelectorAll<HTMLButtonElement>(`[role="group"][aria-label="${groupLabel}"] button`)].find(
        (b) => b.textContent?.trim() === label,
      )!;

    await act(async () => { fireEvent.click(btn('Color mode', 'Light')); });
    expect(root.dataset.theme).toBe('light');

    await act(async () => { fireEvent.click(btn('Material', 'Reduced')); });
    expect(root.dataset.simTransparency).toBe('reduce');
    expect(root.dataset.reducedTransparency).toBe('true');

    await act(async () => { fireEvent.click(btn('Density', 'Compact')); });
    expect(root.dataset.density).toBe('compact');

    await act(async () => { fireEvent.click(btn('Gaze optics', 'Off')); });
    expect(root.dataset.gaze).toBe('off');

    const reset = [...container.querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent === 'Reset')!;
    await act(async () => { fireEvent.click(reset); });
    expect(root.dataset.theme).toBeUndefined();
    expect(root.dataset.simTransparency).toBeUndefined();
    expect(root.dataset.reducedTransparency).toBeUndefined();
    expect(root.dataset.density).toBeUndefined();
    expect(root.dataset.gaze).toBeUndefined();
  });
});
