import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Bell, ChevronDown, Menu, Search } from "lucide-react";

import { useOperations } from "../../context/OperationsContext";

const pageNames = {
  "/": "Dashboard",
  "/agencies": "Space Agencies",
  "/missions": "Missions",
  "/launches": "Launch Operations",
  "/astronauts": "Astronauts",
  "/rockets": "Rockets",
  "/satellites": "Satellites",
  "/launch-sites": "Launch Sites",
  "/control-centers": "Control Centers",
  "/mongodb": "MongoDB Explorer",
  "/reports": "Reports & Analytics",
};

function resolveTitle(pathname) {
  if (pageNames[pathname]) return pageNames[pathname];

  if (pathname.startsWith("/missions/")) {
    return "Mission Details";
  }

  if (pathname.startsWith("/astronauts/")) {
    return "Astronaut Profile";
  }

  return "Page Not Found";
}

export default function Header({ onMenu }) {
  const location = useLocation();
  const navigate = useNavigate();
  const data = useOperations();

  const [term, setTerm] = useState("");
  const [open, setOpen] = useState(false);

  const boxRef = useRef(null);

  const activePage = resolveTitle(location.pathname);

  const results = useMemo(() => {
    const query = term.trim().toLowerCase();

    if (!query) return [];

    const items = [
      ...data.agencies.map((row) => ({
        label: row.Agency_Name,
        hint: "Agency",
        to: `/agencies?q=${encodeURIComponent(row.Agency_Name)}`,
      })),

      ...data.missions.map((row) => ({
        label: row.Mission_Name,
        hint: "Mission",
        to: `/missions/${row.MissionID}`,
      })),

      ...data.astronauts.map((row) => ({
        label: `${row.First_Name} ${row.Last_Name}`,
        hint: "Astronaut",
        to: `/astronauts/${row.AstronautID}`,
      })),

      ...data.rockets.map((row) => ({
        label: row.Rocket_Name,
        hint: "Rocket",
        to: `/rockets?q=${encodeURIComponent(row.Rocket_Name)}`,
      })),

      ...data.satellites.map((row) => ({
        label: row.Satellite_Name,
        hint: "Satellite",
        to: `/satellites?q=${encodeURIComponent(row.Satellite_Name)}`,
      })),

      ...data.sites.map((row) => ({
        label: row.Site_Name,
        hint: "Launch Site",
        to: `/launch-sites?q=${encodeURIComponent(row.Site_Name)}`,
      })),

      ...data.centers.map((row) => ({
        label: row.Center_Name,
        hint: "Control Center",
        to: `/control-centers?q=${encodeURIComponent(row.Center_Name)}`,
      })),

      ...data.launches.map((row) => {
        const mission = data.missions.find(
          (item) => item.MissionID === row.MissionID
        );

        const launchLabel =
          `${mission?.Mission_Name || "Unknown Mission"} - Launch ${row.Launch_No}`;

        return {
          label: launchLabel,
          hint: `Launch · ${row.Launch_Date}`,
          to: `/launches?q=${encodeURIComponent(
            mission?.Mission_Name || ""
          )}`,
        };
      }),
    ];

    return items
      .filter((item) =>
        `${item.label} ${item.hint}`
          .toLowerCase()
          .includes(query)
      )
      .slice(0, 8);

  }, [data, term]);

  useEffect(() => {
    const onPointer = (event) => {
      if (!boxRef.current?.contains(event.target)) {
        setOpen(false);
      }
    };

    window.addEventListener("pointerdown", onPointer);

    return () =>
      window.removeEventListener("pointerdown", onPointer);
  }, []);

  const go = (to) => {
    setOpen(false);
    setTerm("");
    navigate(to);
  };

  return (
    <header className="no-print flex h-[76px] items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-6 lg:px-8">

      <div className="flex min-w-0 items-center gap-3">

        <button
          type="button"
          onClick={onMenu}
          className="rounded-lg border border-slate-200 p-2 text-slate-600 lg:hidden"
          aria-label="Open navigation"
        >
          <Menu size={18} />
        </button>

        <div className="min-w-0">
          <h2 className="truncate text-lg font-semibold text-slate-900">
            {activePage}
          </h2>

          <p className="mt-1 hidden text-xs text-slate-500 sm:block">
            Space Mission & Launch Operations Management
          </p>
        </div>

      </div>

      <div className="flex items-center gap-3 sm:gap-5">

        {/* Search */}
        <div
          ref={boxRef}
          className="relative hidden sm:block"
        >
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />

          <input
            type="search"
            value={term}
            placeholder="Search records..."
            onChange={(event) => {
              setTerm(event.target.value);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            className="h-10 w-44 rounded-lg border border-slate-200 pl-9 pr-3 text-sm outline-none focus:border-blue-500 lg:w-64"
          />

          {open && term.trim() && (
            <div className="absolute right-0 z-30 mt-2 w-72 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-lg">

              {results.length === 0 && (
                <p className="px-3 py-3 text-sm text-slate-500">
                  No matching records.
                </p>
              )}

              {results.map((result) => (
                <button
                  key={`${result.to}-${result.label}`}
                  type="button"
                  onClick={() => go(result.to)}
                  className="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left hover:bg-slate-50"
                >
                  <span className="truncate text-sm font-medium text-slate-800">
                    {result.label}
                  </span>

                  <span className="shrink-0 text-[11px] text-slate-400">
                    {result.hint}
                  </span>
                </button>
              ))}

            </div>
          )}
        </div>

        {/* Notifications */}
        <button
          type="button"
          className="relative text-slate-500 hover:text-slate-900"
          aria-label="Notifications"
        >
          <Bell size={19} />

          <span className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-blue-700" />
        </button>

        {/* Admin */}
        <div className="hidden items-center gap-3 border-l border-slate-200 pl-5 md:flex">

          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-100 text-sm font-semibold text-blue-800">
            SC
          </div>

          <div>
            <p className="text-sm font-semibold text-slate-800">
              Administrator
            </p>

            <p className="text-[11px] text-slate-500">
              System Admin
            </p>
          </div>

          <ChevronDown
            size={15}
            className="text-slate-400"
          />

        </div>

      </div>
    </header>
  );
}