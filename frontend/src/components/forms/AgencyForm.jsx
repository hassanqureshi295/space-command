import FormField, { inputClass } from "../common/FormField";

export default function AgencyForm({ form, errors, onChange }) {
  return (
    <div className="space-y-4">
      <FormField label="Agency name" required error={errors.Agency_Name}>
        <input className={inputClass(errors.Agency_Name)} value={form.Agency_Name} onChange={(event) => onChange("Agency_Name", event.target.value)} />
      </FormField>
      <FormField label="Country" required error={errors.Country}>
        <input className={inputClass(errors.Country)} value={form.Country} onChange={(event) => onChange("Country", event.target.value)} />
      </FormField>
      <FormField label="Founded year" required error={errors.Founded_Year}>
        <input type="number" min="1900" max="2100" className={inputClass(errors.Founded_Year)} value={form.Founded_Year} onChange={(event) => onChange("Founded_Year", event.target.value)} />
      </FormField>
    </div>
  );
}
