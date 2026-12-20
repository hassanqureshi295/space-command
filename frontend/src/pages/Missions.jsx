import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Eye, Pencil, Plus, Trash2 } from "lucide-react";

import PageHeader from "../components/common/PageHeader";
import SearchBar from "../components/common/SearchBar";
import FilterDropdown from "../components/common/FilterDropdown";
import DataTable from "../components/common/DataTable";
import Pagination from "../components/common/Pagination";
import Modal from "../components/common/Modal";
import Button from "../components/common/Button";
import IconButton from "../components/common/IconButton";
import StatusBadge from "../components/common/StatusBadge";
import ConfirmationDialog from "../components/common/ConfirmationDialog";
import LoadingState from "../components/common/LoadingState";
import MissionForm from "../components/forms/MissionForm";

import { useOperations } from "../context/OperationsContext";
import useInitialLoad from "../hooks/useInitialLoad";
import { formatDate, labelOf, paginate } from "../utils/format";
import { MISSION_STATUSES, MISSION_TYPES } from "../data/constants";

const EMPTY = {
  Mission_Name: "",
  Objective: "",
  Mission_Type: "",
  Start_Date: "",
  Status: "",
  AgencyID: "",
};

const PAGE_SIZE = 8;

export default function Missions() {
  const loading = useInitialLoad();

  const { missions, agencies, saveRecord, removeRecord } = useOperations();

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [type, setType] = useState("all");
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [pendingDelete, setPendingDelete] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();

    return [...missions]
      .sort((a, b) => {
        const dateA = new Date(a.Start_Date || 0).getTime();
        const dateB = new Date(b.Start_Date || 0).getTime();

        return (
          (Number.isNaN(dateB) ? 0 : dateB) -
          (Number.isNaN(dateA) ? 0 : dateA)
        );
      })
      .filter((mission) => {
        const agency = labelOf(
          agencies,
          "AgencyID",
          mission.AgencyID,
          "Agency_Name"
        );

        const searchableText = [
          mission.Mission_Name,
          mission.Objective,
          mission.Mission_Type,
          agency,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        const matchesQuery = searchableText.includes(query);
        const matchesStatus =
          status === "all" || mission.Status === status;
        const matchesType =
          type === "all" || mission.Mission_Type === type;

        return matchesQuery && matchesStatus && matchesType;
      });
  }, [missions, agencies, search, status, type]);

  const paged = paginate(filtered, page, PAGE_SIZE);

  const openAdd = () => {
    setForm({ ...EMPTY });
    setErrors({});
    setModal("form");
  };

  const openEdit = (mission) => {
    setForm({
      ...mission,
      Start_Date: mission.Start_Date
        ? String(mission.Start_Date).slice(0, 10)
        : "",
      AgencyID: String(mission.AgencyID),
    });

    setErrors({});
    setModal("form");
  };

  const onChange = (key, value) => {
    setForm((current) => ({
      ...current,
      [key]: value,
    }));

    setErrors((current) => ({
      ...current,
      [key]: "",
    }));
  };

  // CREATE / UPDATE MISSION
  const submit = async (event) => {
    event.preventDefault();

    if (isSaving) return;

    const nextErrors = {};

    if (!form.Mission_Name.trim()) {
      nextErrors.Mission_Name = "Mission name is required.";
    }

    if (!form.Mission_Type) {
      nextErrors.Mission_Type = "Mission type is required.";
    }

    if (!form.Start_Date) {
      nextErrors.Start_Date = "Start date is required.";
    }

    if (!form.Status) {
      nextErrors.Status = "Status is required.";
    }

    if (!form.AgencyID) {
      nextErrors.AgencyID = "Please select an agency.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const row = {
      Mission_Name: form.Mission_Name.trim(),
      Objective: form.Objective.trim(),
      Mission_Type: form.Mission_Type,
      Start_Date: form.Start_Date,
      Status: form.Status,
      AgencyID: Number(form.AgencyID),
    };

    setIsSaving(true);

    try {
      let success;

      if (form.MissionID) {
        success = await saveRecord(
          "missions",
          { ...row, MissionID: form.MissionID },
          `${row.Mission_Name} updated.`,
          "Mission",
          true
        );
      } else {
        success = await saveRecord(
          "missions",
          row,
          `${row.Mission_Name} added.`,
          "Mission",
          false
        );
      }

      if (success) {
        setModal(null);
        setForm({ ...EMPTY });
        setErrors({});
      }
    } finally {
      setIsSaving(false);
    }
  };

  // DELETE MISSION
  const handleDelete = async () => {
    if (!pendingDelete || isDeleting) return;

    setIsDeleting(true);

    try {
      const success = await removeRecord(
        "missions",
        pendingDelete.MissionID,
        pendingDelete.Mission_Name,
        "Mission"
      );

      if (success) {
        setPendingDelete(null);
      }
    } finally {
      setIsDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Missions"
          description="Plan, track, and review mission records."
        />
        <LoadingState />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Missions"
        description="Plan, track, and review mission records."
        actions={
          <Button onClick={openAdd}>
            <Plus size={16} />
            Add mission
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {MISSION_STATUSES.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => {
              setStatus(status === item ? "all" : item);
              setPage(1);
            }}
            className={`rounded-xl border bg-white p-4 text-left transition-colors ${status === item
                ? "border-blue-300"
                : "border-slate-200 hover:border-slate-300"
              }`}
          >
            <p className="text-xs text-slate-500">{item}</p>

            <p className="mt-2 text-2xl font-semibold text-slate-900">
              {missions.filter((mission) => mission.Status === item).length}
            </p>
          </button>
        ))}
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-col gap-3 p-5 xl:flex-row xl:items-end xl:justify-between">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Mission register
            </h3>

            <p className="mt-1 text-xs text-slate-500">
              Select a status card to filter the register
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <FilterDropdown
              label="Type"
              value={type}
              onChange={(value) => {
                setType(value);
                setPage(1);
              }}
              options={[
                { value: "all", label: "All types" },
                ...MISSION_TYPES.map((item) => ({
                  value: item,
                  label: item,
                })),
              ]}
            />

            <SearchBar
              value={search}
              onChange={(value) => {
                setSearch(value);
                setPage(1);
              }}
              placeholder="Search missions..."
              className="sm:w-64"
            />
          </div>
        </div>

        <DataTable
          rowKey="MissionID"
          rows={paged.slice}
          emptyTitle="No missions found"
          emptyDescription="Adjust the status, type, or search."
          columns={[
            {
              key: "Mission_Name",
              header: "Mission",
              render: (row) => (
                <Link
                  to={`/missions/${row.MissionID}`}
                  className="font-medium text-slate-800 hover:text-blue-700"
                >
                  {row.Mission_Name}
                </Link>
              ),
            },
            {
              key: "Mission_Type",
              header: "Type",
            },
            {
              key: "Objective",
              header: "Objective",
            },
            {
              key: "Agency",
              header: "Agency",
              render: (row) =>
                labelOf(
                  agencies,
                  "AgencyID",
                  row.AgencyID,
                  "Agency_Name"
                ),
            },
            {
              key: "Start_Date",
              header: "Start date",
              render: (row) => formatDate(row.Start_Date),
            },
            {
              key: "Status",
              header: "Status",
              render: (row) => <StatusBadge status={row.Status} />,
            },
            {
              key: "actions",
              header: "",
              render: (row) => (
                <div className="flex items-center gap-1">
                  <Link
                    to={`/missions/${row.MissionID}`}
                    aria-label="View mission"
                    className="rounded-md p-1 text-slate-500 hover:text-blue-700"
                  >
                    <Eye size={16} />
                  </Link>

                  <IconButton
                    label="Edit mission"
                    onClick={() => openEdit(row)}
                  >
                    <Pencil size={16} />
                  </IconButton>

                  <IconButton
                    label="Delete mission"
                    tone="danger"
                    onClick={() => setPendingDelete(row)}
                  >
                    <Trash2 size={16} />
                  </IconButton>
                </div>
              ),
            },
          ]}
        />

        <Pagination
          page={paged.page}
          pages={paged.pages}
          total={paged.total}
          pageSize={PAGE_SIZE}
          onPageChange={setPage}
        />
      </div>

      <Modal
        open={modal === "form"}
        title={form.MissionID ? "Edit mission" : "Add mission"}
        size="lg"
        onClose={() => {
          if (!isSaving) setModal(null);
        }}
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setModal(null)}
              disabled={isSaving}
            >
              Cancel
            </Button>

            <Button
              type="submit"
              form="mission-form"
              disabled={isSaving}
            >
              {isSaving
                ? "Saving..."
                : form.MissionID
                  ? "Save changes"
                  : "Add mission"}
            </Button>
          </>
        }
      >
        <form id="mission-form" onSubmit={submit}>
          <MissionForm
            form={form}
            errors={errors}
            onChange={onChange}
            agencies={agencies}
          />
        </form>
      </Modal>

      <ConfirmationDialog
        open={Boolean(pendingDelete)}
        title="Delete mission"
        message={
          pendingDelete
            ? `Delete ${pendingDelete.Mission_Name}? Linked launches, satellites, and crew assignments must be removed first.`
            : ""
        }
        onClose={() => {
          if (!isDeleting) setPendingDelete(null);
        }}
        onConfirm={handleDelete}
      />
    </div>
  );
}