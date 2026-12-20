import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Pencil, Plus, Trash2 } from "lucide-react";

import PageHeader from "../components/common/PageHeader";
import SearchBar from "../components/common/SearchBar";
import FilterDropdown from "../components/common/FilterDropdown";
import Button from "../components/common/Button";
import Modal from "../components/common/Modal";
import IconButton from "../components/common/IconButton";
import EmptyState from "../components/common/EmptyState";
import LoadingState from "../components/common/LoadingState";
import Pagination from "../components/common/Pagination";
import AstronautForm from "../components/forms/AstronautForm";
import ConfirmationDialog from "../components/common/ConfirmationDialog";

import { useOperations } from "../context/OperationsContext";
import useInitialLoad from "../hooks/useInitialLoad";
import { initials, labelOf, paginate } from "../utils/format";

const EMPTY = {
  First_Name: "",
  Last_Name: "",
  Date_of_Birth: "",
  Rank: "",
  AgencyID: "",
  Nationalities: "",
  Is_Pilot: false,
  Flight_Hours: "",
  Is_Specialist: false,
  Science_Field: "",
  Dual_Cert_Date: "",
};

const PAGE_SIZE = 9;

const fullName = (astronaut) =>
  `${astronaut.First_Name} ${astronaut.Last_Name}`;

