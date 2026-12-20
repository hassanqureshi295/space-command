import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Pencil, Plus } from "lucide-react";

import PageHeader from "../components/common/PageHeader";
import SearchBar from "../components/common/SearchBar";
import FilterDropdown from "../components/common/FilterDropdown";
import Button from "../components/common/Button";
import Modal from "../components/common/Modal";
import FormField, { inputClass } from "../components/common/FormField";
import DetailCard from "../components/common/DetailCard";
import StatusBadge from "../components/common/StatusBadge";
import EmptyState from "../components/common/EmptyState";
import LoadingState from "../components/common/LoadingState";
import Pagination from "../components/common/Pagination";

import { useOperations } from "../context/OperationsContext";
import useInitialLoad from "../hooks/useInitialLoad";

import {
  formatDate,
  formatTime,
  labelOf,
  paginate,
} from "../utils/format";

const RESULTS = ["Success", "Failure", "Delayed"];

const EMPTY = {
  MissionID: "",
  Launch_No: "",
  RocketID: "",
  SiteID: "",
  Launch_Date: "",
  Launch_Time: "",
  Result: "",
  Orbit_Achieved: "",
  Failure_Cause: "",
  Delay_Reason: "",
  Rescheduled_Date: "",
};

const PAGE_SIZE = 6;

const SUBTYPE_COLLECTIONS = {
  Success: "successfulLaunches",
  Failure: "failedLaunches",
  Delayed: "delayedLaunches",
};

function launchKey(launch) {
  return `${launch.MissionID}-${launch.Launch_No}`;
}

