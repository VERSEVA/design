// Dedicated Native Showcase pages (/swift, /react-native, /kotlin):
// SSR, shell navigation, /distribute#native-ports CTAs, interactive playground controls,
// Workspace CommandPill filtering + row confirm, Security ActionButton (success + error shake)
// + HoldButton (early release + 900ms revoke + Reset), 6-pad Haptic Matrix + Telemetry,
// GlassWell Z0 vs Nested toggle, and zero em dashes.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, fireEvent, act, within, cleanup } from '@testing-library/react';
import fs from 'node:fs';
import path from 'node:path';
import { App } from '../src/App';
import { renderApp } from '../src/entry-server';
import { navigate } from '../src/shell/router';
import { SWIFT_CONFIG } from '../src/native/SwiftPage';
import { RN_CONFIG } from '../src/native/ReactNativePage';
import { KOTLIN_CONFIG } from '../src/native/KotlinPage';

const EM_DASH = '\u2014';
const BROWSER_GLOBALS = ['window', 'document', 'localStorage', 'matchMedia', 'navigator', 'location', 'history'] as const;

function serverHtml(routePath: string): string {
  const saved = BROWSER_GLOBALS.map((k) => [k, Object.getOwnPropertyDescriptor(globalThis, k)] as const);
  for (const k of BROWSER_GLOBALS) {
    Object.defineProperty(globalThis, k, { value: undefined, configurable: true, writable: true });
  }
  try {
    return renderApp(routePath);
  } finally {
    for (const [k, d] of saved) {
      if (d) Object.defineProperty(globalThis, k, d);
      else delete (globalThis as Record<string, unknown>)[k];
    }
  }
}

const PLATFORMS = [
  {
    path: '/swift',
    label: 'SwiftUI',
    pkg: 'VersevaDesign',
    config: SWIFT_CONFIG,
    distributeRadio: 'SwiftPM',
    distributeCta: 'Open SwiftUI page',
  },
  {
    path: '/react-native',
    label: 'React Native',
    pkg: '@verseva/design-native',
    config: RN_CONFIG,
    distributeRadio: 'React Native',
    distributeCta: 'Open React Native page',
  },
  {
    path: '/kotlin',
    label: 'Kotlin Compose',
    pkg: 'com.verseva:design',
    config: KOTLIN_CONFIG,
    distributeRadio: 'Kotlin',
    distributeCta: 'Open Kotlin page',
  },
] as const;

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, '', '/');
  delete document.documentElement.dataset.rail;
  delete document.documentElement.dataset.navShut;
  document.documentElement.removeAttribute('data-reduced-motion');
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('Native Showcase SSR', () => {
  it.each(PLATFORMS)('pre-renders $path with heading, package badge, all 5 sections, and zero em dashes', ({ path: routePath, label, pkg, config }) => {
    const html = serverHtml(routePath);
    expect(html).not.toContain(EM_DASH);

    const doc = new DOMParser().parseFromString(`<div id="studio-root">${html}</div>`, 'text/html');
    expect(doc.querySelector('h1')?.textContent).toBe(label);
    expect(doc.querySelector('.nat-pkg-badge')?.textContent).toBe(pkg);
    expect(doc.querySelector('.nat-page')?.getAttribute('data-platform')).toBe(config.id);

    const sectionIds = [...doc.querySelectorAll('section.nat-section')].map((s) => s.id);
    expect(sectionIds).toEqual(['nat-play', 'nat-surfaces', 'nat-tactile', 'nat-tokens', 'nat-install']);
    expect(doc.querySelectorAll('.nat-haptic-btn')).toHaveLength(6);
    expect(doc.querySelectorAll('.nat-layer-row')).toHaveLength(5);
    expect(doc.querySelectorAll('#tokens tbody tr')).toHaveLength(config.tokens.length);
    expect(doc.querySelectorAll('#package-map tbody tr')).toHaveLength(config.packageRows.length);
    expect(doc.querySelectorAll('.nat-step')).toHaveLength(config.installSteps.length);
  });
});

