import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, fireEvent, screen, act, cleanup } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import * as React from 'react';
import axe from 'axe-core';
import {
  GooeyMelt,
  VoiceGlow,
  ImageAccordion,
  BorderBeam,
  CreateMenu,
  LiquidMetalButton,
  VoiceRing,
  FollowThroughSlider,
  ThinkingOrbs,
  ConfirmDistort,
} from '../../react/high-craft';

async function expectNoA11yViolations(node: Element) {
  const res = await axe.run(node, {
    runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
    rules: { 'color-contrast': { enabled: false } },
  });
  expect(res.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html).join(' | ')}`)).toEqual([]);
}

function setReducedMotion(reduced: boolean) {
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

const origMatchMedia = window.matchMedia;
const origAudioContext = (globalThis as Record<string, unknown>).AudioContext;

beforeEach(() => {
  document.documentElement.removeAttribute('data-reduced-motion');
  document.documentElement.removeAttribute('data-motion');
  setReducedMotion(false);
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  window.matchMedia = origMatchMedia;
  if (origAudioContext === undefined) {
    delete (globalThis as Record<string, unknown>).AudioContext;
  } else {
    (globalThis as Record<string, unknown>).AudioContext = origAudioContext;
  }
});

const GOO_ITEMS = [
  { id: 'alpha', label: 'A', x: 24, y: 24 },
  { id: 'beta', label: 'B', x: 112, y: 24 },
  { id: 'gamma', label: 'C', x: 200, y: 24 },
];

const ACCORD_ITEMS = [
  { id: 's1', title: 'Studio Snow', meta: 'Light Z0', tone: 'surface' as const },
  { id: 's2', title: 'Carbon Stage', meta: 'Dark Z0', tone: 'sunken' as const },
  { id: 's3', title: 'Optical Frost', meta: 'Z1 20px', tone: 'elevated' as const },
  { id: 's4', title: 'Crimson Focus', meta: 'Law 3', tone: 'accent' as const },
];

const MENU_ITEMS = [
  { id: 'project', label: 'New project' },
  { id: 'quote', label: 'New quote' },
  { id: 'note', label: 'New note' },
];

describe('high-craft primitives SSR safety', () => {
  it('renders all 10 primitives cleanly via renderToStaticMarkup', () => {
    const html = renderToStaticMarkup(
      <div>
        <GooeyMelt items={GOO_ITEMS} aria-label="Cluster stage" />
        <VoiceGlow listening={false}>Prompt</VoiceGlow>
        <ImageAccordion items={ACCORD_ITEMS} aria-label="Material slices" />
        <BorderBeam active>Working prompt</BorderBeam>
        <CreateMenu label="Create" items={MENU_ITEMS} />
        <LiquidMetalButton>Continue</LiquidMetalButton>
        <VoiceRing speaking={false} />
        <FollowThroughSlider
          before={<span>Before</span>}
          after={<span>After</span>}
        />
        <ThinkingOrbs state="working" />
        <ConfirmDistort confirmLabel="Submit quote" doneTitle="Quote submitted.">
          <p>Approve quote total.</p>
        </ConfirmDistort>
      </div>,
    );
    expect(html).toContain('hc-goo');
    expect(html).toContain('hc-vglow');
    expect(html).toContain('hc-accord');
    expect(html).toContain('hc-beam');
    expect(html).toContain('hc-morph');
    expect(html).toContain('hc-metal');
    expect(html).toContain('hc-vring');
    expect(html).toContain('hc-split');
    expect(html).toContain('hc-orbs');
    expect(html).toContain('hc-distort');
  });
});

describe('GooeyMelt', () => {
  it('nudges items via Arrow keys and updates cluster merge live status', async () => {
    const { container } = render(<GooeyMelt items={GOO_ITEMS} mergeThreshold={76} aria-label="Node cluster" />);
    const buttons = screen.getAllByRole('button');
    expect(buttons).toHaveLength(3);
    const root = container.querySelector('.hc-goo')!;
    expect(root.getAttribute('data-clusters')).toBe('3');

    fireEvent.keyDown(buttons[0], { key: 'ArrowRight' });
    fireEvent.keyDown(buttons[0], { key: 'ArrowRight' });
    expect(root.getAttribute('data-clusters')).toBe('2');
    expect(container.querySelector('[role="status"]')?.textContent).toMatch(/2 clusters/);
    await expectNoA11yViolations(container);
  });

  it('fires onClusterChange only when cluster topology changes', () => {
    const onClusterChange = vi.fn();
    render(<GooeyMelt items={GOO_ITEMS} mergeThreshold={76} onClusterChange={onClusterChange} aria-label="Node cluster" />);
    expect(onClusterChange).toHaveBeenCalledTimes(1);
    const buttons = screen.getAllByRole('button');
    fireEvent.keyDown(buttons[0], { key: 'ArrowUp' });
    expect(onClusterChange).toHaveBeenCalledTimes(1);
    fireEvent.keyDown(buttons[0], { key: 'ArrowRight' });
    fireEvent.keyDown(buttons[0], { key: 'ArrowRight' });
    expect(onClusterChange).toHaveBeenCalledTimes(2);
    expect(onClusterChange).toHaveBeenLastCalledWith(2, expect.any(Array));
  });

  it('drops the SVG goo filter attribute under reduced motion', () => {
    setReducedMotion(true);
    const { container } = render(<GooeyMelt items={GOO_ITEMS} aria-label="Node cluster" />);
    const layer = container.querySelector<HTMLElement>('.hc-goo-layer')!;
    expect(layer.style.filter).toBe('');
  });
});

describe('VoiceGlow', () => {
  it('tracks deterministic level when listening and resets when idle', async () => {
    const { container, rerender } = render(
      <VoiceGlow listening level={0.62}>
        <span>Ask anything</span>
      </VoiceGlow>,
    );
    const root = container.querySelector<HTMLElement>('.hc-vglow')!;
    expect(root.dataset.listening).toBe('true');
    expect(root.style.getPropertyValue('--hc-level')).toBe('0.620');
    expect(root.querySelector('.hc-vglow-edge')).not.toBeNull();
    expect(root.querySelector('.hc-vglow-sweep')).not.toBeNull();
    await expectNoA11yViolations(container);

    rerender(
      <VoiceGlow listening={false} level={0.62}>
        <span>Ask anything</span>
      </VoiceGlow>,
    );
    expect(root.dataset.listening).toBe('false');
    expect(root.style.getPropertyValue('--hc-level')).toBe('0');
  });

  it('stops acquired microphone tracks when AudioContext initialization throws', async () => {
    const stop = vi.fn();
    const fakeStream = { getTracks: () => [{ stop }] };
    const origNav = Object.getOwnPropertyDescriptor(globalThis.navigator, 'mediaDevices');
    Object.defineProperty(globalThis.navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia: vi.fn().mockResolvedValue(fakeStream) },
    });
    (globalThis as Record<string, unknown>).AudioContext = function BrokenAudioContext() {
      throw new Error('audio unavailable');
    };
    try {
      render(<VoiceGlow listening useMicrophone><span>Speak</span></VoiceGlow>);
      await act(async () => {
        await Promise.resolve();
        await Promise.resolve();
      });
      expect(stop).toHaveBeenCalledTimes(1);
    } finally {
      if (origNav) Object.defineProperty(globalThis.navigator, 'mediaDevices', origNav);
      else delete (globalThis.navigator as { mediaDevices?: unknown }).mediaDevices;
    }
  });
});

describe('ImageAccordion', () => {
  it('supports click activation and Arrow-key roving across slices', async () => {
    const onSelect = vi.fn();
    const { container } = render(
      <ImageAccordion items={ACCORD_ITEMS} defaultActiveId="s1" onSelect={onSelect} aria-label="Surface slices" />,
    );
    const slices = screen.getAllByRole('button');
    expect(slices).toHaveLength(4);
    expect(slices[0].getAttribute('aria-pressed')).toBe('true');

    fireEvent.keyDown(slices[0], { key: 'ArrowRight' });
    expect(slices[1].getAttribute('aria-pressed')).toBe('true');
    expect(onSelect).toHaveBeenCalledWith('s2');

    fireEvent.click(slices[3]);
    expect(slices[3].getAttribute('aria-pressed')).toBe('true');
    expect(container.querySelectorAll('.hc-accord-motif')).toHaveLength(4);
    await expectNoA11yViolations(container);
  });
});

describe('BorderBeam', () => {
  it('toggles active rotor and exposes polite working status', async () => {
    const { container, rerender } = render(<BorderBeam active>Prompt</BorderBeam>);
    const root = container.querySelector<HTMLElement>('.hc-beam')!;
    expect(root.dataset.active).toBe('true');
    expect(container.querySelector('.hc-beam-rotor')).not.toBeNull();
    expect(container.querySelector('.hc-beam-aura')).not.toBeNull();
    expect(container.querySelector('[aria-live="polite"]')?.textContent).toBe('Working');
    await expectNoA11yViolations(container);

    rerender(<BorderBeam active={false}>Prompt</BorderBeam>);
    expect(root.dataset.active).toBe('false');
    expect(container.querySelector('.hc-beam-rotor')).toBeNull();
    expect(container.querySelector('.hc-beam-aura')).toBeNull();
    expect(container.querySelector('[aria-live="polite"]')?.textContent).toBe('');
  });
});

describe('CreateMenu', () => {
  it('morphs open on click, roves with Arrow keys, selects, and restores focus on Escape', async () => {
    const onSelect = vi.fn();
    const { container } = render(<CreateMenu label="Create" items={MENU_ITEMS} onSelect={onSelect} />);
    const trigger = screen.getByRole('button', { name: 'Create' });
    expect(trigger.getAttribute('aria-expanded')).toBe('false');

    fireEvent.click(trigger);
    const menu = screen.getByRole('menu');
    expect(menu).not.toBeNull();
    await expectNoA11yViolations(container);

    fireEvent.keyDown(menu, { key: 'ArrowDown' });
    const items = screen.getAllByRole('menuitem');
    expect(items[1].getAttribute('data-kb-active')).toBe('true');

    fireEvent.keyDown(menu, { key: 'Escape' });
    expect(screen.queryByRole('menu')).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Create' }));

    fireEvent.click(screen.getByRole('button', { name: 'Create' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'New quote' }));
    expect(onSelect).toHaveBeenCalledWith('quote');
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('closes the open menu when focus leaves the widget via Tab', () => {
    render(
      <div>
        <CreateMenu label="Create" items={MENU_ITEMS} />
        <button type="button">Outside</button>
      </div>,
    );
    const trigger = screen.getByRole('button', { name: 'Create' });
    fireEvent.click(trigger);
    const menu = screen.getByRole('menu');
    const outside = screen.getByRole('button', { name: 'Outside' });
    fireEvent.blur(menu, { relatedTarget: outside });
    expect(screen.queryByRole('menu')).toBeNull();
    expect(screen.getByRole('button', { name: 'Create' }).getAttribute('tabindex')).toBeNull();
  });
});

describe('LiquidMetalButton', () => {
  it('renders a semantic button with an optical ring and fires onClick', async () => {
    const onClick = vi.fn();
    const { container } = render(<LiquidMetalButton onClick={onClick}>Launch workspace</LiquidMetalButton>);
    const btn = screen.getByRole('button', { name: 'Launch workspace' });
    expect(btn.querySelector('.hc-metal-ring')).not.toBeNull();
    fireEvent.click(btn);
    expect(onClick).toHaveBeenCalledTimes(1);
    await expectNoA11yViolations(container);

    // Magnetic body pull uses independent CSS translate so .hc-metal:active transform scale is never clobbered
    btn.getBoundingClientRect = () => ({
      left: 0, top: 0, right: 160, bottom: 44, width: 160, height: 44, x: 0, y: 0, toJSON: () => {},
    });
    fireEvent.pointerMove(btn, { clientX: 140, clientY: 30, pointerType: 'mouse' });
    expect(btn.style.transform).toBe('');
  });
});

describe('VoiceRing', () => {
  it('shows accessible speaking state and caches AudioContext media source per element', async () => {
    const mockCtx2d = {
      clearRect: vi.fn(),
      save: vi.fn(),
      restore: vi.fn(),
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      closePath: vi.fn(),
      stroke: vi.fn(),
      arc: vi.fn(),
      fill: vi.fn(),
      globalAlpha: 1,
      strokeStyle: '',
      fillStyle: '',
      lineWidth: 1,
    };
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(((contextId: string) => (
      contextId === '2d' ? mockCtx2d : null
    )) as unknown as typeof HTMLCanvasElement.prototype.getContext);

    const createMediaElementSource = vi.fn(() => ({
      connect: vi.fn(),
      disconnect: vi.fn(),
    }));
    const createAnalyser = vi.fn(() => ({
      fftSize: 256,
      frequencyBinCount: 128,
      connect: vi.fn(),
      getByteFrequencyData: vi.fn((arr: Uint8Array) => arr.fill(80)),
    }));
    class MockAudioCtx {
      state = 'running';
      destination = {};
      resume = vi.fn().mockResolvedValue(undefined);
      suspend = vi.fn().mockResolvedValue(undefined);
      createMediaElementSource = createMediaElementSource;
      createAnalyser = createAnalyser;
    }
    (globalThis as Record<string, unknown>).AudioContext = MockAudioCtx;

    const audio = document.createElement('audio');
    const { container, rerender } = render(<VoiceRing speaking audio={audio} />);
    expect(container.querySelector('.hc-vring')?.getAttribute('data-speaking')).toBe('true');
    expect(container.querySelector('[aria-live="polite"]')?.textContent).toBe('Speaking');
    expect(createMediaElementSource).toHaveBeenCalledTimes(1);
    await expectNoA11yViolations(container);

    rerender(<VoiceRing speaking={false} audio={audio} />);
    // Persist ampSprRef across speaking: true -> false so decay frames schedule smoothly when motion is enabled
    const rafSpy = vi.spyOn(window, 'requestAnimationFrame');
    rerender(<VoiceRing speaking audio={audio} />);
    rerender(<VoiceRing speaking={false} audio={audio} />);
    expect(rafSpy).toHaveBeenCalled();
    expect(createMediaElementSource).toHaveBeenCalledTimes(1);
  });
});

describe('FollowThroughSlider', () => {
  it('supports keyboard role=slider adjustment via ArrowLeft, ArrowRight, Home, and End', async () => {
    const { container } = render(
      <FollowThroughSlider
        defaultValue={0.5}
        before={<div>Before</div>}
        after={<div>After</div>}
      />,
    );
    const slider = screen.getByRole('slider');
    expect(slider.getAttribute('aria-valuenow')).toBe('50');

    fireEvent.keyDown(slider, { key: 'ArrowRight' });
    expect(slider.getAttribute('aria-valuenow')).toBe('55');
    fireEvent.keyDown(slider, { key: 'ArrowLeft' });
    expect(slider.getAttribute('aria-valuenow')).toBe('50');
    fireEvent.keyDown(slider, { key: 'Home' });
    expect(slider.getAttribute('aria-valuenow')).toBe('4');
    fireEvent.keyDown(slider, { key: 'End' });
    expect(slider.getAttribute('aria-valuenow')).toBe('96');
    await expectNoA11yViolations(container);
  });

  it('routes pointer drag started directly on the handle thumb to the stage', () => {
    const onValueChange = vi.fn();
    const { container } = render(
      <FollowThroughSlider
        defaultValue={0.5}
        onValueChange={onValueChange}
        before={<div>Before</div>}
        after={<div>After</div>}
      />,
    );
    const stage = container.querySelector<HTMLElement>('.hc-split')!;
    stage.getBoundingClientRect = () => ({
      left: 0, top: 0, right: 200, bottom: 100, width: 200, height: 100, x: 0, y: 0, toJSON: () => {},
    });
    const handle = screen.getByRole('slider');
    const down = new MouseEvent('pointerdown', { bubbles: true, cancelable: true, clientX: 100 });
    Object.defineProperty(down, 'pointerId', { value: 1 });
    const move = new MouseEvent('pointermove', { bubbles: true, cancelable: true, clientX: 150 });
    Object.defineProperty(move, 'pointerId', { value: 1 });
    const up = new MouseEvent('pointerup', { bubbles: true, cancelable: true, clientX: 150 });
    Object.defineProperty(up, 'pointerId', { value: 1 });
    act(() => {
      handle.dispatchEvent(down);
      stage.dispatchEvent(move);
      stage.dispatchEvent(up);
    });
    expect(onValueChange).toHaveBeenCalledWith(0.75);
    expect(handle.getAttribute('aria-valuenow')).toBe('75');
  });
});

describe('ThinkingOrbs', () => {
  it('exposes accurate img labels per state and hides canvas in idle', async () => {
    const { container, rerender } = render(<ThinkingOrbs state="working" />);
    expect(screen.getByRole('img', { name: 'Working' })).not.toBeNull();
    await expectNoA11yViolations(container);

    rerender(<ThinkingOrbs state="searching" />);
    expect(screen.getByRole('img', { name: 'Searching' })).not.toBeNull();

    rerender(<ThinkingOrbs state="listening" />);
    expect(screen.getByRole('img', { name: 'Listening' })).not.toBeNull();

    rerender(<ThinkingOrbs state="idle" />);
    expect(container.querySelector('canvas')).toBeNull();
    expect(container.querySelector('.hc-orbs')?.getAttribute('data-state')).toBe('idle');
  });
});

describe('ConfirmDistort', () => {
  it('resolves async confirm cleanly under reduced motion and recovers on rejection', async () => {
    setReducedMotion(true);
    const onConfirm = vi.fn().mockResolvedValue(undefined);
    const { container } = render(
      <ConfirmDistort confirmLabel="Submit quote" doneTitle="Quote submitted." onConfirm={onConfirm}>
        <p>Total: 4,200</p>
      </ConfirmDistort>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Submit quote' }));
    await act(async () => { await Promise.resolve(); });
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(container.textContent).toContain('Quote submitted.');
    await expectNoA11yViolations(container);

    cleanup();
    const failConfirm = vi.fn().mockRejectedValue(new Error('network down'));
    const { container: errContainer } = render(
      <ConfirmDistort confirmLabel="Submit quote" doneTitle="Quote submitted." onConfirm={failConfirm}>
        <p>Total: 4,200</p>
      </ConfirmDistort>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Submit quote' }));
    await act(async () => { await Promise.resolve(); });
    expect(errContainer.querySelector('[role="alert"]')?.textContent).toContain('Action failed');
    expect(screen.getByRole('button', { name: 'Submit quote' })).not.toBeNull();
  });

  it('skips the refraction wave and transitions directly to error when onConfirm rejects with motion enabled', async () => {
    setReducedMotion(false);
    const rafSpy = vi.spyOn(window, 'requestAnimationFrame');
    let rejectConfirm!: (err: Error) => void;
    const onConfirm = vi.fn(() => new Promise<void>((_, reject) => { rejectConfirm = reject; }));
    const { container } = render(
      <ConfirmDistort confirmLabel="Submit quote" doneTitle="Quote submitted." onConfirm={onConfirm}>
        <p>Total: 4,200</p>
      </ConfirmDistort>,
    );
    const root = container.querySelector<HTMLElement>('.hc-distort')!;
    const phases: string[] = [];
    const mo = new MutationObserver(() => {
      phases.push(root.dataset.phase ?? '');
    });
    mo.observe(root, { attributes: true, attributeFilter: ['data-phase'] });

    fireEvent.click(screen.getByRole('button', { name: 'Submit quote' }));
    expect(root.dataset.phase).toBe('pending');
    expect(rafSpy).not.toHaveBeenCalled();

    await act(async () => {
      rejectConfirm(new Error('server rejected'));
      await Promise.resolve();
    });
    mo.disconnect();

    expect(phases).not.toContain('wave');
    expect(rafSpy).not.toHaveBeenCalled();
    expect(root.dataset.phase).toBe('error');
    expect(container.querySelector('[role="alert"]')?.textContent).toContain('Action failed');
    expect(screen.getByRole('button', { name: 'Submit quote' })).not.toBeNull();
  });
});
