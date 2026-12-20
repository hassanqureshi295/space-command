import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";

export default function LaunchChart({ data, range, onRangeChange }) {
  const hasLaunches = data.some((point) => point.launches > 0);

  return (
    <div className="h-full rounded-xl border border-slate-200 bg-white p-6">
      <div className="mb-7 flex items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">Launch Activity</h3>
          <p className="mt-1 text-xs text-slate-500">Launches recorded in the database</p>
        </div>
        <select
          value={range}
          onChange={(event) => onRangeChange(event.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-600 outline-none"
        >
          <option value="6">Last 6 months</option>
          <option value="12">Last 12 months</option>
          <option value="all">All time (by year)</option>
        </select>
      </div>

      <div className="relative h-[260px]">
        {!hasLaunches && (
          <p className="absolute inset-0 z-10 flex items-center justify-center text-sm text-slate-400">
            No launches in this period.
          </p>
        )}

        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 5, right: 5, left: -15, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
            <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: "#64748B", fontSize: 11 }} dy={10} />
            <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: "#64748B", fontSize: 11 }} />
            <Tooltip
              cursor={{ fill: "#F1F5F9" }}
              contentStyle={{ borderRadius: "8px", border: "1px solid #E2E8F0", fontSize: "12px" }}
            />
            <Bar dataKey="launches" fill="#1e3a8a" radius={[4, 4, 0, 0]} barSize={28} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}