import { useMemo, useState } from "react";
import {
    Satellite,
    Plus,
    Pencil,
    Trash2,
    Search,
    Orbit,
} from "lucide-react";

import { useOperations } from "../context/OperationsContext";
import useInitialLoad from "../hooks/useInitialLoad";

import PageHeader from "../components/common/PageHeader";
import Button from "../components/common/Button";
import Modal from "../components/common/Modal";
import ConfirmationDialog from "../components/common/ConfirmationDialog";
import LoadingState from "../components/common/LoadingState";

import SatelliteForm from "../components/forms/SatelliteForm";

const PAGE_SIZE = 8;

const emptyForm = {
    Satellite_Name: "",
    Satellite_Type: "",
    Weight_kg: "",
    Orbit_Type: "",
    MissionID: "",
    CustomerID: "",
};

export default function Satellites() {
    const {
        satellites = [],
        missions = [],
        satelliteCustomers = [],
        privateCompanies = [],
        universities = [],
        saveRecord,
        removeRecord,
    } = useOperations();

    const loading = useInitialLoad();

    const [search, setSearch] = useState("");
    const [page, setPage] = useState(1);

    const [modalOpen, setModalOpen] = useState(false);
    const [editingSatellite, setEditingSatellite] = useState(null);
    const [form, setForm] = useState(emptyForm);
    const [errors, setErrors] = useState({});
    const [deleteTarget, setDeleteTarget] = useState(null);

    const filteredSatellites = useMemo(() => {
        const query = search.toLowerCase();

        return satellites.filter((satellite) => {
            const missionName =
                missions.find(
                    (mission) =>
                        Number(mission.MissionID) === Number(satellite.MissionID)
                )?.Mission_Name || "";

            return (
                satellite.Satellite_Name?.toLowerCase().includes(query) ||
                satellite.Satellite_Type?.toLowerCase().includes(query) ||
                satellite.Orbit_Type?.toLowerCase().includes(query) ||
                missionName.toLowerCase().includes(query)
            );
        });
    }, [satellites, missions, search]);

    const totalPages = Math.max(
        1,
        Math.ceil(filteredSatellites.length / PAGE_SIZE)
    );

    const paginatedSatellites = filteredSatellites.slice(
        (page - 1) * PAGE_SIZE,
        page * PAGE_SIZE
    );

    const getMissionName = (id) =>
        missions.find(
            (mission) => Number(mission.MissionID) === Number(id)
        )?.Mission_Name || "Unknown Mission";

    const getCustomerName = (customerID) => {
        if (!customerID) return "No Customer";

        const customer = satelliteCustomers.find(
            (item) => Number(item.CustomerID) === Number(customerID)
        );

        if (!customer) return "Unknown Customer";

        const company = privateCompanies.find(
            (item) => Number(item.CompanyID) === Number(customer.CompanyID)
        );

        if (company) return company.Company_Name;

        const university = universities.find(
            (item) => Number(item.UniversityID) === Number(customer.UniversityID)
        );

        return university?.University_Name || customer.Contact_Email;
    };

    const openAddModal = () => {
        setEditingSatellite(null);
        setForm(emptyForm);
        setErrors({});
        setModalOpen(true);
    };

    const openEditModal = (satellite) => {
        setEditingSatellite(satellite);

        setForm({
            Satellite_Name: satellite.Satellite_Name ?? "",
            Satellite_Type: satellite.Satellite_Type ?? "",
            Weight_kg: String(satellite.Weight_kg ?? ""),
            Orbit_Type: satellite.Orbit_Type ?? "",
            MissionID: String(satellite.MissionID ?? ""),
            CustomerID: satellite.CustomerID
                ? String(satellite.CustomerID)
                : "",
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

        if (!form.Satellite_Name.trim()) {
            newErrors.Satellite_Name = "Satellite name is required.";
        }

        if (!form.Satellite_Type.trim()) {
            newErrors.Satellite_Type = "Satellite type is required.";
        }

        if (!form.Weight_kg || Number(form.Weight_kg) <= 0) {
            newErrors.Weight_kg = "Weight must be greater than zero.";
        }

        if (!form.Orbit_Type.trim()) {
            newErrors.Orbit_Type = "Orbit type is required.";
        }

        if (!form.MissionID) {
            newErrors.MissionID = "Please select a mission.";
        }

        if (
            form.CustomerID &&
            !satelliteCustomers.some(
                (customer) =>
                    Number(customer.CustomerID) === Number(form.CustomerID)
            )
        ) {
            newErrors.CustomerID = "Please select a valid customer.";
        }

        setErrors(newErrors);

        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = (e) => {
        e.preventDefault();

        if (!validateForm()) return;

        const satelliteData = {
            Satellite_Name: form.Satellite_Name.trim(),
            Satellite_Type: form.Satellite_Type.trim(),
            Weight_kg: Number(form.Weight_kg),
            Orbit_Type: form.Orbit_Type.trim(),
            MissionID: Number(form.MissionID),
            CustomerID: form.CustomerID
                ? Number(form.CustomerID)
                : null,
        };

        if (editingSatellite) {
            satelliteData.SatelliteID = editingSatellite.SatelliteID;
        }

        saveRecord(
            "satellites",
            satelliteData,
            editingSatellite
                ? "Satellite updated successfully."
                : "Satellite added successfully.",
            "Satellite",
            Boolean(editingSatellite)
        );

        setModalOpen(false);
        setForm(emptyForm);
        setEditingSatellite(null);
        setErrors({});
    };

    const handleDelete = () => {
        if (!deleteTarget) return;

        removeRecord(
            "satellites",
            deleteTarget.SatelliteID,
            deleteTarget.Satellite_Name,
            "Satellite"
        );

        setDeleteTarget(null);
    };

    if (loading) return <LoadingState />;

    const totalWeight = satellites.reduce(
        (sum, satellite) => sum + Number(satellite.Weight_kg || 0),
        0
    );

    const uniqueMissions = new Set(
        satellites.map((satellite) => satellite.MissionID)
    ).size;

    const stats = [
        {
            label: "Total Satellites",
            value: satellites.length,
            icon: Satellite,
        },
        {
            label: "Satellite Types",
            value: new Set(satellites.map((s) => s.Satellite_Type)).size,
            icon: Orbit,
        },
        {
            label: "Associated Missions",
            value: uniqueMissions,
            icon: Orbit,
        },
        {
            label: "Total Weight",
            value: `${totalWeight.toLocaleString()} kg`,
            icon: Satellite,
        },
    ];

    return (
        <div className="space-y-6">

            <PageHeader
                title="Satellite Management"
                description="Manage satellites, their technical specifications and mission associations."
                actions={
                    <Button onClick={openAddModal}>
                        <Plus size={17} />
                        Add Satellite
                    </Button>
                }
            />

            {/* Statistics */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {stats.map((stat) => (
                    <div
                        key={stat.label}
                        className="rounded-xl border border-slate-200 bg-white p-5"
                    >
                        <div className="flex items-center justify-between">
                            <p className="text-sm text-slate-500">
                                {stat.label}
                            </p>
                            <stat.icon size={19} className="text-blue-600" />
                        </div>

                        <h2 className="mt-3 text-2xl font-semibold text-slate-900">
                            {stat.value}
                        </h2>
                    </div>
                ))}
            </div>

            {/* Satellite Inventory */}
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">

                <div className="flex flex-col justify-between gap-4 border-b border-slate-200 p-5 md:flex-row md:items-center">

                    <div>
                        <h2 className="font-semibold text-slate-900">
                            Satellite Inventory
                        </h2>

                        <p className="mt-1 text-sm text-slate-500">
                            {filteredSatellites.length} satellites found
                        </p>
                    </div>

                    <div className="relative">
                        <Search
                            size={17}
                            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                        />

                        <input
                            value={search}
                            onChange={(e) => {
                                setSearch(e.target.value);
                                setPage(1);
                            }}
                            placeholder="Search satellites..."
                            className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-blue-500 sm:w-64"
                        />
                    </div>

                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">

                        <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                            <tr>
                                <th className="px-5 py-4">Satellite</th>
                                <th className="px-5 py-4">Type</th>
                                <th className="px-5 py-4">Weight</th>
                                <th className="px-5 py-4">Orbit</th>
                                <th className="px-5 py-4">Mission</th>
                                <th className="px-5 py-4">Customer</th>
                                <th className="px-5 py-4 text-right">Actions</th>
                            </tr>
                        </thead>

                        <tbody className="divide-y divide-slate-100">

                            {paginatedSatellites.map((satellite) => (
                                <tr
                                    key={satellite.SatelliteID}
                                    className="hover:bg-slate-50"
                                >
                                    <td className="px-5 py-4">
                                        <div className="font-medium text-slate-900">
                                            {satellite.Satellite_Name}
                                        </div>
                                        <div className="mt-1 text-xs text-slate-400">
                                            SAT-{String(satellite.SatelliteID).padStart(3, "0")}
                                        </div>
                                    </td>

                                    <td className="px-5 py-4 text-slate-600">
                                        {satellite.Satellite_Type}
                                    </td>

                                    <td className="px-5 py-4 text-slate-600">
                                        {Number(satellite.Weight_kg).toLocaleString()} kg
                                    </td>

                                    <td className="px-5 py-4">
                                        <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700">
                                            {satellite.Orbit_Type}
                                        </span>
                                    </td>

                                    <td className="px-5 py-4 text-slate-600">
                                        {getMissionName(satellite.MissionID)}
                                    </td>

                                    <td className="px-5 py-4 text-slate-600">
                                        {getCustomerName(satellite.CustomerID)}
                                    </td>

                                    <td className="px-5 py-4">
                                        <div className="flex justify-end gap-2">

                                            <button
                                                onClick={() => openEditModal(satellite)}
                                                title="Edit"
                                                className="rounded-lg p-2 text-slate-500 hover:bg-blue-50 hover:text-blue-600"
                                            >
                                                <Pencil size={16} />
                                            </button>

                                            <button
                                                onClick={() => setDeleteTarget(satellite)}
                                                title="Delete"
                                                className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-600"
                                            >
                                                <Trash2 size={16} />
                                            </button>

                                        </div>
                                    </td>
                                </tr>
                            ))}

                            {paginatedSatellites.length === 0 && (
                                <tr>
                                    <td
                                        colSpan="7"
                                        className="px-5 py-12 text-center text-slate-500"
                                    >
                                        No satellites found.
                                    </td>
                                </tr>
                            )}

                        </tbody>
                    </table>
                </div>

                {/* Pagination */}
                <div className="flex items-center justify-between border-t border-slate-200 px-5 py-4">

                    <p className="text-sm text-slate-500">
                        Page {page} of {totalPages}
                    </p>

                    <div className="flex gap-2">
                        <button
                            disabled={page === 1}
                            onClick={() => setPage((p) => p - 1)}
                            className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm disabled:opacity-40"
                        >
                            Previous
                        </button>

                        <button
                            disabled={page === totalPages}
                            onClick={() => setPage((p) => p + 1)}
                            className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm disabled:opacity-40"
                        >
                            Next
                        </button>
                    </div>

                </div>
            </div>

            {/* Add / Edit Modal */}
            <Modal
                open={modalOpen}
                onClose={() => setModalOpen(false)}
                title={editingSatellite ? "Edit Satellite" : "Add New Satellite"}
                size="lg"
                footer={
                    <div className="flex justify-end gap-3">
                        <Button
                            type="button"
                            variant="secondary"
                            onClick={() => setModalOpen(false)}
                        >
                            Cancel
                        </Button>

                        <Button type="submit" form="satellite-form">
                            {editingSatellite ? "Save Changes" : "Add Satellite"}
                        </Button>
                    </div>
                }
            >
                <form
                    id="satellite-form"
                    onSubmit={handleSubmit}
                    className="space-y-5"
                >
                    <SatelliteForm
                        form={form}
                        errors={errors}
                        onChange={handleChange}
                        missions={missions}
                        customers={satelliteCustomers}
                        privateCompanies={privateCompanies}
                        universities={universities}
                    />
                </form>
            </Modal>

            {/* Delete Confirmation */}
            <ConfirmationDialog
                open={Boolean(deleteTarget)}
                onClose={() => setDeleteTarget(null)}
                onConfirm={handleDelete}
                title="Delete Satellite"
                message={`Are you sure you want to delete ${deleteTarget?.Satellite_Name}?`}
            />

        </div>
    );
}