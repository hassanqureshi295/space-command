export default function SatelliteForm({
    form,
    errors,
    onChange,
    missions,
    customers,
    privateCompanies,
    universities,
}) {
    const fields = [
        {
            key: "Satellite_Name",
            label: "Satellite Name",
            placeholder: "e.g. James Webb Telescope",
        },
        {
            key: "Satellite_Type",
            label: "Satellite Type",
            placeholder: "e.g. Communication, Scientific",
        },
        {
            key: "Weight_kg",
            label: "Weight (kg)",
            placeholder: "e.g. 6200",
            type: "number",
        },
        {
            key: "Orbit_Type",
            label: "Orbit Type",
            placeholder: "e.g. LEO, GEO, Lunar",
        },
    ];

    const getCustomerName = (customer) => {
        const company = privateCompanies.find(
            (item) => Number(item.CompanyID) === Number(customer.CompanyID)
        );

        if (company) return company.Company_Name;

        const university = universities.find(
            (item) => Number(item.UniversityID) === Number(customer.UniversityID)
        );

        return university?.University_Name || customer.Contact_Email;
    };

    return (
        <div className="grid gap-4 sm:grid-cols-2">

            {fields.map((field) => (
                <div key={field.key}>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">
                        {field.label}
                    </label>

                    <input
                        type={field.type || "text"}
                        min={field.type === "number" ? "0.01" : undefined}
                        step={field.type === "number" ? "any" : undefined}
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

            {/* Mission */}
            <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    Mission
                </label>

                <select
                    value={form.MissionID ?? ""}
                    onChange={(e) => onChange("MissionID", e.target.value)}
                    className={`w-full rounded-lg border bg-white px-3 py-2.5 text-sm ${errors.MissionID ? "border-red-400" : "border-slate-200"
                        }`}
                >
                    <option value="">Select Mission</option>

                    {missions.map((mission) => (
                        <option
                            key={mission.MissionID}
                            value={mission.MissionID}
                        >
                            {mission.Mission_Name}
                        </option>
                    ))}
                </select>

                {errors.MissionID && (
                    <p className="mt-1 text-xs text-red-600">
                        {errors.MissionID}
                    </p>
                )}
            </div>

            {/* Customer */}
            <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    Satellite Customer (Optional)
                </label>

                <select
                    value={form.CustomerID ?? ""}
                    onChange={(e) => onChange("CustomerID", e.target.value)}
                    className={`w-full rounded-lg border bg-white px-3 py-2.5 text-sm ${errors.CustomerID ? "border-red-400" : "border-slate-200"
                        }`}
                >
                    <option value="">No Customer</option>

                    {customers.map((customer) => (
                        <option
                            key={customer.CustomerID}
                            value={customer.CustomerID}
                        >
                            {getCustomerName(customer)}
                        </option>
                    ))}
                </select>

                {errors.CustomerID && (
                    <p className="mt-1 text-xs text-red-600">
                        {errors.CustomerID}
                    </p>
                )}

                <p className="mt-1 text-xs text-slate-500">
                    A satellite can optionally be associated with a customer.
                </p>
            </div>

        </div>
    );
}