export default function Astronauts() {
  const loading = useInitialLoad();

  const {
    astronauts,
    agencies,
    assignments,
    astronautNationalities,
    pilotAstronauts,
    missionSpecialists,
    pilotSpecialists,
    saveRecord,
    removeRecord,
  } = useOperations();

  const [search, setSearch] = useState("");
  const [specialization, setSpecialization] = useState("all");
  const [agency, setAgency] = useState("all");
  const [page, setPage] = useState(1);
  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});
  const [pendingDelete, setPendingDelete] = useState(null);

  const nationalityCount = new Set(
    astronautNationalities.map((item) => item.Nationality)
  ).size;

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();

    return astronauts.filter((astronaut) => {
      const name = fullName(astronaut);

      const nationalities = astronautNationalities
        .filter((item) => item.AstronautID === astronaut.AstronautID)
        .map((item) => item.Nationality)
        .join(" ");

      const agencyName = labelOf(
        agencies,
        "AgencyID",
        astronaut.AgencyID,
        "Agency_Name"
      );

      const matchesQuery = `${name} ${nationalities} ${astronaut.Rank || ""} ${agencyName}`
        .toLowerCase()
        .includes(query);

      const isPilot = pilotAstronauts.some(
        (item) => item.AstronautID === astronaut.AstronautID
      );

      const isSpecialist = missionSpecialists.some(
        (item) => item.AstronautID === astronaut.AstronautID
      );

      const matchesSpecialization =
        specialization === "all" ||
        (specialization === "pilot" && isPilot) ||
        (specialization === "specialist" && isSpecialist) ||
        (specialization === "both" && isPilot && isSpecialist) ||
        (specialization === "none" && !isPilot && !isSpecialist);

      const matchesAgency =
        agency === "all" || String(astronaut.AgencyID) === agency;

      return matchesQuery && matchesSpecialization && matchesAgency;
    });
  }, [
    astronauts,
    agencies,
    astronautNationalities,
    pilotAstronauts,
    missionSpecialists,
    search,
    specialization,
    agency,
  ]);

  const paged = paginate(filtered, page, PAGE_SIZE);

  const openForm = (astronaut) => {
    setErrors({});

    if (!astronaut) {
      setForm({ ...EMPTY });
      return;
    }

    const id = astronaut.AstronautID;

    const pilot = pilotAstronauts.find(
      (item) => item.AstronautID === id
    );

    const specialist = missionSpecialists.find(
      (item) => item.AstronautID === id
    );

    const dual = pilotSpecialists.find(
      (item) => item.AstronautID === id
    );

    const nationalities = astronautNationalities
      .filter((item) => item.AstronautID === id)
      .map((item) => item.Nationality);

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

    if (form.Is_Pilot) {
      if (
        form.Flight_Hours === "" ||
        !Number.isFinite(Number(form.Flight_Hours)) ||
        Number(form.Flight_Hours) < 0
      ) {
        nextErrors.Flight_Hours = "Enter valid flight hours.";
      }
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

    const isEdit = Boolean(form.AstronautID);

    const astronautID = isEdit
      ? Number(form.AstronautID)
      : Math.max(0, ...astronauts.map((item) => item.AstronautID)) + 1;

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
      `${fullName(row)} ${isEdit ? "updated" : "added"}.`,
      "Astronaut",
      isEdit
    );

    // Replace existing nationality records.
    if (isEdit) {
      astronautNationalities
        .filter((item) => item.AstronautID === astronautID)
        .forEach((item) => {
          removeRecord(
            "astronautNationalities",
            {
              AstronautID: item.AstronautID,
              Nationality: item.Nationality,
            },
            "Nationality",
            "Astronaut"
          );
        });
    }

    nationalities.forEach((nationality) => {
      saveRecord(
        "astronautNationalities",
        {
          AstronautID: astronautID,
          Nationality: nationality,
        },
        "Nationality saved.",
        "Astronaut",
        false
      );
    });

    // Remove old specializations before saving the selected ones.
    if (isEdit) {
      pilotAstronauts
        .filter((item) => item.AstronautID === astronautID)
        .forEach((item) =>
          removeRecord(
            "pilotAstronauts",
            astronautID,
            "Pilot specialization",
            "Astronaut"
          )
        );

      missionSpecialists
        .filter((item) => item.AstronautID === astronautID)
        .forEach((item) =>
          removeRecord(
            "missionSpecialists",
            astronautID,
            "Mission specialist",
            "Astronaut"
          )
        );

      pilotSpecialists
        .filter((item) => item.AstronautID === astronautID)
        .forEach((item) =>
          removeRecord(
            "pilotSpecialists",
            astronautID,
            "Dual specialization",
            "Astronaut"
          )
        );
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

  if (loading) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Astronauts"
          description="Crew profiles, agency affiliation, and specialization."
        />
        <LoadingState />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Astronauts"
        description="Crew profiles, agency affiliation, and specialization."
        actions={
          <Button onClick={() => openForm(null)}>
            <Plus size={16} /> Add astronaut
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          ["Astronauts", astronauts.length],
          ["Nationalities", nationalityCount],
          [
            "Mission assignments",
            new Set(assignments.map((item) => item.AstronautID)).size,
          ],
        ].map(([label, value]) => (
          <div
            key={label}
            className="rounded-xl border border-slate-200 bg-white p-4"
          >
            <p className="text-xs text-slate-500">{label}</p>
            <p className="mt-2 text-2xl font-semibold text-slate-900">
              {value}
            </p>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
        <FilterDropdown
          label="Specialization"
          value={specialization}
          onChange={(value) => {
            setSpecialization(value);
            setPage(1);
          }}
          options={[
            { value: "all", label: "All specializations" },
            { value: "pilot", label: "Pilots" },
            { value: "specialist", label: "Mission specialists" },
            { value: "both", label: "Both" },
            { value: "none", label: "Unassigned" },
          ]}
        />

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

        <SearchBar
          value={search}
          onChange={(value) => {
            setSearch(value);
            setPage(1);
          }}
          placeholder="Search astronauts..."
          className="lg:ml-auto lg:w-72"
        />
      </div>

      {paged.slice.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white">
          <EmptyState
            title="No astronauts found"
            description="Adjust the filters or add an astronaut profile."
          />
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {paged.slice.map((astronaut) => {
            const id = astronaut.AstronautID;

            const nationalities = astronautNationalities
              .filter((item) => item.AstronautID === id)
              .map((item) => item.Nationality);

            const isPilot = pilotAstronauts.some(
              (item) => item.AstronautID === id
            );

            const isSpecialist = missionSpecialists.some(
              (item) => item.AstronautID === id
            );

            const flightCount = assignments.filter(
              (item) => item.AstronautID === id
            ).length;

            return (
              <article
                key={id}
                className="rounded-xl border border-slate-200 bg-white p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <Link
                    to={`/astronauts/${id}`}
                    className="flex min-w-0 items-center gap-3"
                  >
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-blue-50 text-sm font-semibold text-blue-800">
                      {initials(fullName(astronaut))}
                    </div>

                    <div className="min-w-0">
                      <h2 className="truncate text-sm font-semibold text-slate-900">
                        {fullName(astronaut)}
                      </h2>

                      <p className="truncate text-xs text-slate-500">
                        {nationalities.join(", ") || "Nationality not specified"}
                      </p>
                    </div>
                  </Link>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  {isPilot && (
                    <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700">
                      Pilot
                    </span>
                  )}

                  {isSpecialist && (
                    <span className="rounded-full bg-violet-50 px-2.5 py-1 text-xs font-medium text-violet-700">
                      Mission Specialist
                    </span>
                  )}

                  {!isPilot && !isSpecialist && (
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-500">
                      No specialization
                    </span>
                  )}
                </div>

                <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <dt className="text-xs text-slate-400">Agency</dt>
                    <dd className="mt-1 text-slate-700">
                      {labelOf(
                        agencies,
                        "AgencyID",
                        astronaut.AgencyID,
                        "Agency_Name"
                      )}
                    </dd>
                  </div>

                  <div>
                    <dt className="text-xs text-slate-400">Rank</dt>
                    <dd className="mt-1 text-slate-700">
                      {astronaut.Rank || "—"}
                    </dd>
                  </div>

                  <div>
                    <dt className="text-xs text-slate-400">Assignments</dt>
                    <dd className="mt-1 text-slate-700">{flightCount}</dd>
                  </div>

                  <div>
                    <dt className="text-xs text-slate-400">Flight hours</dt>
                    <dd className="mt-1 text-slate-700">
                      {pilotAstronauts.find(
                        (item) => item.AstronautID === id
                      )?.Flight_Hours ?? "—"}
                    </dd>
                  </div>
                </dl>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                  <Link
                    to={`/astronauts/${id}`}
                    className="text-xs font-medium text-blue-700"
                  >
                    Open profile
                  </Link>

                  <div className="flex items-center gap-1">
                    <IconButton
                      label="Edit astronaut"
                      onClick={() => openForm(astronaut)}
                    >
                      <Pencil size={16} />
                    </IconButton>

                    <IconButton
                      label="Delete astronaut"
                      tone="danger"
                      onClick={() => setPendingDelete(astronaut)}
                    >
                      <Trash2 size={16} />
                    </IconButton>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <Pagination
          page={paged.page}
          pages={paged.pages}
          total={paged.total}
          pageSize={PAGE_SIZE}
          onPageChange={setPage}
        />
      </div>

      <Modal
        open={Boolean(form)}
        title={form?.AstronautID ? "Edit astronaut" : "Add astronaut"}
        size="lg"
        onClose={() => setForm(null)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setForm(null)}>
              Cancel
            </Button>
            <Button type="submit" form="astronaut-form">
              {form?.AstronautID ? "Save changes" : "Add astronaut"}
            </Button>
          </>
        }
      >
        {form && (
          <form id="astronaut-form" onSubmit={submit}>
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
        open={Boolean(pendingDelete)}
        title="Delete astronaut"
        message={
          pendingDelete
            ? `Delete ${fullName(pendingDelete)}? Mission assignments must be cleared first.`
            : ""
        }
        onClose={() => setPendingDelete(null)}
        onConfirm={() => {
          const id = pendingDelete.AstronautID;

          if (assignments.some((item) => item.AstronautID === id)) {
            setPendingDelete(null);
            return;
          }

          astronautNationalities
            .filter((item) => item.AstronautID === id)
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

          removeRecord("pilotAstronauts", id, "Pilot specialization", "Astronaut");
          removeRecord("missionSpecialists", id, "Mission specialist", "Astronaut");
          removeRecord("pilotSpecialists", id, "Dual specialization", "Astronaut");

          removeRecord(
            "astronauts",
            id,
            fullName(pendingDelete),
            "Astronaut"
          );

          setPendingDelete(null);
        }}
      />
    </div>
  );
}