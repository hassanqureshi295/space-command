export default function FormField({ label, error, required, children }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-slate-700">
        {label}
        {required && <span className="text-rose-500"> *</span>}
      </span>
      {children}
      {error && <span className="mt-1 block text-xs text-rose-600">{error}</span>}
    </label>
  );
}

export function inputClass(error) {
  return `h-10 w-full rounded-lg border bg-white px-3 text-sm text-slate-800 outline-none focus:border-blue-500 ${
    error ? "border-rose-300" : "border-slate-200"
  }`;
}
