export default function RocketForm({ form, errors, onChange }) {
    const fields = [
        {
            key: "Rocket_Name",
            label: "Rocket Name",
            placeholder: "e.g. Falcon 9",
            type: "text",
        },
        {
            key: "Manufacturer",
            label: "Manufacturer",
            placeholder: "e.g. SpaceX",
            type: "text",
        },
        {
            key: "Payload_Capacity",
            label: "Payload Capacity (kg)",
            placeholder: "e.g. 22800",
            type: "number",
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
                        type={field.type}
                        value={form[field.key] ?? ""}
                        placeholder={field.placeholder}
                        min={field.type === "number" ? "0" : undefined}
                        step={field.type === "number" ? "any" : undefined}
                        onChange={(e) =>
                            onChange(field.key, e.target.value)
                        }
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

            <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    Status
                </label>

                <select
                    value={form.Status ?? "Active"}
                    onChange={(e) =>
                        onChange("Status", e.target.value)
                    }
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm"
                >
                    <option value="Active">Active</option>
                    <option value="Retired">Retired</option>
                </select>

                {errors.Status && (
                    <p className="mt-1 text-xs text-red-600">
                        {errors.Status}
                    </p>
                )}
            </div>
        </div>
    );
}