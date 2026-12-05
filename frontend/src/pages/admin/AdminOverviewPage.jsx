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
import { VENDOR_PROFESSIONS } from "../../constants/eventSaarthi";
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
      setAnalytics(response || {});
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to fetch platform analytics."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const professionBreakdown = Array.isArray(analytics?.vendorsByProfession)
    ? analytics.vendorsByProfession
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Platform Governance & Analytics
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Control all registered users, multi-type vendors, bookings, catalog services, and platform revenue.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/dashboard/admin/vendors"
            className="inline-flex items-center gap-2 rounded-lg bg-slate-950 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            <ShieldCheck className="h-4 w-4" strokeWidth={1.75} />
            Manage All Vendors
          </Link>
          <Link
            to="/dashboard/admin/users"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Manage All Users
          </Link>
        </div>
      </div>

      {error ? <ErrorState message={error} onRetry={loadAnalytics} /> : null}

      {loading ? (
        <SkeletonStatGrid count={4} />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Total Users"
            value={analytics?.totalUsers ?? 0}
            subtitle={`${analytics?.usersByRole?.CUSTOMER ?? 0} customers • ${analytics?.suspendedUsers ?? 0} suspended`}
            icon={Users}
          />
          <StatCard
            label="Verified Vendors"
            value={analytics?.activeVendors ?? 0}
            subtitle={`${analytics?.totalVendors ?? 0} total • ${analytics?.pendingVendors ?? 0} pending review`}
            icon={Briefcase}
          />
          <StatCard
            label="Total Bookings"
            value={analytics?.totalBookings ?? 0}
            subtitle={`${analytics?.totalEnquiries ?? 0} enquiries • ${analytics?.totalQuotes ?? 0} quotes`}
            icon={ClipboardList}
          />
          <StatCard
            label="Verified Revenue"
            value={formatCurrency(analytics?.totalRevenue ?? 0)}
            subtitle={`Platform fees: ${formatCurrency(analytics?.platformFees ?? 0)}`}
            icon={Wallet}
          />
        </div>
      )}

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">
            Vendor Capacity by Profession
          </h2>
          <Link
            to="/dashboard/admin/vendors"
            className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
          >
            View All Vendors
          </Link>
        </div>

        {loading ? (
          <SkeletonCardGrid count={4} columns="md:grid-cols-2 xl:grid-cols-4" />
        ) : professionBreakdown.length === 0 ? (
          <EmptyState
            icon={Layers}
            title="No vendor profession data yet"
            description="Metrics will appear once vendors create their profiles."
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            {professionBreakdown.map((item) => {
              const profMeta = VENDOR_PROFESSIONS[item.profession];
              return (
                <div
                  key={item.profession}
                  className="rounded-xl border border-slate-200 bg-white p-5"
                >
                  <p className="text-xs font-semibold text-slate-500 uppercase">
                    {profMeta?.label || item.profession}
                  </p>
                  <p className="mt-2 text-2xl font-bold text-slate-900">{item.count}</p>
                  <p className="mt-1 text-xs text-slate-500">
                    Active vendor profiles offering this discipline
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
