import { STATUS_STYLES } from "../../constants/eventSaarthi";
import { formatStatusLabel } from "../../utils/formatters";

export default function StatusBadge({ status, className = "" }) {
  const raw = status || "Pending";
  const style =
    STATUS_STYLES[raw] ||
    STATUS_STYLES[raw.charAt(0).toUpperCase() + raw.slice(1)] ||
    "bg-slate-100 text-slate-700 border-slate-200";

  const label = raw.includes("_") ? formatStatusLabel(raw) : raw;
  const isVerified = raw === "Verified";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium tracking-tight ${style} ${className}`}
    >
      {isVerified ? (
        <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[var(--es-gold)]" />
      ) : null}
      {label}
    </span>
  );
}
