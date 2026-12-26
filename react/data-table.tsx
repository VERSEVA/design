'use client';
import * as React from 'react';
import { cx } from './cx';
import { MoreHorizontalIcon } from './icons';
import { DATA_TABLE_LABELS, type DataTableLabels } from './labels';
import { Menu, type MenuEntry } from './menu';
import {
  flattenTableRows,
  formatColumnWidth,
  resolveColumnAlign,
  type TableAlign,
  type TableLayout,
} from './table-state';

export type { DataTableLabels } from './labels';
export type { TableAlign, TableLayout } from './table-state';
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
  /** Explicit logical alignment applied to BOTH <th> and <td> ('left' | 'center' | 'right'). */
  align?: TableAlign;
  /** Optional explicit column width emitted via <colgroup> (number -> px, or CSS length string). */
  width?: string | number;
  /** Optional minimum column width applied to both <th> and <td>. */
  minWidth?: string | number;
  /** Prevents wrapping inside the column header and cells. */
  nowrap?: boolean;
}

export interface DataTableGroup<T> {
  key?: string;
  label: React.ReactNode;
  count?: React.ReactNode;
  rows: readonly T[];
}

export interface TableActionsProps {
  children?: React.ReactNode;
  /** Renders as a joined icon button group (.btn-group). Default true. */
  grouped?: boolean;
  /** Accessible group name (aria-label) when grouped. */
  label?: string;
  /** Trailing triple-dot overflow menu items rendered inside a Top Layer floating <Menu>. */
  more?: readonly MenuEntry[];
  /** Accessible label and tooltip for the trailing triple-dot overflow button. */
  moreLabel?: string;
  className?: string;
}

