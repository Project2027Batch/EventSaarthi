import { STATUS_STYLES } from "../../constants/eventSaarthi";
import { formatStatusLabel } from "../../utils/formatters";

export default function StatusBadge({ status, className = "" }) {
  const raw = status || "Pending";
  const style =
    STATUS_STYLES[raw] ||
    STATUS_STYLES[raw.charAt(0).toUpperCase() + raw.slice(1)] ||
    "bg-slate-100 text-slate-700 border-slate-200";

  const label = raw.includes("_") ? formatStatusLabel(raw) : raw;

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium tracking-tight ${style} ${className}`}
    >
      {label}
    </span>
  );
}
