import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Pencil, RefreshCw, Trash2 } from "lucide-react";

import PageHeader from "../components/common/PageHeader";
import Button from "../components/common/Button";
import DetailCard from "../components/common/DetailCard";
import StatusBadge from "../components/common/StatusBadge";
import EmptyState from "../components/common/EmptyState";
import LoadingState from "../components/common/LoadingState";
import Modal from "../components/common/Modal";
import ConfirmationDialog from "../components/common/ConfirmationDialog";

import MissionForm from "../components/forms/MissionForm";

import { useOperations } from "../context/OperationsContext";
import { getMissionDetails } from "../services/missionService";
import { formatDate, formatNumber, formatTime } from "../utils/format";
import { validateMission } from "../utils/validate";
import { MISSION_TYPES } from "../data/constants";

export default function MissionDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  const { missions, agencies, saveRecord, removeRecord } =
    useOperations();

  // Data for this page comes straight from the database.
  const [details, setDetails] = useState(null);
  const [state, setState] = useState("loading"); // loading | ready | missing | error
  const [errorMessage, setErrorMessage] = useState("");

  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});
  const [confirming, setConfirming] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Only the newest request may update the page.
  const requestId = useRef(0);

  const load = useCallback(async () => {
    const current = ++requestId.current;

    setState("loading");
    setErrorMessage("");

    try {
      const result = await getMissionDetails(id);

      if (current !== requestId.current) return;

      setDetails(result);
      setState("ready");
    } catch (error) {
      if (current !== requestId.current) return;

      setDetails(null);

      if (error.status === 404) {
        setState("missing");
      } else {
        setErrorMessage(
          error.message || "Unable to load this mission."
        );
        setState("error");
      }
    }
  }, [id]);

  useEffect(() => {
    load();

    return () => {
      requestId.current += 1;
    };
  }, [load]);

  const backLink = (
    <Link
      to="/missions"
      className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-800"
    >
      <ArrowLeft size={15} />
      Missions
    </Link>
  );

  if (state === "loading") {
    return (
      <div className="space-y-6">
        {backLink}
        <LoadingState />
      </div>
    );
  }

  if (state === "missing") {
    return (
      <EmptyState
        title="Mission not found"
        description="This mission does not exist in the database."
        action={
          <Link
            to="/missions"
            className="text-sm font-medium text-blue-700"
          >
            Back to missions
          </Link>
        }
      />
    );
  }

  if (state === "error" || !details) {
    return (
      <div className="space-y-6">
        {backLink}

        <div className="flex flex-col gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-rose-800">
            {errorMessage || "Unable to load this mission."}
          </p>

          <Button variant="secondary" onClick={load}>
            <RefreshCw size={15} />
            Try again
          </Button>
        </div>
      </div>
    );
  }

  const { mission, launches, crew, satellites } = details;

  const typeSuggestions = [
    ...new Set([
      ...MISSION_TYPES,
      ...missions.map((row) => row.Mission_Type).filter(Boolean),
    ]),
  ].sort();

  const startEdit = () => {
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
    setEditing(true);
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

  const submit = async (event) => {
    event.preventDefault();

    if (isSaving) return;

    const nextErrors = validateMission(form);

    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      return;
    }

    const row = {
      MissionID: mission.MissionID,
      Mission_Name: form.Mission_Name.trim(),
      Objective: (form.Objective || "").trim() || null,
      Mission_Type: form.Mission_Type.trim(),
      Start_Date: form.Start_Date,
      Status: form.Status,
      AgencyID: Number(form.AgencyID),
    };

    setIsSaving(true);

    try {
      const success = await saveRecord(
        "missions",
        row,
        `${row.Mission_Name} updated.`,
        "Mission",
        true
      );

      if (success) {
        setEditing(false);
        await load();
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (isDeleting) return;

    setIsDeleting(true);

    try {
      const success = await removeRecord(
        "missions",
        mission.MissionID,
        mission.Mission_Name,
        "Mission"
      );

      if (success) {
        setConfirming(false);
        navigate("/missions", { replace: true });
      }
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6">

      {backLink}

      <PageHeader
        title={mission.Mission_Name}
        description={
          mission.Mission_Type || "Space mission"
        }
        actions={
          <>
            <Button
              variant="secondary"
              onClick={startEdit}
            >
              <Pencil size={15} />
              Edit
            </Button>

            <Button
              variant="danger"
              onClick={() => setConfirming(true)}
            >
              <Trash2 size={15} />
              Delete
            </Button>
          </>
        }
      />

      {/* Mission Information */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">

        <DetailCard
          label="Status"
          value={mission.Status}
        />

        <DetailCard
          label="Agency"
          value={mission.Agency_Name || "—"}
        />

        <DetailCard
          label="Start Date"
          value={formatDate(mission.Start_Date)}
        />

        <DetailCard
          label="Mission Type"
          value={mission.Mission_Type || "—"}
        />

      </div>

      <div>
        <StatusBadge status={mission.Status} />
      </div>

      {/* Objective */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="text-sm font-semibold text-slate-900">
          Mission Objective
        </h2>

        <p className="mt-3 text-sm leading-6 text-slate-600">
          {mission.Objective || "No objective recorded."}
        </p>
      </section>

      {/* Launches and Crew */}
      <div className="grid gap-5 xl:grid-cols-2">

        {/* Launches */}
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-sm font-semibold text-slate-900">
            Launch Association ({launches.length})
          </h2>

          <div className="mt-4 space-y-3">

            {launches.length === 0 && (
              <p className="text-sm text-slate-500">
                No launch has been filed for this mission.
              </p>
            )}

            {launches.map((launch) => (
              <div
                key={`${launch.MissionID}-${launch.Launch_No}`}
                className="rounded-lg border border-slate-100 p-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">

                  <p className="text-sm font-medium text-slate-800">
                    Launch #{launch.Launch_No}
                  </p>

                  <StatusBadge status={launch.Result} />

                </div>

                <p className="mt-2 text-sm text-slate-600">
                  {formatDate(launch.Launch_Date)}
                  {" · "}
                  {formatTime(launch.Launch_Time)}
                </p>

                <p className="mt-2 text-sm text-slate-600">
                  {launch.Rocket_Name || "—"}
                  {" from "}
                  {launch.Site_Name || "—"}
                </p>
              </div>
            ))}

          </div>
        </section>

        {/* Crew Assignments */}
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-sm font-semibold text-slate-900">
            Crew Assignments ({crew.length})
          </h2>

          <div className="mt-4 space-y-3">

            {crew.length === 0 && (
              <p className="text-sm text-slate-500">
                No astronauts are assigned.
              </p>
            )}

            {crew.map((assignment) => (
              <Link
                key={`${assignment.AstronautID}-${assignment.MissionID}`}
                to={`/astronauts/${assignment.AstronautID}`}
                className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2.5 hover:border-blue-200"
              >
                <span className="text-sm font-medium text-slate-800">
                  {assignment.First_Name} {assignment.Last_Name}
                </span>

                <span className="text-right text-xs text-slate-500">
                  {assignment.Role}
                  {" · "}
                  {formatDate(assignment.Assigned_Date)}
                </span>
              </Link>
            ))}

          </div>
        </section>

      </div>

      {/* Satellites */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">

        <h2 className="text-sm font-semibold text-slate-900">
          Associated Satellites ({satellites.length})
        </h2>

        <div className="mt-4 grid gap-3 md:grid-cols-2">

          {satellites.length === 0 && (
            <p className="text-sm text-slate-500">
              No satellites are linked to this mission.
            </p>
          )}

          {satellites.map((satellite) => (
            <div
              key={satellite.SatelliteID}
              className="rounded-lg border border-slate-100 p-3"
            >
              <p className="text-sm font-medium text-slate-800">
                {satellite.Satellite_Name}
              </p>

              <p className="mt-1 text-xs text-slate-500">
                {satellite.Satellite_Type}
                {" · "}
                {satellite.Orbit_Type}
              </p>

              <p className="mt-2 text-xs text-slate-500">
                Weight: {formatNumber(satellite.Weight_kg)} kg
              </p>
            </div>
          ))}

        </div>

      </section>

      {/* Edit Modal */}
      <Modal
        open={editing}
        title="Edit Mission"
        size="lg"
        onClose={() => {
          if (!isSaving) setEditing(false);
        }}
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setEditing(false)}
              disabled={isSaving}
            >
              Cancel
            </Button>

            <Button
              type="submit"
              form="mission-detail-form"
              disabled={isSaving}
            >
              {isSaving ? "Saving..." : "Save Changes"}
            </Button>
          </>
        }
      >
        {form && (
          <form
            id="mission-detail-form"
            onSubmit={submit}
          >
            <MissionForm
              form={form}
              errors={errors}
              onChange={onChange}
              agencies={agencies}
              missionTypes={typeSuggestions}
            />
          </form>
        )}
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmationDialog
        open={confirming}
        title="Delete Mission"
        confirmLabel={isDeleting ? "Deleting..." : "Delete"}
        message={`Delete ${mission.Mission_Name}? Linked launches, satellites, and crew assignments must be removed first.`}
        onClose={() => {
          if (!isDeleting) setConfirming(false);
        }}
        onConfirm={handleDelete}
      />

    </div>
  );
}