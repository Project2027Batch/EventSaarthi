import { Link } from "react-router-dom";
import { SkeletonBlock } from "./LoadingSkeleton";

export default function StatCard({
  label,
  value,
  subtitle,
  icon: Icon,
  to,
  loading = false,
}) {
  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex items-center justify-between">
          <SkeletonBlock className="h-3.5 w-24" />
          <SkeletonBlock className="h-8 w-8 rounded-lg" />
        </div>
        <SkeletonBlock className="mt-4 h-7 w-24" />
        <SkeletonBlock className="mt-2 h-3 w-32" />
      </div>
    );
  }

  const content = (
    <>
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
          {label}
        </span>
        {Icon ? (
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-stone-200/80 bg-[#FAF8F5] text-[#8d5252]">
            <Icon className="h-4 w-4" strokeWidth={1.75} />
          </div>
        ) : null}
      </div>
      <div className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
        {value ?? "--"}
      </div>
      {subtitle ? <p className="mt-1 text-xs text-slate-500">{subtitle}</p> : null}
    </>
  );

  if (to) {
    return (
      <Link
        to={to}
        className="block rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-[#ad6d6d]/40 hover:shadow-xs"
      >
        {content}
      </Link>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-slate-300">
      {content}
    </div>
  );
}
