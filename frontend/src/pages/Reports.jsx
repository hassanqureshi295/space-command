import { useMemo } from "react";
import {
    BarChart3,
    Rocket,
    Users,
    Building2,
    Satellite,
    MapPin,
    Target,
    Activity,
} from "lucide-react";

import {
    ResponsiveContainer,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    PieChart,
    Pie,
    Cell,
    Legend,
} from "recharts";

import PageHeader from "../components/common/PageHeader";
import { useOperations } from "../context/OperationsContext";
import useInitialLoad from "../hooks/useInitialLoad";

const COLORS = [
    "#2563eb",
    "#7c3aed",
    "#059669",
    "#ea580c",
    "#0891b2",
    "#db2777",
    "#64748b",
];

export default function Reports() {
    useInitialLoad();

    const {
        agencies,
        missions,
        launches,
        astronauts,
        rockets,
        satellites,
        sites,
        centers,
    } = useOperations();

    // Overall system statistics
    const totalRecords =
        agencies.length +
        missions.length +
        launches.length +
        astronauts.length +
        rockets.length +
        satellites.length +
        sites.length +
        centers.length;

    // Records by module
    const moduleData = useMemo(
        () => [
            { name: "Agencies", records: agencies.length },
            { name: "Missions", records: missions.length },
            { name: "Launches", records: launches.length },
            { name: "Astronauts", records: astronauts.length },
            { name: "Rockets", records: rockets.length },
            { name: "Satellites", records: satellites.length },
            { name: "Launch Sites", records: sites.length },
            { name: "Centers", records: centers.length },
        ],
        [
            agencies,
            missions,
            launches,
            astronauts,
            rockets,
            satellites,
            sites,
            centers,
        ]
    );

    // Distribution of records
    const distributionData = moduleData.filter(
        (item) => item.records > 0
    );

    // Launches grouped by launch site
    const launchesBySite = useMemo(() => {
        return sites
            .map((site) => ({
                name: site.Site_Name,
                launches: launches.filter(
                    (launch) =>
                        Number(launch.SiteID) === Number(site.SiteID)
                ).length,
            }))
            .sort((a, b) => b.launches - a.launches);
    }, [sites, launches]);

    // Operational insights based on actual Oracle columns
    const totalCenterStaff = centers.reduce(
        (total, center) => total + (Number(center.Staff_Count) || 0),
        0
    );

    const customerLinkedSatellites = satellites.filter(
        (satellite) => satellite.CustomerID != null
    ).length;

    // Mission status distribution
    const missionStatuses = useMemo(() => {
        const counts = {};

        missions.forEach((mission) => {
            const status = mission.Status || "Unspecified";
            counts[status] = (counts[status] || 0) + 1;
        });

        return Object.entries(counts).map(([name, value]) => ({
            name,
            value,
        }));
    }, [missions]);

    const stats = [
        {
            label: "Total Records",
            value: totalRecords,
            description: "Across main modules",
            icon: BarChart3,
            color: "text-blue-600",
            bg: "bg-blue-50",
        },
        {
            label: "Total Missions",
            value: missions.length,
            description: "Registered missions",
            icon: Target,
            color: "text-violet-600",
            bg: "bg-violet-50",
        },
        {
            label: "Total Launches",
            value: launches.length,
            description: "Recorded launch operations",
            icon: Rocket,
            color: "text-orange-600",
            bg: "bg-orange-50",
        },
        {
            label: "Astronauts",
            value: astronauts.length,
            description: "Registered personnel",
            icon: Users,
            color: "text-emerald-600",
            bg: "bg-emerald-50",
        },
    ];

    return (
        <div className="space-y-6">

            <PageHeader
                title="Reports & Analytics"
                description="Explore system-wide statistics and operational insights."
            />

            {/* Overview Statistics */}
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {stats.map((stat) => {
                    const Icon = stat.icon;

                    return (
                        <div
                            key={stat.label}
                            className="rounded-xl border border-slate-200 bg-white p-5"
                        >
                            <div className="flex items-center justify-between">
                                <p className="text-sm text-slate-500">
                                    {stat.label}
                                </p>

                                <div className={`rounded-lg p-2 ${stat.bg}`}>
                                    <Icon size={19} className={stat.color} />
                                </div>
                            </div>

                            <h3 className="mt-3 text-2xl font-semibold text-slate-900">
                                {stat.value}
                            </h3>

                            <p className="mt-1 text-xs text-slate-500">
                                {stat.description}
                            </p>
                        </div>
                    );
                })}
            </div>

            {/* Module Records Chart */}
            <div className="grid gap-6 xl:grid-cols-3">

                <div className="rounded-xl border border-slate-200 bg-white p-5 xl:col-span-2">
                    <div className="mb-5">
                        <h3 className="font-semibold text-slate-900">
                            Records by Module
                        </h3>

                        <p className="mt-1 text-sm text-slate-500">
                            Distribution of records across system modules
                        </p>
                    </div>

                    <div className="h-80">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart
                                data={moduleData}
                                margin={{ top: 10, right: 10, left: -15, bottom: 5 }}
                            >
                                <CartesianGrid
                                    strokeDasharray="3 3"
                                    vertical={false}
                                />

                                <XAxis
                                    dataKey="name"
                                    tick={{ fontSize: 11 }}
                                    angle={-20}
                                    textAnchor="end"
                                    height={55}
                                />

                                <YAxis allowDecimals={false} />

                                <Tooltip />

                                <Bar
                                    dataKey="records"
                                    name="Records"
                                    fill="#2563eb"
                                    radius={[5, 5, 0, 0]}
                                    barSize={32}
                                />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Distribution Chart */}
                <div className="rounded-xl border border-slate-200 bg-white p-5">
                    <div className="mb-5">
                        <h3 className="font-semibold text-slate-900">
                            Record Distribution
                        </h3>

                        <p className="mt-1 text-sm text-slate-500">
                            Share of records by module
                        </p>
                    </div>

                    <div className="h-72">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={distributionData}
                                    dataKey="records"
                                    nameKey="name"
                                    cx="50%"
                                    cy="45%"
                                    outerRadius={85}
                                    innerRadius={48}
                                    paddingAngle={3}
                                >
                                    {distributionData.map((entry, index) => (
                                        <Cell
                                            key={entry.name}
                                            fill={COLORS[index % COLORS.length]}
                                        />
                                    ))}
                                </Pie>

                                <Tooltip />
                                <Legend
                                    verticalAlign="bottom"
                                    iconType="circle"
                                    wrapperStyle={{ fontSize: "11px" }}
                                />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                </div>

            </div>

            {/* Launch Analytics */}
            <div className="grid gap-6 lg:grid-cols-2">

                <div className="rounded-xl border border-slate-200 bg-white p-5">
                    <div className="mb-5">
                        <h3 className="font-semibold text-slate-900">
                            Launches by Site
                        </h3>

                        <p className="mt-1 text-sm text-slate-500">
                            Number of recorded launches at each facility
                        </p>
                    </div>

                    {launchesBySite.some((site) => site.launches > 0) ? (
                        <div className="h-80">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart
                                    data={launchesBySite}
                                    layout="vertical"
                                    margin={{ left: 15, right: 15 }}
                                >
                                    <CartesianGrid
                                        strokeDasharray="3 3"
                                        horizontal={false}
                                    />

                                    <XAxis type="number" allowDecimals={false} />

                                    <YAxis
                                        type="category"
                                        dataKey="name"
                                        width={125}
                                        tick={{ fontSize: 10 }}
                                    />

                                    <Tooltip />

                                    <Bar
                                        dataKey="launches"
                                        name="Launches"
                                        fill="#0891b2"
                                        radius={[0, 5, 5, 0]}
                                        barSize={20}
                                    />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    ) : (
                        <div className="flex h-72 items-center justify-center text-sm text-slate-400">
                            No launch records associated with sites yet.
                        </div>
                    )}
                </div>

                {/* Mission Status */}
                <div className="rounded-xl border border-slate-200 bg-white p-5">
                    <div className="mb-5">
                        <h3 className="font-semibold text-slate-900">
                            Mission Status Overview
                        </h3>

                        <p className="mt-1 text-sm text-slate-500">
                            Current distribution of mission statuses
                        </p>
                    </div>

                    {missionStatuses.length > 0 ? (
                        <div className="h-80">
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie
                                        data={missionStatuses}
                                        dataKey="value"
                                        nameKey="name"
                                        cx="50%"
                                        cy="45%"
                                        outerRadius={95}
                                        paddingAngle={4}
                                    >
                                        {missionStatuses.map((entry, index) => (
                                            <Cell
                                                key={entry.name}
                                                fill={COLORS[index % COLORS.length]}
                                            />
                                        ))}
                                    </Pie>

                                    <Tooltip />
                                    <Legend
                                        verticalAlign="bottom"
                                        iconType="circle"
                                    />
                                </PieChart>
                            </ResponsiveContainer>
                        </div>
                    ) : (
                        <div className="flex h-72 items-center justify-center text-sm text-slate-400">
                            No mission records available.
                        </div>
                    )}
                </div>

            </div>

            {/* Operational Insights */}
            <div>
                <div className="mb-4">
                    <h3 className="font-semibold text-slate-900">
                        Operational Insights
                    </h3>

                    <p className="mt-1 text-sm text-slate-500">
                        Quick overview of important system resources
                    </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

                    <InsightCard
                        icon={Building2}
                        label="Control Centers"
                        value={centers.length}
                        detail={`${totalCenterStaff} total registered staff members`}
                    />

                    <InsightCard
                        icon={Satellite}
                        label="Registered Satellites"
                        value={satellites.length}
                        detail={`${customerLinkedSatellites} linked to customers`}
                    />

                    <InsightCard
                        icon={MapPin}
                        label="Launch Facilities"
                        value={sites.length}
                        detail="Registered launch locations"
                    />

                    <InsightCard
                        icon={Activity}
                        label="Space Agencies"
                        value={agencies.length}
                        detail="Registered space organizations"
                    />

                </div>
            </div>

        </div>
    );
}

function InsightCard({ icon: Icon, label, value, detail }) {
    return (
        <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex items-center gap-3">
                <div className="rounded-lg bg-slate-100 p-2.5">
                    <Icon size={19} className="text-slate-600" />
                </div>

                <p className="text-sm font-medium text-slate-600">
                    {label}
                </p>
            </div>

            <h3 className="mt-4 text-2xl font-semibold text-slate-900">
                {value}
            </h3>

            <p className="mt-1 text-xs text-slate-500">
                {detail}
            </p>
        </div>
    );
}