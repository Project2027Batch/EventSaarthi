import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Calendar, ClipboardList, MessageSquare, Store } from "lucide-react";
import EmptyState from "../../components/common/EmptyState";
import ErrorState from "../../components/common/ErrorState";
import { SkeletonCardGrid } from "../../components/common/LoadingSkeleton";
import StatCard from "../../components/common/StatCard";
import StatusBadge from "../../components/common/StatusBadge";
import UserAvatar from "../../components/common/UserAvatar";
import { useAuth } from "../../context/AuthContext";
import { userService } from "../../services/userService";
import { formatCurrency, formatDate, getApiErrorMessage } from "../../utils/formatters";

export default function UserOverviewPage() {
  const { user } = useAuth();
  const [enquiries, setEnquiries] = useState([]);
  const [quotes, setQuotes] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadDashboardData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [enqRes, quoteRes, bookRes] = await Promise.all([
        userService.getEnquiries(),
        userService.getQuotes(),
        userService.getBookings(),
      ]);
      setEnquiries(Array.isArray(enqRes) ? enqRes : []);
      setQuotes(Array.isArray(quoteRes) ? quoteRes : []);
      setBookings(Array.isArray(bookRes) ? bookRes : []);
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to load your dashboard."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  const metrics = useMemo(() => {
    const activeBookings = bookings.filter(
      (b) => !["CANCELLED", "REFUNDED"].includes(b.status),
    );
    const totalSpend = activeBookings.reduce(
      (sum, item) => sum + Number(item.totalAmount || 0),
      0,
    );
    const pendingQuotes = quotes.filter((q) =>
      ["QUOTE_SENT", "NEGOTIATION"].includes(q.status),
    ).length;

    return {
      totalEnquiries: enquiries.length,
      pendingQuotes,
      activeBookings: activeBookings.length,
      totalSpend,
    };
  }, [bookings, enquiries, quotes]);

  const displayName = user?.name
    ? user.name.charAt(0).toUpperCase() + user.name.slice(1)
    : "there";

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200/80 pb-5 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3.5">
          <UserAvatar user={user} size="lg" />
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-950 sm:text-2xl">
              Hello, {displayName}
            </h1>
            <p className="mt-0.5 text-sm text-slate-500">
              Track enquiries, review vendor quotes, pay securely, and manage event bookings.
            </p>
          </div>
        </div>

        <Link
          to="/dashboard/user/marketplace"
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-950 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-slate-800"
        >
          <Store className="h-4 w-4" strokeWidth={1.75} />
          Explore Vendors
        </Link>
      </div>

      {error ? <ErrorState message={error} onRetry={loadDashboardData} /> : null}

      {loading ? (
        <SkeletonCardGrid count={4} columns="sm:grid-cols-2 xl:grid-cols-4" />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Enquiries Sent"
            value={metrics.totalEnquiries}
            subtitle="Direct event requests"
            icon={Calendar}
          />
          <StatCard
            label="Pending Quotes"
            value={metrics.pendingQuotes}
            subtitle="Awaiting your decision"
            icon={ClipboardList}
          />
          <StatCard
            label="Active Bookings"
            value={metrics.activeBookings}
            subtitle="Confirmed or in progress"
            icon={MessageSquare}
          />
          <StatCard
            label="Committed Budget"
            value={formatCurrency(metrics.totalSpend)}
            subtitle="Active booking value"
            icon={Store}
          />
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Recent Quotes</h2>
            <Link
              to="/dashboard/user/bookings"
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            >
              Manage quotes
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {quotes.length === 0 ? (
            <EmptyState
              title="No quotes received yet"
              description="Send an enquiry to any verified vendor in the marketplace to receive an itemized quote."
            />
          ) : (
            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
              {quotes.slice(0, 4).map((quote) => (
                <div key={quote._id} className="flex items-center justify-between gap-4 px-4 py-3.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {quote.vendorId?.businessName || "Vendor Quote"}
                    </p>
                    <p className="text-xs text-slate-500">
                      {quote.enquiryId?.eventType || "Event"} • Valid until {formatDate(quote.validUntil)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <span className="text-sm font-bold text-slate-900">
                      {formatCurrency(quote.totalAmount)}
                    </span>
                    <StatusBadge status={quote.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Upcoming Bookings</h2>
            <Link
              to="/dashboard/user/bookings"
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            >
              View all
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {bookings.length === 0 ? (
            <EmptyState
              title="No bookings yet"
              description="Accept a vendor quote to create your booking and unlock payment & chat."
            />
          ) : (
            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
              {bookings.slice(0, 4).map((booking) => (
                <div key={booking._id} className="flex items-center justify-between gap-4 px-4 py-3.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {booking.vendorId?.businessName || "Booked Vendor"}
                    </p>
                    <p className="text-xs text-slate-500">
                      Event Date: {formatDate(booking.eventDate)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <span className="text-sm font-bold text-slate-900">
                      {formatCurrency(booking.totalAmount)}
                    </span>
                    <StatusBadge status={booking.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
