import { useMemo, useState } from "react";
import {
    Plus,
    Pencil,
    Trash2,
    Building2,
    Users,
    Phone,
} from "lucide-react";

import PageHeader from "../components/common/PageHeader";
import Button from "../components/common/Button";
import Modal from "../components/common/Modal";
import ConfirmationDialog from "../components/common/ConfirmationDialog";
import CenterForm from "../components/forms/CenterForm";

import { useOperations } from "../context/OperationsContext";
import useInitialLoad from "../hooks/useInitialLoad";

const emptyForm = {
    Center_Name: "",
    Staff_Count: "",
    Contact_Numbers: "",
};

export default function ControlCenters() {
    const loading = useInitialLoad();

    const {
        centers = [],
        centerContacts = [],
        sites = [],
        saveRecord,
        removeRecord,
        notify,
    } = useOperations();

    const [search, setSearch] = useState("");

    const [modalOpen, setModalOpen] = useState(false);
    const [editingCenter, setEditingCenter] = useState(null);
    const [deleteTarget, setDeleteTarget] = useState(null);

    const [form, setForm] = useState(emptyForm);
    const [errors, setErrors] = useState({});

    const getContacts = (centerID) => {
        return centerContacts
            .filter(
                (contact) => contact.CenterID === centerID
            )
            .map((contact) => contact.Contact_No);
    };

    const filteredCenters = useMemo(() => {
        const query = search.toLowerCase();

        return centers.filter((center) => {
            const contacts = centerContacts
                .filter(
                    (contact) => contact.CenterID === center.CenterID
                )
                .map((contact) => contact.Contact_No);

            return (
                center.Center_Name?.toLowerCase().includes(query) ||
                String(center.CenterID).includes(query) ||
                contacts.some((number) =>
                    number.toLowerCase().includes(query)
                )
            );
        });
    }, [centers, centerContacts, search]);

    const totalStaff = centers.reduce(
        (total, center) => total + Number(center.Staff_Count || 0),
        0
    );

    const totalContacts = centerContacts.length;

    const openAddModal = () => {
        setEditingCenter(null);
        setForm(emptyForm);
        setErrors({});
        setModalOpen(true);
    };

    const openEditModal = (center) => {
        setEditingCenter(center);

        setForm({
            Center_Name: center.Center_Name ?? "",
            Staff_Count: String(center.Staff_Count ?? ""),
            Contact_Numbers: getContacts(center.CenterID).join(", "),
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

        if (!form.Center_Name.trim()) {
            newErrors.Center_Name = "Center name is required.";
        }

        if (
            form.Staff_Count === "" ||
            !Number.isInteger(Number(form.Staff_Count)) ||
            Number(form.Staff_Count) < 0
        ) {
            newErrors.Staff_Count =
                "Enter a valid non-negative whole number.";
        }

        const contacts = form.Contact_Numbers
            .split(",")
            .map((number) => number.trim())
            .filter(Boolean);

        if (contacts.length === 0) {
            newErrors.Contact_Numbers =
                "Enter at least one contact number.";
        }

        if (new Set(contacts).size !== contacts.length) {
            newErrors.Contact_Numbers =
                "Duplicate contact numbers are not allowed.";
        }

        setErrors(newErrors);

        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = (e) => {
        e.preventDefault();

        if (!validateForm()) return;

        const centerID = editingCenter
            ? editingCenter.CenterID
            : Math.max(
                0,
                ...centers.map((center) => Number(center.CenterID) || 0)
            ) + 1;

        const row = {
            CenterID: centerID,
            Center_Name: form.Center_Name.trim(),
            Staff_Count: Number(form.Staff_Count),
        };

        const newContacts = [
            ...new Set(
                form.Contact_Numbers
                    .split(",")
                    .map((number) => number.trim())
                    .filter(Boolean)
            ),
        ];

        const oldContacts = editingCenter
            ? getContacts(centerID)
            : [];

        saveRecord(
            "centers",
            row,
            editingCenter
                ? "Control center updated successfully."
                : "Control center added successfully.",
            "Control Center",
            Boolean(editingCenter)
        );

        // Remove contact numbers no longer present.
        oldContacts
            .filter((number) => !newContacts.includes(number))
            .forEach((number) => {
                removeRecord(
                    "centerContacts",
                    {
                        CenterID: centerID,
                        Contact_No: number,
                    },
                    "Contact number",
                    "Control Center"
                );
            });

        // Add new contact numbers.
        newContacts
            .filter((number) => !oldContacts.includes(number))
            .forEach((number) => {
                saveRecord(
                    "centerContacts",
                    {
                        CenterID: centerID,
                        Contact_No: number,
                    },
                    "Contact number added successfully.",
                    "Control Center",
                    false
                );
            });

        setModalOpen(false);
        setEditingCenter(null);
        setForm(emptyForm);
        setErrors({});
    };

    const handleDelete = () => {
        if (!deleteTarget) return;

        // A center referenced by a launch site cannot be deleted.
        const linkedSite = sites.some(
            (site) => site.CenterID === deleteTarget.CenterID
        );

        if (linkedSite) {
            removeRecord(
                "centers",
                deleteTarget.CenterID,
                deleteTarget.Center_Name,
                "Control Center"
            );

            setDeleteTarget(null);
            return;
        }

        // Delete dependent contact records first.
        getContacts(deleteTarget.CenterID).forEach((number) => {
            removeRecord(
                "centerContacts",
                {
                    CenterID: deleteTarget.CenterID,
                    Contact_No: number,
                },
                "Contact number",
                "Control Center"
            );
        });

        removeRecord(
            "centers",
            deleteTarget.CenterID,
            deleteTarget.Center_Name,
            "Control Center"
        );

        setDeleteTarget(null);
    };

    if (loading) {
        return (
            <div className="p-6">
                Loading...
            </div>
        );
    }

    return (
        <div className="space-y-6">

            <PageHeader
                title="Control Centers"
                description="Manage mission control facilities, staffing and contact information."
                actions={
                    <Button onClick={openAddModal}>
                        <Plus size={17} className="mr-2" />
                        Add Control Center
                    </Button>
                }
            />

            {/* Statistics */}
            <div className="grid gap-4 sm:grid-cols-3">

                <div className="rounded-xl border border-slate-200 bg-white p-5">
                    <div className="flex items-center justify-between">
                        <p className="text-sm text-slate-500">
                            Total Centers
                        </p>
                        <Building2 size={20} className="text-blue-600" />
                    </div>

                    <h3 className="mt-3 text-2xl font-semibold text-slate-900">
                        {centers.length}
                    </h3>

                    <p className="mt-1 text-xs text-slate-500">
                        Registered control facilities
                    </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-5">
                    <div className="flex items-center justify-between">
                        <p className="text-sm text-slate-500">
                            Total Staff
                        </p>
                        <Users size={20} className="text-emerald-600" />
                    </div>

                    <h3 className="mt-3 text-2xl font-semibold text-slate-900">
                        {totalStaff.toLocaleString()}
                    </h3>

                    <p className="mt-1 text-xs text-slate-500">
                        Across all control centers
                    </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-5">
                    <div className="flex items-center justify-between">
                        <p className="text-sm text-slate-500">
                            Contact Numbers
                        </p>
                        <Phone size={20} className="text-violet-600" />
                    </div>

                    <h3 className="mt-3 text-2xl font-semibold text-slate-900">
                        {totalContacts}
                    </h3>

                    <p className="mt-1 text-xs text-slate-500">
                        Registered contact numbers
                    </p>
                </div>

            </div>

            {/* Search */}
            <div>
                <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search centers or contact numbers..."
                    className="w-full rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-blue-500"
                />
            </div>

            {/* Centers Table */}
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">

                <div className="border-b border-slate-200 px-5 py-4">
                    <h3 className="font-semibold text-slate-900">
                        Control Center Directory
                    </h3>

                    <p className="mt-1 text-sm text-slate-500">
                        {filteredCenters.length} centers found
                    </p>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">

                        <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                            <tr>
                                <th className="px-5 py-3 font-medium">
                                    Center
                                </th>

                                <th className="px-5 py-3 font-medium">
                                    Staff Count
                                </th>

                                <th className="px-5 py-3 font-medium">
                                    Contact Numbers
                                </th>

                                <th className="px-5 py-3 text-right font-medium">
                                    Actions
                                </th>
                            </tr>
                        </thead>

                        <tbody className="divide-y divide-slate-100">

                            {filteredCenters.map((center) => {
                                const contacts = getContacts(center.CenterID);

                                return (
                                    <tr
                                        key={center.CenterID}
                                        className="transition hover:bg-slate-50"
                                    >
                                        <td className="px-5 py-4">
                                            <div className="font-medium text-slate-900">
                                                {center.Center_Name}
                                            </div>

                                            <div className="mt-1 text-xs text-slate-400">
                                                CTR-{String(center.CenterID).padStart(3, "0")}
                                            </div>
                                        </td>

                                        <td className="px-5 py-4 text-slate-600">
                                            {Number(center.Staff_Count).toLocaleString()}
                                        </td>

                                        <td className="px-5 py-4">
                                            {contacts.length > 0 ? (
                                                <div className="space-y-1">
                                                    {contacts.map((number) => (
                                                        <div
                                                            key={number}
                                                            className="text-slate-600"
                                                        >
                                                            {number}
                                                        </div>
                                                    ))}
                                                </div>
                                            ) : (
                                                <span className="text-slate-400">
                                                    No contacts
                                                </span>
                                            )}
                                        </td>

                                        <td className="px-5 py-4">
                                            <div className="flex justify-end gap-2">

                                                <button
                                                    onClick={() => openEditModal(center)}
                                                    className="rounded-lg p-2 text-slate-500 transition hover:bg-blue-50 hover:text-blue-600"
                                                    title="Edit center"
                                                >
                                                    <Pencil size={16} />
                                                </button>

                                                <button
                                                    onClick={() => setDeleteTarget(center)}
                                                    className="rounded-lg p-2 text-slate-500 transition hover:bg-red-50 hover:text-red-600"
                                                    title="Delete center"
                                                >
                                                    <Trash2 size={16} />
                                                </button>

                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}

                            {filteredCenters.length === 0 && (
                                <tr>
                                    <td
                                        colSpan="4"
                                        className="px-5 py-12 text-center text-slate-500"
                                    >
                                        No control centers found.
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
                title={
                    editingCenter
                        ? "Edit Control Center"
                        : "Add Control Center"
                }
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

                        <Button type="submit" form="center-form">
                            {editingCenter ? "Save Changes" : "Add Center"}
                        </Button>
                    </div>
                }
            >
                <form id="center-form" onSubmit={handleSubmit}>
                    <CenterForm
                        form={form}
                        errors={errors}
                        onChange={handleChange}
                    />
                </form>
            </Modal>

            {/* Delete Confirmation */}
            <ConfirmationDialog
                open={Boolean(deleteTarget)}
                title="Delete Control Center"
                message={
                    deleteTarget
                        ? `Are you sure you want to delete ${deleteTarget.Center_Name}?`
                        : ""
                }
                confirmLabel="Delete Center"
                onConfirm={handleDelete}
                onClose={() => setDeleteTarget(null)}
            />

        </div>
    );
}