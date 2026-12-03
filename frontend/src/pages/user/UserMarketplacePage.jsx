import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Bookmark,
  Briefcase,
  CheckCircle2,
  Filter,
  MapPin,
  Search,
  ShieldCheck,
  Store,
} from "lucide-react";
import EmptyState from "../../components/common/EmptyState";
import ErrorState from "../../components/common/ErrorState";
import { SkeletonCardGrid } from "../../components/common/LoadingSkeleton";
import Modal from "../../components/common/Modal";
import StatusBadge from "../../components/common/StatusBadge";
import { VENDOR_SPECIALIZATIONS } from "../../constants/eventSaarthi";
import { userService } from "../../services/userService";
import { formatCurrency, getApiErrorMessage } from "../../utils/formatters";

export default function UserMarketplacePage() {
  const [searchParams] = useSearchParams();

  const [filters, setFilters] = useState({
    search: "",
    category: searchParams.get("category") || "",
    city: searchParams.get("city") || "",
    minBudget: "",
    maxBudget: "",
    date: searchParams.get("date") || "",
  });

  const [categories, setCategories] = useState([]);
  const [listings, setListings] = useState([]);
  const [events, setEvents] = useState([]);
  const [savedVendorIds, setSavedVendorIds] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [selectedVendor, setSelectedVendor] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");
  const [bookingForm, setBookingForm] = useState({
    eventId: "",
    serviceId: "",
    eventDate: searchParams.get("date") || "",
    guestCount: "",
    requirements: "",
  });
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [bookingFeedback, setBookingFeedback] = useState({ type: "", message: "" });

  const fetchMarketplace = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [vendorsRes, categoriesRes, eventsRes, savedRes] = await Promise.all([
        userService.searchVendors(filters),
        userService.getServiceCategories().catch(() => []),
        userService.getEvents().catch(() => []),
        userService.getSavedVendors().catch(() => []),
      ]);

      const vendorList = Array.isArray(vendorsRes)
        ? vendorsRes
        : Array.isArray(vendorsRes?.vendors)
          ? vendorsRes.vendors
          : Array.isArray(vendorsRes?.services)
            ? vendorsRes.services
            : [];
      const catList = Array.isArray(categoriesRes)
        ? categoriesRes
        : Array.isArray(categoriesRes?.categories)
          ? categoriesRes.categories
          : [];
      const eventList = Array.isArray(eventsRes)
        ? eventsRes
        : Array.isArray(eventsRes?.events)
          ? eventsRes.events
          : [];
      const savedList = Array.isArray(savedRes)
        ? savedRes
        : Array.isArray(savedRes?.vendors)
          ? savedRes.vendors
          : [];

      setListings(vendorList);
      setCategories(catList);
      setEvents(eventList);
      setSavedVendorIds(new Set(savedList.map((v) => v._id || v.id)));
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to query the service marketplace."));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchMarketplace();
  }, [fetchMarketplace]);

  const handleOpenVendor = async (item) => {
    const vendorId = item.vendorId || item._id || item.id;
    setSelectedVendor(item);
    setDetailError("");
    setBookingFeedback({ type: "", message: "" });
    setBookingForm({
      eventId: events[0]?._id || events[0]?.id || "",
      serviceId: item.services?.[0]?._id || item.services?.[0]?.id || item.serviceId || "",
      eventDate: filters.date || "",
      guestCount: "",
      requirements: "",
    });

    setDetailLoading(true);
    try {
      const profile = await userService.getVendorProfile(vendorId);
      const resolved = profile?.vendor || profile;
      if (resolved) {
        setSelectedVendor(resolved);
        const defaultService = resolved.services?.[0];
        if (defaultService) {
          setBookingForm((prev) => ({
            ...prev,
            serviceId: defaultService._id || defaultService.id,
          }));
        }
      }
    } catch (err) {
      setDetailError(getApiErrorMessage(err, "Could not fetch full vendor profile."));
    } finally {
      setDetailLoading(false);
    }
  };

  const handleToggleSave = async (vendorId) => {
    const alreadySaved = savedVendorIds.has(vendorId);
    try {
      if (alreadySaved) {
        await userService.removeSavedVendor(vendorId);
        setSavedVendorIds((prev) => {
          const next = new Set(prev);
          next.delete(vendorId);
          return next;
        });
      } else {
        await userService.saveVendor(vendorId);
        setSavedVendorIds((prev) => new Set(prev).add(vendorId));
      }
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to update saved vendor status."));
    }
  };

  const handleSubmitBooking = async (e) => {
    e.preventDefault();
    if (!selectedVendor) return;
    setBookingFeedback({ type: "", message: "" });

    if (!bookingForm.eventDate) {
      setBookingFeedback({ type: "error", message: "Please select an event date." });
      return;
    }

    setBookingSubmitting(true);
    try {
      await userService.createBooking({
        vendorId: selectedVendor._id || selectedVendor.id,
        serviceId: bookingForm.serviceId || undefined,
        eventId: bookingForm.eventId || undefined,
        eventDate: bookingForm.eventDate,
        guestCount: bookingForm.guestCount ? Number(bookingForm.guestCount) : undefined,
        requirements: bookingForm.requirements.trim(),
      });
      setBookingFeedback({
        type: "success",
        message: "Booking request submitted. Track its confirmation state under My Bookings.",
      });
    } catch (err) {
      setBookingFeedback({
        type: "error",
        message: getApiErrorMessage(err, "Failed to submit booking request."),
      });
    } finally {
      setBookingSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Service Marketplace</h1>
        <p className="mt-1 text-sm text-slate-500">
          Search verified event service providers by specialization, city, budget, and date availability.
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-slate-500 uppercase">
          <Filter className="h-3.5 w-3.5" strokeWidth={1.75} />
          Catalog Filters
        </div>

        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <div className="relative lg:col-span-2">
            <Search
              className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400"
              strokeWidth={1.75}
            />
            <input
              type="text"
              value={filters.search}
              onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value }))}
              placeholder="Search vendor or service keyword..."
              className="w-full rounded-lg border border-slate-300 py-2 pr-3 pl-9 text-sm focus:border-indigo-600 focus:outline-none"
            />
          </div>

          <select
            value={filters.category}
            onChange={(e) => setFilters((prev) => ({ ...prev, category: e.target.value }))}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
          >
            <option value="">All Categories</option>
            {(categories.length > 0
              ? categories.map((c) => ({
                  key: c.slug || c.key || c.name,
                  label: c.name || c.label,
                }))
              : Object.values(VENDOR_SPECIALIZATIONS).map((s) => ({
                  key: s.key,
                  label: s.label,
                }))
            ).map((opt) => (
              <option key={opt.key} value={opt.key}>
                {opt.label}
              </option>
            ))}
          </select>

          <input
            type="text"
            value={filters.city}
            onChange={(e) => setFilters((prev) => ({ ...prev, city: e.target.value }))}
            placeholder="City"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
          />

          <input
            type="number"
            min="0"
            value={filters.maxBudget}
            onChange={(e) => setFilters((prev) => ({ ...prev, maxBudget: e.target.value }))}
            placeholder="Max Budget (INR)"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
          />

          <input
            type="date"
            value={filters.date}
            onChange={(e) => setFilters((prev) => ({ ...prev, date: e.target.value }))}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
          />
        </div>
      </div>

      {error ? <ErrorState message={error} onRetry={fetchMarketplace} /> : null}

      {loading ? (
        <SkeletonCardGrid count={6} />
      ) : listings.length === 0 ? (
        <EmptyState
          icon={Store}
          title="No matching vendors found"
          description="Adjust your search filters or check back as new vendor services are published."
          action={
            <button
              type="button"
              onClick={() =>
                setFilters({
                  search: "",
                  category: "",
                  city: "",
                  minBudget: "",
                  maxBudget: "",
                  date: "",
                })
              }
              className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Reset Filters
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {listings.map((item) => {
            const vendorId = item._id || item.id;
            const specKey = item.specialization || item.vendorCategory;
            const specMeta = VENDOR_SPECIALIZATIONS[specKey];
            const isSaved = savedVendorIds.has(vendorId);

            return (
              <div
                key={vendorId}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 transition hover:border-slate-300"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                        <Briefcase className="h-3 w-3" strokeWidth={1.75} />
                        {specMeta?.shortLabel || specKey || "Event Vendor"}
                      </span>
                      <h3 className="mt-2 text-base font-semibold text-slate-900">
                        {item.businessName || item.title || item.name}
                      </h3>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleToggleSave(vendorId)}
                      aria-label={isSaved ? "Remove saved vendor" : "Save vendor"}
                      className={`rounded-lg border p-2 transition ${
                        isSaved
                          ? "border-indigo-200 bg-indigo-50 text-indigo-600"
                          : "border-slate-200 text-slate-400 hover:bg-slate-50 hover:text-slate-700"
                      }`}
                    >
                      <Bookmark className="h-4 w-4" strokeWidth={1.75} />
                    </button>
                  </div>

                  {item.description ? (
                    <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-600">
                      {item.description}
                    </p>
                  ) : null}

                  <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                    {item.city ? (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" strokeWidth={1.75} />
                        {item.city}
                      </span>
                    ) : null}
                    {item.verificationStatus ? (
                      <StatusBadge status={item.verificationStatus} />
                    ) : null}
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                  <div>
                    <p className="text-[11px] font-medium text-slate-500">Starting Package</p>
                    <p className="text-sm font-bold text-slate-900">
                      {formatCurrency(item.startingPrice ?? item.basePrice ?? item.price)}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleOpenVendor(item)}
                    className="rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
                  >
                    Inspect & Book
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        isOpen={Boolean(selectedVendor)}
        onClose={() => setSelectedVendor(null)}
        size="lg"
        title={selectedVendor?.businessName || selectedVendor?.title || "Vendor Profile"}
        subtitle={
          VENDOR_SPECIALIZATIONS[selectedVendor?.specialization || selectedVendor?.vendorCategory]
            ?.label || "Service Provider"
        }
      >
        {detailLoading ? (
          <div className="py-8 text-center text-sm text-slate-500">
            Loading vendor packages and availability...
          </div>
        ) : (
          <div className="space-y-6">
            {detailError ? <ErrorState message={detailError} /> : null}

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-medium text-slate-600">
                  <MapPin className="h-3.5 w-3.5 text-slate-400" strokeWidth={1.75} />
                  <span>{selectedVendor?.city || "Operating region specified on request"}</span>
                </div>
                {selectedVendor?.verificationStatus ? (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                    <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.75} />
                    {selectedVendor.verificationStatus}
                  </span>
                ) : null}
              </div>
              {selectedVendor?.description ? (
                <p className="mt-2.5 text-sm leading-relaxed text-slate-700">
                  {selectedVendor.description}
                </p>
              ) : null}
            </div>

            {Array.isArray(selectedVendor?.services) && selectedVendor.services.length > 0 ? (
              <div>
                <h3 className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
                  Select Service Package
                </h3>
                <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {selectedVendor.services.map((pkg) => {
                    const pkgId = pkg._id || pkg.id;
                    const active = bookingForm.serviceId === pkgId;
                    return (
                      <button
                        key={pkgId}
                        type="button"
                        onClick={() => setBookingForm((prev) => ({ ...prev, serviceId: pkgId }))}
                        className={`rounded-xl border p-3.5 text-left transition ${
                          active
                            ? "border-indigo-600 bg-indigo-50/50 ring-1 ring-indigo-600"
                            : "border-slate-200 bg-white hover:border-slate-300"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-slate-900">{pkg.title}</span>
                          <span className="text-sm font-bold text-slate-900">
                            {formatCurrency(pkg.price)}
                          </span>
                        </div>
                        {pkg.description ? (
                          <p className="mt-1 text-xs text-slate-600">{pkg.description}</p>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}

            <form onSubmit={handleSubmitBooking} className="space-y-4 border-t border-slate-200 pt-5">
              <h3 className="text-sm font-semibold text-slate-900">Submit Booking Request</h3>

              {bookingFeedback.message ? (
                <div
                  className={`flex items-start gap-2 rounded-lg border px-3.5 py-2.5 text-xs font-medium ${
                    bookingFeedback.type === "success"
                      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                      : "border-rose-200 bg-rose-50 text-rose-800"
                  }`}
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} />
                  <span>{bookingFeedback.message}</span>
                </div>
              ) : null}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Event Date
                  </label>
                  <input
                    type="date"
                    required
                    value={bookingForm.eventDate}
                    onChange={(e) =>
                      setBookingForm((prev) => ({ ...prev, eventDate: e.target.value }))
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Link Planned Event
                  </label>
                  <select
                    value={bookingForm.eventId}
                    onChange={(e) =>
                      setBookingForm((prev) => ({ ...prev, eventId: e.target.value }))
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
                  >
                    <option value="">Standalone Booking</option>
                    {events.map((ev) => (
                      <option key={ev._id || ev.id} value={ev._id || ev.id}>
                        {ev.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Estimated Guests
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={bookingForm.guestCount}
                    onChange={(e) =>
                      setBookingForm((prev) => ({ ...prev, guestCount: e.target.value }))
                    }
                    placeholder="100"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Custom Requirements & Deliverables Brief
                </label>
                <textarea
                  rows={3}
                  value={bookingForm.requirements}
                  onChange={(e) =>
                    setBookingForm((prev) => ({ ...prev, requirements: e.target.value }))
                  }
                  placeholder="Specify venue timings, deliverables, theme preferences, or coordination notes..."
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedVendor(null)}
                  className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={bookingSubmitting}
                  className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
                >
                  {bookingSubmitting ? "Submitting..." : "Submit Booking Request"}
                </button>
              </div>
            </form>
          </div>
        )}
      </Modal>
    </div>
  );
}
