const STYLES = {
  Active: "bg-blue-50 text-blue-700",

  Completed: "bg-emerald-50 text-emerald-700",

  Success: "bg-emerald-50 text-emerald-700",

  Failure: "bg-rose-50 text-rose-700",

  Failed: "bg-rose-50 text-rose-700",

  Delayed: "bg-amber-50 text-amber-800",

  Retired: "bg-slate-100 text-slate-600",
};

export function statusClass(status) {
  return (
    STYLES[status] ||
    "bg-slate-100 text-slate-600"
  );
}

export const STATUS_COLORS = {
  Active: "#2563eb",

  Completed: "#059669",

  Failed: "#e11d48",

  Success: "#059669",

  Failure: "#e11d48",

  Delayed: "#d97706",

  Retired: "#64748b",
};