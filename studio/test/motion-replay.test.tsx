// #244: Replay on the Motion curves tile worked once. Removing `.on` starts a reverse
// transition, and re-adding it two frames later restarts from nearly the end, so later
// clicks barely moved. Each Replay must put a fresh dot at the start, then run it.
import { describe, it, expect, afterEach } from 'vitest';
import { render, act, fireEvent } from '@testing-library/react';
import { MotionSection } from '../src/foundations/MotionSection';

const frames = (n = 3) => act(async () => { for (let i = 0; i < n; i++) await new Promise((r) => setTimeout(r, 40)); });
const runs = (c: HTMLElement) => Array.from(c.querySelectorAll<HTMLElement>('.fd-run'));

afterEach(() => { document.body.innerHTML = ''; });

describe('Motion curves Replay (#244)', () => {
  it('runs every curve on each click, starting from the start', async () => {
    const { container, getByRole } = render(<MotionSection />);
    expect(runs(container).length).toBe(6);
    for (let click = 1; click <= 3; click++) {
      const before = runs(container);
      fireEvent.click(getByRole('button', { name: 'Replay' }));
      const reset = runs(container);
      expect(reset.every((el) => !el.classList.contains('on')), `click ${click}: reset`).toBe(true);
      // A fresh element has no running reverse transition; the old one would resume from its end.
      expect(reset.every((el, i) => el !== before[i]), `click ${click}: fresh dots`).toBe(true);
      await frames();
      expect(runs(container).every((el) => el.classList.contains('on')), `click ${click}: runs`).toBe(true);
    }
  });

  it('a click mid-run restarts the run from the start', async () => {
    const { container, getByRole } = render(<MotionSection />);
    fireEvent.click(getByRole('button', { name: 'Replay' }));
    await frames();
    const mid = runs(container);
    fireEvent.click(getByRole('button', { name: 'Replay' }));
    const reset = runs(container);
    expect(reset.every((el) => !el.classList.contains('on'))).toBe(true);
    expect(reset.every((el, i) => el !== mid[i])).toBe(true);
    await frames();
    expect(runs(container).every((el) => el.classList.contains('on'))).toBe(true);
  });
});
