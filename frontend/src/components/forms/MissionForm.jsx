import { MISSION_STATUSES, MISSION_TYPES } from "../../data/constants";
import FormField, { inputClass } from "../common/FormField";

export default function MissionForm({
  form,
  errors,
  onChange,
  agencies,
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <FormField
        label="Mission name"
        required
        error={errors.Mission_Name}
      >
        <input
          className={inputClass(errors.Mission_Name)}
          value={form.Mission_Name || ""}
          onChange={(event) =>
            onChange("Mission_Name", event.target.value)
          }
        />
      </FormField>

      <FormField
        label="Mission type"
        required
        error={errors.Mission_Type}
      >
        <select
          className={inputClass(errors.Mission_Type)}
          value={form.Mission_Type || ""}
          onChange={(event) =>
            onChange("Mission_Type", event.target.value)
          }
        >
          <option value="">Select type</option>

          {MISSION_TYPES.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </select>
      </FormField>

      <FormField
        label="Objective"
        error={errors.Objective}
      >
        <textarea
          rows={3}
          className={inputClass(errors.Objective)}
          value={form.Objective || ""}
          onChange={(event) =>
            onChange("Objective", event.target.value)
          }
        />
      </FormField>

      <FormField
        label="Start date"
        required
        error={errors.Start_Date}
      >
        <input
          type="date"
          className={inputClass(errors.Start_Date)}
          value={form.Start_Date || ""}
          onChange={(event) =>
            onChange("Start_Date", event.target.value)
          }
        />
      </FormField>

      <FormField
        label="Status"
        required
        error={errors.Status}
      >
        <select
          className={inputClass(errors.Status)}
          value={form.Status || ""}
          onChange={(event) =>
            onChange("Status", event.target.value)
          }
        >
          <option value="">Select status</option>

          {MISSION_STATUSES.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>
      </FormField>

      <FormField
        label="Agency"
        required
        error={errors.AgencyID}
      >
        <select
          className={inputClass(errors.AgencyID)}
          value={form.AgencyID || ""}
          onChange={(event) =>
            onChange("AgencyID", event.target.value)
          }
        >
          <option value="">Select agency</option>

          {agencies.map((agency) => (
            <option
              key={agency.AgencyID}
              value={agency.AgencyID}
            >
              {agency.Agency_Name}
            </option>
          ))}
        </select>
      </FormField>
    </div>
  );
}