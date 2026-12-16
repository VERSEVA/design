'use client';
import * as React from 'react';
import { cx } from './cx';
import { DATA_TABLE_LABELS, type DataTableLabels } from './labels';

export type { DataTableLabels } from './labels';
export {
  /** @deprecated Import from './labels'. Read from this client file, a server component gets a client reference, not the values. */
  DATA_TABLE_LABELS,
};

export type SortDirection = 'ascending' | 'descending';

export interface DataTableSort {
  key: string;
  direction: SortDirection;
}

export interface DataTableColumn<T> {
  key: string;
  header: React.ReactNode;
  /** Accessible column label when `header` is not plain text. */
  headerLabel?: string;
  cell: (row: T) => React.ReactNode;
  sortable?: boolean;
  /** Right-aligns with tabular numerals (.num). */
  numeric?: boolean;
}

export interface BulkBarProps {
  count: number;
  /** Overrides the default "<n> selected" count readout. */
  label?: string;
  /** Action buttons rendered inside .bulkbar. */
  children?: React.ReactNode;
  onClear?: () => void;
  clearLabel?: string;
  busy?: boolean;
  /** Number of rows on the current page (used with totalMatching to render .bulkscope). */
  pageCount?: number;
  /** Number of rows selected on the current page (distinguishes cross-page selection from full-page selection). */
  selectedOnPage?: number;
  /** Total matching rows across all pages. */
  totalMatching?: number;
  allMatchingSelected?: boolean;
  onSelectAllMatching?: () => void;
  onClearScope?: () => void;
  labels?: Partial<DataTableLabels>;
  className?: string;
}

export interface DataTableProps<T> {
  columns: readonly DataTableColumn<T>[];
  rows: readonly T[];
  getRowId: (row: T) => string;
  /** Accessible row name for selection checkboxes; defaults to getRowId(row). */
  getRowLabel?: (row: T) => string;
  caption?: string;
  /** Visually hides the caption while keeping it for screen readers. Default true. */
  captionHidden?: boolean;
  sort?: DataTableSort | null;
  onSortChange?: (sort: DataTableSort) => void;
  /** Sticky header wrapper: true adds .pin, 'box' adds .pin.box capped scroller. */
  pin?: boolean | 'box';
  selectable?: boolean;
  selectedIds?: ReadonlySet<string> | readonly string[];
  onSelectionChange?: (selected: string[]) => void;
  /** Total rows matching the current filter across all pages (enables .bulkscope). */
  totalMatching?: number;
  allMatchingSelected?: boolean;
  onSelectAllMatching?: () => void;
  onClearScope?: () => void;
  /** Action buttons rendered in the sticky .bulkbar when rows are selected. */
  bulkActions?: React.ReactNode;
  bulkBusy?: boolean;
  empty?: React.ReactNode;
  labels?: Partial<DataTableLabels>;
  className?: string;
}

/**
 * Sticky floating bulk action bar (.bulkbar) with optional page-vs-all-matching
 * scope confirmation bar (.bulkscope).
 */
export function BulkBar({
  count, label, children, onClear, clearLabel, busy = false,
  pageCount, selectedOnPage, totalMatching, allMatchingSelected = false, onSelectAllMatching, onClearScope,
  labels, className,
}: BulkBarProps) {
  const L: DataTableLabels = { ...DATA_TABLE_LABELS, ...labels };
  const pageSelected = selectedOnPage ?? count;
  const allPageSelected = typeof pageCount === 'number' && pageCount > 0 && pageSelected === pageCount;
  const showScope = count > 0
    && typeof pageCount === 'number'
    && typeof totalMatching === 'number'
    && totalMatching > pageCount
    && (allMatchingSelected || allPageSelected)
    && Boolean(onSelectAllMatching || allMatchingSelected);

  return (
    <>
      {showScope && (
        <div className="bulkscope" role="status" aria-live="polite">
          {allMatchingSelected ? (
            <>
              <span><b>{L.allMatchingSelected(totalMatching)}</b></span>
              {(onClearScope ?? onClear) && (
                <button type="button" className="bulkscope-btn" onClick={onClearScope ?? onClear}>
                  {clearLabel ?? L.clearSelection}
                </button>
              )}
            </>
          ) : (
            <>
              <span>{L.allPageSelected(pageCount)}</span>
              {onSelectAllMatching && (
                <button type="button" className="bulkscope-btn" onClick={onSelectAllMatching}>
                  {L.selectAllMatching(totalMatching)}
                </button>
              )}
            </>
          )}
        </div>
      )}
      <div
        className={cx('bulkbar', className)}
        role="region"
        aria-label={label ?? L.selected(count)}
        aria-busy={busy || undefined}
        hidden={count === 0}
      >
        <span className="count">{label ?? L.selected(count)}</span>
        {children}
        {onClear && (
          <button type="button" className="btn btn-ghost sm" onClick={onClear}>
            {clearLabel ?? L.clearSelection}
          </button>
        )}
      </div>
    </>
  );
}

/**
 * Data table (.table) inside a horizontal scroll wrapper (.table-wrap), with optional
 * sticky headers (.pin / .pin.box), sortable <button> column headers wired to aria-sort,
 * row selection (.pick) with indeterminate header checkbox, and integrated BulkBar + .bulkscope.
 */
