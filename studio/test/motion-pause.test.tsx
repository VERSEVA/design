// WCAG 2.2.2: the header's Pause motion control stops every auto-moving element on
// the site: CSS loops (marquee, beam, spinners, shimmer) on the page and in example
// frames, the smart stack's rotation, and the 3D stage (three.test.tsx).
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, fireEvent, act } from '@testing-library/react';
import { App } from '../src/App';
import { navigate } from '../src/shell/router';
import { setMotionPaused } from '../src/theme';
import { syncFrame } from '../src/front/frameSync';
import { DEFINITIONS } from '../src/widgets/WidgetsPage';

const html = () => document.documentElement;
const pauseSheet = (d: Document) => d.querySelector('style[data-vsv-pause]')?.textContent ?? '';

describe('Pause motion (WCAG 2.2.2)', () => {
  beforeEach(() => { window.history.replaceState(null, '', '/'); localStorage.clear(); });
  afterEach(() => { act(() => setMotionPaused(false)); vi.useRealTimers(); });

  it('the header control marks the page paused and stops every CSS animation, then resumes', () => {
    const { getByRole } = render(<App />);
    const btn = getByRole('button', { name: 'Pause motion' });
    expect(html().dataset.motion).toBeUndefined();
    fireEvent.click(btn);
    expect(btn.getAttribute('aria-pressed')).toBe('true');
    expect(html().dataset.motion).toBe('paused');
    /* Paused = every animation runs to its end state at once. animation:none would restart
       one-shot entrances on resume; play-state:paused would hold a route mounted while
       paused at its first frame (rise at opacity 0). */
    const sheet = pauseSheet(document);
    expect(sheet).toMatch(/\[data-motion="paused"\][^{]*\*[^{]*::before[^{]*::after[^{]*\{/);
    expect(sheet).toMatch(/animation-duration:\s*0\.01ms\s*!important/);
    expect(sheet).toMatch(/animation-iteration-count:\s*1\s*!important/);
    expect(sheet).toMatch(/animation-delay:\s*0s\s*!important/);
    expect(sheet).toMatch(/transition-duration:\s*0\.01ms\s*!important/);
    expect(sheet).toMatch(/transition-delay:\s*0s\s*!important/);
    expect(sheet).not.toMatch(/animation:\s*none|animation-play-state/);
    fireEvent.click(btn);
    expect(html().dataset.motion).toBeUndefined();
  });

  it('example frames pause with the page, on load and on every toggle', () => {
    const f = document.createElement('iframe');
    document.body.appendChild(f);
    syncFrame(f);
    const d = f.contentDocument!;
    expect(d.documentElement.dataset.motion).toBeUndefined();
    act(() => setMotionPaused(true));
    syncFrame(f);
    expect(d.documentElement.dataset.motion).toBe('paused');
    expect(pauseSheet(d)).toMatch(/animation-duration:\s*0\.01ms\s*!important/);
    act(() => setMotionPaused(false));
    syncFrame(f);
    expect(d.documentElement.dataset.motion).toBeUndefined();
    f.remove();
  });

  it('a toggle reaches frames already on the page (the vsv-motion event)', () => {
    const seen: string[] = [];
    const on = () => seen.push(html().dataset.motion ?? 'running');
    window.addEventListener('vsv-motion', on);
    act(() => setMotionPaused(true));
    act(() => setMotionPaused(false));
    window.removeEventListener('vsv-motion', on);
    expect(seen).toEqual(['paused', 'running']);
  });

  it('the Live now smart stack stops rotating while motion is paused', () => {
    vi.useFakeTimers();
    const live = DEFINITIONS.find((d) => d.kind === 'live')!;
    const cur = (c: HTMLElement) => c.querySelector('.wstack-page[data-pos="cur"]')?.textContent;
    const { container } = render(<>{live.render('m', { editing: false } as never)}</>);
    const first = cur(container);
    act(() => setMotionPaused(true));
    act(() => { vi.advanceTimersByTime(7_000); });
    expect(cur(container)).toBe(first);
    act(() => setMotionPaused(false));
    act(() => { vi.advanceTimersByTime(6_000); });
    expect(cur(container)).not.toBe(first);
  });

  it('reduced motion keeps its behaviour: the control reads pressed, reacts live to media changes, and writes no page attribute', async () => {
    const mm = window.matchMedia;
    let reduced = true;
    const listeners = new Set<() => void>();
    window.matchMedia = ((q: string) => ({
      ...mm(q),
      matches: q.includes('reduce') ? reduced : false,
      addEventListener: (_: string, fn: () => void) => { if (q.includes('reduce')) listeners.add(fn); },
      removeEventListener: (_: string, fn: () => void) => { listeners.delete(fn); },
    })) as unknown as typeof window.matchMedia;
    try {
      const { getByRole } = render(<App />);
      await act(async () => { navigate('/foundations'); });
      const btn = getByRole('button', { name: 'Pause motion' });
      expect(btn.getAttribute('aria-pressed')).toBe('true');
      expect(html().dataset.motion).toBeUndefined();
      reduced = false;
      await act(async () => { listeners.forEach((fn) => fn()); });
      expect(btn.getAttribute('aria-pressed')).toBe('false');
    } finally {
      window.matchMedia = mm;
    }
  });
});
