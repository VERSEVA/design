import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/react';
import { DataTable, TableActions, type DataTableColumn, type DataTableGroup } from '../../react/data-table';

type Row = { id: string; name: string; status: string; count: number };

const GROUPS: readonly DataTableGroup<Row>[] = [
  { key: 'g1', label: 'Group One', count: '1 item', rows: [{ id: 'a', name: 'Alpha', status: 'Active', count: 2 }] },
  { key: 'g2', label: 'Group Two', count: '2 items', rows: [{ id: 'b', name: 'Beta', status: 'Live', count: 5 }, { id: 'c', name: 'Gamma', status: 'Idle', count: 0 }] },
];

const COLS: readonly DataTableColumn<Row>[] = [
  { key: 'name', header: 'Name', align: 'left', width: '40%', cell: (r) => r.name },
  { key: 'status', header: 'Status', align: 'center', width: '20%', cell: (r) => r.status },
  { key: 'count', header: 'Count', numeric: true, width: '20%', cell: (r) => r.count },
  {
    key: 'actions',
    header: 'Actions',
    align: 'right',
    width: '20%',
    nowrap: true,
    cell: () => <TableActions><button type="button" className="btn btn-secondary sm">Open</button></TableActions>,
  },
];

describe('DataTable alignment, framing, and unified grouping', () => {
  it('wraps inside .table-frame with header/meta/footer slots, <colgroup>, fixed layout, and matching data-align on th and td', () => {
    const { container } = render(
      <DataTable
        title="Companies"
        meta="3 total"
        footer={<span>Footer info</span>}
        layout="fixed"
        columns={COLS}
        groups={GROUPS}
        getRowId={(r) => r.id}
      />,
    );
    expect(container.querySelector('.table-frame')).not.toBeNull();
    expect(container.querySelector('.table-frame-title')?.textContent).toBe('Companies');
    expect(container.querySelector('.table-frame-meta')?.textContent).toBe('3 total');
    expect(container.querySelector('.table-frame-ft')?.textContent).toBe('Footer info');
    expect(container.querySelector('table')?.getAttribute('data-layout')).toBe('fixed');
    expect(container.querySelectorAll('colgroup col')).toHaveLength(4);
    expect(container.querySelectorAll('tbody.table-group')).toHaveLength(2);
    expect(container.querySelectorAll('tr.table-group-row th[scope="colgroup"]')).toHaveLength(2);

    const thAligns = [...container.querySelectorAll('thead th')].map((el) => el.getAttribute('data-align'));
    expect(thAligns).toEqual(['left', 'center', 'right', 'right']);
    const firstRowAligns = [...container.querySelectorAll('tbody.table-group tr:not(.table-group-row)')[0].querySelectorAll('td')].map((el) => el.getAttribute('data-align'));
    expect(firstRowAligns).toEqual(thAligns);
    expect(container.querySelectorAll('.table-actions')).toHaveLength(3);
  });

  it('supports framed={false} and cross-group row selection with indeterminate header checkbox', () => {
    const onSelectionChange = vi.fn();
    const { container } = render(
      <DataTable
        framed={false}
        selectable
        selectedIds={['a']}
        onSelectionChange={onSelectionChange}
        columns={COLS}
        groups={GROUPS}
        getRowId={(r) => r.id}
      />,
    );
    expect(container.querySelector('.table-frame')).toBeNull();
    expect(container.querySelector('.table-wrap')).not.toBeNull();
    const headerChk = container.querySelector<HTMLInputElement>('thead .pick input')!;
    expect(headerChk.indeterminate).toBe(true);
    fireEvent.click(headerChk);
    expect(onSelectionChange).toHaveBeenCalledWith(['a', 'b', 'c']);
  });
});
