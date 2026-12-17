import { describe, it, expect, beforeEach } from 'vitest';
import { render, act, fireEvent } from '@testing-library/react';
import { FoundationsPage, SECTIONS } from '../src/foundations/FoundationsPage';
import { easePath } from '../src/foundations/MotionSection';
import { PAIRS } from '../../bin/contrast-pairs.mjs';
import tokens from '../src/data/tokens.json';

const size = (...families: string[]) => tokens.filter((t) => families.includes(t.family)).length;

const EXPECT: Record<string, number> = {
  color: size('canvas', 'accent'),
  status: size('status'),
  data: size('data'),
  material: size('material'),
  radius: size('radius', 'spacing', 'layout'),
  type: size('type'),
  motion: size('motion'),
};

function applyDark() {
  const root = document.documentElement;
  root.removeAttribute('style');
  for (const t of tokens) root.style.setProperty(t.name, t.dark);
}

async function flipTheme() {
  await act(async () => {
    window.dispatchEvent(new Event('vsv-theme'));
    await new Promise((r) => setTimeout(r, 60));
  });
}

describe('foundations page', () => {
  beforeEach(applyDark);

  it('renders all 4 visual section groups and every final section id with an h2', () => {
    const { container } = render(<FoundationsPage />);
    expect(SECTIONS.map((g) => g.id)).toEqual(['fd-color', 'fd-material', 'fd-scale', 'fd-contrast']);
    for (const group of SECTIONS) {
      const wrap = container.querySelector(`section#${group.id}.fd-group`);
      expect(wrap, group.id).not.toBeNull();
      expect(wrap!.querySelector(':scope > header.cwb-sec-hd > h2'), group.id).not.toBeNull();
      for (const { id } of group.children) {
        const el = wrap!.querySelector(`section#${id}.section`);
        expect(el, id).not.toBeNull();
        expect(el!.querySelector('h2'), id).not.toBeNull();
      }
    }
    const finalIds = SECTIONS.flatMap((g) => g.children.map((c) => c.id));
    expect(finalIds).toEqual(['color', 'status', 'data', 'material', 'motion', 'radius', 'type', 'contrast']);
  });

  it('renders one specimen per token of each section family', () => {
    const { container } = render(<FoundationsPage />);
    for (const [id, n] of Object.entries(EXPECT)) {
      expect(n, id).toBeGreaterThan(0);
      expect(container.querySelectorAll(`#${id} [data-token]`).length, id).toBe(n);
    }
    expect(container.querySelectorAll('[data-token]').length).toBe(tokens.length);
  });

  it('draws one curve per ease token with a replay control and parses linear() springs', () => {
    const { container, getByRole } = render(<FoundationsPage />);
    const eases = tokens.filter((t) => t.name.startsWith('--ease-'));
    expect(eases).toHaveLength(8);
    expect(container.querySelectorAll('#motion svg path[data-ease]').length).toBe(8);
    expect(getByRole('button', { name: 'Replay' })).toBeTruthy();
    expect(easePath('linear(0, 0.246 7.5%, 0.998 86%, 1)')).toBe('M0 100 L7.5 75.4 L86 0.2 L100 0');
  });

  it('updates the interactive concentric corners specimen live between floor and exact radii (VD-22)', () => {
    const { container, getByLabelText } = render(<FoundationsPage />);
    const read = () => container.querySelector('[data-concentric-inner]')!.textContent;
    expect(read()).toBe('11px');
    expect(container.querySelector('#radius .fd-conc-read .badge.neutral')!.textContent).toBe('floor');
    fireEvent.change(getByLabelText('Inner padding'), { target: { value: '4' } });
    expect(read()).toBe('17px');
    expect(container.querySelector('#radius .fd-conc-read .badge.ok')!.textContent).toBe('exact');
    fireEvent.change(getByLabelText('Outer radius'), { target: { value: '16' } });
    fireEvent.change(getByLabelText('Inner padding'), { target: { value: '12' } });
    expect(read()).toBe('8px');
    expect(container.querySelector('#radius .fd-conc-read .badge.neutral')!.textContent).toBe('floor');
  });

  it('reads token values live and re-reads on vsv-theme', async () => {
    const { container } = render(<FoundationsPage />);
    const bg = () => container.querySelector('[data-token="--bg"]')!.textContent;
    expect(bg()).toContain('#070809');
    document.documentElement.style.setProperty('--bg', 'rgb(1, 2, 3)');
    await flipTheme();
    expect(bg()).toContain('rgb(1, 2, 3)');
  });

  it('tables every contrast pair with ratio, APCA Lc pill, floor and a status badge', async () => {
    const { container } = render(<FoundationsPage />);
    const rows = container.querySelectorAll('#contrast tbody tr');
    expect(rows).toHaveLength(PAIRS.length);
    const first = rows[0].textContent!;
    expect(first).toContain('18.37');
    expect(first).toMatch(/Lc [+-]?\d+\.\d/);
    expect(first).toContain('4.5');
    expect(container.querySelectorAll('#contrast .badge.ok')).toHaveLength(PAIRS.length);
    expect(container.querySelectorAll('#contrast .badge.neutral')).toHaveLength(PAIRS.length);
    document.documentElement.style.setProperty('--text-3', 'var(--bg)');
    await flipTheme();
    expect(container.querySelectorAll('#contrast .badge.err').length).toBeGreaterThan(0);
  });

  it('renders the interactive Spatial Z-Plane Specimen with all 4 strata and live reduced-transparency + gaze toggles', () => {
    const { container } = render(<FoundationsPage />);
    const stage = container.querySelector<HTMLElement>('#material [data-zstage]')!;
    expect(stage).not.toBeNull();
    for (const s of ['z1', 'z2', 'pill', 'well']) {
      expect(stage.querySelector(`[data-stratum="${s}"]`), s).not.toBeNull();
    }
    const rtBtn = container.querySelector<HTMLButtonElement>('#material [data-zctrl="reduced-transparency"]')!;
    const gazeBtn = container.querySelector<HTMLButtonElement>('#material [data-zctrl="gaze"]')!;
    expect(stage.dataset.reducedTransparency).toBeUndefined();
    expect(stage.dataset.gaze).toBeUndefined();
    fireEvent.click(rtBtn);
    expect(stage.dataset.reducedTransparency).toBe('true');
    fireEvent.click(gazeBtn);
    expect(stage.dataset.gaze).toBe('off');
  });

  it('carries no explanatory prose and no em dash', () => {
    const { container } = render(<FoundationsPage />);
    expect(container.querySelectorAll('p')).toHaveLength(0);
    expect(container.textContent).not.toContain(String.fromCharCode(0x2014));
  });
});
