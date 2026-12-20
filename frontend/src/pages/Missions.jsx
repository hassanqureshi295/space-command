import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Eye, Pencil, Plus, RefreshCw, Trash2 } from "lucide-react";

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
import { formatDate, labelOf, paginate } from "../utils/format";
import { validateMission } from "../utils/validate";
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
  const {
    missions,
    agencies,
    loading,
    loadErrors,
    reload,
    saveRecord,
    removeRecord,
  } = useOperations();

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [type, setType] = useState("all");
  const [agency, setAgency] = useState("all");
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [pendingDelete, setPendingDelete] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadError = loadErrors?.missions || loadErrors?.agencies;

  // Types that exist in the database (used by the filter).
  const typesInData = useMemo(
    () =>
      [...new Set(missions.map((mission) => mission.Mission_Type))]
        .filter(Boolean)
        .sort(),
    [missions]
  );

  // Suggestions for the form: known types + any type already in use.
  const typeSuggestions = useMemo(
    () => [...new Set([...MISSION_TYPES, ...typesInData])].sort(),
    [typesInData]
  );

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
        const agencyName =
          mission.Agency_Name ||
          labelOf(
            agencies,
            "AgencyID",
            mission.AgencyID,
            "Agency_Name"
          );

        const searchableText = [
          mission.Mission_Name,
          mission.Objective,
          mission.Mission_Type,
          agencyName,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        const matchesQuery = searchableText.includes(query);
        const matchesStatus =
          status === "all" || mission.Status === status;
        const matchesType =
          type === "all" || mission.Mission_Type === type;
        const matchesAgency =
          agency === "all" ||
          String(mission.AgencyID) === agency;

        return (
          matchesQuery &&
          matchesStatus &&
          matchesType &&
          matchesAgency
        );
      });
  }, [missions, agencies, search, status, type, agency]);

  const paged = paginate(filtered, page, PAGE_SIZE);

  const openAdd = () => {
    setForm({ ...EMPTY });
    setErrors({});
    setModal("form");
  };

  const openEdit = (mission) => {
    setForm({
      ...mission,
      Objective: mission.Objective || "",
      Mission_Type: mission.Mission_Type || "",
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

    const nextErrors = validateMission(form);

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const row = {
      Mission_Name: form.Mission_Name.trim(),
      Objective: (form.Objective || "").trim() || null,
      Mission_Type: form.Mission_Type.trim(),
      Start_Date: form.Start_Date,
      Status: form.Status,
      AgencyID: Number(form.AgencyID),
    };

    setIsSaving(true);

    try {
      const success = form.MissionID
        ? await saveRecord(
          "missions",
          { ...row, MissionID: form.MissionID },
          `${row.Mission_Name} updated.`,
          "Mission",
          true
        )
        : await saveRecord(
          "missions",
          row,
          `${row.Mission_Name} added.`,
          "Mission",
          false
        );

      if (success) {
        setModal(null);
        setForm({ ...EMPTY });
        setErrors({});
        setPage(1);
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

      {loadError && (
        <div className="flex flex-col gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-rose-800">
            {loadError}
          </p>

          <Button variant="secondary" onClick={reload}>
            <RefreshCw size={15} />
            Try again
          </Button>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Total missions</p>

          <p className="mt-2 text-2xl font-semibold text-slate-900">
            {missions.length}
          </p>
        </div>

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

          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
            <FilterDropdown
              label="Agency"
              value={agency}
              onChange={(value) => {
                setAgency(value);
                setPage(1);
              }}
              options={[
                { value: "all", label: "All agencies" },
                ...agencies.map((item) => ({
                  value: String(item.AgencyID),
                  label: item.Agency_Name,
                })),
              ]}
            />

            <FilterDropdown
              label="Type"
              value={type}
              onChange={(value) => {
                setType(value);
                setPage(1);
              }}
              options={[
                { value: "all", label: "All types" },
                ...typesInData.map((item) => ({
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
          emptyDescription="Adjust the status, type, agency, or search."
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
              render: (row) => row.Mission_Type || "—",
            },
            {
              key: "Objective",
              header: "Objective",
              render: (row) => row.Objective || "—",
            },
            {
              key: "Agency",
              header: "Agency",
              render: (row) =>
                row.Agency_Name ||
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
            missionTypes={typeSuggestions}
          />
        </form>
      </Modal>

      <ConfirmationDialog
        open={Boolean(pendingDelete)}
        title="Delete mission"
        confirmLabel={isDeleting ? "Deleting..." : "Delete"}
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