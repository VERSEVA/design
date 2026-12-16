// Mode: one icon button toggling dark and light with a crisp resolved Sun/Moon icon
// (System mode is selectable inside ColorPanel). Drawn from <html data-theme> before first paint.
import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import fs from 'node:fs';
import path from 'node:path';
import { App } from '../src/App';
import { applyTheme, initTheme } from '../src/theme';

const css = fs.readFileSync(path.resolve(__dirname, '../src/studio.css'), 'utf8');
const modeBtn = () => document.querySelector<HTMLButtonElement>('button.modebtn')!;

describe('mode button', () => {
  beforeEach(() => {
    localStorage.clear();
    window.history.replaceState(null, '', '/');
    delete document.documentElement.dataset.mode;
    delete document.documentElement.dataset.theme;
  });

  it('toggles cleanly between light and dark and names the current and next mode', async () => {
    localStorage.setItem('verseva-theme', 'light');
    initTheme();
    render(<App />);
    await act(async () => {});
    const seen: string[] = [];
    for (let i = 0; i < 3; i++) {
      seen.push(modeBtn().getAttribute('aria-label')!);
      await act(async () => { fireEvent.click(modeBtn()); });
    }
    expect(seen).toEqual([
      'Theme: light. Switch to dark',
      'Theme: dark. Switch to light',
      'Theme: light. Switch to dark',
    ]);
    expect(localStorage.getItem('verseva-theme')).toBe('dark');
    expect(document.documentElement.dataset.mode).toBe('dark');
  });

  it('announces each change politely', async () => {
    applyTheme({ brand: '', mode: 'dark' });
    render(<App />);
    await act(async () => { fireEvent.click(modeBtn()); });
    const live = screen.getByText('Theme: light');
    expect(live.getAttribute('role')).toBe('status');
    expect(live.getAttribute('aria-live')).toBe('polite');
  });

  it('carries resolved Sun and Moon icons drawn from <html data-theme>, with a 44px hit area', () => {
    render(<App />);
    expect(modeBtn().querySelector('svg.mi-light')).not.toBeNull();
    expect(modeBtn().querySelector('svg.mi-dark')).not.toBeNull();
    expect(css).toContain(':root[data-theme="light"] .modebtn .mi-light { display: block; }');
    expect(css).toContain(':root:not([data-theme="light"]) .modebtn .mi-dark { display: block; }');
    expect(css).toMatch(/\.studio-head \.ibtn \{[^}]*width: 44px; height: 44px;/);
    expect(document.querySelector('.studio-head .seg, .studio-head .fchip')).toBeNull();
  });
});
