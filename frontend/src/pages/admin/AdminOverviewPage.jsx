import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Briefcase,
  ClipboardList,
  Layers,
  ShieldCheck,
  Users,
  Wallet,
} from "lucide-react";
import EmptyState from "../../components/common/EmptyState";
import ErrorState from "../../components/common/ErrorState";
import { SkeletonCardGrid, SkeletonStatGrid } from "../../components/common/LoadingSkeleton";
import StatCard from "../../components/common/StatCard";
import { VENDOR_SPECIALIZATIONS } from "../../constants/eventSaarthi";
import { adminService } from "../../services/adminService";
import { formatCurrency, getApiErrorMessage } from "../../utils/formatters";

export default function AdminOverviewPage() {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await adminService.getAnalytics();
      setAnalytics(response?.analytics || response || {});
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to fetch platform analytics."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const categoryBreakdown = Array.isArray(analytics?.vendorsByCategory)
    ? analytics.vendorsByCategory
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Platform Analytics Overview
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            System-wide user registrations, vendor capacity by specialization, booking volume, and revenue.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/dashboard/admin/vendors"
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            <ShieldCheck className="h-4 w-4" strokeWidth={1.75} />
            Vendor Queue
          </Link>
          <Link
            to="/dashboard/admin/oversight"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Master Oversight
          </Link>
        </div>
      </div>

      {error ? <ErrorState message={error} onRetry={loadAnalytics} /> : null}

      {loading ? (
        <SkeletonStatGrid count={4} />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Registered Users"
            value={analytics?.totalUsers ?? 0}
            subtitle="Active platform accounts"
            icon={Users}
          />
          <StatCard
            label="Active Vendors"
            value={analytics?.activeVendors ?? 0}
            subtitle={`${analytics?.pendingVendors ?? 0} pending verification`}
            icon={Briefcase}
          />
          <StatCard
            label="Total Bookings"
            value={analytics?.totalBookings ?? 0}
            subtitle="Across all vendor categories"
            icon={ClipboardList}
          />
          <StatCard
            label="Platform Revenue"
            value={formatCurrency(analytics?.totalRevenue ?? 0)}
            subtitle="Gross processed booking value"
            icon={Wallet}
          />
        </div>
      )}

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">
            Active Vendors by Specialization
          </h2>
          <Link
            to="/dashboard/admin/vendors"
            className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
          >
            Manage All Vendors
          </Link>
        </div>

        {loading ? (
          <SkeletonCardGrid count={4} columns="md:grid-cols-2 xl:grid-cols-4" />
        ) : categoryBreakdown.length === 0 ? (
          <EmptyState
            icon={Layers}
            title="No vendor specialization breakdown yet"
            description="Category metrics will appear automatically once vendors onboard and are approved."
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            {categoryBreakdown.map((item) => {
              const key = item.category || item.specialization || item._id;
              const spec = VENDOR_SPECIALIZATIONS[key];
              return (
                <div
                  key={key}
                  className="rounded-xl border border-slate-200 bg-white p-5"
                >
                  <p className="text-xs font-semibold text-slate-500 uppercase">
                    {spec?.shortLabel || key}
                  </p>
                  <p className="mt-2 text-2xl font-bold text-slate-900">
                    {item.count ?? 0}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {spec?.label || "Registered specialization"}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
