import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent, screen } from '@testing-library/react';
import * as React from 'react';
import { Modal } from '../../react/modal';

const renderModal = (onClose = vi.fn()) => {
  render(
    <Modal open onClose={onClose} title="Delete project">
      <p>Body copy</p>
    </Modal>,
  );
  return onClose;
};

describe('Modal', () => {
  it('renders a native dialog named via aria-labelledby with a top-right Close button', () => {
    renderModal();
    const dialog = screen.getByRole('dialog', { name: 'Delete project' });
    expect(dialog.tagName).toBe('DIALOG');
    const titleId = dialog.getAttribute('aria-labelledby');
    expect(titleId).toBeTruthy();
    expect(document.getElementById(titleId!)?.textContent).toBe('Delete project');
    expect(screen.getByRole('button', { name: 'Close' })).toBeTruthy();
  });

  it('renders nothing when closed', () => {
    render(<Modal open={false} onClose={vi.fn()} title="Hidden">x</Modal>);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('calls onClose on Escape and Close button click', () => {
    const onClose = renderModal();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('ignores other keys', () => {
    const onClose = renderModal();
    fireEvent.keyDown(document, { key: 'Enter' });
    expect(onClose).not.toHaveBeenCalled();
  });

  it('calls onClose on backdrop click outside dialog rect but not on a click inside', () => {
    const onClose = renderModal();
    const dialog = screen.getByRole('dialog');
    vi.spyOn(dialog, 'getBoundingClientRect').mockReturnValue({
      left: 100, right: 500, top: 100, bottom: 400, width: 400, height: 300, x: 100, y: 100, toJSON() {},
    } as DOMRect);
    fireEvent.mouseDown(screen.getByText('Body copy'), { clientX: 200, clientY: 200 });
    fireEvent.click(screen.getByText('Body copy'), { clientX: 200, clientY: 200 });
    fireEvent.mouseDown(dialog, { clientX: 200, clientY: 200 });
    fireEvent.click(dialog, { clientX: 200, clientY: 200 });
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.mouseDown(dialog, { clientX: 20, clientY: 20 });
    fireEvent.click(dialog, { clientX: 20, clientY: 20 });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('moves focus into the dialog on open', () => {
    renderModal();
    const dialog = screen.getByRole('dialog');
    expect(dialog.contains(document.activeElement)).toBe(true);
  });

  it('delegates dirty close interception to onBeforeClose without calling window.confirm', () => {
    const confirmSpy = vi.spyOn(window, 'confirm');
    const onClose = vi.fn();
    const { rerender } = render(
      <Modal open onClose={onClose} title="Edit quote" dirty>
        <p>Body copy</p>
      </Modal>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(confirmSpy).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalledTimes(1);

    const onBeforeClose = vi.fn(() => false);
    rerender(
      <Modal open onClose={onClose} title="Edit quote" dirty onBeforeClose={onBeforeClose}>
        <p>Body copy</p>
      </Modal>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onBeforeClose).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
    confirmSpy.mockRestore();
  });
});
