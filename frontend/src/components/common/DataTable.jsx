import { DataTable as KitDataTable, Pagination } from "../../ui/kit";

/*
 * DataTable (staff, legacy props) — Phase 9a: renders the kit DataTable (sticky header, hairlines, hover, card list
 * below 768px for wide tables) and kit Pagination. Same props as before: columns [{key, label, width,
 * render(value, row), align}], data, page, totalPages, onPageChange, onRowClick.
 */
export default function DataTable({ columns, data, page, totalPages, onPageChange, onRowClick, caption }) {
  const cols = columns.map((c, i) => ({
    key: c.key, label: c.label, width: c.width, align: c.align, primary: i === 0,
    render: (row) => (c.render ? c.render(row[c.key], row) : (row[c.key] ?? "—")),
  }));
  return (
    <KitDataTable columns={cols} rows={data} rowKey={(r, i) => r.id ?? i} onRowClick={onRowClick} caption={caption}
      footer={totalPages > 1 ? <Pagination page={page} pages={totalPages} onChange={onPageChange} /> : undefined} />
  );
}
