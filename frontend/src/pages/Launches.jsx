import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Pencil, Plus, RefreshCw, Trash2 } from "lucide-react";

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
import ConfirmationDialog from "../components/common/ConfirmationDialog";

import { useOperations } from "../context/OperationsContext";
import { getLaunchOptions } from "../services/launchService";
import { LAUNCH_RESULTS } from "../data/constants";

import { formatDate, formatTime, paginate } from "../utils/format";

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

/*
|--------------------------------------------------------------------------
| Helpers
|--------------------------------------------------------------------------
| The database stores the launch time as text such as "17:55 UTC",
| while <input type="time"> works with "17:55".
*/

function launchKey(launch) {
  return `${launch.MissionID}-${launch.Launch_No}`;
}

function timeToInput(value) {
  const match = /^(\d{1,2}):(\d{2})/.exec(String(value || ""));

  return match ? `${match[1].padStart(2, "0")}:${match[2]}` : "";
}

function timeToDb(value) {
  return `${value} UTC`;
}

function textareaClass(error) {
  return `w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-blue-500 ${error ? "border-rose-300" : "border-slate-200"
    }`;
}

export default function Launches() {
  const {
    launches,
    missions,
    loading,
    loadErrors,
    reload,
    saveRecord,
    removeRecord,
  } = useOperations();

  const [params] = useSearchParams();

  const [options, setOptions] = useState({ rockets: [], sites: [] });
  const [optionsError, setOptionsError] = useState(null);

  const [search, setSearch] = useState(params.get("q") || "");
  const [result, setResult] = useState("all");
  const [missionFilter, setMissionFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [selectedKey, setSelectedKey] = useState(null);
  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});
  const [pendingDelete, setPendingDelete] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadError = loadErrors?.launches || loadErrors?.missions;

  // Rockets and launch sites for the form dropdowns.
  const loadOptions = useCallback(async () => {
    try {
      const data = await getLaunchOptions();

      setOptions({
        rockets: data.rockets || [],
        sites: data.sites || [],
      });

      setOptionsError(null);
    } catch (error) {
      setOptionsError(
        error.message || "Unable to load rockets and launch sites."
      );
    }
  }, []);

  useEffect(() => {
    loadOptions();
  }, [loadOptions]);

  // Opened from the header search (?q=...).
  useEffect(() => {
    const query = params.get("q");

    if (query) {
      setSearch(query);
      setPage(1);
    }
  }, [params]);

  // Add readable names (live lookups first, database names as fallback).
  const decorated = useMemo(
    () =>
      launches.map((launch) => ({
        ...launch,
        mission:
          missions.find((item) => item.MissionID === launch.MissionID)
            ?.Mission_Name ||
          launch.Mission_Name ||
          "—",
        rocket:
          options.rockets.find((item) => item.RocketID === launch.RocketID)
            ?.Rocket_Name ||
          launch.Rocket_Name ||
          "—",
        site:
          options.sites.find((item) => item.SiteID === launch.SiteID)
            ?.Site_Name ||
          launch.Site_Name ||
          "—",
      })),
    [launches, missions, options]
  );

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();

    const sortValue = (launch) =>
      `${String(launch.Launch_Date || "").slice(0, 10)}T${timeToInput(launch.Launch_Time) || "00:00"
      }`;

    return [...decorated]
      .sort((a, b) => sortValue(b).localeCompare(sortValue(a)))
      .filter((launch) => {
        const searchableText = [
          launch.mission,
          launch.rocket,
          launch.site,
          launch.Orbit_Achieved,
          launch.Failure_Cause,
          launch.Delay_Reason,
          `launch ${launch.Launch_No}`,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        return (
          searchableText.includes(query) &&
          (result === "all" || launch.Result === result) &&
          (missionFilter === "all" ||
            String(launch.MissionID) === missionFilter)
        );
      });
  }, [decorated, search, result, missionFilter]);

  const paged = paginate(filtered, page, PAGE_SIZE);

  const selected =
    filtered.find((launch) => launchKey(launch) === selectedKey) ||
    paged.slice[0] ||
    null;

  /*
  |--------------------------------------------------------------------------
  | Form
  |--------------------------------------------------------------------------
  */

  const openForm = (launch) => {
    setErrors({});

    if (!launch) {
      setForm({ ...EMPTY, isEdit: false });
      return;
    }

    setForm({
      ...EMPTY,
      isEdit: true,
      originalResult: launch.Result,
      originalTime: launch.Launch_Time,
      MissionID: String(launch.MissionID),
      Launch_No: String(launch.Launch_No),
      RocketID: String(launch.RocketID),
      SiteID: String(launch.SiteID),
      Launch_Date: String(launch.Launch_Date || "").slice(0, 10),
      Launch_Time: timeToInput(launch.Launch_Time),
      Result: launch.Result,
      Orbit_Achieved: launch.Orbit_Achieved || "",
      Failure_Cause: launch.Failure_Cause || "",
      Delay_Reason: launch.Delay_Reason || "",
      Rescheduled_Date: String(launch.Rescheduled_Date || "").slice(0, 10),
    });
  };

  const closeForm = () => {
    if (!isSaving) setForm(null);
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

    if (
      form.Launch_No !== "" &&
      (!Number.isInteger(Number(form.Launch_No)) ||
        Number(form.Launch_No) <= 0)
    ) {
      nextErrors.Launch_No = "Enter a whole number above 0, or leave blank.";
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

    if (form.Result === "Success" && !form.Orbit_Achieved.trim()) {
      nextErrors.Orbit_Achieved = "Orbit achieved is required.";
    }

    if (form.Result === "Failure" && !form.Failure_Cause.trim()) {
      nextErrors.Failure_Cause = "Failure cause is required.";
    }

    if (form.Result === "Delayed") {
      if (!form.Delay_Reason.trim()) {
        nextErrors.Delay_Reason = "Delay reason is required.";
      }

      if (!form.Rescheduled_Date) {
        nextErrors.Rescheduled_Date = "Rescheduled date is required.";
      } else if (
        form.Launch_Date &&
        form.Rescheduled_Date < form.Launch_Date
      ) {
        nextErrors.Rescheduled_Date =
          "Rescheduled date cannot be before the launch date.";
      }
    }

    setErrors(nextErrors);

    return Object.keys(nextErrors).length === 0;
  };

  // CREATE / UPDATE LAUNCH
  const submit = async (event) => {
    event.preventDefault();

    if (isSaving || !validate()) return;

    // Keep the stored time text (e.g. "17:55 UTC") if it was not changed.
    const launchTime =
      form.isEdit &&
        timeToInput(form.originalTime) === form.Launch_Time
        ? form.originalTime
        : timeToDb(form.Launch_Time);

    const row = {
      MissionID: Number(form.MissionID),
      Launch_Date: form.Launch_Date,
      Launch_Time: launchTime,
      Result: form.Result,
      RocketID: Number(form.RocketID),
      SiteID: Number(form.SiteID),
    };

    // Only the details that belong to the chosen result are sent.
    if (form.Result === "Success") {
      row.Orbit_Achieved = form.Orbit_Achieved.trim();
    }

    if (form.Result === "Failure") {
      row.Failure_Cause = form.Failure_Cause.trim();
    }

    if (form.Result === "Delayed") {
      row.Delay_Reason = form.Delay_Reason.trim();
      row.Rescheduled_Date = form.Rescheduled_Date;
    }

    const missionName =
      missions.find((item) => item.MissionID === row.MissionID)
        ?.Mission_Name || "Mission";

    setIsSaving(true);

    try {
      const saved = form.isEdit
        ? await saveRecord(
          "launches",
          { ...row, Launch_No: Number(form.Launch_No) },
          `${missionName} launch #${form.Launch_No} updated.`,
          "Launch",
          true
        )
        : await saveRecord(
          "launches",
          {
            ...row,
            ...(form.Launch_No !== ""
              ? { Launch_No: Number(form.Launch_No) }
              : {}),
          },
          `${missionName} launch added.`,
          "Launch",
          false
        );

      if (saved) {
        setSelectedKey(launchKey(saved));
        setForm(null);
        setErrors({});

        if (!form.isEdit) setPage(1);
      }
    } finally {
      setIsSaving(false);
    }
  };

  // DELETE LAUNCH
  const handleDelete = async () => {
    if (!pendingDelete || isDeleting) return;

    setIsDeleting(true);

    try {
      const success = await removeRecord(
        "launches",
        {
          MissionID: pendingDelete.MissionID,
          Launch_No: pendingDelete.Launch_No,
        },
        `${pendingDelete.mission} launch #${pendingDelete.Launch_No}`,
        "Launch"
      );

      if (success) {
        setPendingDelete(null);
        setSelectedKey(null);
      }
    } finally {
      setIsDeleting(false);
    }
  };

  /*
  |--------------------------------------------------------------------------
  | Render
  |--------------------------------------------------------------------------
  */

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

  const countOf = (value) =>
    launches.filter((launch) => launch.Result === value).length;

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

      {(loadError || optionsError) && (
        <div className="flex flex-col gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-rose-800">
            {loadError || optionsError}
          </p>

          <Button
            variant="secondary"
            onClick={() => {
              if (loadError) reload();
              if (optionsError) loadOptions();
            }}
          >
            <RefreshCw size={15} />
            Try again
          </Button>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Total launches</p>

          <p className="mt-2 text-2xl font-semibold text-slate-900">
            {launches.length}
          </p>
        </div>

        {LAUNCH_RESULTS.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => {
              setResult(result === item ? "all" : item);
              setPage(1);
            }}
            className={`rounded-xl border bg-white p-4 text-left transition-colors ${result === item
              ? "border-blue-300"
              : "border-slate-200 hover:border-slate-300"
              }`}
          >
            <p className="text-xs text-slate-500">
              {item === "Success"
                ? "Successful"
                : item === "Failure"
                  ? "Failed"
                  : "Delayed"}
            </p>

            <p className="mt-2 text-2xl font-semibold text-slate-900">
              {countOf(item)}
            </p>
          </button>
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
            ...LAUNCH_RESULTS.map((item) => ({
              value: item,
              label: item,
            })),
          ]}
        />

        <FilterDropdown
          label="Mission"
          value={missionFilter}
          onChange={(value) => {
            setMissionFilter(value);
            setPage(1);
          }}
          options={[
            { value: "all", label: "All missions" },
            ...missions.map((item) => ({
              value: String(item.MissionID),
              label: item.Mission_Name,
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
                const active =
                  selected && launchKey(selected) === key;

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
                <div className="min-w-0">
                  <p className="text-xs text-slate-500">
                    Launch #{selected.Launch_No}
                  </p>

                  <h2 className="mt-1 text-base font-semibold text-slate-900">
                    {selected.mission}
                  </h2>
                </div>

                <div className="flex shrink-0 gap-2">
                  <Button
                    variant="secondary"
                    onClick={() => openForm(selected)}
                  >
                    <Pencil size={14} />
                    Edit
                  </Button>

                  <Button
                    variant="secondary"
                    onClick={() => setPendingDelete(selected)}
                  >
                    <Trash2 size={14} />
                    Delete
                  </Button>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <StatusBadge status={selected.Result} />
              </div>

              <div className="grid gap-3">
                <DetailCard
                  label="Mission"
                  value={
                    <Link
                      to={`/missions/${selected.MissionID}`}
                      className="text-blue-700 hover:text-blue-800"
                    >
                      {selected.mission}
                    </Link>
                  }
                />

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

                <DetailCard label="Launch site" value={selected.site} />

                {selected.Result === "Success" && (
                  <DetailCard
                    label="Orbit achieved"
                    value={selected.Orbit_Achieved}
                  />
                )}

                {selected.Result === "Failure" && (
                  <DetailCard
                    label="Failure cause"
                    value={selected.Failure_Cause}
                  />
                )}

                {selected.Result === "Delayed" && (
                  <>
                    <DetailCard
                      label="Delay reason"
                      value={selected.Delay_Reason}
                    />

                    <DetailCard
                      label="Rescheduled date"
                      value={formatDate(selected.Rescheduled_Date)}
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
        size="xl"
        onClose={closeForm}
        footer={
          <>
            <Button
              variant="secondary"
              onClick={closeForm}
              disabled={isSaving}
            >
              Cancel
            </Button>

            <Button
              type="submit"
              form="launch-form"
              disabled={isSaving}
            >
              {isSaving
                ? "Saving..."
                : form?.isEdit
                  ? "Save changes"
                  : "Add launch"}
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
              error={errors.Launch_No}
            >
              <input
                type="number"
                min="1"
                step="1"
                placeholder={form.isEdit ? "" : "Auto"}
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

                {options.rockets.map((rocket) => (
                  <option
                    key={rocket.RocketID}
                    value={rocket.RocketID}
                  >
                    {rocket.Rocket_Name}
                    {rocket.Status === "Retired" ? " (Retired)" : ""}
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

                {options.sites.map((site) => (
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
              label="Launch time (UTC)"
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

            <div className="sm:col-span-2">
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

                  {LAUNCH_RESULTS.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </FormField>
            </div>

            {form.isEdit &&
              form.Result &&
              form.Result !== form.originalResult && (
                <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800 sm:col-span-2">
                  Changing the result replaces the previous outcome
                  details with the ones entered below.
                </p>
              )}

            {form.Result === "Success" && (
              <div className="sm:col-span-2">
                <FormField
                  label="Orbit achieved"
                  required
                  error={errors.Orbit_Achieved}
                >
                  <input
                    className={inputClass(errors.Orbit_Achieved)}
                    value={form.Orbit_Achieved}
                    maxLength={100}
                    onChange={(event) =>
                      onChange("Orbit_Achieved", event.target.value)
                    }
                  />
                </FormField>
              </div>
            )}

            {form.Result === "Failure" && (
              <div className="sm:col-span-2">
                <FormField
                  label="Failure cause"
                  required
                  error={errors.Failure_Cause}
                >
                  <textarea
                    rows={3}
                    maxLength={200}
                    className={textareaClass(errors.Failure_Cause)}
                    value={form.Failure_Cause}
                    onChange={(event) =>
                      onChange("Failure_Cause", event.target.value)
                    }
                  />
                </FormField>
              </div>
            )}

            {form.Result === "Delayed" && (
              <>
                <div className="sm:col-span-2">
                  <FormField
                    label="Delay reason"
                    required
                    error={errors.Delay_Reason}
                  >
                    <textarea
                      rows={3}
                      maxLength={200}
                      className={textareaClass(errors.Delay_Reason)}
                      value={form.Delay_Reason}
                      onChange={(event) =>
                        onChange("Delay_Reason", event.target.value)
                      }
                    />
                  </FormField>
                </div>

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

      <ConfirmationDialog
        open={Boolean(pendingDelete)}
        title="Delete launch"
        confirmLabel={isDeleting ? "Deleting..." : "Delete"}
        message={
          pendingDelete
            ? `Delete launch #${pendingDelete.Launch_No} of ${pendingDelete.mission}? Its outcome details will be removed too.`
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