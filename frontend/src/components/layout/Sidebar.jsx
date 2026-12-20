import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Building2,
  Rocket,
  Satellite,
  Users,
  Orbit,
  MapPin,
  Radio,
  Database,
  BarChart3,
} from "lucide-react";

const navigation = [
  {
    title: "OVERVIEW",
    items: [{ name: "Dashboard", path: "/", icon: LayoutDashboard }],
  },
  {
    title: "MISSION MANAGEMENT",
    items: [
      { name: "Space Agencies", path: "/agencies", icon: Building2 },
      { name: "Missions", path: "/missions", icon: Orbit },
      { name: "Launch Operations", path: "/launches", icon: Rocket },
      { name: "Astronauts", path: "/astronauts", icon: Users },
    ],
  },
  {
    title: "SPACE ASSETS",
    items: [
      { name: "Rockets", path: "/rockets", icon: Rocket },
      { name: "Satellites", path: "/satellites", icon: Satellite },
      { name: "Launch Sites", path: "/launch-sites", icon: MapPin },
      { name: "Control Centers", path: "/control-centers", icon: Radio },
    ],
  },
  {
    title: "DATABASE",
    items: [
      { name: "MongoDB Explorer", path: "/mongo-explorer", icon: Database },
      { name: "Reports & Analytics", path: "/reports", icon: BarChart3 },
    ],
  },
];

export default function Sidebar({ open, onNavigate }) {
  return (
    <aside
      className={`fixed inset-y-0 left-0 z-40 flex w-[260px] shrink-0 flex-col border-r border-slate-200 bg-white transition-transform duration-200 lg:static lg:translate-x-0 ${open ? "translate-x-0" : "-translate-x-full"
        }`}
    >
      <div className="flex h-[76px] items-center border-b border-slate-100 px-6">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-800">
          <Orbit size={21} className="text-white" />
        </div>
        <div className="ml-3">
          <h1 className="text-[16px] font-bold tracking-wide text-slate-900">SPACE COMMAND</h1>
          <p className="text-[10px] tracking-wider text-slate-500">MISSION OPERATIONS</p>
        </div>
      </div>

      <nav className="flex-1 space-y-7 overflow-y-auto px-4 py-6">
        {navigation.map((section) => (
          <div key={section.title}>
            <p className="mb-3 px-3 text-[10px] font-semibold tracking-wider text-slate-400">{section.title}</p>
            <div className="space-y-1">
              {section.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    end={item.path === "/"}
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      `flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-medium outline-none transition-colors ${isActive
                        ? "bg-blue-50 text-blue-700"
                        : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                      }`
                    }
                  >
                    <Icon size={18} strokeWidth={1.8} />
                    {item.name}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-slate-100 p-4">
        <div className="rounded-lg bg-slate-50 p-3">
          <p className="text-xs font-semibold text-slate-700">SPACE COMMAND</p>
          <p className="mt-1 text-[11px] text-slate-500">Database Management System</p>
        </div>
      </div>
    </aside>
  );
}
