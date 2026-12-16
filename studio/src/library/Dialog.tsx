// Library detail surface: wraps VERSEVA's native <Modal> on desktop and <Sheet> on phone,
// carrying 44px Close control, native <dialog> focus return, and Split-End action footers
// (Close .btn-secondary in .ft-start, downloads in .ft-end).
import { useSyncExternalStore, type ReactNode } from 'react';
import { Modal } from '../../../react/modal';
import { Sheet } from '../../../react/sheet';

const PHONE = '(max-width: 760px)';
export function useMedia(q: string): boolean {
  return useSyncExternalStore(
    (l) => { const m = window.matchMedia(q); m.addEventListener?.('change', l); return () => m.removeEventListener?.('change', l); },
    () => window.matchMedia(q).matches,
    () => false,
  );
}

export interface DialogProps { title: string; onClose: () => void; children: ReactNode; footer?: ReactNode; size?: 'md' | 'lg' }

export function Dialog({ title, onClose, children, footer, size = 'md' }: DialogProps) {
  const phone = useMedia(PHONE);
  const closeBtn = footer ? (
    <button type="button" className="btn btn-secondary sm" onClick={onClose}>Close</button>
  ) : undefined;
  const cls = `lib-dialog lib-dialog-${size}`;

  if (phone) {
    return (
      <Sheet open onClose={onClose} title={title} footerStart={closeBtn} footer={footer} className={cls}>
        {children}
      </Sheet>
    );
  }
  return (
    <Modal open onClose={onClose} title={title} footerStart={closeBtn} footer={footer} className={cls}>
      {children}
    </Modal>
  );
}
