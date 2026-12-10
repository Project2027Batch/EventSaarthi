import { useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, ExternalLink, Globe, Rocket } from "lucide-react";
import { vendorService } from "../../services/vendorService";
import { getApiErrorMessage } from "../../utils/formatters";

export function getVendorCompletionStatus(profile) {
  const hasRealText = (value) => Boolean(value && value.trim() && value.trim() !== "Not specified");

  const profileDone = Boolean(
    hasRealText(profile?.businessName) &&
      hasRealText(profile?.location?.city) &&
      hasRealText(profile?.location?.state) &&
      hasRealText(profile?.location?.address),
  );

  const portfolioDone = Boolean(
    profile?.coverImageUrl ||
      (Array.isArray(profile?.portfolio) && profile.portfolio.length > 0),
  );

  const packageDone = Array.isArray(profile?.packages) && profile.packages.length > 0;

  return {
    profileDone,
    portfolioDone,
    packageDone,
    allComplete: profileDone && portfolioDone && packageDone,
  };
}

export default function VendorPublishBanner({
  profile,
  category,
  onPublished,
  onlyWhenReady = false,
}) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const activeCategory = category || profile?.professions?.[0] || "Vendor";
  const { profileDone, portfolioDone, packageDone, allComplete } =
    getVendorCompletionStatus(profile);

  const handleGoLive = async () => {
    if (!profile?._id) return;
    setSubmitting(true);
    setError("");
    try {
      await vendorService.updateProfile(profile._id, { goLive: true });
      await onPublished?.();
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to publish your portfolio right now."));
    } finally {
      setSubmitting(false);
    }
  };

  if (profile?.isLive) {
    return (
      <section className="flex flex-col justify-between gap-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 px-6 py-4 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
            <Globe className="h-4 w-4" strokeWidth={1.75} />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold text-slate-900">
                Live in {activeCategory}
              </h2>
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                Published
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-600">
              Your profile, portfolio, and package are visible to customers browsing{" "}
              {activeCategory}.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to={`/vendors?profession=${encodeURIComponent(activeCategory)}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-white px-3.5 py-2 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-50"
          >
            <span>{activeCategory} Listing</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
          <Link
            to={`/vendor/${profile._id}`}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-800"
          >
            <span>View My Portfolio</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        </div>
      </section>
    );
  }

  if (allComplete) {
    return (
      <section className="space-y-2 rounded-2xl border border-[#ad6d6d]/35 bg-[#FAF0F0]/80 px-6 py-4">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#ad6d6d] text-white">
              <Rocket className="h-4 w-4" strokeWidth={1.75} />
            </span>
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Ready to Submit &amp; Go Live
              </h2>
              <p className="mt-0.5 text-xs text-slate-600">
                Your Profile, Portfolio, and Package are complete. Submit now to show your
                portfolio to every customer in {activeCategory}.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={handleGoLive}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-[#ad6d6d] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#965858] disabled:opacity-60"
          >
            <Rocket className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>{submitting ? "Publishing..." : "Submit & Go Live"}</span>
          </button>
        </div>

        {error ? (
          <p className="text-xs font-medium text-rose-700">{error}</p>
        ) : null}
      </section>
    );
  }

  if (onlyWhenReady) {
    return null;
  }

  const steps = [
    {
      label: "1. Complete Profile",
      done: profileDone,
      to: "/dashboard/vendor/calendar",
    },
    {
      label: "2. Upload Portfolio",
      done: portfolioDone,
      to: "/dashboard/vendor/portfolio",
    },
    {
      label: "3. Add Package",
      done: packageDone,
      to: "/dashboard/vendor/services",
    },
  ];

  return (
    <section className="rounded-2xl border border-[#ad6d6d]/25 bg-[#FAF0F0]/60 px-6 py-4">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Go Live in {activeCategory}
          </h2>
          <p className="mt-0.5 text-xs text-slate-600">
            Finish all 3 sections below to unlock the Submit &amp; Go Live button.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {steps.map((step) => (
            <Link
              key={step.to}
              to={step.to}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                step.done
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                  : "border-slate-200 bg-white text-slate-700 hover:border-[#ad6d6d]/50 hover:text-[#8d5252]"
              }`}
            >
              {step.done ? (
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
              ) : (
                <span className="h-2 w-2 rounded-full bg-slate-300" />
              )}
              <span>{step.label}</span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
