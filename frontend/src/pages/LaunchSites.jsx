import { useMemo, useState } from "react";
import { Plus, Pencil, Trash2, MapPin, Globe, Rocket } from "lucide-react";

import PageHeader from "../components/common/PageHeader";
import Button from "../components/common/Button";
import Modal from "../components/common/Modal";
import ConfirmationDialog from "../components/common/ConfirmationDialog";
import SiteForm from "../components/forms/SiteForm";

import { useOperations } from "../context/OperationsContext";
import useInitialLoad from "../hooks/useInitialLoad";

const emptyForm = {
    Site_Name: "",
    Location: "",
    Country: "",
    CenterID: "",
};

export default function LaunchSites() {
    useInitialLoad();

    const {
        sites,
        centers,
        launches,
        saveRecord,
        removeRecord,
    } = useOperations();

    const [search, setSearch] = useState("");
    const [countryFilter, setCountryFilter] = useState("All");

    const [modalOpen, setModalOpen] = useState(false);
    const [editingSite, setEditingSite] = useState(null);
    const [deleteTarget, setDeleteTarget] = useState(null);

    const [form, setForm] = useState(emptyForm);
    const [errors, setErrors] = useState({});

    const countries = useMemo(
        () => [...new Set(sites.map((site) => site.Country))].sort(),
        [sites]
    );

    // A control center can belong to only one launch site.
    // Keep the current site's center available while editing.
    const availableCenters = useMemo(() => {
        const usedCenterIDs = sites
            .filter((site) => site.SiteID !== editingSite?.SiteID)
            .map((site) => Number(site.CenterID));

        return centers.filter(
            (center) => !usedCenterIDs.includes(Number(center.CenterID))
        );
    }, [centers, sites, editingSite]);

    const filteredSites = useMemo(() => {
        return sites.filter((site) => {
            const query = search.toLowerCase();

            const centerName = centers.find(
                (center) => Number(center.CenterID) === Number(site.CenterID)
            )?.Center_Name || "";

            const matchesSearch =
                site.Site_Name?.toLowerCase().includes(query) ||
                site.Location?.toLowerCase().includes(query) ||
                site.Country?.toLowerCase().includes(query) ||
                centerName.toLowerCase().includes(query);

            const matchesCountry =
                countryFilter === "All" || site.Country === countryFilter;

            return matchesSearch && matchesCountry;
        });
    }, [sites, centers, search, countryFilter]);

    const getCenterName = (centerID) => {
        return (
            centers.find(
                (center) => Number(center.CenterID) === Number(centerID)
            )?.Center_Name || "Unknown Center"
        );
    };

    const getLaunchCount = (siteID) => {
        return launches.filter(
            (launch) => Number(launch.SiteID) === Number(siteID)
        ).length;
    };

    const openAddModal = () => {
        setEditingSite(null);
        setForm(emptyForm);
        setErrors({});
        setModalOpen(true);
    };

    const openEditModal = (site) => {
        setEditingSite(site);

        setForm({
            Site_Name: site.Site_Name || "",
            Location: site.Location || "",
            Country: site.Country || "",
            CenterID: String(site.CenterID ?? ""),
        });

        setErrors({});
        setModalOpen(true);
    };

    const handleChange = (key, value) => {
        setForm((previous) => ({
            ...previous,
            [key]: value,
        }));

        setErrors((previous) => ({
            ...previous,
            [key]: "",
        }));
    };

    const validateForm = () => {
        const newErrors = {};

        if (!form.Site_Name.trim()) {
            newErrors.Site_Name = "Site name is required.";
        }

        if (!form.Location.trim()) {
            newErrors.Location = "Location is required.";
        }

        if (!form.Country.trim()) {
            newErrors.Country = "Country is required.";
        }

        if (!form.CenterID) {
            newErrors.CenterID = "Please select a control center.";
        } else {
            const centerAvailable = availableCenters.some(
                (center) => Number(center.CenterID) === Number(form.CenterID)
            );

            if (!centerAvailable) {
                newErrors.CenterID =
                    "This control center is already assigned to another site.";
            }
        }

        setErrors(newErrors);

        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = (e) => {
        e.preventDefault();

        if (!validateForm()) return;

        const row = {
            Site_Name: form.Site_Name.trim(),
            Location: form.Location.trim(),
            Country: form.Country.trim(),
            CenterID: Number(form.CenterID),
        };

        if (editingSite) {
            row.SiteID = editingSite.SiteID;
        }

        saveRecord(
            "sites",
            row,
            editingSite
                ? "Launch site updated successfully."
                : "Launch site added successfully.",
            "Launch Site",
            Boolean(editingSite)
        );

        setModalOpen(false);
        setEditingSite(null);
        setForm(emptyForm);
        setErrors({});
    };

    const handleDelete = () => {
        if (!deleteTarget) return;

        const linkedLaunches = getLaunchCount(deleteTarget.SiteID);

        if (linkedLaunches > 0) {
            window.alert(
                `Cannot delete this launch site because it has ${linkedLaunches} associated launch record(s).`
            );
            setDeleteTarget(null);
            return;
        }

        removeRecord(
            "sites",
            deleteTarget.SiteID,
            deleteTarget.Site_Name,
            "Launch Site"
        );

        setDeleteTarget(null);
    };

    const totalLaunches = launches.length;

    return (
        <div className="space-y-6">

            <PageHeader
                title="Launch Sites"
                description="Manage launch facilities and their associated control centers."
                actions={
                    <Button onClick={openAddModal}>
                        <Plus size={17} className="mr-2" />
                        Add Launch Site
                    </Button>
                }
            />

            {/* Summary Cards */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">

                <div className="rounded-xl border border-slate-200 bg-white p-5">
                    <div className="flex items-center justify-between">
                        <p className="text-sm text-slate-500">Total Sites</p>
                        <MapPin size={20} className="text-blue-600" />
                    </div>
                    <h3 className="mt-3 text-2xl font-semibold text-slate-900">
                        {sites.length}
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                        Registered launch facilities
                    </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-5">
                    <div className="flex items-center justify-between">
                        <p className="text-sm text-slate-500">Countries</p>
                        <Globe size={20} className="text-emerald-600" />
                    </div>
                    <h3 className="mt-3 text-2xl font-semibold text-slate-900">
                        {countries.length}
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                        Countries represented
                    </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-5">
                    <div className="flex items-center justify-between">
                        <p className="text-sm text-slate-500">Control Centers</p>
                        <Globe size={20} className="text-violet-600" />
                    </div>
                    <h3 className="mt-3 text-2xl font-semibold text-slate-900">
                        {new Set(sites.map((site) => site.CenterID)).size}
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                        Centers assigned to sites
                    </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-5">
                    <div className="flex items-center justify-between">
                        <p className="text-sm text-slate-500">Total Launches</p>
                        <Rocket size={20} className="text-orange-600" />
                    </div>
                    <h3 className="mt-3 text-2xl font-semibold text-slate-900">
                        {totalLaunches}
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                        Launch records across all sites
                    </p>
                </div>

            </div>

            {/* Search and Filter */}
            <div className="flex flex-col gap-3 sm:flex-row">

                <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search sites, locations or countries..."
                    className="w-full rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-blue-500"
                />

                <select
                    value={countryFilter}
                    onChange={(e) => setCountryFilter(e.target.value)}
                    className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-blue-500"
                >
                    <option value="All">All Countries</option>

                    {countries.map((country) => (
                        <option key={country} value={country}>
                            {country}
                        </option>
                    ))}
                </select>

            </div>

            {/* Sites Table */}
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">

                <div className="border-b border-slate-200 px-5 py-4">
                    <h3 className="font-semibold text-slate-900">
                        Launch Facilities
                    </h3>
                    <p className="mt-1 text-sm text-slate-500">
                        {filteredSites.length} sites found
                    </p>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">

                        <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                            <tr>
                                <th className="px-5 py-3 font-medium">Launch Site</th>
                                <th className="px-5 py-3 font-medium">Location</th>
                                <th className="px-5 py-3 font-medium">Country</th>
                                <th className="px-5 py-3 font-medium">Control Center</th>
                                <th className="px-5 py-3 font-medium">Launches</th>
                                <th className="px-5 py-3 text-right font-medium">Actions</th>
                            </tr>
                        </thead>

                        <tbody className="divide-y divide-slate-100">

                            {filteredSites.map((site) => (
                                <tr
                                    key={site.SiteID}
                                    className="transition hover:bg-slate-50"
                                >

                                    <td className="px-5 py-4">
                                        <div className="font-medium text-slate-900">
                                            {site.Site_Name}
                                        </div>
                                        <div className="mt-1 text-xs text-slate-400">
                                            SITE-{String(site.SiteID).padStart(3, "0")}
                                        </div>
                                    </td>

                                    <td className="px-5 py-4 text-slate-600">
                                        {site.Location}
                                    </td>

                                    <td className="px-5 py-4">
                                        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                                            {site.Country}
                                        </span>
                                    </td>

                                    <td className="px-5 py-4 text-slate-600">
                                        {getCenterName(site.CenterID)}
                                    </td>

                                    <td className="px-5 py-4">
                                        <span className="font-medium text-slate-700">
                                            {getLaunchCount(site.SiteID)}
                                        </span>
                                    </td>

                                    <td className="px-5 py-4">
                                        <div className="flex justify-end gap-2">

                                            <button
                                                onClick={() => openEditModal(site)}
                                                className="rounded-lg p-2 text-slate-500 transition hover:bg-blue-50 hover:text-blue-600"
                                                title="Edit site"
                                            >
                                                <Pencil size={16} />
                                            </button>

                                            <button
                                                onClick={() => setDeleteTarget(site)}
                                                className="rounded-lg p-2 text-slate-500 transition hover:bg-red-50 hover:text-red-600"
                                                title="Delete site"
                                            >
                                                <Trash2 size={16} />
                                            </button>

                                        </div>
                                    </td>

                                </tr>
                            ))}

                            {filteredSites.length === 0 && (
                                <tr>
                                    <td
                                        colSpan="6"
                                        className="px-5 py-12 text-center text-slate-500"
                                    >
                                        No launch sites found.
                                    </td>
                                </tr>
                            )}

                        </tbody>
                    </table>
                </div>
            </div>

            {/* Add / Edit Modal */}
            <Modal
                open={modalOpen}
                title={editingSite ? "Edit Launch Site" : "Add Launch Site"}
                onClose={() => setModalOpen(false)}
                size="lg"
                footer={
                    <div className="flex justify-end gap-3">
                        <Button
                            variant="secondary"
                            onClick={() => setModalOpen(false)}
                        >
                            Cancel
                        </Button>

                        <Button type="submit" form="site-form">
                            {editingSite ? "Save Changes" : "Add Site"}
                        </Button>
                    </div>
                }
            >
                <form id="site-form" onSubmit={handleSubmit}>
                    <SiteForm
                        form={form}
                        errors={errors}
                        onChange={handleChange}
                        centers={availableCenters}
                    />
                </form>
            </Modal>

            {/* Delete Confirmation */}
            <ConfirmationDialog
                open={Boolean(deleteTarget)}
                title="Delete Launch Site"
                message={
                    deleteTarget
                        ? `Are you sure you want to delete ${deleteTarget.Site_Name}?`
                        : ""
                }
                confirmLabel="Delete Site"
                onConfirm={handleDelete}
                onClose={() => setDeleteTarget(null)}
            />

        </div>
    );
}