'use client';
import * as React from 'react';
import { cx } from './cx';
import { PAGINATION_LABELS, type PaginationLabels } from './labels';

export type { PaginationLabels } from './labels';
export {
  /** @deprecated Import from './labels'. Read from this client file, a server component gets a client reference, not the values. */
  PAGINATION_LABELS,
};

export interface PaginationProps {
  /** 1-indexed current page. */
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  /** Number of sibling page numbers shown on each side of current. Default 1. */
  siblingCount?: number;
  labels?: Partial<PaginationLabels>;
  className?: string;
}

const PREV_ICON = (
  <svg className="icon-dir" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <path d="M10 3.5L5.5 8 10 12.5" />
  </svg>
);

const NEXT_ICON = (
  <svg className="icon-dir" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <path d="M6 3.5L10.5 8 6 12.5" />
  </svg>
);

function buildPages(current: number, total: number, siblings: number): (number | 'ellipsis-start' | 'ellipsis-end')[] {
  if (total <= 1) return [1];
  const minShown = siblings * 2 + 5;
  if (total <= minShown) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const left = Math.max(current - siblings, 2);
  const right = Math.min(current + siblings, total - 1);
  const showLeftDots = left > 2;
  const showRightDots = right < total - 1;
  const items: (number | 'ellipsis-start' | 'ellipsis-end')[] = [1];
  if (showLeftDots) items.push('ellipsis-start');
  else for (let p = 2; p < left; p++) items.push(p);
  for (let p = left; p <= right; p++) items.push(p);
  if (showRightDots) items.push('ellipsis-end');
  else for (let p = right + 1; p < total; p++) items.push(p);
  items.push(total);
  return items;
}

/**
 * Pagination bar (.pager) inside a named <nav> landmark: neutral active page
 * (aria-current="page"), directional Prev/Next controls, and deterministic ellipsis.
 */
export function Pagination({
  page, totalPages, onPageChange, siblingCount = 1, labels, className,
}: PaginationProps) {
  const L: PaginationLabels = { ...PAGINATION_LABELS, ...labels };
  const total = Math.max(1, Math.floor(totalPages));
  const safePage = Math.min(total, Math.max(1, Math.floor(page)));
  const items = buildPages(safePage, total, Math.max(0, Math.floor(siblingCount)));

  return (
    <nav className={cx('pager', className)} aria-label={L.nav}>
      <button
        type="button"
        aria-label={L.prev}
        disabled={safePage <= 1}
        onClick={() => onPageChange(safePage - 1)}
      >
        {PREV_ICON}
      </button>
      {items.map((item) => {
        if (typeof item !== 'number') {
          return <span key={item} aria-hidden="true">…</span>;
        }
        const active = item === safePage;
        return (
          <button
            key={item}
            type="button"
            aria-label={L.page(item)}
            aria-current={active ? 'page' : undefined}
            onClick={() => { if (!active) onPageChange(item); }}
          >
            {item}
          </button>
        );
      })}
      <button
        type="button"
        aria-label={L.next}
        disabled={safePage >= total}
        onClick={() => onPageChange(safePage + 1)}
      >
        {NEXT_ICON}
      </button>
    </nav>
  );
}