/** Keeps row action buttons together as a joined icon button group (.btn-group) with an optional trailing triple-dot overflow menu. */
export function TableActions({
  children,
  grouped = true,
  label,
  more,
  moreLabel = 'More actions',
  className,
}: TableActionsProps) {
  return (
    <div
      className={cx('table-actions', grouped && 'btn-group', className)}
      role={grouped ? 'group' : undefined}
      aria-label={grouped ? label : undefined}
    >
      {children}
      {more && more.length > 0 && (
        <Menu
          align="end"
          floating
          label={moreLabel}
          items={more}
          renderTrigger={(p) => (
            <button
              {...p}
              className="btn btn-ghost sm icon"
              aria-label={moreLabel}
              title={moreLabel}
            >
              <MoreHorizontalIcon size={15} />
            </button>
          )}
        />
      )}
    </div>
  );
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
  /** Flat row list (omit or leave empty when supplying `groups`). */
  rows?: readonly T[];
  /** Grouped sections sharing ONE table, ONE header, and unified column widths. */
  groups?: readonly DataTableGroup<T>[];
  getRowId: (row: T) => string;
  /** Accessible row name for selection checkboxes; defaults to getRowId(row). */
  getRowLabel?: (row: T) => string;
  caption?: string;
  /** Visually hides the caption while keeping it for screen readers. Default true. */
  captionHidden?: boolean;
  /** Default horizontal alignment for non-numeric columns without explicit `col.align`. Default 'left'. */
  align?: TableAlign;
  /** Table layout algorithm. Use 'fixed' with explicit column widths when stacking separate tables. */
  layout?: TableLayout;
  /** Minimum table width inside .table-wrap so fixed columns scroll horizontally on narrow viewports instead of crushing. */
  minWidth?: string | number;
  /** Collectively wraps header bar, table scroller, and footer inside .table-frame. Default true. */
  framed?: boolean;
  /** Optional title rendered in .table-frame-hd. */
  title?: React.ReactNode;
  /** Optional trailing metadata or controls rendered in .table-frame-hd. */
  meta?: React.ReactNode;
  /** Optional toolbar rendered in .table-frame-hd alongside title/meta. */
  toolbar?: React.ReactNode;
  /** Optional footer rendered in .table-frame-ft. */
  footer?: React.ReactNode;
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
 * Data table (.table) collectively wrapped inside .table-frame (opt out with framed={false})
 * and horizontal scroll wrapper (.table-wrap), with per-column logical alignment ('left' | 'center' | 'right'),
 * unified grouped <tbody class="table-group"> sections sharing one <thead> and column grid,
 * optional sticky headers (.pin / .pin.box), sortable <button> column headers wired to aria-sort,
 * row selection (.pick) with indeterminate header checkbox, and integrated BulkBar + .bulkscope.
 */
export function DataTable<T>({
  columns, rows, groups, getRowId, getRowLabel, caption, captionHidden = true,
  align = 'left', layout = 'auto', minWidth, framed = true, title, meta, toolbar, footer,
  sort, onSortChange, pin = false, selectable = false, selectedIds, onSelectionChange,
  totalMatching, allMatchingSelected = false, onSelectAllMatching, onClearScope,
  bulkActions, bulkBusy = false, empty, labels, className,
}: DataTableProps<T>) {
  const L: DataTableLabels = { ...DATA_TABLE_LABELS, ...labels };
  const uid = React.useId();
  const headerChkRef = React.useRef<HTMLInputElement>(null);

  const allRows = React.useMemo(() => flattenTableRows(rows, groups), [rows, groups]);
  const selectedSet = React.useMemo(
    () => (selectedIds instanceof Set ? selectedIds : new Set(selectedIds ?? [])),
    [selectedIds],
  );
  const rowIds = React.useMemo(() => allRows.map(getRowId), [allRows, getRowId]);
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

  const colMeta = React.useMemo(
    () => columns.map((col) => ({
      col,
      align: resolveColumnAlign(col, align),
      width: formatColumnWidth(col.width),
      minWidth: formatColumnWidth(col.minWidth),
    })),
    [columns, align],
  );
  const hasWidths = colMeta.some((c) => c.width !== undefined);
  const tableMinWidth = formatColumnWidth(minWidth);
  const totalCols = columns.length + (selectable ? 1 : 0);
  const totalCount = allMatchingSelected && typeof totalMatching === 'number' ? totalMatching : selectedSet.size;
  const wrapClass = cx('table-wrap', pin && 'pin', pin === 'box' && 'box', !framed && className);
  const showHeader = framed && (title !== undefined || meta !== undefined || toolbar !== undefined);

  const renderRow = (row: T) => {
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
        {colMeta.map(({ col, align: colAlign, minWidth }) => (
          <td
            key={col.key}
            className={col.numeric ? 'num' : undefined}
            data-align={colAlign}
            data-nowrap={col.nowrap ? 'true' : undefined}
            style={minWidth ? { minWidth } : undefined}
          >
            {col.cell(row)}
          </td>
        ))}
      </tr>
    );
  };

  const scroller = (
    <div className={wrapClass}>
      <table
        className="table"
        data-layout={layout === 'fixed' ? 'fixed' : undefined}
        style={tableMinWidth ? { minWidth: tableMinWidth } : undefined}
      >
        {caption && <caption className={captionHidden ? 'sr-only' : undefined}>{caption}</caption>}
        {hasWidths && (
          <colgroup>
            {selectable && <col style={{ width: '44px' }} />}
            {colMeta.map(({ col, width }) => (
              <col key={col.key} style={width ? { width } : undefined} />
            ))}
          </colgroup>
        )}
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
                    disabled={allRows.length === 0}
                    aria-label={L.selectAll}
                    onChange={toggleAll}
                  />
                </label>
              </th>
            )}
            {colMeta.map(({ col, align: colAlign, minWidth }) => {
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
                  data-align={colAlign}
                  data-nowrap={col.nowrap ? 'true' : undefined}
                  style={minWidth ? { minWidth } : undefined}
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
        {allRows.length === 0 ? (
          <tbody>
            <tr>
              <td colSpan={totalCols}>
                {empty ?? <div className="empty"><b>{L.empty}</b></div>}
              </td>
            </tr>
          </tbody>
        ) : groups !== undefined ? (
          groups.map((group, gi) => (
            <tbody key={group.key ?? `group-${gi}`} className="table-group">
              <tr className="table-group-row">
                <th scope="colgroup" colSpan={totalCols}>
                  <div className="table-group-bar">
                    <span className="table-group-title">{group.label}</span>
                    {group.count !== undefined && (
                      <span className="table-group-count">{group.count}</span>
                    )}
                  </div>
                </th>
              </tr>
              {group.rows.map(renderRow)}
            </tbody>
          ))
        ) : (
          <tbody>{allRows.map(renderRow)}</tbody>
        )}
      </table>
    </div>
  );

  return (
    <>
      {framed ? (
        <div className={cx('table-frame', className)}>
          {showHeader && (
            <div className="table-frame-hd">
              {title !== undefined && <h3 className="table-frame-title">{title}</h3>}
              {toolbar}
              {meta !== undefined && <div className="table-frame-meta">{meta}</div>}
            </div>
          )}
          {scroller}
          {footer !== undefined && <div className="table-frame-ft">{footer}</div>}
        </div>
      ) : scroller}
      {selectable && bulkActions !== undefined && (
        <BulkBar
          count={totalCount}
          pageCount={allRows.length}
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