export default function Launches() {
  const loading = useInitialLoad();

  const {
    launches,
    missions,
    rockets,
    sites,
    successfulLaunches,
    failedLaunches,
    delayedLaunches,
    saveRecord,
    removeRecord,
  } = useOperations();

  const [params] = useSearchParams();

  const [search, setSearch] = useState(params.get("q") || "");
  const [result, setResult] = useState("all");
  const [page, setPage] = useState(1);
  const [selectedKey, setSelectedKey] = useState(null);
  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    const query = params.get("q");

    if (query) {
      setSearch(query);
      setPage(1);
    }
  }, [params]);

  const decorated = useMemo(
    () =>
      launches.map((launch) => ({
        ...launch,
        mission: labelOf(
          missions,
          "MissionID",
          launch.MissionID,
          "Mission_Name"
        ),
        rocket: labelOf(
          rockets,
          "RocketID",
          launch.RocketID,
          "Rocket_Name"
        ),
        site: labelOf(
          sites,
          "SiteID",
          launch.SiteID,
          "Site_Name"
        ),
      })),
    [launches, missions, rockets, sites]
  );

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();

    return [...decorated]
      .sort((a, b) => {
        const dateA = new Date(
          `${a.Launch_Date || ""}T${a.Launch_Time || "00:00"}`
        ).getTime();

        const dateB = new Date(
          `${b.Launch_Date || ""}T${b.Launch_Time || "00:00"}`
        ).getTime();

        return (
          (Number.isNaN(dateA) ? 0 : dateA) -
          (Number.isNaN(dateB) ? 0 : dateB)
        );
      })
      .filter((launch) => {
        const searchableText = [
          launch.mission,
          launch.rocket,
          launch.site,
          launch.MissionID,
          launch.Launch_No,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        const matchesQuery = searchableText.includes(query);
        const matchesResult =
          result === "all" || launch.Result === result;

        return matchesQuery && matchesResult;
      });
  }, [decorated, search, result]);

  const paged = paginate(filtered, page, PAGE_SIZE);

  const selected =
    filtered.find((launch) => launchKey(launch) === selectedKey) ||
    paged.slice[0] ||
    null;

  const openForm = (launch) => {
    setErrors({});

    if (!launch) {
      setForm({ ...EMPTY });
      return;
    }

    const key = {
      MissionID: launch.MissionID,
      Launch_No: launch.Launch_No,
    };

    const subtypeCollection = SUBTYPE_COLLECTIONS[launch.Result];

    const subtypeRows = {
      successfulLaunches,
      failedLaunches,
      delayedLaunches,
    };

    const subtype = subtypeRows[subtypeCollection]?.find(
      (item) =>
        item.MissionID === key.MissionID &&
        item.Launch_No === key.Launch_No
    );

    setForm({
      ...EMPTY,
      ...launch,
      ...subtype,
      MissionID: String(launch.MissionID),
      Launch_No: String(launch.Launch_No),
      RocketID: String(launch.RocketID),
      SiteID: String(launch.SiteID),
      Launch_Date: String(launch.Launch_Date || "").slice(0, 10),
      Rescheduled_Date: String(
        subtype?.Rescheduled_Date || ""
      ).slice(0, 10),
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

  const validate = () => {
    const nextErrors = {};

    if (!form.MissionID) {
      nextErrors.MissionID = "Select a mission.";
    }

    if (!form.Launch_No || Number(form.Launch_No) <= 0) {
      nextErrors.Launch_No = "Enter a valid launch number.";
    }

    if (!form.RocketID) {
      nextErrors.RocketID = "Select a rocket.";
    }

    if (!form.SiteID) {
      nextErrors.SiteID = "Select a launch site.";
    }

    if (!form.Launch_Date) {
      nextErrors.Launch_Date = "Launch date is required.";
    }

    if (!form.Launch_Time) {
      nextErrors.Launch_Time = "Launch time is required.";
    }

    if (!form.Result) {
      nextErrors.Result = "Select a result.";
    }

    if (
      form.Result === "Success" &&
      !form.Orbit_Achieved.trim()
    ) {
      nextErrors.Orbit_Achieved = "Orbit achieved is required.";
    }

    if (
      form.Result === "Failure" &&
      !form.Failure_Cause.trim()
    ) {
      nextErrors.Failure_Cause = "Failure cause is required.";
    }

    if (
      form.Result === "Delayed" &&
      !form.Delay_Reason.trim()
    ) {
      nextErrors.Delay_Reason = "Delay reason is required.";
    }

    if (
      form.Result === "Delayed" &&
      !form.Rescheduled_Date
    ) {
      nextErrors.Rescheduled_Date = "Rescheduled date is required.";
    }

    setErrors(nextErrors);

    return Object.keys(nextErrors).length === 0;
  };

  const submit = (event) => {
    event.preventDefault();

    if (!validate()) return;

    const missionID = Number(form.MissionID);
    const launchNo = Number(form.Launch_No);

    const previousLaunch = form.isEdit
      ? launches.find(
        (item) =>
          item.MissionID === Number(form.originalMissionID) &&
          item.Launch_No === Number(form.originalLaunchNo)
      )
      : null;

    if (
      form.isEdit &&
      (previousLaunch?.MissionID !== missionID ||
        previousLaunch?.Launch_No !== launchNo)
    ) {
      setErrors({
        Launch_No: "Mission ID and launch number cannot be changed when editing.",
      });
      return;
    }

    const row = {
      MissionID: missionID,
      Launch_No: launchNo,
      Launch_Date: form.Launch_Date,
      Launch_Time: form.Launch_Time,
      Result: form.Result,
      RocketID: Number(form.RocketID),
      SiteID: Number(form.SiteID),
    };

    const previousResult = previousLaunch?.Result;
    const isEdit = Boolean(previousLaunch);

    const missionName = labelOf(
      missions,
      "MissionID",
      missionID,
      "Mission_Name"
    );

    saveRecord(
      "launches",
      row,
      `${missionName} launch ${isEdit ? "updated" : "added"}.`,
      "Launch",
      isEdit
    );

    const previousCollection =
      SUBTYPE_COLLECTIONS[previousResult];

    const nextCollection =
      SUBTYPE_COLLECTIONS[form.Result];

    const key = {
      MissionID: missionID,
      Launch_No: launchNo,
    };

    if (
      previousCollection &&
      previousCollection !== nextCollection
    ) {
      removeRecord(
        previousCollection,
        key,
        "Launch subtype",
        "Launch"
      );
    }

    let subtypeRow = null;

    if (form.Result === "Success") {
      subtypeRow = {
        ...key,
        Result: "Success",
        Orbit_Achieved: form.Orbit_Achieved.trim(),
      };
    }

    if (form.Result === "Failure") {
      subtypeRow = {
        ...key,
        Result: "Failure",
        Failure_Cause: form.Failure_Cause.trim(),
      };
    }

    if (form.Result === "Delayed") {
      subtypeRow = {
        ...key,
        Result: "Delayed",
        Delay_Reason: form.Delay_Reason.trim(),
        Rescheduled_Date: form.Rescheduled_Date,
      };
    }

    if (subtypeRow) {
      const subtypeRows = {
        successfulLaunches,
        failedLaunches,
        delayedLaunches,
      };

      const existingSubtype = subtypeRows[nextCollection]?.find(
        (item) =>
          item.MissionID === missionID &&
          item.Launch_No === launchNo
      );

      saveRecord(
        nextCollection,
        subtypeRow,
        `${form.Result} launch details saved.`,
        "Launch",
        Boolean(existingSubtype)
      );
    }

    setSelectedKey(launchKey(row));
    setForm(null);
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Launch Operations"
          description="Manage launch records and their outcomes."
        />
        <LoadingState />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Launch Operations"
        description="Manage launch records and their outcomes."
        actions={
          <Button onClick={() => openForm(null)}>
            <Plus size={16} />
            Add launch
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ["Total launches", launches.length],
          [
            "Successful",
            launches.filter((launch) => launch.Result === "Success").length,
          ],
          [
            "Failed",
            launches.filter((launch) => launch.Result === "Failure").length,
          ],
          [
            "Delayed",
            launches.filter((launch) => launch.Result === "Delayed").length,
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

      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 lg:flex-row lg:items-end">
        <FilterDropdown
          label="Result"
          value={result}
          onChange={(value) => {
            setResult(value);
            setPage(1);
          }}
          options={[
            { value: "all", label: "All results" },
            ...RESULTS.map((item) => ({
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
          placeholder="Search mission, rocket, or site..."
          className="lg:ml-auto lg:w-72"
        />
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.2fr)_minmax(280px,0.8fr)]">
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          {paged.slice.length === 0 ? (
            <EmptyState
              title="No launches found"
              description="Adjust the filters or add a launch."
            />
          ) : (
            <ol className="divide-y divide-slate-100">
              {paged.slice.map((launch) => {
                const key = launchKey(launch);
                const active = selectedKey
                  ? selectedKey === key
                  : selected && launchKey(selected) === key;

                return (
                  <li key={key}>
                    <button
                      type="button"
                      onClick={() => setSelectedKey(key)}
                      className={`flex w-full gap-4 px-5 py-4 text-left ${active
                          ? "bg-blue-50/70"
                          : "hover:bg-slate-50"
                        }`}
                    >
                      <div className="w-28 shrink-0">
                        <p className="text-sm font-medium text-slate-800">
                          {formatDate(launch.Launch_Date)}
                        </p>
                        <p className="text-xs text-slate-500">
                          {formatTime(launch.Launch_Time)}
                        </p>
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {launch.mission}
                        </p>

                        <p className="mt-1 truncate text-xs text-slate-500">
                          Launch #{launch.Launch_No} · {launch.rocket} ·{" "}
                          {launch.site}
                        </p>
                      </div>

                      <div className="hidden sm:flex">
                        <StatusBadge status={launch.Result} />
                      </div>
                    </button>
                  </li>
                );
              })}
            </ol>
          )}

          <Pagination
            page={paged.page}
            pages={paged.pages}
            total={paged.total}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
          />
        </div>

        <aside className="h-fit rounded-xl border border-slate-200 bg-white p-5">
          {!selected && (
            <p className="text-sm text-slate-500">
              Select a launch to inspect it.
            </p>
          )}

          {selected && (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs text-slate-500">
                    Launch #{selected.Launch_No}
                  </p>

                  <h2 className="mt-1 text-base font-semibold text-slate-900">
                    {selected.mission}
                  </h2>
                </div>

                <Button
                  variant="secondary"
                  onClick={() => openForm(selected)}
                >
                  <Pencil size={14} />
                  Edit
                </Button>
              </div>

              <div className="flex flex-wrap gap-2">
                <StatusBadge status={selected.Result} />
              </div>

              <div className="grid gap-3">
                <DetailCard
                  label="Launch number"
                  value={selected.Launch_No}
                />

                <DetailCard
                  label="Date"
                  value={formatDate(selected.Launch_Date)}
                />

                <DetailCard
                  label="Time"
                  value={formatTime(selected.Launch_Time)}
                />

                <DetailCard label="Rocket" value={selected.rocket} />

                <DetailCard
                  label="Launch site"
                  value={selected.site}
                />

                <DetailCard
                  label="Mission"
                  value={selected.mission}
                />

                {selected.Result === "Success" && (
                  <DetailCard
                    label="Orbit achieved"
                    value={
                      successfulLaunches.find(
                        (item) =>
                          item.MissionID === selected.MissionID &&
                          item.Launch_No === selected.Launch_No
                      )?.Orbit_Achieved || "—"
                    }
                  />
                )}

                {selected.Result === "Failure" && (
                  <DetailCard
                    label="Failure cause"
                    value={
                      failedLaunches.find(
                        (item) =>
                          item.MissionID === selected.MissionID &&
                          item.Launch_No === selected.Launch_No
                      )?.Failure_Cause || "—"
                    }
                  />
                )}

                {selected.Result === "Delayed" && (
                  <>
                    <DetailCard
                      label="Delay reason"
                      value={
                        delayedLaunches.find(
                          (item) =>
                            item.MissionID === selected.MissionID &&
                            item.Launch_No === selected.Launch_No
                        )?.Delay_Reason || "—"
                      }
                    />

                    <DetailCard
                      label="Rescheduled date"
                      value={formatDate(
                        delayedLaunches.find(
                          (item) =>
                            item.MissionID === selected.MissionID &&
                            item.Launch_No === selected.Launch_No
                        )?.Rescheduled_Date
                      )}
                    />
                  </>
                )}
              </div>
            </div>
          )}
        </aside>
      </div>

      <Modal
        open={Boolean(form)}
        title={form?.isEdit ? "Edit launch" : "Add launch"}
        size="lg"
        onClose={() => setForm(null)}
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setForm(null)}
            >
              Cancel
            </Button>

            <Button type="submit" form="launch-form">
              {form?.isEdit ? "Save changes" : "Add launch"}
            </Button>
          </>
        }
      >
        {form && (
          <form
            id="launch-form"
            onSubmit={submit}
            className="grid gap-4 sm:grid-cols-2"
          >
            <FormField
              label="Mission"
              required
              error={errors.MissionID}
            >
              <select
                className={inputClass(errors.MissionID)}
                value={form.MissionID}
                onChange={(event) =>
                  onChange("MissionID", event.target.value)
                }
                disabled={form.isEdit}
              >
                <option value="">Select mission</option>

                {missions.map((mission) => (
                  <option
                    key={mission.MissionID}
                    value={mission.MissionID}
                  >
                    {mission.Mission_Name}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField
              label="Launch number"
              required
              error={errors.Launch_No}
            >
              <input
                type="number"
                min="1"
                className={inputClass(errors.Launch_No)}
                value={form.Launch_No}
                onChange={(event) =>
                  onChange("Launch_No", event.target.value)
                }
                disabled={form.isEdit}
              />
            </FormField>

            <FormField
              label="Rocket"
              required
              error={errors.RocketID}
            >
              <select
                className={inputClass(errors.RocketID)}
                value={form.RocketID}
                onChange={(event) =>
                  onChange("RocketID", event.target.value)
                }
              >
                <option value="">Select rocket</option>

                {rockets.map((rocket) => (
                  <option
                    key={rocket.RocketID}
                    value={rocket.RocketID}
                  >
                    {rocket.Rocket_Name}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField
              label="Launch site"
              required
              error={errors.SiteID}
            >
              <select
                className={inputClass(errors.SiteID)}
                value={form.SiteID}
                onChange={(event) =>
                  onChange("SiteID", event.target.value)
                }
              >
                <option value="">Select site</option>

                {sites.map((site) => (
                  <option key={site.SiteID} value={site.SiteID}>
                    {site.Site_Name}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField
              label="Launch date"
              required
              error={errors.Launch_Date}
            >
              <input
                type="date"
                className={inputClass(errors.Launch_Date)}
                value={form.Launch_Date}
                onChange={(event) =>
                  onChange("Launch_Date", event.target.value)
                }
              />
            </FormField>

            <FormField
              label="Launch time"
              required
              error={errors.Launch_Time}
            >
              <input
                type="time"
                className={inputClass(errors.Launch_Time)}
                value={form.Launch_Time}
                onChange={(event) =>
                  onChange("Launch_Time", event.target.value)
                }
              />
            </FormField>

            <FormField
              label="Result"
              required
              error={errors.Result}
            >
              <select
                className={inputClass(errors.Result)}
                value={form.Result}
                onChange={(event) =>
                  onChange("Result", event.target.value)
                }
              >
                <option value="">Select result</option>

                {RESULTS.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </FormField>

            {form.Result === "Success" && (
              <FormField
                label="Orbit achieved"
                required
                error={errors.Orbit_Achieved}
              >
                <input
                  className={inputClass(errors.Orbit_Achieved)}
                  value={form.Orbit_Achieved}
                  onChange={(event) =>
                    onChange("Orbit_Achieved", event.target.value)
                  }
                />
              </FormField>
            )}

            {form.Result === "Failure" && (
              <FormField
                label="Failure cause"
                required
                error={errors.Failure_Cause}
              >
                <textarea
                  rows={3}
                  className={inputClass(errors.Failure_Cause)}
                  value={form.Failure_Cause}
                  onChange={(event) =>
                    onChange("Failure_Cause", event.target.value)
                  }
                />
              </FormField>
            )}

            {form.Result === "Delayed" && (
              <>
                <FormField
                  label="Delay reason"
                  required
                  error={errors.Delay_Reason}
                >
                  <textarea
                    rows={3}
                    className={inputClass(errors.Delay_Reason)}
                    value={form.Delay_Reason}
                    onChange={(event) =>
                      onChange("Delay_Reason", event.target.value)
                    }
                  />
                </FormField>

                <FormField
                  label="Rescheduled date"
                  required
                  error={errors.Rescheduled_Date}
                >
                  <input
                    type="date"
                    className={inputClass(errors.Rescheduled_Date)}
                    value={form.Rescheduled_Date}
                    onChange={(event) =>
                      onChange("Rescheduled_Date", event.target.value)
                    }
                  />
                </FormField>
              </>
            )}
          </form>
        )}
      </Modal>
    </div>
  );
}