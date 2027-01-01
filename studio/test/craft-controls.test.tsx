import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, fireEvent, screen, act, cleanup } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import * as React from 'react';
import axe from 'axe-core';
import {
  OtpInput,
  PasswordStrengthField,
  TextMorph,
  IconSwap,
  SearchMorph,
  MagneticSlider,
  OptimisticLike,
  TravelingTooltipGroup,
  TravelingTooltipItem,
  MiddleTruncate,
} from '../../react/craft-controls';

async function expectNoA11yViolations(node: Element) {
  const res = await axe.run(node, {
    runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
    rules: { 'color-contrast': { enabled: false } },
  });
  expect(res.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html).join(' | ')}`)).toEqual([]);
}

const origMatchMedia = window.matchMedia;

beforeEach(() => {
  document.documentElement.removeAttribute('data-reduced-motion');
  window.matchMedia = vi.fn((q: string) => ({
    matches: false,
    media: q,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  window.matchMedia = origMatchMedia;
});

describe('craft-controls SSR safety', () => {
  it('renders all 9 craft control exports cleanly via renderToStaticMarkup', () => {
    const html = renderToStaticMarkup(
      <div>
        <OtpInput length={6} />
        <PasswordStrengthField id="pw-ssr" label="Password" />
        <TextMorph text="Saving" />
        <IconSwap swapped={false} activeIcon={<span>X</span>} inactiveIcon={<span>M</span>} />
        <SearchMorph />
        <MagneticSlider label="Duration" min={0} max={100} defaultValue={50} stops={[0, 25, 50, 75, 100]} />
        <OptimisticLike count={12} />
        <TravelingTooltipGroup>
          <TravelingTooltipItem label="Bold">B</TravelingTooltipItem>
          <TravelingTooltipItem label="Italic">I</TravelingTooltipItem>
        </TravelingTooltipGroup>
        <MiddleTruncate value="release-metrics-report-2027.pdf" tailChars={10} />
      </div>,
    );
    expect(html).toContain('cc-otp');
    expect(html).toContain('cc-pw');
    expect(html).toContain('cc-tmorph');
    expect(html).toContain('cc-iswap');
    expect(html).toContain('cc-smorph');
    expect(html).toContain('cc-mslider');
    expect(html).toContain('cc-like');
    expect(html).toContain('cc-ttip');
    expect(html).toContain('trunc-mid');
  });
});

describe('OtpInput', () => {
  it('supports numeric one-time-code autocomplete, paste distribution, and auto-submit', async () => {
    const onComplete = vi.fn();
    const { container } = render(<OtpInput length={6} onComplete={onComplete} />);
    const slots = screen.getAllByRole('textbox') as HTMLInputElement[];
    expect(slots).toHaveLength(6);
    expect(container.querySelectorAll('.cc-otp-sep')).toHaveLength(1);
    expect(slots[0].autocomplete).toBe('one-time-code');
    expect(slots[0].inputMode).toBe('numeric');

    fireEvent.paste(slots[0], { clipboardData: { getData: () => '48-15 16' } });
    expect(slots.map((s) => s.value).join('')).toBe('481516');
    expect(onComplete).toHaveBeenCalledWith('481516');

    fireEvent.change(slots[1], { target: { value: '89', selectionStart: 2 } });
    expect(slots.map((s) => s.value).join('')).toBe('491516');
    await expectNoA11yViolations(container);
  });
});

describe('PasswordStrengthField (reward early, punish late)', () => {
  it('fills strength meter immediately on typing but hides validation errors until blur', async () => {
    const { container } = render(<PasswordStrengthField id="pw-test" label="New password" />);
    const input = screen.getByLabelText('New password') as HTMLInputElement;
    fireEvent.change(input, { target: { value: 'abc' } });
    expect(container.querySelector('.cc-pw')?.getAttribute('data-score')).toBe('0');
    expect(container.querySelector('[role="alert"]')).toBeNull();

    fireEvent.blur(input);
    expect(container.querySelector('[role="alert"]')).not.toBeNull();

    fireEvent.change(input, { target: { value: 'Strong-Pass-99!' } });
    expect(container.querySelector('.cc-pw')?.getAttribute('data-score')).toBe('4');
    expect(container.querySelector('[role="alert"]')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Show password' }));
    expect(input.type).toBe('text');
    await expectNoA11yViolations(container);
  });
});

describe('TextMorph & IconSwap', () => {
  it('morphs characters cleanly and toggles IconSwap state', () => {
    const { container, rerender } = render(<TextMorph text="Saving" />);
    expect(container.querySelector('.sr-only')?.textContent).toBe('Saving');
    rerender(<TextMorph text="Saved" />);
    expect(container.querySelector('.sr-only')?.textContent).toBe('Saved');

    const swap = render(<IconSwap swapped={false} activeIcon={<span>Check</span>} inactiveIcon={<span>Copy</span>} />);
    expect(swap.container.querySelector('.cc-iswap')?.getAttribute('data-swapped')).toBe('false');
    swap.rerender(<IconSwap swapped activeIcon={<span>Check</span>} inactiveIcon={<span>Copy</span>} />);
    expect(swap.container.querySelector('.cc-iswap')?.getAttribute('data-swapped')).toBe('true');
  });
});

describe('SearchMorph', () => {
  it('expands into search input on click, focuses it, and collapses on Escape restoring trigger focus', async () => {
    const onValueChange = vi.fn();
    const { container } = render(<SearchMorph onValueChange={onValueChange} />);
    const openBtn = screen.getByRole('button', { name: 'Search' });
    fireEvent.click(openBtn);
    const input = screen.getByRole('searchbox') as HTMLInputElement;
    expect(input.getAttribute('enterkeyhint')).toBe('search');
    expect(document.activeElement).toBe(input);
    await expectNoA11yViolations(container);

    fireEvent.change(input, { target: { value: 'glass' } });
    expect(onValueChange).toHaveBeenCalledWith('glass');
    fireEvent.keyDown(input, { key: 'Escape' });
    expect(screen.queryByRole('searchbox')).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Search' }));
  });
});

describe('MagneticSlider', () => {
  it('supports keyboard stepping, stop snapping, and double-click inline exact edit', async () => {
    const onValueChange = vi.fn();
    const { container } = render(
      <MagneticSlider label="Intensity" min={0} max={100} defaultValue={50} stops={[0, 25, 50, 75, 100]} onValueChange={onValueChange} />,
    );
    const slider = screen.getByRole('slider', { name: 'Intensity' });
    fireEvent.keyDown(slider, { key: 'ArrowRight' });
    expect(Number(slider.getAttribute('aria-valuenow'))).toBeGreaterThan(50);

    fireEvent.doubleClick(slider);
    const edit = screen.getByRole('textbox', { name: /Intensity/i }) as HTMLInputElement;
    fireEvent.change(edit, { target: { value: '75' } });
    fireEvent.keyDown(edit, { key: 'Enter' });
    expect(screen.getByRole('slider', { name: 'Intensity' }).getAttribute('aria-valuenow')).toBe('75');
    await expectNoA11yViolations(container);
  });
});

describe('OptimisticLike', () => {
  it('updates count immediately and rolls back with alert on async rejection', async () => {
    let rejectToggle!: (err: Error) => void;
    const onToggle = vi.fn(() => new Promise<void>((_, rej) => { rejectToggle = rej; }));
    const { container } = render(<OptimisticLike count={42} defaultLiked={false} onToggle={onToggle} />);
    const btn = screen.getByRole('button');
    expect(btn.getAttribute('aria-pressed')).toBe('false');
    expect(container.textContent).toContain('42');

    fireEvent.click(btn);
    expect(btn.getAttribute('aria-pressed')).toBe('true');
    expect(container.textContent).toContain('43');

    await act(async () => {
      rejectToggle(new Error('failed'));
      await Promise.resolve();
    });
    expect(btn.getAttribute('aria-pressed')).toBe('false');
    expect(container.textContent).toContain('42');
    expect(container.querySelector('[role="alert"]')).not.toBeNull();
    await expectNoA11yViolations(container);
  });

  it('resets delta when controlled count updates and ignores stale rejections', async () => {
    let rejectFirst!: (err: Error) => void;
    let resolveSecond!: () => void;
    const onToggle = vi.fn()
      .mockImplementationOnce(() => new Promise<void>((_, rej) => { rejectFirst = rej; }))
      .mockImplementationOnce(() => new Promise<void>((res) => { resolveSecond = res; }));
    const { container, rerender } = render(<OptimisticLike count={10} defaultLiked={false} onToggle={onToggle} />);
    const btn = screen.getByRole('button');
    fireEvent.click(btn);
    expect(container.textContent).toContain('11');
    fireEvent.click(btn);
    expect(container.textContent).toContain('10');

    await act(async () => {
      rejectFirst(new Error('stale'));
      resolveSecond();
      await Promise.resolve();
    });
    expect(container.querySelector('[role="alert"]')).toBeNull();

    rerender(<OptimisticLike count={12} liked onToggle={onToggle} />);
    expect(container.textContent).toContain('12');
  });
});

describe('TravelingTooltipGroup', () => {
  it('shows a single shared tooltip moving between triggers and dismisses on Escape', async () => {
    vi.useFakeTimers();
    const { container } = render(
      <TravelingTooltipGroup>
        <TravelingTooltipItem label="Align start">A</TravelingTooltipItem>
        <TravelingTooltipItem label="Align end">B</TravelingTooltipItem>
      </TravelingTooltipGroup>,
    );
    const btns = screen.getAllByRole('button');
    fireEvent.focus(btns[0]);
    act(() => { vi.advanceTimersByTime(260); });
    const tip = screen.getByRole('tooltip');
    expect(tip.textContent).toBe('Align start');

    fireEvent.focus(btns[1]);
    expect(screen.getAllByRole('tooltip')).toHaveLength(1);
    expect(screen.getByRole('tooltip').textContent).toBe('Align end');

    fireEvent.keyDown(btns[1], { key: 'Escape' });
    expect(screen.queryByRole('tooltip')).toBeNull();
    vi.useRealTimers();
    await expectNoA11yViolations(container);
  });
});

describe('MiddleTruncate', () => {
  it('preserves trailing characters and exposes full string via title', () => {
    const { container } = render(<MiddleTruncate value="design-system-audit-notes-2027.pdf" tailChars={9} />);
    const root = container.querySelector('.trunc-mid')!;
    expect(root.getAttribute('title')).toBe('design-system-audit-notes-2027.pdf');
    expect(container.querySelector('.trunc-mid-tail')?.textContent).toBe('s-2027.pdf'.slice(-9));
  });
});
