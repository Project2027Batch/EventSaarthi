import { STATUS_STYLES } from "../../constants/eventSaarthi";

export default function StatusBadge({ status, className = "" }) {
  const label = status || "Pending";
  const style =
    STATUS_STYLES[label] ||
    STATUS_STYLES[label.charAt(0).toUpperCase() + label.slice(1)] ||
    "bg-slate-100 text-slate-700 border-slate-200";

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium tracking-tight ${style} ${className}`}
    >
      {label}
    </span>
  );
}
