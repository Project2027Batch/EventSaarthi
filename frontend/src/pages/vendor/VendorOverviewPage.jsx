import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, Plus, X } from "lucide-react";
import DataTable from "../../components/common/DataTable";
import ErrorState from "../../components/common/ErrorState";
import { SkeletonBlock } from "../../components/common/LoadingSkeleton";
import StatusBadge from "../../components/common/StatusBadge";
import UserAvatar from "../../components/common/UserAvatar";
import { VENDOR_SPECIALIZATIONS } from "../../constants/eventSaarthi";
import { useAuth } from "../../context/AuthContext";
import { vendorService } from "../../services/vendorService";
import { formatCurrency, formatDate, getApiErrorMessage } from "../../utils/formatters";

export default function VendorOverviewPage() {
  const { user } = useAuth();
  const specKey = user?.specialization || user?.vendorCategory || "photographer_videographer";
  const specMeta = VENDOR_SPECIALIZATIONS[specKey] || VENDOR_SPECIALIZATIONS.photographer_videographer;

  const [overview, setOverview] = useState(null);
  const [recentBookings, setRecentBookings] = useState([]);
  const [services, setServices] = useState([]);
  const [verification, setVerification] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionId, setActionId] = useState(null);

  const loadVendorOverview = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [overviewRes, bookingsRes, servicesRes, verifRes] = await Promise.all([
        vendorService.getOverview(),
        vendorService.getBookingRequests({ limit: 5 }).catch(() => []),
        vendorService.getServices().catch(() => []),
        vendorService.getVerificationStatus().catch(() => null),
      ]);

      setOverview(overviewRes?.stats || overviewRes || {});
      setRecentBookings(
        Array.isArray(bookingsRes)
          ? bookingsRes
          : Array.isArray(bookingsRes?.bookings)
            ? bookingsRes.bookings
            : [],
      );
      setServices(
        Array.isArray(servicesRes)
          ? servicesRes
          : Array.isArray(servicesRes?.services)
            ? servicesRes.services
            : [],
      );
      setVerification(verifRes?.verification || verifRes || null);
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to fetch vendor overview."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadVendorOverview();
  }, [loadVendorOverview]);

  const handleBookingAction = async (bookingId, action) => {
    setActionId(bookingId);
    try {
      await vendorService.respondToBooking(bookingId, action);
      await loadVendorOverview();
    } catch (err) {
      setError(getApiErrorMessage(err, `Unable to ${action} booking request.`));
    } finally {
      setActionId(null);
    }
  };

  const rawTitle = user?.businessName || user?.name || "Vendor Workspace";
  const displayTitle = rawTitle.charAt(0).toUpperCase() + rawTitle.slice(1);

  const bookingColumns = [
    {
      key: "client",
      label: "Client & Package",
      render: (row) => (
        <div>
          <p className="font-semibold text-slate-900">
            {row.clientName || row.user?.name || "Client Request"}
          </p>
          <p className="text-xs text-slate-500">
            {row.serviceTitle || row.service?.title || "--"}
          </p>
        </div>
      ),
    },
    {
      key: "eventDate",
      label: "Date",
      render: (row) => formatDate(row.eventDate),
    },
    {
      key: "amount",
      label: "Amount",
      render: (row) => (
        <span className="font-semibold text-slate-900">
          {formatCurrency(row.totalAmount || row.price)}
        </span>
      ),
    },
    {
      key: "status",
      label: "Status",
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: "actions",
      label: "Action",
      render: (row) => {
        const id = row._id || row.id;
        if (row.status !== "Pending") {
          return <span className="text-xs text-slate-400">Updated</span>;
        }
        return (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={actionId === id}
              onClick={() => handleBookingAction(id, "accept")}
              className="inline-flex items-center gap-1 rounded-md bg-slate-950 px-2.5 py-1 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50"
            >
              <Check className="h-3.5 w-3.5" strokeWidth={1.75} />
              Accept
            </button>
            <button
              type="button"
              disabled={actionId === id}
              onClick={() => handleBookingAction(id, "reject")}
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <X className="h-3.5 w-3.5" strokeWidth={1.75} />
              Decline
            </button>
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200/80 pb-5 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3.5">
          <UserAvatar user={user} size="lg" />
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-950 sm:text-2xl">
              {displayTitle}
            </h1>
            <p className="mt-0.5 text-sm text-slate-500">{specMeta.label}</p>
          </div>
        </div>

        <Link
          to="/dashboard/vendor/services"
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-950 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-slate-800"
        >
          <Plus className="h-4 w-4" strokeWidth={1.75} />
          Add Service
        </Link>
      </div>

      {error ? <ErrorState message={error} onRetry={loadVendorOverview} /> : null}

      {loading ? (
        <div className="grid grid-cols-2 gap-4 rounded-xl border border-slate-200 bg-white p-5 lg:grid-cols-4">
          <SkeletonBlock className="h-10 w-24" />
          <SkeletonBlock className="h-10 w-24" />
          <SkeletonBlock className="h-10 w-24" />
          <SkeletonBlock className="h-10 w-24" />
        </div>
      ) : (
        <div className="grid grid-cols-2 divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white lg:grid-cols-4 lg:divide-x lg:divide-y-0">
          <div className="px-5 py-4">
            <p className="text-xs font-medium text-slate-500">Total Bookings</p>
            <p className="mt-1 text-2xl font-bold tracking-tight text-slate-950">
              {overview?.totalBookings ?? 0}
            </p>
          </div>
          <div className="px-5 py-4">
            <p className="text-xs font-medium text-slate-500">Pending Requests</p>
            <p className="mt-1 text-2xl font-bold tracking-tight text-slate-950">
              {overview?.pendingRequests ?? 0}
            </p>
          </div>
          <div className="px-5 py-4">
            <p className="text-xs font-medium text-slate-500">Active Events</p>
            <p className="mt-1 text-2xl font-bold tracking-tight text-slate-950">
              {overview?.activeEvents ?? 0}
            </p>
          </div>
          <div className="px-5 py-4">
            <p className="text-xs font-medium text-slate-500">Revenue</p>
            <p className="mt-1 text-2xl font-bold tracking-tight text-slate-950">
              {formatCurrency(overview?.totalRevenue ?? 0)}
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <section className="space-y-4 xl:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Booking Requests</h2>
            {recentBookings.length > 0 ? (
              <Link
                to="/dashboard/vendor/bookings"
                className="text-xs font-semibold text-slate-700 hover:text-slate-950"
              >
                View all
              </Link>
            ) : null}
          </div>

          <DataTable
            columns={bookingColumns}
            data={recentBookings}
            loading={loading}
            emptyIcon={null}
            emptyTitle="No booking requests yet"
            emptyDescription="Incoming client booking requests will appear here once submitted."
          />
        </section>

        <section className="space-y-4 xl:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Workspace & Packages</h2>
            <Link
              to="/dashboard/vendor/services"
              className="text-xs font-semibold text-slate-700 hover:text-slate-950"
            >
              Manage
            </Link>
          </div>

          <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
            <Link
              to="/dashboard/vendor/services"
              className="flex items-center justify-between px-4 py-3.5 transition hover:bg-slate-50"
            >
              <div>
                <p className="text-sm font-semibold text-slate-900">Service Packages</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  {services.length > 0
                    ? `${services.length} published package${services.length > 1 ? "s" : ""}`
                    : "Create your first package with pricing"}
                </p>
              </div>
              <ArrowRight className="h-4 w-4 text-slate-400" strokeWidth={1.75} />
            </Link>

            <Link
              to="/dashboard/vendor/workspace"
              className="flex items-center justify-between px-4 py-3.5 transition hover:bg-slate-50"
            >
              <div>
                <p className="text-sm font-semibold text-slate-900">{specMeta.workspaceTitle}</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Add portfolio items, deliverables, or schedules
                </p>
              </div>
              <ArrowRight className="h-4 w-4 text-slate-400" strokeWidth={1.75} />
            </Link>

            <Link
              to="/dashboard/vendor/calendar"
              className="flex items-center justify-between px-4 py-3.5 transition hover:bg-slate-50"
            >
              <div>
                <p className="text-sm font-semibold text-slate-900">Availability & Verification</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Block dates and manage business verification
                </p>
              </div>
              <StatusBadge status={verification?.status || "Unverified"} />
            </Link>
          </div>

          {services.length > 0 ? (
            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
              {services.slice(0, 4).map((pkg) => (
                <div
                  key={pkg._id || pkg.id}
                  className="flex items-center justify-between px-4 py-3 text-sm"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-slate-900">{pkg.title}</p>
                    <p className="text-xs text-slate-500">{formatCurrency(pkg.price)}</p>
                  </div>
                  <StatusBadge status={(pkg.isAvailable ?? true) ? "Active" : "Paused"} />
                </div>
              ))}
            </div>
          ) : null}
        </section>
      </div>
    </div>
  );
}
