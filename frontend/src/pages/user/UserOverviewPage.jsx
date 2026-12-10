import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Calendar,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  FileText,
  MessageSquare,
  Pencil,
  Plus,
  Store,
  Trash2,
} from "lucide-react";
import AvatarUploader from "../../components/common/AvatarUploader";
import ErrorState from "../../components/common/ErrorState";
import { SkeletonCardGrid } from "../../components/common/LoadingSkeleton";
import Modal from "../../components/common/Modal";
import StatCard from "../../components/common/StatCard";
import StatusBadge from "../../components/common/StatusBadge";
import UserAvatar from "../../components/common/UserAvatar";
import { useAuth } from "../../context/AuthContext";
import { authService } from "../../services/authService";
import { userService } from "../../services/userService";
import { formatCurrency, formatDate, getApiErrorMessage } from "../../utils/formatters";

const INITIAL_PLAN_FORM = {
  title: "",
  eventType: "Wedding",
  eventDate: "",
  city: "",
  guestCount: "100",
  budget: "",
  notes: "",
};

export default function UserOverviewPage() {
  const { user, updateLocalUser } = useAuth();
  const [customerProfile, setCustomerProfile] = useState(null);
  const [enquiries, setEnquiries] = useState([]);
  const [quotes, setQuotes] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [planModalOpen, setPlanModalOpen] = useState(false);
  const [planForm, setPlanForm] = useState(INITIAL_PLAN_FORM);
  const [savingPlan, setSavingPlan] = useState(false);
  const [planError, setPlanError] = useState("");

  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [profileForm, setProfileForm] = useState({
    name: user?.name || "",
    phone: user?.phone || "",
    city: user?.city || "",
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState({ type: "", message: "" });

  useEffect(() => {
    setProfileForm({
      name: user?.name || "",
      phone: user?.phone || "",
      city: user?.city || "",
    });
  }, [user]);

  const loadDashboardData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [profileRes, enqRes, quoteRes, bookRes] = await Promise.all([
        userService.getCustomerProfile().catch(() => null),
        userService.getEnquiries(),
        userService.getQuotes(),
        userService.getBookings(),
      ]);
      setCustomerProfile(profileRes);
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

  const handleCreatePlan = async (e) => {
    e.preventDefault();
    setPlanError("");
    if (!planForm.title.trim() || !planForm.eventDate || !planForm.city.trim()) {
      setPlanError("Event title, date, and city are required.");
      return;
    }

    setSavingPlan(true);
    try {
      const updatedPlans = await userService.createEventPlan({
        title: planForm.title.trim(),
        eventType: planForm.eventType,
        eventDate: new Date(planForm.eventDate).toISOString(),
        city: planForm.city.trim(),
        ...(planForm.guestCount ? { guestCount: Number(planForm.guestCount) } : {}),
        ...(planForm.budget ? { budget: Number(planForm.budget) } : {}),
        ...(planForm.notes.trim() ? { notes: planForm.notes.trim() } : {}),
      });
      setCustomerProfile((prev) => ({ ...(prev || {}), eventPlans: updatedPlans }));
      setPlanForm(INITIAL_PLAN_FORM);
      setPlanModalOpen(false);
    } catch (err) {
      setPlanError(getApiErrorMessage(err, "Unable to create event plan."));
    } finally {
      setSavingPlan(false);
    }
  };

  const handleDeletePlan = async (planId) => {
    try {
      const updatedPlans = await userService.deleteEventPlan(planId);
      setCustomerProfile((prev) => ({ ...(prev || {}), eventPlans: updatedPlans }));
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to remove event plan."));
    }
  };

  const handleSaveQuickProfile = async (e) => {
    e.preventDefault();
    setProfileFeedback({ type: "", message: "" });
    setSavingProfile(true);
    try {
      const updated = await authService.updateProfile({
        name: profileForm.name.trim(),
        phone: profileForm.phone.trim() || null,
        city: profileForm.city.trim() || null,
      });
      updateLocalUser(updated);
      setProfileFeedback({ type: "success", message: "Profile updated." });
      setTimeout(() => {
        setProfileModalOpen(false);
        setProfileFeedback({ type: "", message: "" });
      }, 600);
    } catch (err) {
      setProfileFeedback({
        type: "error",
        message: getApiErrorMessage(err, "Unable to update profile."),
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const eventPlans = Array.isArray(customerProfile?.eventPlans)
    ? customerProfile.eventPlans
    : [];

  const displayName = user?.name
    ? user.name.charAt(0).toUpperCase() + user.name.slice(1)
    : "Guest";

  const metaLine = [user?.city, user?.phone, !user?.city && !user?.phone ? user?.email : null]
    .filter(Boolean)
    .join(" · ");

  const openPlanWithDefaults = () => {
    setPlanForm((prev) => ({ ...prev, city: prev.city || user?.city || "" }));
    setPlanModalOpen(true);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <section className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white px-6 py-5 sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
          <UserAvatar user={user} size="lg" />
          <div className="min-w-0">
            <h1 className="truncate text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              Welcome back, {displayName}
            </h1>
            {metaLine ? (
              <p className="mt-0.5 truncate text-xs text-slate-500">{metaLine}</p>
            ) : null}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/vendors"
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#ad6d6d] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#965858]"
          >
            <Store className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Explore Vendors</span>
          </Link>

          <button
            type="button"
            onClick={() => setProfileModalOpen(true)}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:border-[#ad6d6d]/40 hover:bg-[#FAF0F0] hover:text-[#8d5252]"
          >
            <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Edit Profile</span>
          </button>
        </div>
      </section>

      {error ? <ErrorState message={error} onRetry={loadDashboardData} /> : null}

      {loading ? (
        <SkeletonCardGrid count={4} columns="sm:grid-cols-2 xl:grid-cols-4" />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Enquiries Sent"
            value={metrics.totalEnquiries}
            subtitle="Direct requests"
            icon={Calendar}
            to="/dashboard/user/bookings"
          />
          <StatCard
            label="Pending Quotes"
            value={metrics.pendingQuotes}
            subtitle="Awaiting review"
            icon={ClipboardList}
            to="/dashboard/user/bookings"
          />
          <StatCard
            label="Active Bookings"
            value={metrics.activeBookings}
            subtitle="Confirmed or in progress"
            icon={MessageSquare}
            to="/dashboard/user/bookings"
          />
          <StatCard
            label="Committed Budget"
            value={formatCurrency(metrics.totalSpend)}
            subtitle="Active booking value"
            icon={Store}
            to="/dashboard/user/bookings"
          />
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-[#ad6d6d]" strokeWidth={1.75} />
              <h2 className="text-sm font-semibold text-slate-900">Recent Quotes</h2>
            </div>
            <Link
              to="/dashboard/user/bookings"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#8d5252] hover:underline"
            >
              View all
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {quotes.length === 0 ? (
            <div className="px-5 py-8 text-center">
              <p className="text-sm font-medium text-slate-700">No quotes yet</p>
              <p className="mt-1 text-xs text-slate-400">
                Quotes received for your event enquiries will appear here.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {quotes.slice(0, 4).map((quote) => (
                <div
                  key={quote._id}
                  className="flex items-center justify-between gap-4 px-5 py-3.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {quote.vendorId?.businessName || "Quote"}
                    </p>
                    <p className="text-xs text-slate-500">
                      {quote.enquiryId?.eventType || "Event"} • Valid until{" "}
                      {formatDate(quote.validUntil)}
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

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
            <div className="flex items-center gap-2">
              <CalendarCheck className="h-4 w-4 text-[#ad6d6d]" strokeWidth={1.75} />
              <h2 className="text-sm font-semibold text-slate-900">Upcoming Bookings</h2>
            </div>
            <Link
              to="/dashboard/user/bookings"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#8d5252] hover:underline"
            >
              View all
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {bookings.length === 0 ? (
            <div className="px-5 py-8 text-center">
              <p className="text-sm font-medium text-slate-700">No active bookings</p>
              <p className="mt-1 text-xs text-slate-400">
                Confirmed bookings and schedules will show up here.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {bookings.slice(0, 4).map((booking) => (
                <div
                  key={booking._id}
                  className="flex items-center justify-between gap-4 px-5 py-3.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {booking.vendorId?.businessName || "Confirmed Booking"}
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

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-[#ad6d6d]" strokeWidth={1.75} />
            <h2 className="text-sm font-semibold text-slate-900">
              Event Plans ({eventPlans.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={openPlanWithDefaults}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#ad6d6d] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#965858]"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={2} />
            <span>New Plan</span>
          </button>
        </div>

        <div className="p-5">
          {eventPlans.length === 0 ? (
            <p className="py-3 text-center text-xs text-slate-500">
              No event plans yet. Create one to keep your event date, city, guest count, and budget organized.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {eventPlans.map((plan) => (
                <div
                  key={plan._id}
                  className="flex flex-col justify-between rounded-xl border border-slate-200/90 bg-slate-50/40 p-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-semibold text-slate-950">{plan.title}</h3>
                        <p className="text-xs text-slate-500">
                          {plan.eventType} • {formatDate(plan.eventDate)} • {plan.city}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeletePlan(plan._id)}
                        aria-label={`Delete ${plan.title}`}
                        className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="mt-2.5 flex flex-wrap gap-3 text-xs text-slate-600">
                      {plan.guestCount ? <span>{plan.guestCount} guests</span> : null}
                      {plan.budget ? (
                        <span className="font-semibold text-slate-900">
                          {formatCurrency(plan.budget)}
                        </span>
                      ) : null}
                    </div>
                    {plan.notes ? (
                      <p className="mt-1.5 text-xs text-slate-500">{plan.notes}</p>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <Modal
        isOpen={planModalOpen}
        onClose={() => setPlanModalOpen(false)}
        title="Create Event Plan"
        subtitle="Saved directly to your account"
      >
        <form onSubmit={handleCreatePlan} className="space-y-4">
          {planError ? (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {planError}
            </div>
          ) : null}

          <div>
            <label className="block text-xs font-semibold text-slate-700">Event Title</label>
            <input
              type="text"
              required
              value={planForm.title}
              onChange={(e) => setPlanForm((p) => ({ ...p, title: e.target.value }))}
              placeholder="Wedding Reception"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Event Type</label>
              <select
                value={planForm.eventType}
                onChange={(e) => setPlanForm((p) => ({ ...p, eventType: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="Wedding">Wedding</option>
                <option value="Birthday">Birthday</option>
                <option value="Corporate">Corporate</option>
                <option value="Reception">Reception</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Event Date</label>
              <input
                type="date"
                required
                value={planForm.eventDate}
                onChange={(e) => setPlanForm((p) => ({ ...p, eventDate: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700">City</label>
              <input
                type="text"
                required
                value={planForm.city}
                onChange={(e) => setPlanForm((p) => ({ ...p, city: e.target.value }))}
                placeholder="Delhi"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Guests</label>
              <input
                type="number"
                min="1"
                value={planForm.guestCount}
                onChange={(e) => setPlanForm((p) => ({ ...p, guestCount: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Budget (INR)</label>
              <input
                type="number"
                min="0"
                value={planForm.budget}
                onChange={(e) => setPlanForm((p) => ({ ...p, budget: e.target.value }))}
                placeholder="300000"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">Notes</label>
            <textarea
              rows={2}
              value={planForm.notes}
              onChange={(e) => setPlanForm((p) => ({ ...p, notes: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setPlanModalOpen(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingPlan}
              className="rounded-lg bg-[#ad6d6d] px-4 py-2 text-xs font-semibold text-white hover:bg-[#965858] disabled:opacity-60"
            >
              {savingPlan ? "Saving..." : "Save Event Plan"}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
        title="Profile & Avatar"
        subtitle={user?.email || "Account details"}
      >
        <div className="space-y-4">
          <AvatarUploader />

          {profileFeedback.message ? (
            <div
              className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium ${
                profileFeedback.type === "success"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                  : "border-rose-200 bg-rose-50 text-rose-800"
              }`}
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={1.75} />
              <span>{profileFeedback.message}</span>
            </div>
          ) : null}

          <form onSubmit={handleSaveQuickProfile} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Full Name</label>
              <input
                type="text"
                required
                value={profileForm.name}
                onChange={(e) => setProfileForm((p) => ({ ...p, name: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#ad6d6d] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Phone Number</label>
                <input
                  type="tel"
                  value={profileForm.phone}
                  onChange={(e) => setProfileForm((p) => ({ ...p, phone: e.target.value }))}
                  placeholder="+91 9876543210"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#ad6d6d] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">City</label>
                <input
                  type="text"
                  value={profileForm.city}
                  onChange={(e) => setProfileForm((p) => ({ ...p, city: e.target.value }))}
                  placeholder="Delhi, Mumbai..."
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#ad6d6d] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setProfileModalOpen(false)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
              >
                Close
              </button>
              <button
                type="submit"
                disabled={savingProfile}
                className="rounded-lg bg-[#ad6d6d] px-4 py-2 text-xs font-semibold text-white hover:bg-[#965858] disabled:opacity-60"
              >
                {savingProfile ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        </div>
      </Modal>
    </div>
  );
}
