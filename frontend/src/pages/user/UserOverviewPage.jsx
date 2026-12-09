import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Calendar,
  Camera,
  CheckCircle2,
  ClipboardList,
  MapPin,
  MessageSquare,
  Phone,
  Plus,
  Star,
  Store,
  Trash2,
} from "lucide-react";
import celebrationEventImage from "../../assets/event-celebration.jpg";
import AvatarUploader from "../../components/common/AvatarUploader";
import ErrorState from "../../components/common/ErrorState";
import { SkeletonCardGrid } from "../../components/common/LoadingSkeleton";
import Modal from "../../components/common/Modal";
import StatCard from "../../components/common/StatCard";
import StatusBadge from "../../components/common/StatusBadge";
import UserAvatar from "../../components/common/UserAvatar";
import { VENDOR_PROFESSION_LIST } from "../../constants/eventSaarthi";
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
  const [recommendedVendors, setRecommendedVendors] = useState([]);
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
      const [profileRes, enqRes, quoteRes, bookRes, vendorsRes] = await Promise.all([
        userService.getCustomerProfile().catch(() => null),
        userService.getEnquiries(),
        userService.getQuotes(),
        userService.getBookings(),
        userService
          .searchVendors({ verifiedOnly: true, sortBy: "rating", limit: 3 })
          .catch(() => ({ vendors: [] })),
      ]);
      setCustomerProfile(profileRes);
      setEnquiries(Array.isArray(enqRes) ? enqRes : []);
      setQuotes(Array.isArray(quoteRes) ? quoteRes : []);
      setBookings(Array.isArray(bookRes) ? bookRes : []);
      setRecommendedVendors(Array.isArray(vendorsRes?.vendors) ? vendorsRes.vendors.slice(0, 3) : []);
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

  const openPlanWithDefaults = () => {
    setPlanForm((prev) => ({ ...prev, city: prev.city || user?.city || "" }));
    setPlanModalOpen(true);
  };

  return (
    <div className="space-y-6">
      <section className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:p-6">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => setProfileModalOpen(true)}
            title="Update profile photo & contact details"
            className="group relative shrink-0 rounded-full focus:outline-none"
          >
            <UserAvatar user={user} size="xl" />
            <span className="absolute -right-0.5 -bottom-0.5 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-[#ad6d6d] text-white shadow-xs transition group-hover:bg-[#965858]">
              <Camera className="h-3 w-3" strokeWidth={2} />
            </span>
          </button>

          <div className="min-w-0">
            <h1 className="truncate text-xl font-bold tracking-tight text-slate-950 sm:text-2xl">
              Hello, {displayName}
            </h1>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-slate-500">
              <button
                type="button"
                onClick={() => setProfileModalOpen(true)}
                className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 transition ${
                  user?.city
                    ? "bg-slate-100 text-slate-700 hover:bg-slate-200/80"
                    : "bg-[#FAF0F0] font-medium text-[#8d5252] hover:bg-[#f4e2e2]"
                }`}
              >
                <MapPin className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>{user?.city || "Add city"}</span>
              </button>
              <button
                type="button"
                onClick={() => setProfileModalOpen(true)}
                className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 transition ${
                  user?.phone
                    ? "bg-slate-100 text-slate-700 hover:bg-slate-200/80"
                    : "bg-[#FAF0F0] font-medium text-[#8d5252] hover:bg-[#f4e2e2]"
                }`}
              >
                <Phone className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>{user?.phone || "Add phone"}</span>
              </button>
              <button
                type="button"
                onClick={() => setProfileModalOpen(true)}
                className="font-medium text-slate-500 underline-offset-2 hover:text-[#8d5252] hover:underline"
              >
                Edit Profile &amp; Avatar
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={openPlanWithDefaults}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 transition hover:bg-slate-50"
          >
            <Plus className="h-4 w-4" strokeWidth={1.75} />
            <span>New Event Plan</span>
          </button>
          <Link
            to="/dashboard/user/marketplace"
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#ad6d6d] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#965858]"
          >
            <Store className="h-4 w-4" strokeWidth={1.75} />
            <span>Explore Vendors</span>
          </Link>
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
            subtitle="Direct vendor requests"
            icon={Calendar}
            to="/dashboard/user/bookings"
          />
          <StatCard
            label="Pending Quotes"
            value={metrics.pendingQuotes}
            subtitle="Awaiting your review"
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

      <section className="flex flex-wrap items-center gap-2">
        <span className="mr-1 text-xs font-semibold text-slate-500">Quick Browse:</span>
        {VENDOR_PROFESSION_LIST.map((prof) => (
          <Link
            key={prof.key}
            to={`/dashboard/user/marketplace?profession=${encodeURIComponent(prof.key)}`}
            className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 transition hover:border-[#ad6d6d]/50 hover:bg-[#FAF0F0] hover:text-[#8d5252]"
          >
            {prof.label}
          </Link>
        ))}
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">
                Top Verified Vendors
              </h2>
              <Link
                to="/dashboard/user/marketplace"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#8d5252] hover:underline"
              >
                Browse all
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {recommendedVendors.length === 0 ? (
              <div className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4">
                <p className="text-xs text-slate-500">
                  Discover photographers, caterers, venues, and decorators tailored to your event.
                </p>
                <Link
                  to="/dashboard/user/marketplace"
                  className="shrink-0 text-xs font-semibold text-[#8d5252] hover:underline"
                >
                  Open Marketplace →
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                {recommendedVendors.map((vendor) => {
                  const cover =
                    vendor.coverImageUrl || vendor.portfolio?.[0]?.url || celebrationEventImage;
                  return (
                    <Link
                      key={vendor._id}
                      to={`/vendor/${vendor._id}`}
                      className="group overflow-hidden rounded-xl border border-slate-200 bg-white transition hover:border-[#ad6d6d]/40 hover:shadow-xs"
                    >
                      <div className="aspect-[16/10] w-full overflow-hidden bg-slate-100">
                        <img
                          src={cover}
                          alt={vendor.businessName}
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = celebrationEventImage;
                          }}
                          className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                        />
                      </div>
                      <div className="p-3.5">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="truncate text-sm font-semibold text-slate-900">
                            {vendor.businessName}
                          </h3>
                          {vendor.ratingAvg > 0 ? (
                            <span className="inline-flex shrink-0 items-center gap-0.5 text-xs font-semibold text-amber-600">
                              <Star className="h-3 w-3 fill-current" />
                              {Number(vendor.ratingAvg).toFixed(1)}
                            </span>
                          ) : null}
                        </div>
                        <p className="mt-0.5 truncate text-xs text-slate-500">
                          {(vendor.professions || []).slice(0, 2).join(" • ") || "Event Service"}
                        </p>
                        <p className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-slate-500">
                          <MapPin className="h-3 w-3 text-[#ad6d6d]" />
                          <span>{vendor.location?.city || "India"}</span>
                        </p>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </section>

          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">
                My Event Plans ({eventPlans.length})
              </h2>
              <button
                type="button"
                onClick={openPlanWithDefaults}
                className="text-xs font-semibold text-[#8d5252] hover:underline"
              >
                + Add Plan
              </button>
            </div>

            {eventPlans.length === 0 ? (
              <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center">
                <div>
                  <p className="text-sm font-semibold text-slate-900">Start an event checklist</p>
                  <p className="text-xs text-slate-500">
                    Save your event date, city, guest count, and target budget in one place.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={openPlanWithDefaults}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-800 transition hover:bg-slate-100"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Create Plan</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {eventPlans.map((plan) => (
                  <div
                    key={plan._id}
                    className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4"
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
                    <Link
                      to={`/dashboard/user/marketplace?city=${encodeURIComponent(plan.city || "")}`}
                      className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#8d5252] hover:underline"
                    >
                      Find vendors in {plan.city}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        <div className="space-y-6 lg:col-span-5">
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">Recent Quotes</h2>
              <Link
                to="/dashboard/user/bookings"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#8d5252] hover:underline"
              >
                Manage
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {quotes.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <p className="text-sm font-medium text-slate-800">No quotes yet</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Send an enquiry from any vendor profile to receive an itemized quote.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
                {quotes.slice(0, 4).map((quote) => (
                  <div
                    key={quote._id}
                    className="flex items-center justify-between gap-4 px-4 py-3.5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {quote.vendorId?.businessName || "Vendor Quote"}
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

          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">Upcoming Bookings</h2>
              <Link
                to="/dashboard/user/bookings"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#8d5252] hover:underline"
              >
                View all
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {bookings.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <p className="text-sm font-medium text-slate-800">No active bookings</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Accept a quote to confirm your booking and unlock direct chat.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
                {bookings.slice(0, 4).map((booking) => (
                  <div
                    key={booking._id}
                    className="flex items-center justify-between gap-4 px-4 py-3.5"
                  >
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

      <Modal
        isOpen={planModalOpen}
        onClose={() => setPlanModalOpen(false)}
        title="Create Event Plan"
        subtitle="Saved directly to your customer profile"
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