describe('Native Showcase shell navigation and /distribute CTAs', () => {
  it('navigates from the sidebar Native group to /swift, /react-native, and /kotlin with Tree-Rail PageToc icons', async () => {
    const { container } = render(<App />);
    const nativeGroup = container.querySelector<HTMLElement>('.side-full .sgroup[data-g="native"]')!;
    expect(nativeGroup).not.toBeNull();

    for (const p of PLATFORMS) {
      const link = within(nativeGroup).getByRole('link', { name: p.label });
      expect(link.getAttribute('href')).toBe(p.path);
      await act(async () => {
        fireEvent.click(link, { button: 0 });
      });
      expect(window.location.pathname).toBe(p.path);
      expect(container.querySelector('h1')?.textContent).toBe(p.label);
      expect(link.getAttribute('aria-current')).toBe('page');

      const tocHeads = [...container.querySelectorAll<HTMLAnchorElement>('nav.pagetoc .cwb-tree-head')];
      expect(tocHeads.map((a) => a.getAttribute('href'))).toEqual([
        `${p.path}#nat-play`,
        `${p.path}#nat-surfaces`,
        `${p.path}#nat-tactile`,
        `${p.path}#nat-tokens`,
        `${p.path}#nat-install`,
      ]);
      for (const head of tocHeads) {
        expect(head.querySelector('svg')).not.toBeNull();
      }
    }
  });

  it('opens the Native icon-rail flyout and navigates to Kotlin Compose', async () => {
    const { container } = render(<App />);
    const railBtn = container.querySelector<HTMLButtonElement>('.side-rail button.railbtn[aria-label="Native"]')!;
    expect(railBtn).not.toBeNull();
    expect(railBtn.querySelector('svg')).not.toBeNull();

    await act(async () => {
      fireEvent.click(railBtn);
    });
    const fly = container.querySelector<HTMLElement>(`#${railBtn.getAttribute('aria-controls')}`)!;
    expect(fly.hasAttribute('hidden')).toBe(false);
    const links = [...fly.querySelectorAll<HTMLAnchorElement>('a')];
    expect(links.map((a) => a.getAttribute('href'))).toEqual(['/swift', '/react-native', '/kotlin']);

    await act(async () => {
      fireEvent.click(links[2], { button: 0 });
    });
    expect(window.location.pathname).toBe('/kotlin');
    expect(container.querySelector('h1')?.textContent).toBe('Kotlin Compose');
  });

  it('links /distribute#native-ports CTA buttons directly to /swift, /react-native, and /kotlin', async () => {
    const { container } = render(<App />);

    for (const p of PLATFORMS) {
      await act(async () => {
        navigate('/distribute#native-ports');
      });
      const tile = container.querySelector<HTMLElement>('#native-ports')!;
      expect(tile).not.toBeNull();

      const radio = within(tile).getByRole('radio', { name: p.distributeRadio });
      await act(async () => {
        fireEvent.click(radio);
      });
      const cta = within(tile).getByRole('link', { name: p.distributeCta });
      expect(cta.getAttribute('href')).toBe(p.path);
      expect(cta.classList.contains('btn-primary')).toBe(true);

      await act(async () => {
        fireEvent.click(cta, { button: 0 });
      });
      expect(window.location.pathname).toBe(p.path);
      expect(container.querySelector('h1')?.textContent).toBe(p.label);
    }
  });
});