export function DataTable<T>({
  columns, rows, getRowId, getRowLabel, caption, captionHidden = true,
  sort, onSortChange, pin = false, selectable = false, selectedIds, onSelectionChange,
  totalMatching, allMatchingSelected = false, onSelectAllMatching, onClearScope,
  bulkActions, bulkBusy = false, empty, labels, className,
}: DataTableProps<T>) {
  const L: DataTableLabels = { ...DATA_TABLE_LABELS, ...labels };
  const uid = React.useId();
  const headerChkRef = React.useRef<HTMLInputElement>(null);

  const selectedSet = React.useMemo(
    () => (selectedIds instanceof Set ? selectedIds : new Set(selectedIds ?? [])),
    [selectedIds],
  );
  const rowIds = React.useMemo(() => rows.map(getRowId), [rows, getRowId]);
  const selectedOnPage = React.useMemo(
    () => rowIds.filter((id) => selectedSet.has(id)).length,
    [rowIds, selectedSet],
  );
  const allSelected = rowIds.length > 0 && selectedOnPage === rowIds.length;
  const someSelected = selectedOnPage > 0 && !allSelected;

  React.useEffect(() => {
    if (headerChkRef.current) headerChkRef.current.indeterminate = someSelected;
  }, [someSelected]);

  const toggleAll = () => {
    if (!onSelectionChange) return;
    if (allSelected) {
      const pageSet = new Set(rowIds);
      onSelectionChange([...selectedSet].filter((id) => !pageSet.has(id)));
    } else {
      const next = new Set(selectedSet);
      for (const id of rowIds) next.add(id);
      onSelectionChange([...next]);
    }
  };

  const toggleRow = (id: string) => {
    if (!onSelectionChange) return;
    const next = new Set(selectedSet);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    onSelectionChange([...next]);
  };

  const toggleSort = (key: string) => {
    if (!onSortChange) return;
    const nextDir: SortDirection = sort?.key === key && sort.direction === 'ascending' ? 'descending' : 'ascending';
    onSortChange({ key, direction: nextDir });
  };

  const totalCount = allMatchingSelected && typeof totalMatching === 'number' ? totalMatching : selectedSet.size;
  const wrapClass = cx('table-wrap', pin && 'pin', pin === 'box' && 'box', className);

  return (
    <>
      <div className={wrapClass}>
        <table className="table">
          {caption && <caption className={captionHidden ? 'sr-only' : undefined}>{caption}</caption>}
          <thead>
            <tr>
              {selectable && (
                <th scope="col" className="pick">
                  <label htmlFor={`${uid}-all`}>
                    <input
                      ref={headerChkRef}
                      id={`${uid}-all`}
                      type="checkbox"
                      className="chk"
                      checked={allSelected}
                      disabled={rows.length === 0}
                      aria-label={L.selectAll}
                      onChange={toggleAll}
                    />
                  </label>
                </th>
              )}
              {columns.map((col) => {
                const isSorted = sort?.key === col.key;
                const ariaSort: 'ascending' | 'descending' | 'none' | undefined = col.sortable
                  ? (isSorted ? sort.direction : 'none')
                  : undefined;
                const glyph = isSorted ? (sort.direction === 'ascending' ? '↑' : '↓') : '↕';
                return (
                  <th
                    key={col.key}
                    scope="col"
                    className={col.numeric ? 'num' : undefined}
                    aria-sort={ariaSort}
                  >
                    {col.sortable && onSortChange ? (
                      <button
                        type="button"
                        className="btn btn-ghost sm"
                        aria-label={col.headerLabel}
                        onClick={() => toggleSort(col.key)}
                      >
                        <span>{col.header}</span>
                        <span aria-hidden="true">{glyph}</span>
                      </button>
                    ) : col.header}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length + (selectable ? 1 : 0)}>
                  {empty ?? <div className="empty"><b>{L.empty}</b></div>}
                </td>
              </tr>
            ) : rows.map((row) => {
              const id = getRowId(row);
              const checked = selectedSet.has(id);
              const rowLabel = getRowLabel ? getRowLabel(row) : id;
              return (
                <tr key={id} aria-selected={selectable ? (checked ? true : undefined) : undefined}>
                  {selectable && (
                    <td className="pick">
                      <label htmlFor={`${uid}-r-${id}`}>
                        <input
                          id={`${uid}-r-${id}`}
                          type="checkbox"
                          className="chk"
                          checked={checked}
                          aria-label={L.selectRow(rowLabel)}
                          onChange={() => toggleRow(id)}
                        />
                      </label>
                    </td>
                  )}
                  {columns.map((col) => (
                    <td key={col.key} className={col.numeric ? 'num' : undefined}>
                      {col.cell(row)}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {selectable && bulkActions !== undefined && (
        <BulkBar
          count={totalCount}
          pageCount={rows.length}
          selectedOnPage={selectedOnPage}
          totalMatching={totalMatching}
          allMatchingSelected={allMatchingSelected}
          onSelectAllMatching={onSelectAllMatching}
          onClearScope={onClearScope}
          onClear={() => {
            onClearScope?.();
            onSelectionChange?.([]);
          }}
          busy={bulkBusy}
          labels={L}
        >
          {bulkActions}
        </BulkBar>
      )}
    </>
  );
}
