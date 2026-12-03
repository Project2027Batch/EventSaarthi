import { useCallback, useEffect, useState } from "react";
import { CalendarDays, CheckCircle2, FileCheck2, Plus, ShieldCheck, Trash2 } from "lucide-react";
import EmptyState from "../../components/common/EmptyState";
import ErrorState from "../../components/common/ErrorState";
import { SkeletonTable } from "../../components/common/LoadingSkeleton";
import StatusBadge from "../../components/common/StatusBadge";
import { vendorService } from "../../services/vendorService";
import { formatDate, getApiErrorMessage } from "../../utils/formatters";

export default function VendorCalendarVerificationPage() {
  const [blockedDates, setBlockedDates] = useState([]);
  const [loadingDates, setLoadingDates] = useState(true);
  const [dateError, setDateError] = useState(null);
  const [blockForm, setBlockForm] = useState({ date: "", reason: "" });
  const [blocking, setBlocking] = useState(false);

  const [verification, setVerification] = useState(null);
  const [loadingVerif, setLoadingVerif] = useState(true);
  const [verifForm, setVerifForm] = useState({
    registrationNumber: "",
    taxId: "",
    documentUrl: "",
    notes: "",
  });
  const [submittingVerif, setSubmittingVerif] = useState(false);
  const [verifFeedback, setVerifFeedback] = useState({ type: "", message: "" });

  const loadData = useCallback(async () => {
    setLoadingDates(true);
    setLoadingVerif(true);
    setDateError(null);

    try {
      const [availRes, verifRes] = await Promise.all([
        vendorService.getAvailability(),
        vendorService.getVerificationStatus().catch(() => null),
      ]);

      const dates = Array.isArray(availRes)
        ? availRes
        : Array.isArray(availRes?.blockedDates)
          ? availRes.blockedDates
          : [];
      setBlockedDates(dates);
      setVerification(verifRes?.verification || verifRes);
    } catch (err) {
      setDateError(getApiErrorMessage(err, "Unable to load availability calendar."));
    } finally {
      setLoadingDates(false);
      setLoadingVerif(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleBlockDate = async (e) => {
    e.preventDefault();
    if (!blockForm.date) return;
    setBlocking(true);
    try {
      await vendorService.blockDate(blockForm);
      setBlockForm({ date: "", reason: "" });
      await loadData();
    } catch (err) {
      setDateError(getApiErrorMessage(err, "Unable to block selected date."));
    } finally {
      setBlocking(false);
    }
  };

  const handleUnblockDate = async (blockId) => {
    try {
      await vendorService.unblockDate(blockId);
      setBlockedDates((prev) => prev.filter((item) => (item._id || item.id) !== blockId));
    } catch (err) {
      setDateError(getApiErrorMessage(err, "Unable to unblock date."));
    }
  };

  const handleSubmitVerification = async (e) => {
    e.preventDefault();
    setVerifFeedback({ type: "", message: "" });
    if (!verifForm.registrationNumber.trim() || !verifForm.documentUrl.trim()) {
      setVerifFeedback({
        type: "error",
        message: "Business registration number and verification document URL are required.",
      });
      return;
    }

    setSubmittingVerif(true);
    try {
      const updated = await vendorService.submitVerification(verifForm);
      setVerification(updated?.verification || updated);
      setVerifFeedback({
        type: "success",
        message: "Verification documents submitted for admin review.",
      });
    } catch (err) {
      setVerifFeedback({
        type: "error",
        message: getApiErrorMessage(err, "Failed to submit verification documents."),
      });
    } finally {
      setSubmittingVerif(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Availability Calendar & Verification
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Block unavailable event dates and maintain verified business compliance credentials.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 lg:col-span-6">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-4">
            <CalendarDays className="h-4 w-4 text-indigo-600" strokeWidth={1.75} />
            <h2 className="text-sm font-semibold text-slate-900">Manage Blocked Dates</h2>
          </div>

          <form onSubmit={handleBlockDate} className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              type="date"
              required
              value={blockForm.date}
              onChange={(e) => setBlockForm((prev) => ({ ...prev, date: e.target.value }))}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
            />
            <input
              type="text"
              value={blockForm.reason}
              onChange={(e) => setBlockForm((prev) => ({ ...prev, reason: e.target.value }))}
              placeholder="Reason (optional)"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
            />
            <button
              type="submit"
              disabled={blocking}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
              {blocking ? "Blocking..." : "Block Date"}
            </button>
          </form>

          {dateError ? <ErrorState message={dateError} onRetry={loadData} /> : null}

          {loadingDates ? (
            <SkeletonTable rows={3} columns={3} />
          ) : blockedDates.length === 0 ? (
            <EmptyState
              icon={CalendarDays}
              title="No blocked dates"
              description="All upcoming dates are currently open for client booking inquiries."
            />
          ) : (
            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
              {blockedDates.map((entry) => {
                const id = entry._id || entry.id;
                return (
                  <div key={id} className="flex items-center justify-between px-4 py-3 text-sm">
                    <div>
                      <p className="font-semibold text-slate-900">
                        {formatDate(entry.date || entry.blockedDate)}
                      </p>
                      {entry.reason ? (
                        <p className="text-xs text-slate-500">{entry.reason}</p>
                      ) : null}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleUnblockDate(id)}
                      aria-label="Unblock date"
                      className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 lg:col-span-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-indigo-600" strokeWidth={1.75} />
              <h2 className="text-sm font-semibold text-slate-900">Business Verification</h2>
            </div>
            {loadingVerif ? null : (
              <StatusBadge status={verification?.status || "Unverified"} />
            )}
          </div>

          {verifFeedback.message ? (
            <div
              className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium ${
                verifFeedback.type === "success"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                  : "border-rose-200 bg-rose-50 text-rose-800"
              }`}
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={1.75} />
              <span>{verifFeedback.message}</span>
            </div>
          ) : null}

          <form onSubmit={handleSubmitVerification} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Business Registration / License Number
              </label>
              <input
                type="text"
                required
                value={verifForm.registrationNumber}
                onChange={(e) =>
                  setVerifForm((prev) => ({ ...prev, registrationNumber: e.target.value }))
                }
                placeholder="Registered entity ID"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Tax / GST Identification (Optional)
              </label>
              <input
                type="text"
                value={verifForm.taxId}
                onChange={(e) => setVerifForm((prev) => ({ ...prev, taxId: e.target.value }))}
                placeholder="Tax registration number"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Verification Document URL
              </label>
              <input
                type="url"
                required
                value={verifForm.documentUrl}
                onChange={(e) =>
                  setVerifForm((prev) => ({ ...prev, documentUrl: e.target.value }))
                }
                placeholder="https://..."
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Compliance Notes
              </label>
              <textarea
                rows={2}
                value={verifForm.notes}
                onChange={(e) => setVerifForm((prev) => ({ ...prev, notes: e.target.value }))}
                placeholder="Additional details for the admin verification team..."
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submittingVerif}
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
            >
              <FileCheck2 className="h-4 w-4" strokeWidth={1.75} />
              {submittingVerif ? "Submitting..." : "Submit for Verification"}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
