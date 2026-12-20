import { useMemo, useState } from "react";
import { Rocket, Plus, Search, Pencil, Trash2 } from "lucide-react";

import { useOperations } from "../context/OperationsContext";
import useInitialLoad from "../hooks/useInitialLoad";

import PageHeader from "../components/common/PageHeader";
import Button from "../components/common/Button";
import Modal from "../components/common/Modal";
import StatusBadge from "../components/common/StatusBadge";
import ConfirmationDialog from "../components/common/ConfirmationDialog";
import LoadingState from "../components/common/LoadingState";

import RocketForm from "../components/forms/RocketForm";

const PAGE_SIZE = 8;

const emptyForm = {
    Rocket_Name: "",
    Manufacturer: "",
    Payload_Capacity: "",
    Status: "Active",
};

export default function Rockets() {
    const {
        rockets = [],
        saveRecord,
        removeRecord,
    } = useOperations();

    const loading = useInitialLoad();

    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("All");
    const [page, setPage] = useState(1);

    const [modalOpen, setModalOpen] = useState(false);
    const [editingRocket, setEditingRocket] = useState(null);
    const [form, setForm] = useState(emptyForm);
    const [errors, setErrors] = useState({});

    const [deleteTarget, setDeleteTarget] = useState(null);

    const filteredRockets = useMemo(() => {
        return rockets.filter((rocket) => {
            const matchesSearch =
                rocket.Rocket_Name?.toLowerCase().includes(search.toLowerCase()) ||
                rocket.Manufacturer?.toLowerCase().includes(search.toLowerCase());

            const matchesStatus =
                statusFilter === "All" || rocket.Status === statusFilter;

            return matchesSearch && matchesStatus;
        });
    }, [rockets, search, statusFilter]);

    const totalPages = Math.max(
        1,
        Math.ceil(filteredRockets.length / PAGE_SIZE)
    );

    const paginatedRockets = filteredRockets.slice(
        (page - 1) * PAGE_SIZE,
        page * PAGE_SIZE
    );

    const active = rockets.filter(
        (rocket) => rocket.Status === "Active"
    ).length;

    const retired = rockets.filter(
        (rocket) => rocket.Status === "Retired"
    ).length;

    const openAddModal = () => {
        setEditingRocket(null);
        setForm(emptyForm);
        setErrors({});
        setModalOpen(true);
    };

    const openEditModal = (rocket) => {
        setEditingRocket(rocket);

        setForm({
            Rocket_Name: rocket.Rocket_Name ?? "",
            Manufacturer: rocket.Manufacturer ?? "",
            Payload_Capacity: rocket.Payload_Capacity ?? "",
            Status: rocket.Status ?? "Active",
        });

        setErrors({});
        setModalOpen(true);
    };

    const handleChange = (key, value) => {
        setForm((prev) => ({
            ...prev,
            [key]: value,
        }));

        if (errors[key]) {
            setErrors((prev) => ({
                ...prev,
                [key]: "",
            }));
        }
    };

    const validateForm = () => {
        const newErrors = {};

        if (!form.Rocket_Name.trim()) {
            newErrors.Rocket_Name = "Rocket name is required.";
        }

        if (!form.Manufacturer.trim()) {
            newErrors.Manufacturer = "Manufacturer is required.";
        }

        if (
            form.Payload_Capacity === "" ||
            !Number.isFinite(Number(form.Payload_Capacity)) ||
            Number(form.Payload_Capacity) <= 0
        ) {
            newErrors.Payload_Capacity =
                "Payload capacity must be greater than zero.";
        }

        if (!["Active", "Retired"].includes(form.Status)) {
            newErrors.Status = "Please select a valid status.";
        }

        setErrors(newErrors);

        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = (e) => {
        e.preventDefault();

        if (!validateForm()) return;

        const rocketData = {
            Rocket_Name: form.Rocket_Name.trim(),
            Manufacturer: form.Manufacturer.trim(),
            Payload_Capacity: Number(form.Payload_Capacity),
            Status: form.Status,
        };

        saveRecord(
            "rockets",
            editingRocket
                ? { ...editingRocket, ...rocketData }
                : rocketData,
            editingRocket
                ? "Rocket updated successfully"
                : "Rocket added successfully",
            "Rocket",
            Boolean(editingRocket)
        );

        setModalOpen(false);
        setForm(emptyForm);
        setEditingRocket(null);
    };

    const handleDelete = () => {
        if (!deleteTarget) return;

        removeRecord(
            "rockets",
            deleteTarget.RocketID,
            deleteTarget.Rocket_Name,
            "Rocket"
        );

        setDeleteTarget(null);
    };

    if (loading) return <LoadingState />;

    const stats = [
        {
            label: "Total Rockets",
            value: rockets.length,
            icon: Rocket,
        },
        {
            label: "Active",
            value: active,
            icon: Rocket,
        },
        {
            label: "Retired",
            value: retired,
            icon: Rocket,
        },
    ];

    return (
        <div className="space-y-6">
            <PageHeader
                title="Rocket Management"
                description="Manage launch vehicles, manufacturers and payload capacities."
                actions={
                    <Button onClick={openAddModal}>
                        <Plus size={17} />
                        Add Rocket
                    </Button>
                }
            />

            {/* Statistics */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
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

            {/* Rocket Inventory */}
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                <div className="flex flex-col justify-between gap-4 border-b border-slate-200 p-5 md:flex-row md:items-center">
                    <div>
                        <h2 className="font-semibold text-slate-900">
                            Rocket Inventory
                        </h2>

                        <p className="mt-1 text-sm text-slate-500">
                            {filteredRockets.length} rockets found
                        </p>
                    </div>

                    <div className="flex flex-col gap-3 sm:flex-row">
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
                                placeholder="Search rockets..."
                                className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-blue-500 sm:w-56"
                            />
                        </div>

                        <select
                            value={statusFilter}
                            onChange={(e) => {
                                setStatusFilter(e.target.value);
                                setPage(1);
                            }}
                            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500"
                        >
                            <option value="All">All Statuses</option>
                            <option value="Active">Active</option>
                            <option value="Retired">Retired</option>
                        </select>
                    </div>
                </div>

                {/* Table */}
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                            <tr>
                                <th className="px-5 py-4">Rocket</th>
                                <th className="px-5 py-4">Manufacturer</th>
                                <th className="px-5 py-4">Payload Capacity</th>
                                <th className="px-5 py-4">Status</th>
                                <th className="px-5 py-4 text-right">Actions</th>
                            </tr>
                        </thead>

                        <tbody className="divide-y divide-slate-100">
                            {paginatedRockets.map((rocket) => (
                                <tr
                                    key={rocket.RocketID}
                                    className="hover:bg-slate-50"
                                >
                                    <td className="px-5 py-4 font-medium text-slate-900">
                                        {rocket.Rocket_Name}
                                    </td>

                                    <td className="px-5 py-4 text-slate-600">
                                        {rocket.Manufacturer}
                                    </td>

                                    <td className="px-5 py-4 text-slate-600">
                                        {Number(
                                            rocket.Payload_Capacity
                                        ).toLocaleString()} kg
                                    </td>

                                    <td className="px-5 py-4">
                                        <StatusBadge status={rocket.Status} />
                                    </td>

                                    <td className="px-5 py-4">
                                        <div className="flex justify-end gap-2">
                                            <button
                                                onClick={() => openEditModal(rocket)}
                                                title="Edit"
                                                className="rounded-lg p-2 text-slate-500 hover:bg-blue-50 hover:text-blue-600"
                                            >
                                                <Pencil size={16} />
                                            </button>

                                            <button
                                                onClick={() => setDeleteTarget(rocket)}
                                                title="Delete"
                                                className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-600"
                                            >
                                                <Trash2 size={16} />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}

                            {paginatedRockets.length === 0 && (
                                <tr>
                                    <td
                                        colSpan="5"
                                        className="px-5 py-12 text-center text-slate-500"
                                    >
                                        No rockets found.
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
                title={editingRocket ? "Edit Rocket" : "Add New Rocket"}
                size="lg"
            >
                <form onSubmit={handleSubmit} className="space-y-5">
                    <RocketForm
                        form={form}
                        errors={errors}
                        onChange={handleChange}
                    />

                    <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
                        <Button
                            type="button"
                            variant="secondary"
                            onClick={() => setModalOpen(false)}
                        >
                            Cancel
                        </Button>

                        <Button type="submit">
                            {editingRocket ? "Save Changes" : "Add Rocket"}
                        </Button>
                    </div>
                </form>
            </Modal>

            {/* Delete Confirmation */}
            <ConfirmationDialog
                open={Boolean(deleteTarget)}
                onClose={() => setDeleteTarget(null)}
                onConfirm={handleDelete}
                title="Delete Rocket"
                message={`Are you sure you want to delete ${deleteTarget?.Rocket_Name}?`}
            />
        </div>
    );
}