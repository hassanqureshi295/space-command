import { Link } from "react-router-dom";

export default function StatCard({ title, value, description, icon: Icon, to }) {
  const card = (
    <div className="h-full rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-blue-200">
      <div className="flex items-center justify-between">
        <p className="text-[13px] font-medium text-slate-500">{title}</p>
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50">
          <Icon size={18} className="text-blue-600" strokeWidth={1.8} />
        </div>
      </div>
      <div className="mt-4">
        <h3 className="text-[28px] font-semibold tracking-tight text-slate-900">{value}</h3>
        <p className="mt-1 text-xs text-slate-500">{description}</p>
      </div>
    </div>
  );

  if (to) {
    return (
      <Link to={to} className="block h-full">
        {card}
      </Link>
    );
  }

  return card;
}
