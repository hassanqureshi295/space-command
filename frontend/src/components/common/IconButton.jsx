export default function IconButton({ label, tone = "default", children, ...props }) {
  const toneClass = tone === "danger" ? "hover:text-rose-600" : "hover:text-blue-600";
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      className={`rounded-md p-1 text-slate-500 transition-colors ${toneClass}`}
      {...props}
    >
      {children}
    </button>
  );
}
