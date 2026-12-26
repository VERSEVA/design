/**
 * Pure, React-free helpers for table column alignment, widths, and row grouping.
 * Server-importable (zero 'use client').
 */

export type TableAlign = 'left' | 'center' | 'right';
export type TableLayout = 'auto' | 'fixed';

export interface TableColumnAlignInput {
  readonly align?: TableAlign;
  readonly numeric?: boolean;
}

/**
 * Resolves the effective logical alignment for a table column (both <th> and <td>):
 * explicit `align` wins, else `numeric` defaults to 'right', else `tableAlign` ('left').
 */
export function resolveColumnAlign(
  col: TableColumnAlignInput,
  tableAlign: TableAlign = 'left',
): TableAlign {
  if (col.align === 'left' || col.align === 'center' || col.align === 'right') {
    return col.align;
  }
  if (col.numeric) return 'right';
  return tableAlign;
}

/** Formats a column width prop (number -> px, non-empty string trimmed) or returns undefined. */
export function formatColumnWidth(width?: string | number): string | undefined {
  if (typeof width === 'number') {
    return Number.isFinite(width) && width > 0 ? `${width}px` : undefined;
  }
  if (typeof width === 'string') {
    const trimmed = width.trim();
    return trimmed.length > 0 ? trimmed : undefined;
  }
  return undefined;
}

/** Returns flattened rows from `groups` when provided, otherwise `rows`. */
export function flattenTableRows<T>(
  rows?: readonly T[],
  groups?: readonly { readonly rows: readonly T[] }[],
): readonly T[] {
  if (groups !== undefined) {
    return groups.flatMap((g) => g.rows);
  }
  return rows ?? [];
}
