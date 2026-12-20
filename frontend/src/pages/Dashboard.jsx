import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Building2,
  Rocket,
  Users,
  CalendarClock,
  MapPin,
  Satellite,
  Orbit,
  CircleCheckBig,
  RefreshCw,
} from "lucide-react";

import StatCard from "../components/dashboard/StatCard";
import LaunchChart from "../components/dashboard/LaunchChart";
import StatusOverview from "../components/dashboard/StatusOverview";
import RecentActivity from "../components/dashboard/RecentActivity";

import PageHeader from "../components/common/PageHeader";
import StatusBadge from "../components/common/StatusBadge";
import LoadingState from "../components/common/LoadingState";
import Button from "../components/common/Button";

import useDashboardData from "../hooks/useDashboardData";

import { formatDate, formatTime } from "../utils/format";

const MISSION_STATUSES = ["Active", "Completed", "Failed"];

/*
|--------------------------------------------------------------------------
| Chart data builders
|--------------------------------------------------------------------------
| The backend returns counts grouped by month ("2026-04") and by year.
| Here we fill the gaps so months/years with no launches show as 0.
*/

function monthSeries(launchesByMonth, span) {
  const counts = new Map(
    launchesByMonth.map((row) => [row.month, row.total_launches])
  );

  const now = new Date();
  const points = [];

  for (let offset = span - 1; offset >= 0; offset -= 1) {
    const date = new Date(now.getFullYear(), now.getMonth() - offset, 1);

    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;

    points.push({
      label: date.toLocaleString(undefined, { month: "short" }),
      launches: counts.get(key) || 0,
    });
  }

  return points;
}

function yearSeries(launchesByYear) {
  return launchesByYear.map((row) => ({
    label: String(row.year),
    launches: row.total_launches,
  }));
}

/*
|--------------------------------------------------------------------------
| Dashboard
|--------------------------------------------------------------------------
*/

