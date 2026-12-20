export default function CenterForm({ form, errors, onChange }) {
    return (
        <div className="grid gap-4 sm:grid-cols-2">

            {/* Center Name */}
            <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    Center Name
                </label>

                <input
                    type="text"
                    value={form.Center_Name ?? ""}
                    placeholder="e.g. Johnson Space Center"
                    onChange={(e) =>
                        onChange("Center_Name", e.target.value)
                    }
                    className={`w-full rounded-lg border px-3 py-2.5 text-sm outline-none focus:border-blue-500 ${errors.Center_Name
                            ? "border-red-400"
                            : "border-slate-200"
                        }`}
                />

                {errors.Center_Name && (
                    <p className="mt-1 text-xs text-red-600">
                        {errors.Center_Name}
                    </p>
                )}
            </div>

            {/* Staff Count */}
            <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    Staff Count
                </label>

                <input
                    type="number"
                    min="0"
                    step="1"
                    value={form.Staff_Count ?? ""}
                    placeholder="e.g. 1500"
                    onChange={(e) =>
                        onChange("Staff_Count", e.target.value)
                    }
                    className={`w-full rounded-lg border px-3 py-2.5 text-sm outline-none focus:border-blue-500 ${errors.Staff_Count
                            ? "border-red-400"
                            : "border-slate-200"
                        }`}
                />

                {errors.Staff_Count && (
                    <p className="mt-1 text-xs text-red-600">
                        {errors.Staff_Count}
                    </p>
                )}
            </div>

            {/* Contact Numbers */}
            <div className="sm:col-span-2">
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                    Contact Numbers
                </label>

                <textarea
                    rows={3}
                    value={form.Contact_Numbers ?? ""}
                    placeholder="+1 234 567 890, +1 987 654 321"
                    onChange={(e) =>
                        onChange("Contact_Numbers", e.target.value)
                    }
                    className={`w-full resize-none rounded-lg border px-3 py-2.5 text-sm outline-none focus:border-blue-500 ${errors.Contact_Numbers
                            ? "border-red-400"
                            : "border-slate-200"
                        }`}
                />

                <p className="mt-1 text-xs text-slate-500">
                    Separate multiple contact numbers using commas.
                </p>

                {errors.Contact_Numbers && (
                    <p className="mt-1 text-xs text-red-600">
                        {errors.Contact_Numbers}
                    </p>
                )}
            </div>

        </div>
    );
}