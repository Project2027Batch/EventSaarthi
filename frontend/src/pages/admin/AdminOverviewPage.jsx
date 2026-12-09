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
import StatusBadge from "../../components/common/StatusBadge";
import { ROLE_LABELS, VENDOR_PROFESSIONS } from "../../constants/eventSaarthi";
import { adminService } from "../../services/adminService";
import { formatCurrency, formatDate, getApiErrorMessage } from "../../utils/formatters";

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
  const recentUsers = Array.isArray(analytics?.recentUsers) ? analytics.recentUsers : [];
  const recentVendors = Array.isArray(analytics?.recentVendors) ? analytics.recentVendors : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Platform Governance & Live Overview
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Real-time visibility across every registered customer, multi-type vendor, workspace, and booking.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/dashboard/admin/vendors"
            className="inline-flex items-center gap-2 rounded-lg bg-[var(--es-indigo)] px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[var(--es-indigo-hover)]"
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
            label="Total Registered Users"
            value={analytics?.totalUsers ?? 0}
            subtitle={`${analytics?.usersByRole?.CUSTOMER ?? 0} customers • ${analytics?.usersByRole?.VENDOR ?? 0} vendor accounts`}
            icon={Users}
          />
          <StatCard
            label="Vendor Profiles"
            value={analytics?.totalVendors ?? 0}
            subtitle={`${analytics?.activeVendors ?? 0} verified • ${(analytics?.pendingVendors ?? 0) + (analytics?.draftVendors ?? 0)} awaiting approval`}
            icon={Briefcase}
          />
          <StatCard
            label="Packages & Workspaces"
            value={`${analytics?.totalPackages ?? 0} / ${analytics?.totalWorkspaces ?? 0}`}
            subtitle={`${analytics?.totalEnquiries ?? 0} enquiries • ${analytics?.totalBookings ?? 0} bookings`}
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
            title="No vendor profiles registered yet"
            description="As vendors register and select their vendor types, live counts will appear here."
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
                    Registered vendor profiles offering this discipline
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Recently Registered Users</h2>
            <Link
              to="/dashboard/admin/users"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            >
              All Users
            </Link>
          </div>
          {recentUsers.length === 0 ? (
            <EmptyState
              title="No users yet"
              description="Newly registered users will show up here immediately."
            />
          ) : (
            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
              {recentUsers.map((u) => (
                <div key={u._id} className="flex items-center justify-between gap-3 px-4 py-3 text-xs">
                  <div>
                    <p className="font-semibold text-slate-900">{u.name}</p>
                    <p className="text-slate-500">
                      {u.email} • Joined {formatDate(u.createdAt)}
                    </p>
                  </div>
                  <StatusBadge status={ROLE_LABELS[u.role] || u.role} />
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Recent Vendor Onboarding</h2>
            <Link
              to="/dashboard/admin/vendors"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            >
              All Vendors
            </Link>
          </div>
          {recentVendors.length === 0 ? (
            <EmptyState
              title="No vendor profiles yet"
              description="When any vendor registers or creates a business profile, it appears here."
            />
          ) : (
            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
              {recentVendors.map((v) => (
                <div key={v._id} className="flex items-center justify-between gap-3 px-4 py-3 text-xs">
                  <div>
                    <p className="font-semibold text-slate-900">{v.businessName}</p>
                    <p className="text-slate-500">
                      {(v.professions || []).join(", ")} • {v.location?.city || "--"}
                    </p>
                  </div>
                  <StatusBadge status={v.verificationStatus} />
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