export default function Dashboard() {
  const { data, loading, error, refresh } = useDashboardData();

  const [range, setRange] = useState("12");

  const summary = data?.summary;

  /* Mission status pie */
  const statusData = useMemo(() => {
    const counts = new Map(
      (data?.missions_by_status || []).map((row) => [row.status, row.total])
    );

    const known = MISSION_STATUSES.map((name) => ({
      name,
      value: counts.get(name) || 0,
    }));

    // Any status not in the default list (future-proofing).
    const extra = [...counts.entries()]
      .filter(([name]) => !MISSION_STATUSES.includes(name))
      .map(([name, value]) => ({ name, value }));

    return [...known, ...extra];
  }, [data]);

  /* Launch bar chart */
  const chartData = useMemo(() => {
    if (!data) return [];

    return range === "all"
      ? yearSeries(data.launches_by_year)
      : monthSeries(data.launches_by_month, Number(range));
  }, [data, range]);

  /* Launch success rate (Success / all launches) */
  const successRate = useMemo(() => {
    const results = data?.launch_results || [];
    const total = results.reduce((sum, row) => sum + row.total, 0);
    const success =
      results.find((row) => row.result === "Success")?.total || 0;

    return total ? `${Math.round((success / total) * 100)}%` : "—";
  }, [data]);

  /* Recent launches shown in the activity card */
  const activityItems = useMemo(
    () =>
      (data?.recent_launches || []).map((launch) => ({
        id: `${launch.mission_id}-${launch.launch_no}`,
        message: `${launch.mission_name} launch #${launch.launch_no}: ${launch.result}`,
        meta: `${launch.rocket_name} · ${launch.site_name}`,
        date: launch.launch_date,
      })),
    [data]
  );

  const header = (
    <PageHeader
      title="Dashboard Overview"
      description="Monitor missions, launches, and space assets across agencies."
      actions={
        <Button variant="secondary" onClick={refresh} disabled={loading}>
          <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
          Refresh
        </Button>
      }
    />
  );

  /* First load */
  if (loading && !data) {
    return (
      <div className="space-y-6">
        {header}
        <LoadingState rows={5} />
      </div>
    );
  }

  /* Backend / database unreachable */
  if (error && !data) {
    return (
      <div className="space-y-6">
        {header}

        <div className="rounded-xl border border-rose-200 bg-rose-50 p-6">
          <h3 className="text-sm font-semibold text-rose-800">
            Unable to load dashboard data
          </h3>

          <p className="mt-1 text-sm text-rose-700">{error}</p>

          <p className="mt-2 text-xs text-rose-600">
            Make sure the backend is running (uvicorn app.main:app --reload)
            and the Oracle connection is healthy (GET /health/databases).
          </p>

          <Button variant="danger" className="mt-4" onClick={refresh}>
            Try again
          </Button>
        </div>
      </div>
    );
  }

  const recentMissions = data.recent_missions;
  const upcoming = data.upcoming_launches;

  return (
    <div className="space-y-6">

      {header}

      {/* A refresh failed but we still have the previous data */}
      {error && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Could not refresh: {error}. Showing the last loaded data.
        </div>
      )}

      {/* Statistics */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Space Agencies" value={summary.agencies} description="Registered agencies" icon={Building2} to="/agencies" />
        <StatCard title="Total Missions" value={summary.missions} description="Mission records" icon={Rocket} to="/missions" />
        <StatCard title="Astronauts" value={summary.astronauts} description="Registered astronauts" icon={Users} to="/astronauts" />
        <StatCard title="Total Launches" value={summary.launches} description="Launch records" icon={CalendarClock} to="/launches" />

        <StatCard title="Rockets" value={summary.rockets} description="Vehicles in the fleet" icon={Orbit} to="/rockets" />
        <StatCard title="Launch Sites" value={summary.launch_sites} description="Launch facilities" icon={MapPin} to="/launch-sites" />
        <StatCard title="Satellites" value={summary.satellites} description="Satellites deployed" icon={Satellite} to="/satellites" />
        <StatCard title="Launch Success Rate" value={successRate} description="Successful launches overall" icon={CircleCheckBig} to="/launches" />
      </div>

      {/* Charts */}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <LaunchChart data={chartData} range={range} onRangeChange={setRange} />
        </div>

        <StatusOverview data={statusData} />
      </div>

      {/* Recent Missions and Activity */}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">

        <div className="rounded-xl border border-slate-200 bg-white p-6 xl:col-span-2">

          <div className="mb-5 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Recent Missions</h3>
              <p className="mt-1 text-xs text-slate-500">Latest records by start date</p>
            </div>

            <Link to="/missions" className="text-xs font-medium text-blue-700 hover:text-blue-800">
              View all
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-slate-200">
                  {["Mission", "Agency", "Objective", "Start Date", "Status"].map((heading) => (
                    <th key={heading} className="py-3 pr-4 text-[11px] font-semibold tracking-wide text-slate-400">
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {recentMissions.map((mission) => (
                  <tr key={mission.mission_id} className="border-b border-slate-100 last:border-0">
                    <td className="py-3.5 pr-4 text-sm font-medium text-slate-800">
                      <Link to={`/missions/${mission.mission_id}`} className="hover:text-blue-700">
                        {mission.mission_name}
                      </Link>
                    </td>

                    <td className="py-3.5 pr-4 text-sm text-slate-600">
                      {mission.agency_name || "—"}
                    </td>

                    <td className="py-3.5 pr-4 text-sm text-slate-600">
                      {mission.objective || "—"}
                    </td>

                    <td className="py-3.5 pr-4 text-sm text-slate-600">
                      {formatDate(mission.start_date)}
                    </td>

                    <td className="py-3.5">
                      <StatusBadge status={mission.status} />
                    </td>
                  </tr>
                ))}

                {recentMissions.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-sm text-slate-500">
                      No missions available.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <RecentActivity
          items={activityItems}
          title="Recent Launches"
          subtitle="Latest launch records"
        />
      </div>

      {/* Upcoming Launches */}

      <div className="rounded-xl border border-slate-200 bg-white p-6">

        <div className="mb-5 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Upcoming Launches</h3>
            <p className="mt-1 text-xs text-slate-500">Future launches and rescheduled flights</p>
          </div>

          <Link to="/launches" className="text-xs font-medium text-blue-700 hover:text-blue-800">
            Open schedule
          </Link>
        </div>

        {upcoming.length === 0 ? (
          <p className="text-sm text-slate-500">No upcoming launches found.</p>
        ) : (
          <div className="grid gap-3 md:grid-cols-3">
            {upcoming.map((launch) => (
              <Link
                key={`${launch.mission_id}-${launch.launch_no}`}
                to="/launches"
                className="rounded-lg border border-slate-200 p-4 transition-colors hover:border-blue-200"
              >
                <p className="text-xs text-slate-500">
                  {formatDate(launch.display_date)} · {formatTime(launch.launch_time)}
                </p>

                <p className="mt-2 text-sm font-semibold text-slate-900">
                  {launch.mission_name}
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  {launch.rocket_name} · {launch.site_name}
                </p>

                <div className="mt-3">
                  <StatusBadge status={launch.result} />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

    </div>
  );
}