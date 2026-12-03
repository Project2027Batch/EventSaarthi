import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Calendar,
  MapPin,
  Plus,
  Trash2,
  Users,
} from "lucide-react";
import EmptyState from "../../components/common/EmptyState";
import ErrorState from "../../components/common/ErrorState";
import { SkeletonBlock, SkeletonCardGrid } from "../../components/common/LoadingSkeleton";
import Modal from "../../components/common/Modal";
import StatusBadge from "../../components/common/StatusBadge";
import UserAvatar from "../../components/common/UserAvatar";
import { useAuth } from "../../context/AuthContext";
import { userService } from "../../services/userService";
import { formatCurrency, formatDate, getApiErrorMessage } from "../../utils/formatters";

const INITIAL_EVENT_FORM = {
  title: "",
  eventType: "",
  eventDate: "",
  city: "",
  venue: "",
  guestCount: "",
  budget: "",
  notes: "",
};

export default function UserOverviewPage() {
  const { user } = useAuth();
  const [events, setEvents] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [eventForm, setEventForm] = useState(INITIAL_EVENT_FORM);
  const [savingEvent, setSavingEvent] = useState(false);
  const [formError, setFormError] = useState("");

  const loadDashboardData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [eventsRes, bookingsRes] = await Promise.all([
        userService.getEvents(),
        userService.getMyBookings(),
      ]);

      const eventList = Array.isArray(eventsRes)
        ? eventsRes
        : Array.isArray(eventsRes?.events)
          ? eventsRes.events
          : [];
      const bookingList = Array.isArray(bookingsRes)
        ? bookingsRes
        : Array.isArray(bookingsRes?.bookings)
          ? bookingsRes.bookings
          : [];

      setEvents(eventList);
      setBookings(bookingList);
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
    const activeBookings = bookings.filter((b) => b.status !== "Cancelled");
    const totalSpend = activeBookings.reduce(
      (sum, item) => sum + Number(item.totalAmount || item.price || 0),
      0,
    );

    return {
      totalEvents: events.length,
      bookedVendors: activeBookings.length,
      totalSpend,
    };
  }, [bookings, events]);

  const upcomingBookings = useMemo(() => {
    return [...bookings]
      .filter((b) => b.status !== "Cancelled")
      .sort((a, b) => new Date(a.eventDate || a.createdAt) - new Date(b.eventDate || b.createdAt))
      .slice(0, 5);
  }, [bookings]);

  const handleCreateEvent = async (e) => {
    e.preventDefault();
    setFormError("");
    if (!eventForm.title.trim() || !eventForm.eventDate || !eventForm.city.trim()) {
      setFormError("Event title, date, and city are required.");
      return;
    }

    setSavingEvent(true);
    try {
      await userService.createEvent({
        ...eventForm,
        guestCount: eventForm.guestCount ? Number(eventForm.guestCount) : undefined,
        budget: eventForm.budget ? Number(eventForm.budget) : undefined,
      });
      setEventForm(INITIAL_EVENT_FORM);
      setEventModalOpen(false);
      await loadDashboardData();
    } catch (err) {
      setFormError(getApiErrorMessage(err, "Failed to create event."));
    } finally {
      setSavingEvent(false);
    }
  };

  const handleDeleteEvent = async (eventId) => {
    try {
      await userService.deleteEvent(eventId);
      setEvents((prev) => prev.filter((item) => (item._id || item.id) !== eventId));
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to delete event."));
    }
  };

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
              Your events and bookings at a glance.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setEventModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-950 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-slate-800"
        >
          <Plus className="h-4 w-4" strokeWidth={1.75} />
          New Event
        </button>
      </div>

      {error ? <ErrorState message={error} onRetry={loadDashboardData} /> : null}

      {loading ? (
        <div className="grid grid-cols-3 gap-4 rounded-xl border border-slate-200 bg-white p-5">
          <SkeletonBlock className="h-10 w-24" />
          <SkeletonBlock className="h-10 w-24" />
          <SkeletonBlock className="h-10 w-24" />
        </div>
      ) : (
        <div className="grid grid-cols-1 divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <div className="px-5 py-4">
            <p className="text-xs font-medium text-slate-500">Events</p>
            <p className="mt-1 text-2xl font-bold tracking-tight text-slate-950">
              {metrics.totalEvents}
            </p>
          </div>
          <div className="px-5 py-4">
            <p className="text-xs font-medium text-slate-500">Bookings</p>
            <p className="mt-1 text-2xl font-bold tracking-tight text-slate-950">
              {metrics.bookedVendors}
            </p>
          </div>
          <div className="px-5 py-4">
            <p className="text-xs font-medium text-slate-500">Total Spend</p>
            <p className="mt-1 text-2xl font-bold tracking-tight text-slate-950">
              {formatCurrency(metrics.totalSpend)}
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <section className="space-y-4 xl:col-span-7">
          <h2 className="text-base font-semibold text-slate-900">Your Events</h2>

          {loading ? (
            <SkeletonCardGrid count={2} columns="md:grid-cols-2" />
          ) : events.length === 0 ? (
            <EmptyState
              icon={null}
              title="No events yet"
              description="Use New Event above to add your event date and city."
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {events.map((item) => {
                const eventId = item._id || item.id;
                return (
                  <div
                    key={eventId}
                    className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="text-sm font-semibold text-slate-900">{item.title}</h3>
                          {item.eventType ? (
                            <p className="mt-0.5 text-xs font-medium text-slate-500">
                              {item.eventType}
                            </p>
                          ) : null}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteEvent(eventId)}
                          aria-label={`Delete ${item.title}`}
                          className="rounded-md p-1 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                        </button>
                      </div>

                      <div className="mt-4 space-y-2 text-xs text-slate-600">
                        <div className="flex items-center gap-2">
                          <Calendar className="h-3.5 w-3.5 text-slate-400" strokeWidth={1.75} />
                          <span>{formatDate(item.eventDate)}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <MapPin className="h-3.5 w-3.5 text-slate-400" strokeWidth={1.75} />
                          <span>
                            {item.venue ? `${item.venue}, ` : ""}
                            {item.city || "--"}
                          </span>
                        </div>
                        {item.guestCount ? (
                          <div className="flex items-center gap-2">
                            <Users className="h-3.5 w-3.5 text-slate-400" strokeWidth={1.75} />
                            <span>{item.guestCount} guests</span>
                          </div>
                        ) : null}
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                      <span className="text-xs font-medium text-slate-500">
                        Budget: {item.budget ? formatCurrency(item.budget) : "--"}
                      </span>
                      <Link
                        to={`/vendors?city=${encodeURIComponent(item.city || "")}`}
                        className="text-xs font-semibold text-slate-900 hover:underline"
                      >
                        Browse Vendors
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="space-y-4 xl:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Upcoming Bookings</h2>
            {upcomingBookings.length > 0 ? (
              <Link
                to="/dashboard/user/bookings"
                className="text-xs font-semibold text-slate-700 hover:text-slate-950"
              >
                View all
              </Link>
            ) : null}
          </div>

          {loading ? (
            <SkeletonCardGrid count={2} columns="grid-cols-1" />
          ) : upcomingBookings.length === 0 ? (
            <EmptyState
              icon={null}
              title="No bookings yet"
              description="Your upcoming vendor bookings will appear here."
            />
          ) : (
            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
              {upcomingBookings.map((booking) => {
                const bookingId = booking._id || booking.id;
                return (
                  <div key={bookingId} className="flex items-start justify-between gap-3 p-4">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {booking.serviceTitle || booking.service?.title || "Service Booking"}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-slate-500">
                        {booking.vendorName || booking.vendor?.businessName || "Vendor"}
                      </p>
                      <p className="mt-1.5 text-xs font-medium text-slate-600">
                        {formatDate(booking.eventDate)}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1.5">
                      <StatusBadge status={booking.status} />
                      <span className="text-xs font-semibold text-slate-800">
                        {formatCurrency(booking.totalAmount || booking.price)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      <Modal
        isOpen={eventModalOpen}
        onClose={() => setEventModalOpen(false)}
        title="Create Event"
        subtitle="Enter your event details."
      >
        <form id="create-event-form" onSubmit={handleCreateEvent} className="space-y-4">
          {formError ? (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {formError}
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Event Title</label>
              <input
                type="text"
                required
                value={eventForm.title}
                onChange={(e) => setEventForm((prev) => ({ ...prev, title: e.target.value }))}
                placeholder="Enter event name"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Event Type</label>
              <input
                type="text"
                value={eventForm.eventType}
                onChange={(e) => setEventForm((prev) => ({ ...prev, eventType: e.target.value }))}
                placeholder="Birthday / Wedding / Gathering"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Event Date</label>
              <input
                type="date"
                required
                value={eventForm.eventDate}
                onChange={(e) => setEventForm((prev) => ({ ...prev, eventDate: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">City</label>
              <input
                type="text"
                required
                value={eventForm.city}
                onChange={(e) => setEventForm((prev) => ({ ...prev, city: e.target.value }))}
                placeholder="Enter your city"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Venue</label>
              <input
                type="text"
                value={eventForm.venue}
                onChange={(e) => setEventForm((prev) => ({ ...prev, venue: e.target.value }))}
                placeholder="Optional venue"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Guests</label>
              <input
                type="number"
                min="1"
                value={eventForm.guestCount}
                onChange={(e) => setEventForm((prev) => ({ ...prev, guestCount: e.target.value }))}
                placeholder="100"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Budget (INR)</label>
              <input
                type="number"
                min="0"
                value={eventForm.budget}
                onChange={(e) => setEventForm((prev) => ({ ...prev, budget: e.target.value }))}
                placeholder="50000"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">Notes</label>
            <textarea
              rows={3}
              value={eventForm.notes}
              onChange={(e) => setEventForm((prev) => ({ ...prev, notes: e.target.value }))}
              placeholder="Optional planning notes..."
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>
        </form>

        <div className="mt-6 flex justify-end gap-2 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={() => setEventModalOpen(false)}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="create-event-form"
            disabled={savingEvent}
            className="rounded-lg bg-slate-950 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
          >
            {savingEvent ? "Saving..." : "Save Event"}
          </button>
        </div>
      </Modal>
    </div>
  );
}