describe('Native Showcase interactive playground, tactile flows, haptics, and surfaces', () => {
  it.each(PLATFORMS)('switches scenario, viewport, material, and tactile controls cleanly on $path', ({ path: routePath, config }) => {
    window.history.replaceState(null, '', routePath);
    const { container } = render(<App />);
    const play = container.querySelector<HTMLElement>('#playground')!;
    const device = play.querySelector<HTMLElement>('.nat-device')!;

    /* Scenario switch -> updates file header & rendered body */
    const secRadio = within(play).getByRole('radio', { name: config.scenarios[1].label });
    fireEvent.click(secRadio);
    expect(play.querySelector('.nat-code-file code')?.textContent).toBe(config.scenarios[1].fileName);
    expect(play.querySelector('.nat-sec-card')).not.toBeNull();

    const optRadio = within(play).getByRole('radio', { name: config.scenarios[2].label });
    fireEvent.click(optRadio);
    expect(play.querySelector('.nat-code-file code')?.textContent).toBe(config.scenarios[2].fileName);
    expect(play.querySelector('.nat-optics-stack')).not.toBeNull();

    /* Viewport switch -> updates data-chrome & data-frame */
    const secondVp = config.viewports[1];
    fireEvent.click(within(play).getByRole('radio', { name: secondVp.label }));
    expect(device.getAttribute('data-chrome')).toBe(secondVp.id);
    expect(device.getAttribute('data-frame')).toBe(secondVp.frame);
    if (secondVp.id === 'macos') {
      expect(play.querySelector('.nat-mac-bar')).not.toBeNull();
    }

    /* Material switch -> glass -> soft-blur -> solid (reduced transparency) */
    const midMat = config.materialModes[1];
    fireEvent.click(within(play).getByRole('radio', { name: midMat.label }));
    expect(device.getAttribute('data-surface-mode')).toBe(midMat.surfaceMode);
    expect(play.querySelector('.nat-code-foot code')?.textContent).toBe(midMat.apiCall);

    const solidMat = config.materialModes[2];
    fireEvent.click(within(play).getByRole('radio', { name: solidMat.label }));
    expect(device.getAttribute('data-surface-mode')).toBe('solid');
    expect(device.getAttribute('data-reduced-transparency')).toBe('true');

    /* Tactile switch -> Subtle & Expressive update device attr and telemetry summary */
    const expressive = config.tactileProfiles[2];
    fireEvent.click(within(play).getByRole('radio', { name: expressive.label }));
    expect(device.getAttribute('data-tactile')).toBe(expressive.id);
    expect(container.querySelector('#haptic-telemetry .nat-telem-hd')?.textContent).toContain(expressive.codeValue);
  });

  it('renders real-world hardware spec captions and hero sparkline metrics across all 3 platforms', () => {
    window.history.replaceState(null, '', '/swift');
    const swiftView = render(<App />);
    expect(swiftView.container.querySelector('#playground .nat-device-spec')?.textContent).toBe('iPhone 16 Pro · 393 x 852 · 19.5:9');
    expect(swiftView.container.querySelector('#playground .nat-hero-bento .nat-sparkline')).not.toBeNull();
    cleanup();

    window.history.replaceState(null, '', '/react-native');
    const rnView = render(<App />);
    const rnPlay = rnView.container.querySelector<HTMLElement>('#playground')!;
    expect(rnPlay.querySelector('.nat-device-spec')?.textContent).toBe('iPhone 16 Pro · 393 x 852 · 19.5:9');
    expect(rnPlay.querySelector('.nat-app-head .badge')?.textContent).toBe('GlassView');
    fireEvent.click(within(rnPlay).getByRole('radio', { name: 'Galaxy S25' }));
    expect(rnPlay.querySelector('.nat-device-spec')?.textContent).toBe('Galaxy S25 · 412 x 915 · 20:9');
    cleanup();

    window.history.replaceState(null, '', '/kotlin');
    const ktView = render(<App />);
    expect(ktView.container.querySelector('#playground .nat-device-spec')?.textContent).toBe('Galaxy S25 Ultra · 412 x 915 · 20:9');
    expect(ktView.container.querySelectorAll('#playground .nat-kpi-tile')).toHaveLength(2);
  });

  it('switches scenarios from the in-phone Z2 Bottom Spatial Dock, syncs top controls + code, and cancels mid-flight timers', async () => {
    vi.useFakeTimers();
    window.history.replaceState(null, '', '/swift');
    const { container } = render(<App />);
    const play = container.querySelector<HTMLElement>('#playground')!;
    const telem = container.querySelector<HTMLElement>('#haptic-telemetry')!;
    const dock = play.querySelector<HTMLElement>('.nat-device-dock')!;
    expect(dock).not.toBeNull();

    /* Switch Workspace -> Security via in-phone dock */
    fireEvent.click(within(dock).getByRole('button', { name: 'Security' }));
    expect(play.querySelector('.nat-sec-card')).not.toBeNull();
    expect(within(play).getByRole('radio', { name: 'Security flow' }).getAttribute('aria-checked')).toBe('true');
    expect(play.querySelector('.nat-code-file code')?.textContent).toBe('SecuritySheetView.swift');

    /* Start ActionButton then switch to Optics via dock mid-flight */
    const actionBtn = play.querySelector<HTMLButtonElement>('button.action-btn')!;
    fireEvent.click(actionBtn);
    expect(actionBtn.dataset.state).toBe('pending');

    fireEvent.click(within(dock).getByRole('button', { name: 'Optics' }));
    expect(play.querySelector('.nat-optics-stack')).not.toBeNull();
    expect(within(play).getByRole('radio', { name: 'D12 optics' }).getAttribute('aria-checked')).toBe('true');
    expect(play.querySelector('.nat-code-file code')?.textContent).toBe('OpticsStackView.swift');
    const rowsAfterSwitch = [...telem.querySelectorAll('.nat-telem-row')].map((r) => r.textContent ?? '');

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1200);
    });
    expect(play.querySelector('.nat-device-pill')?.textContent?.trim() ?? '').not.toContain(SWIFT_CONFIG.securityTarget.actionDone);
    expect([...telem.querySelectorAll('.nat-telem-row')].map((r) => r.textContent ?? '')).toEqual(rowsAfterSwitch);

    /* Switch back to Workspace and confirm Security key stayed Active */
    fireEvent.click(within(dock).getByRole('button', { name: 'Workspace' }));
    expect(play.querySelector('.nat-hero-bento')).not.toBeNull();
    expect(play.querySelector('.nat-code-file code')?.textContent).toBe('WorkspaceView.swift');
    fireEvent.click(within(dock).getByRole('button', { name: 'Security' }));
    expect(play.querySelector('.nat-sec-top .badge')?.textContent).toBe('Active');
  });

  it('flips .nat-play-split to data-layout="wide" with frosted left nav rail on macOS Tahoe and Galaxy Tab S10', () => {
    window.history.replaceState(null, '', '/swift');
    const swiftView = render(<App />);
    const swiftPlay = swiftView.container.querySelector<HTMLElement>('#playground')!;
    const swiftSplit = swiftPlay.querySelector<HTMLElement>('.nat-play-split')!;
    expect(swiftSplit.getAttribute('data-layout')).toBe('split');
    expect(swiftPlay.querySelector('.nat-wide-rail')).toBeNull();

    fireEvent.click(within(swiftPlay).getByRole('radio', { name: 'macOS Tahoe' }));
    expect(swiftSplit.getAttribute('data-layout')).toBe('wide');
    expect(swiftPlay.querySelector('.nat-device-spec')?.textContent).toBe('macOS Tahoe · 1440 x 900 · 16:10');
    expect(swiftPlay.querySelector('.nat-device-dock')).toBeNull();
    const macRail = swiftPlay.querySelector<HTMLElement>('.nat-wide-rail')!;
    expect(macRail).not.toBeNull();
    fireEvent.click(within(macRail).getByRole('button', { name: 'Optics' }));
    expect(swiftPlay.querySelector('.nat-optics-stack')).not.toBeNull();
    expect(swiftPlay.querySelector('.nat-code-file code')?.textContent).toBe('OpticsStackView.swift');
    cleanup();

    window.history.replaceState(null, '', '/kotlin');
    const ktView = render(<App />);
    const ktPlay = ktView.container.querySelector<HTMLElement>('#playground')!;
    const ktSplit = ktPlay.querySelector<HTMLElement>('.nat-play-split')!;
    expect(ktSplit.getAttribute('data-layout')).toBe('split');

    fireEvent.click(within(ktPlay).getByRole('radio', { name: 'Galaxy Tab S10' }));
    expect(ktSplit.getAttribute('data-layout')).toBe('wide');
    expect(ktPlay.querySelector('.nat-device-spec')?.textContent).toBe('Galaxy Tab S10 · 1280 x 800 · 16:10');
    const tabRail = ktPlay.querySelector<HTMLElement>('.nat-wide-rail')!;
    expect(tabRail).not.toBeNull();
    fireEvent.click(within(tabRail).getByRole('button', { name: 'Security' }));
    expect(ktPlay.querySelector('.nat-sec-card')).not.toBeNull();
    expect(ktPlay.querySelector('.nat-code-file code')?.textContent).toBe('SecurityActionSheet.kt');
  });

  it('filters Workspace rows with CommandPill and toggles row confirmation state + telemetry', () => {
    window.history.replaceState(null, '', '/swift');
    const { container } = render(<App />);
    const play = container.querySelector<HTMLElement>('#playground')!;

    expect(play.querySelectorAll('.nat-wrow')).toHaveLength(3);

    fireEvent.click(within(play).getByRole('button', { name: 'Active (2)' }));
    expect(play.querySelectorAll('.nat-wrow')).toHaveLength(2);
    expect(container.querySelector('#haptic-telemetry .nat-telem-row')?.textContent).toContain('detent');

    fireEvent.click(within(play).getByRole('button', { name: 'Review (1)' }));
    expect(play.querySelectorAll('.nat-wrow')).toHaveLength(1);

    fireEvent.click(within(play).getByRole('button', { name: 'All (3)' }));
    expect(play.querySelectorAll('.nat-wrow')).toHaveLength(3);

    const firstRow = play.querySelector<HTMLButtonElement>('.nat-wrow')!;
    expect(firstRow.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(firstRow);
    expect(firstRow.getAttribute('aria-pressed')).toBe('true');
    expect(firstRow.classList.contains('is-confirmed')).toBe(true);
    expect(firstRow.textContent).toContain('Synced');
    expect(container.querySelector('#haptic-telemetry .nat-telem-row')?.textContent).toContain('tap');

    fireEvent.click(firstRow);
    expect(firstRow.getAttribute('aria-pressed')).toBe('false');
    expect(firstRow.textContent).not.toContain('Synced');
  });

  it('runs Security ActionButton through success and simulated error shake states', async () => {
    vi.useFakeTimers();
    window.history.replaceState(null, '', '/swift');
    const { container } = render(<App />);
    const play = container.querySelector<HTMLElement>('#playground')!;

    fireEvent.click(within(play).getByRole('radio', { name: 'Security flow' }));
    const actionBtn = play.querySelector<HTMLButtonElement>('button.action-btn')!;
    expect(actionBtn.dataset.state).toBe('idle');

    /* Success path */
    fireEvent.click(actionBtn);
    expect(actionBtn.dataset.state).toBe('pending');
    expect(actionBtn.getAttribute('aria-busy')).toBe('true');

    await act(async () => {
      await vi.advanceTimersByTimeAsync(700);
    });
    expect(actionBtn.dataset.state).toBe('success');
    expect(actionBtn.textContent).toContain(SWIFT_CONFIG.securityTarget.actionDone);
    expect(play.querySelector('.nat-sec-top .badge')?.textContent).toBe('Rotated');
    expect(container.querySelector('#haptic-telemetry .nat-telem-row')?.textContent).toContain('success');

    /* Allow ActionButton auto-reset back to idle */
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1500);
    });
    expect(actionBtn.dataset.state).toBe('idle');

    /* Simulated error shake path */
    const errorSwitch = within(play).getByLabelText('Simulate error');
    fireEvent.click(errorSwitch);
    expect(play.querySelector('.nat-sec-well .badge')?.textContent).toBe('Reject');

    fireEvent.click(actionBtn);
    expect(actionBtn.dataset.state).toBe('pending');

    await act(async () => {
      await vi.advanceTimersByTimeAsync(700);
    });
    expect(actionBtn.dataset.state).toBe('error');
    expect(actionBtn.textContent).toContain(SWIFT_CONFIG.securityTarget.actionError);
    expect(play.querySelector('[role="alert"]')?.textContent).toBe(SWIFT_CONFIG.securityTarget.actionError);
    expect(container.querySelector('#haptic-telemetry .nat-telem-row')?.textContent).toContain('error');
  });

  it('handles HoldButton early-release "Hold longer", full 900ms revoke, and Reset', () => {
    vi.useFakeTimers();
    window.history.replaceState(null, '', '/react-native');
    const { container } = render(<App />);
    const play = container.querySelector<HTMLElement>('#playground')!;

    fireEvent.click(within(play).getByRole('radio', { name: 'Security flow' }));
    const holdBtn = play.querySelector<HTMLButtonElement>('button.hold-btn')!;

    /* Early release (< 900ms) shows "Hold longer" and logs warning */
    fireEvent.pointerDown(holdBtn, { button: 0, clientX: 20, clientY: 16 });
    act(() => {
      vi.advanceTimersByTime(320);
    });
    fireEvent.pointerUp(holdBtn);
    expect(holdBtn.dataset.state).toBe('short');
    expect(holdBtn.textContent).toContain('Hold longer');
    expect(play.querySelector('.nat-sec-top .badge')?.textContent).toBe('Active');
    expect(play.querySelector('.nat-sec-reset-row')).toBeNull();
    expect(container.querySelector('#haptic-telemetry .nat-telem-row')?.textContent).toContain('warning');

    /* Full 900ms hold confirms revoke and reveals Reset */
    fireEvent.pointerDown(holdBtn, { button: 0, clientX: 20, clientY: 16 });
    act(() => {
      vi.advanceTimersByTime(960);
    });
    expect(holdBtn.dataset.state).toBe('confirmed');
    expect(holdBtn.dataset.confirmed).toBe('true');
    expect(play.querySelector('.nat-sec-top .badge')?.textContent).toBe('Revoked');

    const resetBtn = within(play).getByRole('button', { name: 'Reset' });
    fireEvent.click(resetBtn);
    expect(play.querySelector('.nat-sec-top .badge')?.textContent).toBe('Active');
    expect(play.querySelector('.nat-sec-reset-row')).toBeNull();
    expect(play.querySelector<HTMLButtonElement>('button.hold-btn')?.dataset.state).toBe('idle');
  });

  it('cancels pending Security ActionButton timers cleanly when switching scenarios mid-flight', async () => {
    vi.useFakeTimers();
    window.history.replaceState(null, '', '/swift');
    const { container } = render(<App />);
    const play = container.querySelector<HTMLElement>('#playground')!;
    const telem = container.querySelector<HTMLElement>('#haptic-telemetry')!;

    fireEvent.click(within(play).getByRole('radio', { name: 'Security flow' }));
    const actionBtn = play.querySelector<HTMLButtonElement>('button.action-btn')!;
    fireEvent.click(actionBtn);
    expect(actionBtn.dataset.state).toBe('pending');

    /* Switch scenario before the 650ms async action resolves */
    fireEvent.click(within(play).getByRole('radio', { name: 'Workspace' }));
    const rowsAfterSwitch = [...telem.querySelectorAll('.nat-telem-row')].map((r) => r.textContent ?? '');

    await act(async () => {
      await vi.advanceTimersByTimeAsync(1200);
    });

    /* No leaked FeedbackPill or success/error telemetry onto Workspace */
    const pill = play.querySelector<HTMLElement>('.nat-device-pill');
    expect(pill?.textContent?.trim() ?? '').not.toContain(SWIFT_CONFIG.securityTarget.actionDone);
    const rowsAfterWait = [...telem.querySelectorAll('.nat-telem-row')].map((r) => r.textContent ?? '');
    expect(rowsAfterWait).toEqual(rowsAfterSwitch);
    expect(rowsAfterWait.some((t) => t.includes('success') || t.includes('error'))).toBe(false);

    /* Returning to Security flow leaves key Active (unmutated) */
    fireEvent.click(within(play).getByRole('radio', { name: 'Security flow' }));
    expect(play.querySelector('.nat-sec-top .badge')?.textContent).toBe('Active');
  });

  it('cancels pending HoldButton timers on mid-hold scenario switch and stays usable on return', () => {
    vi.useFakeTimers();
    window.history.replaceState(null, '', '/react-native');
    const { container } = render(<App />);
    const play = container.querySelector<HTMLElement>('#playground')!;
    const telem = container.querySelector<HTMLElement>('#haptic-telemetry')!;

    fireEvent.click(within(play).getByRole('radio', { name: 'Security flow' }));
    const holdBtn = play.querySelector<HTMLButtonElement>('button.hold-btn')!;
    fireEvent.pointerDown(holdBtn, { button: 0, clientX: 20, clientY: 16 });
    act(() => {
      vi.advanceTimersByTime(150);
    });

    /* Switch scenario mid-hold */
    fireEvent.click(within(play).getByRole('radio', { name: 'Workspace' }));
    const countAfterSwitch = telem.querySelectorAll('.nat-telem-row').length;

    act(() => {
      vi.advanceTimersByTime(1000);
    });

    /* No leaked "Hold longer" pill or Hold 25%/50%/75% tick telemetry onto Workspace */
    const pill = play.querySelector<HTMLElement>('.nat-device-pill');
    expect(pill?.textContent?.trim() ?? '').not.toContain('Hold longer');
    const rowsAfterWait = [...telem.querySelectorAll('.nat-telem-row')].map((r) => r.textContent ?? '');
    expect(rowsAfterWait).toHaveLength(countAfterSwitch);
    expect(rowsAfterWait.some((t) => t.includes('tick') || t.includes('warning'))).toBe(false);

    /* Switching back to Security flow: HoldButton is not stuck and revokes cleanly on full 900ms hold */
    fireEvent.click(within(play).getByRole('radio', { name: 'Security flow' }));
    const freshHold = play.querySelector<HTMLButtonElement>('button.hold-btn')!;
    fireEvent.pointerDown(freshHold, { button: 0, clientX: 20, clientY: 16 });
    act(() => {
      vi.advanceTimersByTime(960);
    });
    expect(freshHold.dataset.confirmed).toBe('true');
    expect(play.querySelector('.nat-sec-top .badge')?.textContent).toBe('Revoked');
  });

  it('fires all 6 Haptic Matrix pads into Haptic Telemetry and clears cleanly', () => {
    window.history.replaceState(null, '', '/kotlin');
    const { container } = render(<App />);
    const matrix = container.querySelector<HTMLElement>('#haptic-matrix')!;
    const telem = container.querySelector<HTMLElement>('#haptic-telemetry')!;

    const clearBtn = within(telem).getByRole('button', { name: 'Clear' }) as HTMLButtonElement;
    expect(clearBtn.disabled).toBe(true);
    expect(telem.textContent).toContain('Tap any control above');

    const pads = [...matrix.querySelectorAll<HTMLButtonElement>('.nat-haptic-btn')];
    expect(pads).toHaveLength(6);

    for (let i = 0; i < KOTLIN_CONFIG.haptics.length; i++) {
      const spec = KOTLIN_CONFIG.haptics[i];
      fireEvent.click(pads[i]);
      const latest = telem.querySelector('.nat-telem-row')!;
      expect(latest.textContent).toContain(spec.pattern);
      expect(latest.textContent).toContain(spec.api);
    }

    /* Telemetry caps at the 5 most recent events */
    expect(telem.querySelectorAll('.nat-telem-row')).toHaveLength(5);
    expect(clearBtn.disabled).toBe(false);

    fireEvent.click(clearBtn);
    expect(telem.querySelectorAll('.nat-telem-row')).toHaveLength(0);
    expect(telem.textContent).toContain('Tap any control above');
    expect(clearBtn.disabled).toBe(true);
  });

  it('toggles GlassWell Z0 top-level versus Nested in Z1 placement', () => {
    window.history.replaceState(null, '', '/swift');
    const { container } = render(<App />);
    const surfaces = container.querySelector<HTMLElement>('#surfaces')!;

    expect(surfaces.querySelector('.nat-surf-nested-outer')).toBeNull();
    expect(surfaces.textContent).toContain('Top-level well');
    expect(surfaces.textContent).toContain('--glass-well');

    fireEvent.click(within(surfaces).getByRole('radio', { name: 'Nested in Z1' }));
    expect(surfaces.querySelector('.nat-surf-nested-outer')).not.toBeNull();
    expect(surfaces.textContent).toContain('Nested well');
    expect(surfaces.textContent).toContain('r = 12px');

    fireEvent.click(within(surfaces).getByRole('radio', { name: 'Z0 top-level' }));
    expect(surfaces.querySelector('.nat-surf-nested-outer')).toBeNull();
    expect(surfaces.textContent).toContain('Top-level well');
  });

  it('contains zero em dashes across all Native showcase sources, routes, distribute, and docs/native.md', () => {
    const files = [
      '../src/native/types.ts',
      '../src/native/pages.ts',
      '../src/native/NativeStage.tsx',
      '../src/native/native.css',
      '../src/native/SwiftPage.tsx',
      '../src/native/ReactNativePage.tsx',
      '../src/native/KotlinPage.tsx',
      '../src/data/routes.json',
      '../src/chapters/pages/distribute.tsx',
      '../../docs/native.md',
    ];
    for (const rel of files) {
      const content = fs.readFileSync(path.resolve(__dirname, rel), 'utf8');
      expect(content.includes(EM_DASH), rel).toBe(false);
    }
  });
});
