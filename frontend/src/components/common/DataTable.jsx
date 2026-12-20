import EmptyState from "./EmptyState";

export default function DataTable({ columns, rows, rowKey, onRowClick, emptyTitle, emptyDescription }) {
  if (!rows.length) {
    return <EmptyState title={emptyTitle} description={emptyDescription} />;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left">
        <thead className="border-y border-slate-100 bg-slate-50">
          <tr>
            {columns.map((column) => (
              <th key={column.key} className={`px-5 py-3 text-[11px] font-semibold tracking-wide text-slate-500 ${column.headerClassName || ""}`}>
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={row[rowKey]}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              className={`border-b border-slate-100 last:border-0 ${onRowClick ? "cursor-pointer" : ""} hover:bg-slate-50`}
            >
              {columns.map((column) => (
                <td key={column.key} className={`px-5 py-3.5 text-sm text-slate-600 ${column.className || ""}`}>
                  {column.render ? column.render(row) : row[column.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
