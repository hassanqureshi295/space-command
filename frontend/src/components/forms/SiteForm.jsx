export default function SiteForm({ form, errors, onChange, centers }) {
    const fields = [
        {
            key: "Site_Name",
            label: "Launch Site Name",
            placeholder: "e.g. Kennedy Space Center",
        },
        {
            key: "Location",
            label: "Location",
            placeholder: "e.g. Florida",
        },
        {
            key: "Country",
            label: "Country",
            placeholder: "e.g. USA",
        },
    ];

    return (
        <div className="grid gap-4 sm:grid-cols-2">

            {fields.map((field) => (
                <div key={field.key}>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">
                        {field.label}
                    </label>

                    <input
                        value={form[field.key] ?? ""}
                        placeholder={field.placeholder}
                        onChange={(e) => onChange(field.key, e.target.value)}
                        className={`w-full rounded-lg border px-3 py-2.5 text-sm outline-none focus:border-blue-500 ${errors[field.key]
                                ? "border-red-400"
                                : "border-slate-200"
                            }`}
                    />

                    {errors[field.key] && (
                        <p className="mt-1 text-xs text-red-600">
                            {errors[field.key]}
                        </p>
                    )}
                </div>
            ))}

            <div className="sm:col-span-2">
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    Control Center
                </label>

                <select
                    value={form.CenterID ?? ""}
                    onChange={(e) => onChange("CenterID", e.target.value)}
                    className={`w-full rounded-lg border bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500 ${errors.CenterID
                            ? "border-red-400"
                            : "border-slate-200"
                        }`}
                >
                    <option value="">Select Control Center</option>

                    {centers.map((center) => (
                        <option
                            key={center.CenterID}
                            value={center.CenterID}
                        >
                            {center.Center_Name} (ID: {center.CenterID})
                        </option>
                    ))}
                </select>

                {errors.CenterID && (
                    <p className="mt-1 text-xs text-red-600">
                        {errors.CenterID}
                    </p>
                )}

                {centers.length === 0 && (
                    <p className="mt-1 text-xs text-amber-600">
                        No available control centers. Add a control center first.
                    </p>
                )}
            </div>

        </div>
    );
}