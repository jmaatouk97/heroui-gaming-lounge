import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Checkbox, Pagination, Table } from '@heroui/react'
import type { Selection, SortDescriptor } from '@heroui/react'
import { EmptyState } from './common'

export interface Col<T> {
  id: string; label: ReactNode; cell: (r: T) => ReactNode
  sort?: (a: T, b: T) => number; align?: 'end'; className?: string; rowHeader?: boolean; hideOnMobile?: boolean
}

interface Props<T> {
  label: string; rows: T[]; columns: Col<T>[]; rowId: (r: T) => string
  pageSize?: number; selectable?: boolean; selected?: Selection; onSelectionChange?: (k: Selection) => void
  initialSort?: { id: string; dir: 'ascending' | 'descending' }; empty?: { title: string; text?: string; action?: ReactNode }
  onRowAction?: (id: string) => void; minWidth?: number; variant?: 'primary' | 'secondary'
}

export function DataTable<T>({ label, rows, columns, rowId, pageSize = 10, selectable, selected, onSelectionChange, initialSort, empty, onRowAction, minWidth = 640, variant }: Props<T>) {
  const [sort, setSort] = useState<SortDescriptor | undefined>(initialSort ? { column: initialSort.id, direction: initialSort.dir } : undefined)
  const [page, setPage] = useState(1)
  const sorted = useMemo(() => {
    const c = columns.find(x => x.id === sort?.column)
    if (!c?.sort) return rows
    const d = sort?.direction === 'descending' ? -1 : 1
    return [...rows].sort((a, b) => c.sort!(a, b) * d)
  }, [rows, sort, columns])
  const pages = Math.max(1, Math.ceil(sorted.length / pageSize))
  useEffect(() => { if (page > pages) setPage(pages) }, [pages, page])
  const slice = sorted.slice((page - 1) * pageSize, page * pageSize)
  const from = sorted.length ? (page - 1) * pageSize + 1 : 0, to = Math.min(sorted.length, page * pageSize)

  return (
    <Table variant={variant}>
      <Table.ScrollContainer>
        <Table.Content aria-label={label} style={{ minWidth }} sortDescriptor={sort} onSortChange={setSort}
          selectionMode={selectable ? 'multiple' : 'none'} selectedKeys={selected} onSelectionChange={onSelectionChange}
          onRowAction={onRowAction ? k => onRowAction(String(k)) : undefined}>
          <Table.Header>
            {selectable ? (
              <Table.Column className="pe-0 w-10">
                <Checkbox aria-label="Select all rows" slot="selection"><Checkbox.Content><Checkbox.Control><Checkbox.Indicator /></Checkbox.Control></Checkbox.Content></Checkbox>
              </Table.Column>
            ) : null}
            {columns.map(c => (
              <Table.Column key={c.id} id={c.id} isRowHeader={c.rowHeader} allowsSorting={!!c.sort} className={`${c.align === 'end' ? 'text-end' : ''} ${c.className ?? ''}`}>
                {c.sort ? ({ sortDirection }: { sortDirection?: 'ascending' | 'descending' }) => <Table.SortableColumnHeader sortDirection={sortDirection}>{c.label}</Table.SortableColumnHeader> : c.label}
              </Table.Column>
            ))}
          </Table.Header>
          <Table.Body>
            {slice.map(r => (
              <Table.Row key={rowId(r)} id={rowId(r)}>
                {selectable ? (
                  <Table.Cell className="pe-0">
                    <Checkbox aria-label="Select row" slot="selection" variant="secondary"><Checkbox.Content><Checkbox.Control><Checkbox.Indicator /></Checkbox.Control></Checkbox.Content></Checkbox>
                  </Table.Cell>
                ) : null}
                {columns.map(c => <Table.Cell key={c.id} className={`${c.align === 'end' ? 'text-end' : ''} ${c.className ?? ''}`}>{c.cell(r)}</Table.Cell>)}
              </Table.Row>
            ))}
          </Table.Body>
        </Table.Content>
      </Table.ScrollContainer>
      {!sorted.length && <EmptyState title={empty?.title ?? 'Nothing here yet'} text={empty?.text} action={empty?.action} />}
      {sorted.length > pageSize && (
        <Table.Footer>
          <Pagination size="sm">
            <Pagination.Summary>{from}–{to} of {sorted.length}</Pagination.Summary>
            <Pagination.Content>
              <Pagination.Item><Pagination.Previous isDisabled={page === 1} onPress={() => setPage(p => p - 1)}><Pagination.PreviousIcon /><span className="hidden sm:inline">Previous</span></Pagination.Previous></Pagination.Item>
              {Array.from({ length: pages }, (_, i) => i + 1).filter(p => p === 1 || p === pages || Math.abs(p - page) <= 1).map((p, i, a) => (
                <Pagination.Item key={p}>
                  {i > 0 && p - a[i - 1] > 1 ? <Pagination.Ellipsis /> : null}
                  <Pagination.Link isActive={p === page} onPress={() => setPage(p)}>{p}</Pagination.Link>
                </Pagination.Item>
              ))}
              <Pagination.Item><Pagination.Next isDisabled={page === pages} onPress={() => setPage(p => p + 1)}><span className="hidden sm:inline">Next</span><Pagination.NextIcon /></Pagination.Next></Pagination.Item>
            </Pagination.Content>
          </Pagination>
        </Table.Footer>
      )}
    </Table>
  )
}
