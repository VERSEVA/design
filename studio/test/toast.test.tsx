import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, fireEvent, screen, act } from '@testing-library/react';
import * as React from 'react';
import { ToastProvider, useToast } from '../../react/toast';

/* One toast at a time in a polite live region; the dismiss button and the ~2.4s timer
   both clear it. Fake timers keep the timeout deterministic. */
function Trigger({ text, tone }: { text: string; tone?: 'ok' | 'err' }) {
  const toast = useToast();
  return <button onClick={() => toast(text, tone)}>show {text}</button>;
}

const mount = () =>
  render(
    <ToastProvider>
      <Trigger text="Quote issued." />
      <Trigger text="Blocked: ruling open." tone="err" />
    </ToastProvider>,
  );

afterEach(() => {
  vi.useRealTimers();
});

describe('ToastProvider / useToast', () => {
  it('keeps persistent visual wrapper and polite/alert live regions mounted with no toast until shown', () => {
    const { container } = mount();
    const wrap = container.querySelector('.toastwrap')!;
    expect(wrap.getAttribute('role')).toBeNull();
    expect(container.querySelector('.toast')).toBeNull();
    const status = screen.getByRole('status');
    expect(status.className).toBe('sr-only');
    expect(status.getAttribute('aria-live')).toBe('polite');
    expect(status.textContent).toBe('');
    expect(screen.getByRole('alert').textContent).toBe('');
  });

  it('shows the message with its tone class and announces non-err text only in the polite status region', () => {
    const { container } = mount();
    fireEvent.click(screen.getByText('show Quote issued.'));
    const region = screen.getByRole('status');
    expect(region.getAttribute('aria-live')).toBe('polite');
    expect(region.textContent).toBe('Quote issued.');
    expect(screen.getByRole('alert').textContent).toBe('');
    const toast = container.querySelector('.toastwrap .toast')!;
    expect(toast.className).toBe('toast ok');
    expect(toast.textContent).toContain('Quote issued.');
  });

  it('announces an error toast strictly in the alert region without duplicating in status', () => {
    const { container } = mount();
    fireEvent.click(screen.getByText('show Blocked: ruling open.'));
    expect(screen.getByRole('status').textContent).toBe('');
    expect(screen.getByRole('alert').textContent).toBe('Blocked: ruling open.');
    const toast = container.querySelector('.toastwrap .toast')!;
    expect(toast.className).toBe('toast err');
    expect(toast.textContent).toContain('Blocked: ruling open.');
  });

  it('removes the toast when Dismiss is clicked', () => {
    const { container } = mount();
    fireEvent.click(screen.getByText('show Quote issued.'));
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
    expect(container.querySelector('.toast')).toBeNull();
    expect(screen.queryByText('Quote issued.')).toBeNull();
  });

  it('hides an ok toast after the 5s timeout (fake timers)', () => {
    vi.useFakeTimers();
    const { container } = mount();
    fireEvent.click(screen.getByText('show Quote issued.'));
    act(() => vi.advanceTimersByTime(4999));
    expect(screen.getByRole('status').textContent).toBe('Quote issued.');
    act(() => vi.advanceTimersByTime(1));
    expect(container.querySelector('.toast')).toBeNull();
    expect(screen.getByRole('status').textContent).toBe('');
  });

  it('queues incoming toasts FIFO and keeps error toasts persistent until dismissed', () => {
    vi.useFakeTimers();
    const { container } = mount();
    fireEvent.click(screen.getByText('show Quote issued.'));
    act(() => vi.advanceTimersByTime(2000));
    fireEvent.click(screen.getByText('show Blocked: ruling open.'));
    expect(screen.getAllByRole('status')).toHaveLength(1);
    expect(screen.getByRole('status').textContent).toBe('Quote issued.');
    act(() => vi.advanceTimersByTime(3000));
    expect(screen.getByRole('status').textContent).toBe('');
    expect(screen.getByRole('alert').textContent).toBe('Blocked: ruling open.');
    act(() => vi.advanceTimersByTime(10_000));
    expect(screen.getByRole('alert').textContent).toBe('Blocked: ruling open.');
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
    expect(container.querySelector('.toast')).toBeNull();
  });

  it('dismisses on Escape unless a modal is open', () => {
    const { container } = mount();
    fireEvent.click(screen.getByText('show Quote issued.'));
    const dlg = document.createElement('dialog');
    dlg.setAttribute('open', '');
    document.body.appendChild(dlg);
    try {
      fireEvent.keyDown(document, { key: 'Escape' });
      expect(container.querySelector('.toast')).not.toBeNull();
    } finally {
      dlg.remove();
    }
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(container.querySelector('.toast')).toBeNull();
  });

  it('clears its pending timer on unmount', () => {
    vi.useFakeTimers();
    const { unmount } = mount();
    fireEvent.click(screen.getByText('show Quote issued.'));
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});
