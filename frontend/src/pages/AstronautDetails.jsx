import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Pencil, Trash2 } from "lucide-react";

import PageHeader from "../components/common/PageHeader";
import Button from "../components/common/Button";
import DetailCard from "../components/common/DetailCard";
import EmptyState from "../components/common/EmptyState";
import Modal from "../components/common/Modal";
import ConfirmationDialog from "../components/common/ConfirmationDialog";
import AstronautForm from "../components/forms/AstronautForm";

import { useOperations } from "../context/OperationsContext";
import { formatDate, initials, labelOf } from "../utils/format";

const fullName = (astronaut) =>
  `${astronaut.First_Name} ${astronaut.Last_Name}`;

export default function AstronautDetails() {
  const { id } = useParams();

  const {
    astronauts,
    agencies,
    missions,
    assignments,
    astronautNationalities,
    pilotAstronauts,
    missionSpecialists,
    pilotSpecialists,
    saveRecord,
    removeRecord,
  } = useOperations();

  const astronaut = astronauts.find(
    (row) => row.AstronautID === Number(id)
  );

  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});
  const [confirming, setConfirming] = useState(false);

  if (!astronaut) {
    return (
      <EmptyState
        title="Astronaut not found"
        description="This profile is not in the current roster."
        action={
          <Link
            to="/astronauts"
            className="text-sm font-medium text-blue-700"
          >
            Back to astronauts
          </Link>
        }
      />
    );
  }

  const astronautID = astronaut.AstronautID;

  const nationalities = astronautNationalities
    .filter((item) => item.AstronautID === astronautID)
    .map((item) => item.Nationality);

  const pilot = pilotAstronauts.find(
    (item) => item.AstronautID === astronautID
  );

  const specialist = missionSpecialists.find(
    (item) => item.AstronautID === astronautID
  );

  const dual = pilotSpecialists.find(
    (item) => item.AstronautID === astronautID
  );

  const flights = assignments
    .filter((assignment) => assignment.AstronautID === astronautID)
    .map((assignment) => ({
      ...assignment,
      mission: missions.find(
        (mission) => mission.MissionID === assignment.MissionID
      ),
    }));

  const openEdit = () => {
    setErrors({});

    setForm({
      ...astronaut,
      AgencyID: String(astronaut.AgencyID),
      Nationalities: nationalities.join(", "),
      Is_Pilot: Boolean(pilot),
      Flight_Hours: pilot?.Flight_Hours ?? "",
      Is_Specialist: Boolean(specialist),
      Science_Field: specialist?.Science_Field || "",
      Dual_Cert_Date: dual?.Dual_Cert_Date || "",
    });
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

    const nationalities = [
      ...new Set(
        String(form.Nationalities || "")
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean)
      ),
    ];

    const nextErrors = {};

    if (!form.First_Name.trim()) {
      nextErrors.First_Name = "First name is required.";
    }

    if (!form.Last_Name.trim()) {
      nextErrors.Last_Name = "Last name is required.";
    }

    if (!form.Date_of_Birth) {
      nextErrors.Date_of_Birth = "Date of birth is required.";
    }

    if (!form.AgencyID) {
      nextErrors.AgencyID = "Select an agency.";
    }

    if (!nationalities.length) {
      nextErrors.Nationalities = "Enter at least one nationality.";
    }

    if (
      form.Is_Pilot &&
      (
        form.Flight_Hours === "" ||
        !Number.isFinite(Number(form.Flight_Hours)) ||
        Number(form.Flight_Hours) < 0
      )
    ) {
      nextErrors.Flight_Hours = "Enter valid flight hours.";
    }

    if (form.Is_Specialist && !form.Science_Field.trim()) {
      nextErrors.Science_Field = "Science field is required.";
    }

    if (
      form.Is_Pilot &&
      form.Is_Specialist &&
      !form.Dual_Cert_Date
    ) {
      nextErrors.Dual_Cert_Date = "Certification date is required.";
    }

    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      return;
    }

    const row = {
      AstronautID: astronautID,
      First_Name: form.First_Name.trim(),
      Last_Name: form.Last_Name.trim(),
      Date_of_Birth: form.Date_of_Birth,
      Rank: form.Rank.trim() || null,
      AgencyID: Number(form.AgencyID),
    };

    saveRecord(
      "astronauts",
      row,
      `${fullName(row)} updated.`,
      "Astronaut",
      true
    );

    astronautNationalities
      .filter((item) => item.AstronautID === astronautID)
      .forEach((item) =>
        removeRecord(
          "astronautNationalities",
          {
            AstronautID: item.AstronautID,
            Nationality: item.Nationality,
          },
          "Nationality",
          "Astronaut"
        )
      );

    nationalities.forEach((nationality) =>
      saveRecord(
        "astronautNationalities",
        {
          AstronautID: astronautID,
          Nationality: nationality,
        },
        "Nationality saved.",
        "Astronaut",
        false
      )
    );

    if (pilot) {
      removeRecord("pilotAstronauts", astronautID, "Pilot specialization", "Astronaut");
    }

    if (specialist) {
      removeRecord("missionSpecialists", astronautID, "Mission specialist", "Astronaut");
    }

    if (dual) {
      removeRecord("pilotSpecialists", astronautID, "Dual specialization", "Astronaut");
    }

    if (form.Is_Pilot) {
      saveRecord(
        "pilotAstronauts",
        {
          AstronautID: astronautID,
          Flight_Hours: Number(form.Flight_Hours),
        },
        "Pilot specialization saved.",
        "Astronaut",
        false
      );
    }

    if (form.Is_Specialist) {
      saveRecord(
        "missionSpecialists",
        {
          AstronautID: astronautID,
          Science_Field: form.Science_Field.trim(),
        },
        "Mission specialist saved.",
        "Astronaut",
        false
      );
    }

    if (form.Is_Pilot && form.Is_Specialist) {
      saveRecord(
        "pilotSpecialists",
        {
          AstronautID: astronautID,
          Dual_Cert_Date: form.Dual_Cert_Date,
        },
        "Dual certification saved.",
        "Astronaut",
        false
      );
    }

    setForm(null);
  };

  return (
    <div className="space-y-6">
      <Link
        to="/astronauts"
        className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-800"
      >
        <ArrowLeft size={15} /> Astronauts
      </Link>

      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-blue-50 text-lg font-semibold text-blue-800">
              {initials(fullName(astronaut))}
            </div>

            <div>
              <PageHeader
                title={fullName(astronaut)}
                description={nationalities.join(", ")}
              />

              <p className="mt-2 text-sm text-slate-500">
                {astronaut.Rank || "Rank not specified"}
              </p>
            </div>
          </div>

          <div className="flex gap-2">
            <Button variant="secondary" onClick={openEdit}>
              <Pencil size={15} /> Edit
            </Button>

            <Button variant="danger" onClick={() => setConfirming(true)}>
              <Trash2 size={15} /> Delete
            </Button>
          </div>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          <DetailCard
            label="Agency"
            value={labelOf(
              agencies,
              "AgencyID",
              astronaut.AgencyID,
              "Agency_Name"
            )}
          />

          <DetailCard
            label="Date of birth"
            value={formatDate(astronaut.Date_of_Birth)}
          />

          <DetailCard
            label="Mission assignments"
            value={String(flights.length)}
          />
        </div>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="text-sm font-semibold text-slate-900">
          Specialization
        </h2>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {pilot && (
            <DetailCard
              label="Pilot flight hours"
              value={`${pilot.Flight_Hours} hours`}
            />
          )}

          {specialist && (
            <DetailCard
              label="Science field"
              value={specialist.Science_Field}
            />
          )}

          {dual && (
            <DetailCard
              label="Dual certification"
              value={formatDate(dual.Dual_Cert_Date)}
            />
          )}

          {!pilot && !specialist && (
            <p className="text-sm text-slate-500">
              No specialization recorded.
            </p>
          )}
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="text-sm font-semibold text-slate-900">
          Mission history
        </h2>

        <div className="mt-4 space-y-3">
          {flights.length === 0 && (
            <p className="text-sm text-slate-500">
              No missions have been assigned.
            </p>
          )}

          {flights.map((flight) => (
            <Link
              key={`${flight.AstronautID}-${flight.MissionID}`}
              to={`/missions/${flight.MissionID}`}
              className="flex flex-col gap-2 rounded-lg border border-slate-100 px-4 py-3 hover:border-blue-200 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <p className="text-sm font-medium text-slate-800">
                  {flight.mission?.Mission_Name || "Unknown mission"}
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  {flight.Role}
                  {flight.mission?.Objective
                    ? ` · ${flight.mission.Objective}`
                    : ""}
                </p>
              </div>

              <div className="text-xs text-slate-500">
                Assigned: {formatDate(flight.Assigned_Date)}
              </div>
            </Link>
          ))}
        </div>
      </section>

      <Modal
        open={Boolean(form)}
        title="Edit astronaut"
        size="lg"
        onClose={() => setForm(null)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setForm(null)}>
              Cancel
            </Button>

            <Button type="submit" form="astronaut-detail-form">
              Save changes
            </Button>
          </>
        }
      >
        {form && (
          <form id="astronaut-detail-form" onSubmit={submit}>
            <AstronautForm
              form={form}
              errors={errors}
              onChange={onChange}
              agencies={agencies}
            />
          </form>
        )}
      </Modal>

      <ConfirmationDialog
        open={confirming}
        title="Delete astronaut"
        message={`Delete ${fullName(astronaut)}? Mission assignments must be cleared first.`}
        onClose={() => setConfirming(false)}
        onConfirm={() => {
          if (assignments.some((item) => item.AstronautID === astronautID)) {
            setConfirming(false);
            return;
          }

          astronautNationalities
            .filter((item) => item.AstronautID === astronautID)
            .forEach((item) =>
              removeRecord(
                "astronautNationalities",
                {
                  AstronautID: item.AstronautID,
                  Nationality: item.Nationality,
                },
                "Nationality",
                "Astronaut"
              )
            );

          removeRecord("pilotAstronauts", astronautID, "Pilot specialization", "Astronaut");
          removeRecord("missionSpecialists", astronautID, "Mission specialist", "Astronaut");
          removeRecord("pilotSpecialists", astronautID, "Dual specialization", "Astronaut");

          removeRecord(
            "astronauts",
            astronautID,
            fullName(astronaut),
            "Astronaut"
          );

          setConfirming(false);
        }}
      />
    </div>
  );
}