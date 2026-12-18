import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, fireEvent, screen, act, cleanup } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import * as React from 'react';
import axe from 'axe-core';
import {
  HAPTIC_PATTERNS,
  isReducedMotion,
  triggerHaptic,
  stampOpticalContact,
  type HapticPattern,
} from '../../react/haptics';
import { ActionButton, type ActionState } from '../../react/action-button';
import { HoldButton } from '../../react/hold-button';
import { FeedbackPill, useFeedbackPill } from '../../react/feedback-pill';
import { ToastProvider, useToast } from '../../react/toast';
import { TenantDock, type Tenant } from '../../react/tenant-dock';
import { ConsoleShell } from '../../react/console-shell';
import { ConsoleNav, type NavGroup } from '../../react/console-nav';
import { OrgSwitcher } from '../../react/org-switcher';

async function expectNoA11yViolations(node: Element) {
  const res = await axe.run(node, {
    runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
    rules: { 'color-contrast': { enabled: false } },
  });
  expect(res.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html).join(' | ')}`)).toEqual([]);
}

function setMatchMediaReduced(reduced: boolean) {
  window.matchMedia = vi.fn((q: string) => ({
    matches: reduced && q.includes('prefers-reduced-motion: reduce'),
    media: q,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;
}

function createAudioMock() {
  const oscStarts = vi.fn();
  const oscStops = vi.fn();
  const noiseStarts = vi.fn();
  const gainLinear = vi.fn();

  class MockAudioContext {
    state = 'running';
    currentTime = 1;
    sampleRate = 48000;
    destination = {};
    resume = vi.fn().mockResolvedValue(undefined);
    createOscillator = vi.fn(() => ({
      type: 'sine',
      frequency: {
        setValueAtTime: vi.fn(),
        exponentialRampToValueAtTime: vi.fn(),
      },
      connect: vi.fn(),
      start: oscStarts,
      stop: oscStops,
    }));
    createGain = vi.fn(() => ({
      gain: {
        setValueAtTime: vi.fn(),
        linearRampToValueAtTime: gainLinear,
        exponentialRampToValueAtTime: vi.fn(),
      },
      connect: vi.fn(),
    }));
    createBuffer = vi.fn((_channels: number, length: number) => ({
      getChannelData: () => new Float32Array(length),
    }));
    createBufferSource = vi.fn(() => ({
      buffer: null,
      connect: vi.fn(),
      start: noiseStarts,
    }));
    createBiquadFilter = vi.fn(() => ({
      type: 'bandpass',
      frequency: { value: 0 },
      Q: { value: 1 },
      connect: vi.fn(),
    }));
  }

  return { MockAudioContext, oscStarts, oscStops, noiseStarts, gainLinear };
}

const origAudioContext = (globalThis as Record<string, unknown>).AudioContext;
const origVibrate = navigator.vibrate;
const origMatchMedia = window.matchMedia;

beforeEach(() => {
  document.documentElement.removeAttribute('data-reduced-motion');
  document.documentElement.removeAttribute('data-motion');
  document.documentElement.removeAttribute('data-tactile');
  document.body.removeAttribute('data-reduced-motion');
  setMatchMediaReduced(false);
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  document.documentElement.removeAttribute('data-reduced-motion');
  document.documentElement.removeAttribute('data-motion');
  document.documentElement.removeAttribute('data-tactile');
  document.body.removeAttribute('data-reduced-motion');
  window.matchMedia = origMatchMedia;
  if (origAudioContext === undefined) {
    delete (globalThis as Record<string, unknown>).AudioContext;
  } else {
    (globalThis as Record<string, unknown>).AudioContext = origAudioContext;
  }
  Object.defineProperty(navigator, 'vibrate', {
    value: origVibrate,
    configurable: true,
    writable: true,
  });
});

/* =========================================================================
   1. react/haptics.ts
   ========================================================================= */
describe('haptics.ts', () => {
  it('defines exact HAPTIC_PATTERNS sequences', () => {
    expect(HAPTIC_PATTERNS).toEqual({
      tap: [8],
      detent: [5],
      tick: [4],
      success: [10, 40, 14],
      error: [18, 30, 18, 30, 24],
      warning: [12, 35, 12],
    });
  });

  it('detects reduced motion via prefers-reduced-motion media query and [data-reduced-motion="true"]', () => {
    expect(isReducedMotion()).toBe(false);

    setMatchMediaReduced(true);
    expect(isReducedMotion()).toBe(true);

    setMatchMediaReduced(false);
    expect(isReducedMotion()).toBe(false);

    document.documentElement.setAttribute('data-reduced-motion', 'true');
    expect(isReducedMotion()).toBe(true);
    document.documentElement.removeAttribute('data-reduced-motion');
    expect(isReducedMotion()).toBe(false);

    const host = document.createElement('div');
    host.setAttribute('data-reduced-motion', 'true');
    const child = document.createElement('button');
    host.appendChild(child);
    document.body.appendChild(host);
    try {
      expect(isReducedMotion(child)).toBe(true);
      expect(isReducedMotion()).toBe(true);
    } finally {
      host.remove();
    }
  });

  it('calls navigator.vibrate safely for every pattern and skips under reduced motion', () => {
    const vibrate = vi.fn(() => true);
    Object.defineProperty(navigator, 'vibrate', { value: vibrate, configurable: true, writable: true });

    const patterns: HapticPattern[] = ['tap', 'detent', 'tick', 'success', 'error', 'warning'];
    for (const p of patterns) {
      triggerHaptic(p);
    }
    expect(vibrate.mock.calls).toEqual(patterns.map((p) => [[...HAPTIC_PATTERNS[p]]]));

    vibrate.mockClear();
    document.documentElement.setAttribute('data-reduced-motion', 'true');
    triggerHaptic('success', { sound: true });
    expect(vibrate).not.toHaveBeenCalled();

    document.documentElement.removeAttribute('data-reduced-motion');
    vibrate.mockImplementation(() => {
      throw new Error('blocked');
    });
    expect(() => triggerHaptic('tap')).not.toThrow();
  });

  it('synthesizes opt-in Web Audio ticks only when sound: true and not reduced motion', () => {
    const mock = createAudioMock();
    (globalThis as Record<string, unknown>).AudioContext = mock.MockAudioContext;

    triggerHaptic('tap');
    expect(mock.oscStarts).not.toHaveBeenCalled();

    triggerHaptic('tap', { sound: true, weight: 'crisp' });
    expect(mock.oscStarts).toHaveBeenCalledTimes(1);
    expect(mock.noiseStarts).toHaveBeenCalledTimes(1);

    triggerHaptic('success', { sound: true, weight: 'subtle' });
    expect(mock.oscStarts).toHaveBeenCalledTimes(3); // +2 dual harmonic chime

    triggerHaptic('error', { sound: true, weight: 'expressive' });
    expect(mock.oscStarts).toHaveBeenCalledTimes(5); // +2 low double thump

    triggerHaptic('warning', { sound: true });
    expect(mock.oscStarts).toHaveBeenCalledTimes(7); // +2 muted warning thump

    mock.oscStarts.mockClear();
    setMatchMediaReduced(true);
    triggerHaptic('detent', { sound: true });
    expect(mock.oscStarts).not.toHaveBeenCalled();
  });

  it('stamps pointer-origin --px/--py and toggles data-caustic="on" for 260ms, no-op under reduced motion', () => {
    vi.useFakeTimers();
    const el = document.createElement('button');
    vi.spyOn(el, 'getBoundingClientRect').mockReturnValue({
      left: 100,
      top: 40,
      width: 120,
      height: 44,
      right: 220,
      bottom: 84,
      x: 100,
      y: 40,
      toJSON: () => ({}),
    } as DOMRect);

    stampOpticalContact(el, 145, 58);
    expect(el.style.getPropertyValue('--px')).toBe('45px');
    expect(el.style.getPropertyValue('--py')).toBe('18px');
    expect(el.getAttribute('data-caustic')).toBe('on');

    vi.advanceTimersByTime(259);
    expect(el.getAttribute('data-caustic')).toBe('on');
    vi.advanceTimersByTime(1);
    expect(el.getAttribute('data-caustic')).toBeNull();

    // Omitted coordinates fall back to element center.
    stampOpticalContact(el);
    expect(el.style.getPropertyValue('--px')).toBe('60px');
    expect(el.style.getPropertyValue('--py')).toBe('22px');
    expect(el.getAttribute('data-caustic')).toBe('on');
    vi.advanceTimersByTime(260);
    expect(el.getAttribute('data-caustic')).toBeNull();

    // Reduced motion makes stampOpticalContact a no-op.
    document.documentElement.setAttribute('data-reduced-motion', 'true');
    stampOpticalContact(el, 110, 50);
    expect(el.getAttribute('data-caustic')).toBeNull();
  });
});

/* =========================================================================
   2. react/action-button.tsx
   ========================================================================= */
describe('ActionButton', () => {
  it('auto-transitions idle -> pending -> success -> idle on Promise resolution with width-lock, caustic, and haptics', async () => {
    vi.useFakeTimers();
    const vibrate = vi.fn(() => true);
    Object.defineProperty(navigator, 'vibrate', { value: vibrate, configurable: true, writable: true });

    let resolveWork!: () => void;
    const onClick = vi.fn(
      () =>
        new Promise<void>((res) => {
          resolveWork = res;
        }),
    );
    const states: ActionState[] = [];

    const { container } = render(
      <ActionButton
        onClick={onClick}
        pendingLabel="Saving..."
        successLabel="Saved"
        resetMs={1200}
        onStateChange={(s) => states.push(s)}
      >
        Save changes
      </ActionButton>,
    );

    const btn = screen.getByRole('button', { name: 'Save changes' });
    expect(btn.dataset.state).toBe('idle');
    expect(btn.getAttribute('aria-busy')).toBeNull();
    expect(container.querySelector('.action-btn-grid')).not.toBeNull();

    vi.spyOn(btn, 'getBoundingClientRect').mockReturnValue({
      left: 10,
      top: 20,
      width: 140,
      height: 40,
      right: 150,
      bottom: 60,
      x: 10,
      y: 20,
      toJSON: () => ({}),
    } as DOMRect);

    fireEvent(
      btn,
      new MouseEvent('pointerdown', { bubbles: true, cancelable: true, clientX: 50, clientY: 36 }),
    );
    expect(btn.getAttribute('data-caustic')).toBe('on');
    expect(btn.style.getPropertyValue('--px')).toBe('40px');
    expect(btn.style.getPropertyValue('--py')).toBe('16px');

    fireEvent.click(btn);
    expect(btn.dataset.state).toBe('pending');
    expect(btn.getAttribute('aria-busy')).toBe('true');
    expect(btn.querySelector('.spinner')).not.toBeNull();
    expect(screen.getByRole('status').textContent).toBe('Saving...');
    expect(vibrate).toHaveBeenCalledWith([...HAPTIC_PATTERNS.tap]);

    // Second click while pending is ignored (double-submit guard).
    fireEvent.click(btn);
    expect(onClick).toHaveBeenCalledTimes(1);

    await act(async () => {
      resolveWork();
      await Promise.resolve();
    });

    expect(btn.dataset.state).toBe('success');
    expect(btn.getAttribute('aria-busy')).toBeNull();
    expect(btn.querySelector('.tactile-check')).not.toBeNull();
    expect(screen.getByRole('status').textContent).toBe('Saved');
    expect(vibrate).toHaveBeenCalledWith([...HAPTIC_PATTERNS.success]);

    act(() => {
      vi.advanceTimersByTime(1200);
    });
    expect(btn.dataset.state).toBe('idle');
    expect(states).toEqual(['pending', 'success', 'idle']);
  });

  it('transitions to error on Promise rejection, announces assertively, and retries cleanly on next click', async () => {
    const vibrate = vi.fn(() => true);
    Object.defineProperty(navigator, 'vibrate', { value: vibrate, configurable: true, writable: true });

    let attempt = 0;
    const onClick = vi.fn(() => {
      attempt += 1;
      if (attempt === 1) return Promise.reject(new Error('network down'));
      return Promise.resolve();
    });

    render(
      <ActionButton onClick={onClick} resetMs={0}>
        Publish release
      </ActionButton>,
    );

    const btn = screen.getByRole('button', { name: 'Publish release' });
    await act(async () => {
      fireEvent.click(btn);
      await Promise.resolve();
    });

    expect(btn.dataset.state).toBe('error');
    expect(screen.getByRole('alert').textContent).toBe('Failed · Retry');
    expect(screen.getByRole('status').textContent).toBe('');
    expect(vibrate).toHaveBeenCalledWith([...HAPTIC_PATTERNS.error]);

    // Clicking again retries cleanly and lands on success.
    await act(async () => {
      fireEvent.click(btn);
      await Promise.resolve();
    });

    expect(onClick).toHaveBeenCalledTimes(2);
    expect(btn.dataset.state).toBe('success');
    expect(screen.getByRole('alert').textContent).toBe('');
    expect(screen.getByRole('status').textContent).toBe('Saved');
  });

  it('supports controlled state and passes axe-core across all states', async () => {
    const { container, rerender } = render(<ActionButton state="idle">Deploy</ActionButton>);
    await expectNoA11yViolations(container);

    rerender(<ActionButton state="pending">Deploy</ActionButton>);
    expect(container.querySelector('.spinner')).not.toBeNull();
    await expectNoA11yViolations(container);

    rerender(<ActionButton state="success">Deploy</ActionButton>);
    expect(container.querySelector('.tactile-check')).not.toBeNull();
    await expectNoA11yViolations(container);

    rerender(<ActionButton state="error">Deploy</ActionButton>);
    expect(screen.getByRole('alert').textContent).toBe('Failed · Retry');
    await expectNoA11yViolations(container);
  });
});

/* =========================================================================
   3. react/hold-button.tsx
   ========================================================================= */
describe('HoldButton', () => {
  it('drives --hold-p via rAF on pointer hold, fires 25/50/75% tick haptics, and commits onConfirm at 100%', () => {
    vi.useFakeTimers();
    const vibrate = vi.fn((_pattern?: VibratePattern) => true);
    Object.defineProperty(navigator, 'vibrate', { value: vibrate, configurable: true, writable: true });
    const onConfirm = vi.fn();

    render(
      <HoldButton duration={800} onConfirm={onConfirm} holdingLabel="Revoking..." confirmedLabel="Revoked">
        Hold to revoke key
      </HoldButton>,
    );

    const btn = screen.getByRole('button');
    fireEvent.pointerDown(btn, { button: 0, clientX: 20, clientY: 16 });
    expect(btn.dataset.holding).toBe('true');
    expect(btn.textContent).toContain('Revoking...');
    expect(vibrate).toHaveBeenCalledWith([...HAPTIC_PATTERNS.tap]);

    act(() => {
      vi.advanceTimersByTime(420);
    });
    const midP = Number.parseFloat(btn.style.getPropertyValue('--hold-p'));
    expect(midP).toBeGreaterThanOrEqual(0.5);
    expect(onConfirm).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(450);
    });
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(btn.dataset.confirmed).toBe('true');
    expect(btn.style.getPropertyValue('--hold-p')).toBe('1');
    expect(btn.querySelector('.tactile-check')).not.toBeNull();
    expect(screen.getByRole('status').textContent).toBe('Revoked');

    const tickCalls = vibrate.mock.calls.filter(
      (c) => Array.isArray(c[0]) && c[0].length === 1 && c[0][0] === HAPTIC_PATTERNS.tick[0],
    );
    expect(tickCalls.length).toBe(3); // 25%, 50%, 75%
    expect(vibrate).toHaveBeenCalledWith([...HAPTIC_PATTERNS.success]);
  });

  it('resets smoothly on early release and announces shortHoldLabel politely', () => {
    vi.useFakeTimers();
    const onConfirm = vi.fn();
    render(
      <HoldButton duration={900} onConfirm={onConfirm} shortHoldLabel="Hold longer">
        Hold to delete
      </HoldButton>,
    );

    const btn = screen.getByRole('button');
    fireEvent.pointerDown(btn, { button: 0 });
    act(() => {
      vi.advanceTimersByTime(300);
    });
    fireEvent.pointerUp(btn);

    expect(onConfirm).not.toHaveBeenCalled();
    expect(btn.dataset.holding).toBe('false');
    expect(btn.style.getPropertyValue('--hold-p')).toBe('0');
    expect(screen.getByRole('status').textContent).toBe('Hold longer');
  });

  it('supports keyboard Space and Enter hold, ignores repeat keydowns, and respects reduced motion', async () => {
    vi.useFakeTimers();
    const vibrate = vi.fn(() => true);
    Object.defineProperty(navigator, 'vibrate', { value: vibrate, configurable: true, writable: true });
    document.documentElement.setAttribute('data-reduced-motion', 'true');

    const onConfirm = vi.fn();
    const { container } = render(
      <HoldButton duration={600} onConfirm={onConfirm}>
        Hold to purge
      </HoldButton>,
    );

    const btn = screen.getByRole('button');
    // Early key release via Enter does not confirm.
    fireEvent.keyDown(btn, { key: 'Enter', repeat: false });
    act(() => {
      vi.advanceTimersByTime(200);
    });
    fireEvent.keyUp(btn, { key: 'Enter' });
    expect(onConfirm).not.toHaveBeenCalled();

    // Full hold via Space (with repeat events ignored) confirms at 600ms, while haptics stay suppressed under reduced motion.
    fireEvent.keyDown(btn, { key: ' ', repeat: false });
    act(() => {
      vi.advanceTimersByTime(250);
    });
    fireEvent.keyDown(btn, { key: ' ', repeat: true });
    act(() => {
      vi.advanceTimersByTime(400);
    });
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(vibrate).not.toHaveBeenCalled();
    expect(btn.getAttribute('data-caustic')).toBeNull();

    vi.useRealTimers();
    await expectNoA11yViolations(container);
  });
});

/* =========================================================================
   4. react/feedback-pill.tsx
   ========================================================================= */
describe('FeedbackPill & useFeedbackPill', () => {
  function PillHarness({ autoHideMs = 1500 }: { autoHideMs?: number }) {
    const pill = useFeedbackPill(autoHideMs);
    return (
      <div>
        <button type="button" onClick={() => pill.pending('Syncing...')}>
          start
        </button>
        <button type="button" onClick={() => pill.success('Synced')}>
          ok
        </button>
        <button type="button" onClick={() => pill.error('Sync failed')}>
          err
        </button>
        <button type="button" onClick={() => pill.clear()}>
          clear
        </button>
        <FeedbackPill {...pill.props} />
      </div>
    );
  }

  it('transitions idle -> pending -> success (auto-hide) and error (separated polite/assertive live regions + dismiss)', () => {
    vi.useFakeTimers();
    const { container } = render(<PillHarness autoHideMs={1200} />);

    const pill = container.querySelector<HTMLElement>('.fpill')!;
    const statusLive = container.querySelector<HTMLElement>('.sr-only[role="status"]')!;
    const alertLive = container.querySelector<HTMLElement>('.sr-only[role="alert"]')!;
    expect(statusLive).not.toBeNull();
    expect(alertLive).not.toBeNull();
    expect(pill.hidden).toBe(true);
    expect(pill.dataset.state).toBe('idle');

    fireEvent.click(screen.getByText('start'));
    expect(pill.hidden).toBe(false);
    expect(pill.querySelector('.spinner')).not.toBeNull();
    expect(pill.textContent).toContain('Syncing...');
    expect(statusLive.textContent).toBe('Syncing...');
    expect(alertLive.textContent).toBe('');

    fireEvent.click(screen.getByText('ok'));
    expect(pill.dataset.state).toBe('success');
    expect(pill.querySelector('.tactile-check')).not.toBeNull();
    expect(pill.textContent).toContain('Synced');
    expect(statusLive.textContent).toBe('Synced');

    act(() => {
      vi.advanceTimersByTime(1200);
    });
    expect(pill.hidden).toBe(true);
    expect(pill.dataset.state).toBe('idle');
    expect(statusLive.textContent).toBe('');

    fireEvent.click(screen.getByText('err'));
    expect(pill.hidden).toBe(false);
    expect(pill.querySelector('.tactile-warn')).not.toBeNull();
    expect(pill.textContent).toContain('Sync failed');
    expect(alertLive.textContent).toBe('Sync failed');
    expect(statusLive.textContent).toBe('');

    // Error persists until dismissed.
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(pill.hidden).toBe(false);

    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
    expect(pill.hidden).toBe(true);
    expect(alertLive.textContent).toBe('');
  });

  it('passes axe-core WCAG A/AA checks', async () => {
    const { container } = render(<FeedbackPill state="success" label="Saved" onDismiss={() => {}} />);
    await expectNoA11yViolations(container);
  });

  it('guards ActionButton against synchronous double-clicks before pending commits', async () => {
    let calls = 0;
    let resolveWork!: () => void;
    const onClick = () => {
      calls++;
      return new Promise<void>((resolve) => {
        resolveWork = resolve;
      });
    };
    render(<ActionButton onClick={onClick} resetMs={0}>Commit</ActionButton>);
    const btn = screen.getByRole('button', { name: 'Commit' });
    fireEvent.click(btn);
    fireEvent.click(btn);
    expect(calls).toBe(1);
    await act(async () => {
      resolveWork();
    });
    expect(btn.dataset.state).toBe('success');
  });

  it('aborts HoldButton mid-hold if disabled flips true', () => {
    const onConfirm = vi.fn();
    const frames: FrameRequestCallback[] = [];
    let now = 0;
    vi.spyOn(performance, 'now').mockImplementation(() => now);
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      frames.push(cb);
      return frames.length;
    });
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});

    const { rerender } = render(
      <HoldButton duration={900} onConfirm={onConfirm}>
        Hold to purge
      </HoldButton>,
    );
    const btn = screen.getByRole('button', { name: 'Hold to purge' });
    fireEvent.pointerDown(btn, { button: 0, clientX: 20, clientY: 12 });
    expect(btn.dataset.holding).toBe('true');

    rerender(
      <HoldButton duration={900} disabled onConfirm={onConfirm}>
        Hold to purge
      </HoldButton>,
    );
    now = 1000;
    act(() => {
      while (frames.length) frames.shift()!(now);
    });
    expect(onConfirm).not.toHaveBeenCalled();
    expect(btn.dataset.holding).toBe('false');
  });
});

/* =========================================================================
   5. react/toast.tsx (stacked depth + toast.promise() in-place morph)
   ========================================================================= */
describe('ToastProvider stacked depth & toast.promise()', () => {
  it('stacks up to 3 visible toasts with data-stack="0".."2" and promotes queued toasts', () => {
    function StackTrigger() {
      const toast = useToast();
      return (
        <button
          type="button"
          onClick={() => {
            toast('First');
            toast('Second');
            toast('Third');
            toast('Fourth');
          }}
        >
          burst
        </button>
      );
    }

    const { container } = render(
      <ToastProvider>
        <StackTrigger />
      </ToastProvider>,
    );

    fireEvent.click(screen.getByText('burst'));
    const items = [...container.querySelectorAll<HTMLElement>('.toastwrap .toast')];
    expect(items).toHaveLength(3);
    expect(items.map((el) => el.dataset.stack)).toEqual(['0', '1', '2']);
    expect(items.map((el) => el.textContent)).toEqual([
      expect.stringContaining('First'),
      expect.stringContaining('Second'),
      expect.stringContaining('Third'),
    ]);

    // Front toast includes countdown drain bar.
    expect(items[0]!.querySelector('.toast-drain')).not.toBeNull();

    // Dismissing front promotes Second -> 0, Third -> 1, Fourth -> 2.
    fireEvent.click(items[0]!.querySelector('button[aria-label="Dismiss"]')!);
    const after = [...container.querySelectorAll<HTMLElement>('.toastwrap .toast')];
    expect(after).toHaveLength(3);
    expect(after.map((el) => el.dataset.stack)).toEqual(['0', '1', '2']);
    expect(after[2]!.textContent).toContain('Fourth');
  });

  it('morphs toast.promise() in-place (same id) from pending spinner to ok check with drain, and auto-dismisses', async () => {
    vi.useFakeTimers();
    let resolveJob!: (val: { count: number }) => void;
    let settledValue: { count: number } | undefined;

    function PromiseTrigger() {
      const toast = useToast();
      return (
        <button
          type="button"
          onClick={() => {
            void toast
              .promise(
                () =>
                  new Promise<{ count: number }>((res) => {
                    resolveJob = res;
                  }),
                {
                  loading: 'Syncing tokens...',
                  success: (v) => `Synced ${v.count} tokens`,
                  error: 'Sync failed',
                },
              )
              .then((v) => {
                settledValue = v;
              });
          }}
        >
          run promise
        </button>
      );
    }

    const { container } = render(
      <ToastProvider>
        <PromiseTrigger />
      </ToastProvider>,
    );

    fireEvent.click(screen.getByText('run promise'));
    const pendingEl = container.querySelector<HTMLElement>('.toastwrap .toast')!;
    const toastId = pendingEl.dataset.toastId;
    expect(pendingEl.className).toBe('toast pending');
    expect(pendingEl.querySelector('.spinner')).not.toBeNull();
    expect(pendingEl.querySelector('.toast-drain')).toBeNull();
    expect(screen.getByRole('status').textContent).toBe('Syncing tokens...');

    // Pending toast does not auto-dismiss while unresolved.
    act(() => {
      vi.advanceTimersByTime(10_000);
    });
    expect(container.querySelector('.toastwrap .toast')).not.toBeNull();

    await act(async () => {
      resolveJob({ count: 42 });
      await Promise.resolve();
    });

    const okEl = container.querySelector<HTMLElement>('.toastwrap .toast')!;
    expect(okEl.dataset.toastId).toBe(toastId);
    expect(okEl.className).toBe('toast ok');
    expect(okEl.querySelector('.tactile-check')).not.toBeNull();
    expect(okEl.querySelector('.toast-drain')).not.toBeNull();
    expect(screen.getByRole('status').textContent).toBe('Synced 42 tokens');
    expect(settledValue).toEqual({ count: 42 });

    // Auto-dismisses after 5s.
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(container.querySelector('.toastwrap .toast')).toBeNull();
  });

  it('morphs toast.promise() in-place to persistent err toast on rejection and re-throws error', async () => {
    let rejectJob!: (err: Error) => void;
    let caughtMessage = '';

    function RejectTrigger() {
      const toast = useToast();
      return (
        <button
          type="button"
          onClick={() => {
            void toast
              .promise(
                new Promise<string>((_res, rej) => {
                  rejectJob = rej;
                }),
                {
                  loading: 'Publishing...',
                  success: 'Published',
                  error: (e) => `Failed: ${(e as Error).message}`,
                },
              )
              .catch((e: Error) => {
                caughtMessage = e.message;
              });
          }}
        >
          run fail
        </button>
      );
    }

    const { container } = render(
      <ToastProvider>
        <RejectTrigger />
      </ToastProvider>,
    );

    fireEvent.click(screen.getByText('run fail'));
    const toastId = container.querySelector<HTMLElement>('.toastwrap .toast')!.dataset.toastId;

    await act(async () => {
      rejectJob(new Error('HTTP 503'));
      await Promise.resolve();
    });

    const errEl = container.querySelector<HTMLElement>('.toastwrap .toast')!;
    expect(errEl.dataset.toastId).toBe(toastId);
    expect(errEl.className).toBe('toast err');
    expect(screen.getByRole('alert').textContent).toBe('Failed: HTTP 503');
    expect(caughtMessage).toBe('HTTP 503');

    await expectNoA11yViolations(container);
  });
});

/* =========================================================================
   6. react/tenant-dock.tsx (Glass Bloom names, counts, pinnable foot, 1.8.0 freeze)
   ========================================================================= */
describe('TenantDock 3.3 Glass Bloom, count badges & Pin toggle', () => {
  const SPACES: Tenant[] = [
    { id: 'brain', name: 'My brain', section: 'top', count: 0 },
    { id: 'halden', name: 'Halden Group', count: 14 },
    { id: 'meridian', name: 'Meridian Holdings', count: 3 },
    { id: 'console', name: 'Studio console', section: 'bottom' },
  ];

  const NAV_GROUPS: NavGroup[] = [
    {
      label: 'Operate',
      items: [
        { label: 'Overview', href: '#overview' },
        { label: 'Quotes', href: '#quotes', count: 18 },
      ],
    },
  ];
  const ORGS = [
    { id: 'nw', name: 'Northwind Labs', role: 'Owner' },
    { id: 'kc', name: 'Kestrel Co', role: 'Admin' },
  ];

  it('keeps 0 and 1 tenant shells byte-for-byte identical to a dockless shell (return null)', () => {
    const renderShell = (dock?: { tenants: Tenant[]; currentId: string | null; onSwitch: (id: string) => void }) =>
      renderToStaticMarkup(
        <ConsoleShell
          storageKey={null}
          head={<OrgSwitcher orgs={ORGS} currentId="nw" onSwitch={() => {}} />}
          nav={(s) => <ConsoleNav groups={NAV_GROUPS} activeHref="#overview" collapsed={s.collapsed} />}
          dock={dock}
        >
          <h1>Overview</h1>
        </ConsoleShell>,
      );

    const baseline = renderShell(undefined);
    expect(baseline).not.toContain('cdock');
    expect(renderShell({ tenants: [], currentId: null, onSwitch: () => {} })).toBe(baseline);
    expect(renderShell({ tenants: [SPACES[1]!], currentId: 'halden', onSwitch: () => {} })).toBe(baseline);
  });

  it('renders inline .cdock-name and optional .cdock-cnt (including 0) hidden from AT', () => {
    const { container } = render(
      <TenantDock tenants={SPACES} currentId="halden" onSwitch={() => {}} />,
    );
    const tiles = [...container.querySelectorAll<HTMLButtonElement>('.cdock-tile')];
    expect(tiles).toHaveLength(4);
    expect(tiles.map((t) => t.getAttribute('aria-label'))).toEqual([
      'My brain',
      'Halden Group',
      'Meridian Holdings',
      'Studio console',
    ]);
    expect(tiles.map((t) => t.querySelector('.cdock-name')?.textContent)).toEqual([
      'My brain',
      'Halden Group',
      'Meridian Holdings',
      'Studio console',
    ]);
    expect(tiles.every((t) => t.querySelector('.cdock-name')?.getAttribute('aria-hidden') === 'true')).toBe(true);
    expect(tiles.map((t) => t.querySelector('.cdock-cnt')?.textContent ?? null)).toEqual(['0', '14', '3', null]);
    expect(tiles.slice(0, 3).every((t) => t.querySelector('.cdock-cnt')?.getAttribute('aria-hidden') === 'true')).toBe(true);
  });

  it('supports pinnable toggle (uncontrolled and controlled) with data-pinned and passes axe-core', async () => {
    const onPinnedChange = vi.fn();
    const { container, rerender } = render(
      <TenantDock
        tenants={SPACES}
        currentId="halden"
        onSwitch={() => {}}
        pinnable
        onPinnedChange={onPinnedChange}
      />,
    );

    const nav = container.querySelector<HTMLElement>('nav.cdock')!;
    expect(nav.getAttribute('data-pinned')).toBeNull();
    const pinBtn = container.querySelector<HTMLButtonElement>('.cdock-end .cdock-pin')!;
    expect(pinBtn.getAttribute('aria-pressed')).toBe('false');
    expect(pinBtn.getAttribute('aria-label')).toBe('Pin dock');

    fireEvent.click(pinBtn);
    expect(nav.getAttribute('data-pinned')).toBe('true');
    expect(pinBtn.getAttribute('aria-pressed')).toBe('true');
    expect(pinBtn.getAttribute('aria-label')).toBe('Unpin dock');
    expect(onPinnedChange).toHaveBeenCalledWith(true);

    // Controlled pinned prop overrides internal state.
    rerender(
      <TenantDock
        tenants={SPACES}
        currentId="halden"
        onSwitch={() => {}}
        pinnable
        pinned={false}
        onPinnedChange={onPinnedChange}
      />,
    );
    expect(nav.getAttribute('data-pinned')).toBeNull();
    expect(pinBtn.getAttribute('aria-pressed')).toBe('false');

    await expectNoA11yViolations(container);
  });
});
