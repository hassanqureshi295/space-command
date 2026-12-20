import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Pencil, Trash2 } from "lucide-react";

import PageHeader from "../components/common/PageHeader";
import Button from "../components/common/Button";
import DetailCard from "../components/common/DetailCard";
import StatusBadge from "../components/common/StatusBadge";
import EmptyState from "../components/common/EmptyState";
import Modal from "../components/common/Modal";
import ConfirmationDialog from "../components/common/ConfirmationDialog";

import MissionForm from "../components/forms/MissionForm";

import { useOperations } from "../context/OperationsContext";
import { formatDate, formatTime, labelOf } from "../utils/format";
import { validateMission } from "../utils/validate";

export default function MissionDetails() {
  const { id } = useParams();

  const {
    missions,
    agencies,
    launches,
    rockets,
    sites,
    satellites,
    astronauts,
    assignments,
    saveRecord,
    removeRecord,
  } = useOperations();

  const mission = missions.find(
    (row) => row.MissionID === Number(id)
  );

  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});
  const [confirming, setConfirming] = useState(false);

  if (!mission) {
    return (
      <EmptyState
        title="Mission not found"
        description="This mission is not in the current register."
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

  const missionLaunches = launches.filter(
    (launch) => launch.MissionID === mission.MissionID
  );

  const missionSatellites = satellites.filter(
    (satellite) => satellite.MissionID === mission.MissionID
  );

  const crew = assignments
    .filter(
      (assignment) =>
        assignment.MissionID === mission.MissionID
    )
    .map((assignment) => ({
      ...assignment,
      astronaut: astronauts.find(
        (astronaut) =>
          astronaut.AstronautID === assignment.AstronautID
      ),
    }));

  const startEdit = () => {
    setForm({
      ...mission,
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

  const submit = (event) => {
    event.preventDefault();

    const nextErrors = validateMission(form);

    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      return;
    }

    const row = {
      MissionID: mission.MissionID,
      Mission_Name: form.Mission_Name.trim(),
      Objective: form.Objective?.trim() || null,
      Mission_Type: form.Mission_Type || null,
      Start_Date: form.Start_Date,
      Status: form.Status,
      AgencyID: Number(form.AgencyID),
    };

    saveRecord(
      "missions",
      row,
      `${row.Mission_Name} updated.`,
      "Mission",
      true
    );

    setEditing(false);
  };

  return (
    <div className="space-y-6">

      <Link
        to="/missions"
        className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-800"
      >
        <ArrowLeft size={15} />
        Missions
      </Link>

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
          value={labelOf(
            agencies,
            "AgencyID",
            mission.AgencyID,
            "Agency_Name"
          )}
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
            Launch Association
          </h2>

          <div className="mt-4 space-y-3">

            {missionLaunches.length === 0 && (
              <p className="text-sm text-slate-500">
                No launch has been filed for this mission.
              </p>
            )}

            {missionLaunches.map((launch) => (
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
                  {labelOf(
                    rockets,
                    "RocketID",
                    launch.RocketID,
                    "Rocket_Name"
                  )}
                  {" from "}
                  {labelOf(
                    sites,
                    "SiteID",
                    launch.SiteID,
                    "Site_Name"
                  )}
                </p>
              </div>
            ))}

          </div>
        </section>

        {/* Crew Assignments */}
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-sm font-semibold text-slate-900">
            Crew Assignments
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
                  {assignment.astronaut
                    ? `${assignment.astronaut.First_Name} ${assignment.astronaut.Last_Name}`
                    : "Unknown astronaut"}
                </span>

                <span className="text-xs text-slate-500">
                  {assignment.Role}
                </span>
              </Link>
            ))}

          </div>
        </section>

      </div>

      {/* Satellites */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">

        <h2 className="text-sm font-semibold text-slate-900">
          Associated Satellites
        </h2>

        <div className="mt-4 grid gap-3 md:grid-cols-2">

          {missionSatellites.length === 0 && (
            <p className="text-sm text-slate-500">
              No satellites are linked to this mission.
            </p>
          )}

          {missionSatellites.map((satellite) => (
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
                Weight: {satellite.Weight_kg} kg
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
        onClose={() => setEditing(false)}
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setEditing(false)}
            >
              Cancel
            </Button>

            <Button
              type="submit"
              form="mission-detail-form"
            >
              Save Changes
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
            />
          </form>
        )}
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmationDialog
        open={confirming}
        title="Delete Mission"
        message={`Delete ${mission.Mission_Name}? Linked launches, satellites, and crew assignments must be removed first.`}
        onClose={() => setConfirming(false)}
        onConfirm={() => {
          const removed = removeRecord(
            "missions",
            mission.MissionID,
            mission.Mission_Name,
            "Mission"
          );

          setConfirming(false);

          if (removed) {
            window.history.back();
          }
        }}
      />

    </div>
  );
}