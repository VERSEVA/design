import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import { App } from '../src/App';
import { navigate } from '../src/shell/router';

describe('studio shell', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/');
    localStorage.clear();
  });

  it('marks the active route with aria-current', () => {
    window.history.replaceState(null, '', '/foundations');
    render(<App />);
    const side = screen.getByRole('navigation', { name: 'Studio' });
    const link = side.querySelector('a[href="/foundations"]');
    expect(link?.getAttribute('aria-current')).toBe('page');
    expect(side.querySelector('a[href="/"]')?.getAttribute('aria-current')).toBeNull();
  });

  it('lists no page anchors in the sidebar (the On this page rail and the command bar carry them)', () => {
    window.history.replaceState(null, '', '/foundations');
    render(<App />);
    const side = screen.getByRole('navigation', { name: 'Studio' });
    expect(side.querySelector('a[href^="/foundations#"]')).toBeNull();
  });

  it('offers a mobile navigation drawer carrying pages, chapters, and current page sections', async () => {
    render(<App />);
    const btn = screen.getByRole('button', { name: 'Open navigation' });
    await act(async () => { btn.click(); });
    const dlg = document.querySelector('dialog.studio-navdrawer')!;
    expect(dlg).not.toBeNull();
    const hrefs = [...dlg.querySelectorAll('a')].map((a) => a.getAttribute('href'));
    expect(hrefs).toContain('/foundations');
    expect(hrefs).toContain('/widgets');
    expect(hrefs).toContain('/components');
    expect(hrefs).toContain('/gallery');
    expect(hrefs).not.toContain('/assets');
    expect(hrefs).not.toContain('/library');
  });

  it('focuses the page heading and sets the title after navigating', async () => {
    render(<App />);
    await act(async () => { navigate('/foundations'); });
    const h1 = screen.getByRole('heading', { level: 1 });
    expect(h1.textContent).toBe('Foundations');
    expect(document.activeElement).toBe(h1);
    expect(document.title).toBe('Foundations: color, type, radius and motion tokens');
  });

  it('contains the topbar lockup on narrow viewports so the wordmark never overlaps the search trigger', () => {
    render(<App />);
    const home = screen.getByRole('link', { name: 'VERSEVA Design home' });
    expect(home.classList.contains('lockup')).toBe(true);
    const css = fs.readFileSync(path.resolve(__dirname, '../src/studio.css'), 'utf8');
    expect(css).toMatch(/\.tbar-start\s*\{[^}]*overflow:\s*hidden/);
    expect(css).toMatch(/\.lockup\s*\{[^}]*overflow:\s*hidden/);
    expect(css).toMatch(/@media\s*\(max-width:\s*440px\)\s*\{[^}]*\.lockup b\s*\{\s*display:\s*none;?\s*\}/);
  });
});
