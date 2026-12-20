import { formatDate } from "../../utils/format";

/**
 * items: [{ id, message, meta, date }]   (date is 'YYYY-MM-DD')
 */
export default function RecentActivity({
  items,
  title = "Recent Activity",
  subtitle = "Latest changes across operations",
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6">
      <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
      <p className="mt-1 text-xs text-slate-500">{subtitle}</p>

      <ol className="mt-5 space-y-4">
        {items.map((item) => (
          <li key={item.id} className="border-l-2 border-blue-100 pl-3">
            <p className="text-sm text-slate-700">{item.message}</p>
            <p className="mt-1 text-xs text-slate-400">
              {item.meta} · {formatDate(item.date)}
            </p>
          </li>
        ))}

        {!items.length && (
          <li className="text-sm text-slate-500">No activity recorded yet.</li>
        )}
      </ol>
    </div>
  );
}