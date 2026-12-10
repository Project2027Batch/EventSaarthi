import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  ClipboardList,
  Images,
  MessageSquare,
  Wallet,
} from "lucide-react";
import DataTable from "../../components/common/DataTable";
import ErrorState from "../../components/common/ErrorState";
import { SkeletonStatGrid } from "../../components/common/LoadingSkeleton";
import StatCard from "../../components/common/StatCard";
import StatusBadge from "../../components/common/StatusBadge";
import UserAvatar from "../../components/common/UserAvatar";
import { useAuth } from "../../context/AuthContext";
import { vendorService } from "../../services/vendorService";
import { formatCurrency, formatDate, getApiErrorMessage } from "../../utils/formatters";

export default function VendorOverviewPage() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [overview, setOverview] = useState(null);
  const [recentBookings, setRecentBookings] = useState([]);
  const [recentEnquiries, setRecentEnquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadVendorOverview = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [profileRes, overviewRes, bookingsRes, enquiriesRes] = await Promise.all([
        vendorService.getMyProfile(),
        vendorService.getOverview(),
        vendorService.getBookings().catch(() => []),
        vendorService.getEnquiries().catch(() => []),
      ]);
      setProfile(profileRes);
      setOverview(overviewRes);
      setRecentBookings(Array.isArray(bookingsRes) ? bookingsRes.slice(0, 5) : []);
      setRecentEnquiries(Array.isArray(enquiriesRes) ? enquiriesRes.slice(0, 4) : []);
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to load vendor dashboard."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadVendorOverview();
  }, [loadVendorOverview]);

  const bookingColumns = [
    {
      key: "customer",
      label: "Customer",
      render: (row) => (
        <div>
          <p className="font-semibold text-slate-900">
            {row.customerId?.name || "Customer"}
          </p>
          <p className="text-xs text-slate-500">{row.customerId?.email || "--"}</p>
        </div>
      ),
    },
    {
      key: "eventDate",
      label: "Event Date",
      render: (row) => formatDate(row.eventDate),
    },
    {
      key: "totalAmount",
      label: "Amount",
      render: (row) => (
        <span className="font-semibold text-slate-900">
          {formatCurrency(row.totalAmount)}
        </span>
      ),
    },
    {
      key: "status",
      label: "Status",
      render: (row) => <StatusBadge status={row.status} />,
    },
  ];

  const displayTitle = profile?.businessName || user?.name || "Vendor Studio";
  const selectedCategories = profile?.professions?.length
    ? profile.professions
    : user?.vendorCategories || [];
  const locationText = profile?.location?.city || user?.city || "";
  const phoneText = user?.phone || "";
  const metaText = [locationText, phoneText].filter(Boolean).join(" · ");

  const quickActions = [
    {
      to: "/dashboard/vendor/portfolio",
      icon: Images,
      title: "Portfolio",
      badge: `${profile?.portfolio?.length || 0}`,
      description: "Upload and manage showcase photos of your work",
    },
    {
      to: "/dashboard/vendor/services",
      icon: Briefcase,
      title: "Packages",
      badge: `${overview?.packageCount ?? profile?.packages?.length ?? 0}`,
      description: "Publish service packages and starting rates",
    },
    {
      to: "/dashboard/vendor/bookings",
      icon: ClipboardList,
      title: "Bookings & Enquiries",
      badge: `${recentEnquiries.length}`,
      description: "Review client requests and send quotes",
    },
    {
      to: "/dashboard/vendor/messages",
      icon: MessageSquare,
      title: "Messages",
      description: "Chat directly with prospective clients",
    },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <section className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white px-6 py-5 sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
          <Link to="/dashboard/vendor/calendar" title="Edit profile" className="shrink-0">
            <UserAvatar user={user} size="lg" />
          </Link>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="truncate text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                {displayTitle}
              </h1>
              {overview?.verificationStatus && overview.verificationStatus !== "Not Created" ? (
                <StatusBadge status={overview.verificationStatus} />
              ) : null}
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              {selectedCategories.map((prof) => (
                <span
                  key={prof}
                  className="rounded-full bg-[#FAF0F0] px-2.5 py-0.5 text-xs font-medium text-[#8d5252]"
                >
                  {prof}
                </span>
              ))}
              {metaText ? (
                <span className="truncate text-xs text-slate-500">{metaText}</span>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      {!loading && !profile ? (
        <section className="flex flex-col justify-between gap-4 rounded-2xl border border-[#ad6d6d]/25 bg-[#FAF0F0]/65 px-6 py-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Complete Your Business Profile
            </h2>
            <p className="mt-0.5 text-xs text-slate-600">
              Add your studio name, city, and contact details to publish your{" "}
              {selectedCategories[0] || "vendor"} profile.
            </p>
          </div>
          <Link
            to="/dashboard/vendor/calendar"
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#ad6d6d] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#965858]"
          >
            <span>Complete Profile</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </section>
      ) : null}

      {error ? <ErrorState message={error} onRetry={loadVendorOverview} /> : null}

      {loading ? (
        <SkeletonStatGrid count={4} />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Enquiries"
            value={overview?.totalEnquiries ?? 0}
            subtitle={`${overview?.openEnquiries ?? 0} awaiting quote`}
            icon={ClipboardList}
            to="/dashboard/vendor/bookings"
          />
          <StatCard
            label="Active Bookings"
            value={overview?.activeBookings ?? 0}
            subtitle={`${overview?.pendingRequests ?? 0} awaiting payment`}
            icon={CheckCircle2}
            to="/dashboard/vendor/bookings"
          />
          <StatCard
            label="Packages"
            value={overview?.packageCount ?? 0}
            subtitle="Published offerings"
            icon={Briefcase}
            to="/dashboard/vendor/services"
          />
          <StatCard
            label="Total Revenue"
            value={formatCurrency(overview?.totalRevenue ?? 0)}
            subtitle="Verified payouts"
            icon={Wallet}
            to="/dashboard/vendor/bookings"
          />
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <section className="space-y-3.5 xl:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Recent Bookings</h2>
            <Link
              to="/dashboard/vendor/bookings"
              className="text-xs font-semibold text-[#8d5252] hover:underline"
            >
              View All
            </Link>
          </div>

          <DataTable
            columns={bookingColumns}
            data={recentBookings}
            loading={loading}
            emptyTitle="No bookings yet"
            emptyDescription="Accepted quotes and client bookings will appear here."
          />
        </section>

        <section className="space-y-3.5 xl:col-span-5">
          <h2 className="text-sm font-semibold text-slate-900">Quick Actions</h2>

          <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white">
            {quickActions.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className="flex items-center justify-between gap-3 px-4 py-3.5 transition hover:bg-slate-50/80"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#FAF0F0] text-[#ad6d6d]">
                      <Icon className="h-4 w-4" strokeWidth={1.75} />
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-semibold text-slate-900">{item.title}</p>
                        {item.badge !== undefined ? (
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                            {item.badge}
                          </span>
                        ) : null}
                      </div>
                      <p className="truncate text-xs text-slate-500">{item.description}</p>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-slate-400" />
                </Link>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
