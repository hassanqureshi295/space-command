import FormField, { inputClass } from "../common/FormField";

export default function AstronautForm({
  form,
  errors,
  onChange,
  agencies,
}) {
  const nationalities = Array.isArray(form.Nationalities)
    ? form.Nationalities.join(", ")
    : form.Nationalities || "";

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="First name" required error={errors.First_Name}>
          <input
            className={inputClass(errors.First_Name)}
            value={form.First_Name || ""}
            onChange={(e) => onChange("First_Name", e.target.value)}
          />
        </FormField>

        <FormField label="Last name" required error={errors.Last_Name}>
          <input
            className={inputClass(errors.Last_Name)}
            value={form.Last_Name || ""}
            onChange={(e) => onChange("Last_Name", e.target.value)}
          />
        </FormField>

        <FormField label="Date of birth" required error={errors.Date_of_Birth}>
          <input
            type="date"
            className={inputClass(errors.Date_of_Birth)}
            value={form.Date_of_Birth || ""}
            onChange={(e) => onChange("Date_of_Birth", e.target.value)}
          />
        </FormField>

        <FormField label="Rank" error={errors.Rank}>
          <input
            className={inputClass(errors.Rank)}
            value={form.Rank || ""}
            onChange={(e) => onChange("Rank", e.target.value)}
            placeholder="e.g. Commander, Pilot"
          />
        </FormField>

        <FormField label="Agency" required error={errors.AgencyID}>
          <select
            className={inputClass(errors.AgencyID)}
            value={form.AgencyID || ""}
            onChange={(e) => onChange("AgencyID", e.target.value)}
          >
            <option value="">Select agency</option>

            {agencies.map((agency) => (
              <option key={agency.AgencyID} value={agency.AgencyID}>
                {agency.Agency_Name}
              </option>
            ))}
          </select>
        </FormField>

        <FormField
          label="Nationalities"
          required
          error={errors.Nationalities}
        >
          <input
            className={inputClass(errors.Nationalities)}
            value={nationalities}
            onChange={(e) => onChange("Nationalities", e.target.value)}
            placeholder="American, Canadian"
          />
          <p className="mt-1 text-xs text-slate-400">
            Separate multiple nationalities with commas.
          </p>
        </FormField>
      </div>

      <div className="border-t border-slate-100 pt-4">
        <h3 className="text-sm font-semibold text-slate-900">
          Astronaut specialization
        </h3>

        <p className="mt-1 text-xs text-slate-500">
          An astronaut may be a pilot, mission specialist, or both.
        </p>

        <div className="mt-4 space-y-4">
          <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
            <input
              type="checkbox"
              checked={Boolean(form.Is_Pilot)}
              onChange={(e) => onChange("Is_Pilot", e.target.checked)}
              className="h-4 w-4 rounded border-slate-300"
            />
            Pilot astronaut
          </label>

          {form.Is_Pilot && (
            <FormField
              label="Flight hours"
              required
              error={errors.Flight_Hours}
            >
              <input
                type="number"
                min="0"
                className={inputClass(errors.Flight_Hours)}
                value={form.Flight_Hours ?? ""}
                onChange={(e) => onChange("Flight_Hours", e.target.value)}
                placeholder="e.g. 3200"
              />
            </FormField>
          )}

          <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
            <input
              type="checkbox"
              checked={Boolean(form.Is_Specialist)}
              onChange={(e) => onChange("Is_Specialist", e.target.checked)}
              className="h-4 w-4 rounded border-slate-300"
            />
            Mission specialist
          </label>

          {form.Is_Specialist && (
            <FormField
              label="Science field"
              required
              error={errors.Science_Field}
            >
              <input
                className={inputClass(errors.Science_Field)}
                value={form.Science_Field || ""}
                onChange={(e) => onChange("Science_Field", e.target.value)}
                placeholder="e.g. Biology, Physics"
              />
            </FormField>
          )}

          {form.Is_Pilot && form.Is_Specialist && (
            <FormField
              label="Dual certification date"
              required
              error={errors.Dual_Cert_Date}
            >
              <input
                type="date"
                className={inputClass(errors.Dual_Cert_Date)}
                value={form.Dual_Cert_Date || ""}
                onChange={(e) => onChange("Dual_Cert_Date", e.target.value)}
              />
            </FormField>
          )}
        </div>
      </div>
    </div>
  );
}