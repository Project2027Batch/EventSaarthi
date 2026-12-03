import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CalendarCheck2,
  CheckCircle2,
  Image as ImageIcon,
  MapPin,
  ShieldCheck,
} from "lucide-react";
import EmptyState from "../../components/common/EmptyState";
import ErrorState from "../../components/common/ErrorState";
import Footer from "../../components/common/Footer";
import { SkeletonCardGrid } from "../../components/common/LoadingSkeleton";
import Modal from "../../components/common/Modal";
import Navbar from "../../components/common/Navbar";
import StatusBadge from "../../components/common/StatusBadge";
import { USER_ROLES, VENDOR_SPECIALIZATIONS } from "../../constants/eventSaarthi";
import { useAuth } from "../../context/AuthContext";
import { userService } from "../../services/userService";
import { formatCurrency, getApiErrorMessage } from "../../utils/formatters";

export default function PublicVendorPortfolioPage() {
  const { vendorId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAuthenticated } = useAuth();

  const [vendor, setVendor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [previewImage, setPreviewImage] = useState(null);
  const [bookingModalOpen, setBookingModalOpen] = useState(false);
  const [bookingForm, setBookingForm] = useState({
    serviceId: "",
    eventDate: "",
    guestCount: "",
    requirements: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [bookingFeedback, setBookingFeedback] = useState({ type: "", message: "" });

  const loadVendorProfile = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await userService.getVendorProfile(vendorId);
      const resolved = response?.vendor || response;
      setVendor(resolved);
      if (resolved?.services?.[0]) {
        setBookingForm((prev) => ({
          ...prev,
          serviceId: resolved.services[0]._id || resolved.services[0].id,
        }));
      }
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to load this vendor portfolio."));
    } finally {
      setLoading(false);
    }
  }, [vendorId]);

  useEffect(() => {
    loadVendorProfile();
  }, [loadVendorProfile]);

  const portfolioItems = useMemo(() => {
    if (!vendor) return [];
    const raw =
      vendor.portfolio ||
      vendor.gallery ||
      vendor.referenceImages ||
      vendor.workspaceItems ||
      [];
    return Array.isArray(raw) ? raw : [];
  }, [vendor]);

  const services = useMemo(() => {
    if (!vendor) return [];
    return Array.isArray(vendor.services) ? vendor.services : [];
  }, [vendor]);

  const specKey = vendor?.specialization || vendor?.vendorCategory;
  const specMeta = VENDOR_SPECIALIZATIONS[specKey];

  const handleOpenBooking = (serviceId = "") => {
    if (!isAuthenticated || user?.role !== USER_ROLES.USER) {
      navigate("/login?role=user", { state: { from: location } });
      return;
    }

    setBookingFeedback({ type: "", message: "" });
    setBookingForm((prev) => ({
      ...prev,
      serviceId: serviceId || prev.serviceId || services[0]?._id || services[0]?.id || "",
    }));
    setBookingModalOpen(true);
  };

  const handleSubmitBooking = async (event) => {
    event.preventDefault();
    setBookingFeedback({ type: "", message: "" });
    if (!bookingForm.eventDate) {
      setBookingFeedback({ type: "error", message: "Please select an event date." });
      return;
    }

    setSubmitting(true);
    try {
      await userService.createBooking({
        vendorId: vendor?._id || vendor?.id || vendorId,
        serviceId: bookingForm.serviceId || undefined,
        eventDate: bookingForm.eventDate,
        guestCount: bookingForm.guestCount ? Number(bookingForm.guestCount) : undefined,
        requirements: bookingForm.requirements.trim(),
      });
      setBookingFeedback({
        type: "success",
        message: "Booking request sent to this service provider.",
      });
    } catch (err) {
      setBookingFeedback({
        type: "error",
        message: getApiErrorMessage(err, "Unable to submit booking request."),
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50/50 text-slate-900">
      <Navbar />

      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <Link
          to={specKey ? `/vendors/${encodeURIComponent(specKey)}` : "/vendors"}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 transition hover:text-slate-950"
        >
          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
          Back to {specMeta?.shortLabel || "vendors"}
        </Link>

        {error ? (
          <div className="mt-6">
            <ErrorState message={error} onRetry={loadVendorProfile} />
          </div>
        ) : null}

        {loading ? (
          <div className="mt-6">
            <SkeletonCardGrid count={3} />
          </div>
        ) : vendor ? (
          <div className="mt-6 space-y-10">
            <div className="flex flex-col justify-between gap-6 rounded-2xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-center sm:p-8">
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                    {specMeta?.label || specKey || "Event Specialist"}
                  </span>
                  {vendor.verificationStatus ? (
                    <StatusBadge status={vendor.verificationStatus} />
                  ) : null}
                </div>

                <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                  {vendor.businessName || vendor.name}
                </h1>

                {vendor.description ? (
                  <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
                    {vendor.description}
                  </p>
                ) : null}

                <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-slate-500">
                  {vendor.city ? (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" strokeWidth={1.75} />
                      {vendor.city}
                    </span>
                  ) : null}
                  {vendor.isVerified ? (
                    <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                      <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.75} />
                      Verified Service Provider
                    </span>
                  ) : null}
                </div>
              </div>

              <div className="shrink-0">
                <button
                  type="button"
                  onClick={() => handleOpenBooking()}
                  className="inline-flex items-center gap-2 rounded-xl bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
                >
                  <CalendarCheck2 className="h-4 w-4" strokeWidth={1.75} />
                  Book This Service Provider
                </button>
              </div>
            </div>

            <section className="space-y-4">
              <div>
                <h2 className="text-xl font-bold tracking-tight text-slate-950">
                  Portfolio & Event Reference Gallery
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Reference work and past event deliverables published by this vendor.
                </p>
              </div>

              {portfolioItems.length === 0 ? (
                <EmptyState
                  icon={ImageIcon}
                  title="No portfolio images uploaded yet"
                  description="Portfolio reference work published by this vendor will appear here."
                />
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {portfolioItems.map((item, index) => {
                    const imgUrl = typeof item === "string" ? item : item.mediaUrl || item.url;
                    const title =
                      typeof item === "string"
                        ? `Reference ${index + 1}`
                        : item.title || `Reference ${index + 1}`;
                    return (
                      <button
                        key={item._id || item.id || index}
                        type="button"
                        onClick={() => setPreviewImage({ url: imgUrl, title, notes: item.notes })}
                        className="group overflow-hidden rounded-xl border border-slate-200 bg-white text-left transition hover:border-slate-300"
                      >
                        {imgUrl ? (
                          <img
                            src={imgUrl}
                            alt={title}
                            className="aspect-[4/3] w-full object-cover transition duration-300 group-hover:scale-[1.02]"
                          />
                        ) : null}
                        <div className="p-4">
                          <p className="text-sm font-semibold text-slate-900">{title}</p>
                          {item.notes ? (
                            <p className="mt-1 line-clamp-2 text-xs text-slate-500">{item.notes}</p>
                          ) : null}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>

            <section className="space-y-4">
              <div>
                <h2 className="text-xl font-bold tracking-tight text-slate-950">
                  Available Service Packages
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Select a package to request availability for your event date.
                </p>
              </div>

              {services.length === 0 ? (
                <EmptyState
                  title="No packages published yet"
                  description="You can still submit a direct inquiry using the Book This Service Provider button above."
                />
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {services.map((pkg) => {
                    const pkgId = pkg._id || pkg.id;
                    return (
                      <div
                        key={pkgId}
                        className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="text-base font-semibold text-slate-950">{pkg.title}</h3>
                            <span className="text-sm font-bold text-slate-950">
                              {formatCurrency(pkg.price)}
                            </span>
                          </div>
                          {pkg.description ? (
                            <p className="mt-2 text-xs leading-relaxed text-slate-500">
                              {pkg.description}
                            </p>
                          ) : null}
                        </div>

                        <div className="mt-5 border-t border-slate-100 pt-3.5">
                          <button
                            type="button"
                            onClick={() => handleOpenBooking(pkgId)}
                            className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-900 transition hover:bg-slate-950 hover:text-white"
                          >
                            Book Package
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        ) : null}
      </div>

      <Modal
        isOpen={Boolean(previewImage)}
        onClose={() => setPreviewImage(null)}
        size="lg"
        title={previewImage?.title || "Portfolio Reference"}
      >
        {previewImage?.url ? (
          <img
            src={previewImage.url}
            alt={previewImage.title}
            className="max-h-[70vh] w-full rounded-xl object-contain"
          />
        ) : null}
        {previewImage?.notes ? (
          <p className="mt-3 text-sm text-slate-600">{previewImage.notes}</p>
        ) : null}
      </Modal>

      <Modal
        isOpen={bookingModalOpen}
        onClose={() => setBookingModalOpen(false)}
        title={`Request Booking — ${vendor?.businessName || vendor?.name || "Vendor"}`}
        subtitle="Provide your event date and requirements."
      >
        <form onSubmit={handleSubmitBooking} className="space-y-4">
          {bookingFeedback.message ? (
            <div
              className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium ${
                bookingFeedback.type === "success"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                  : "border-rose-200 bg-rose-50 text-rose-800"
              }`}
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={1.75} />
              <span>{bookingFeedback.message}</span>
            </div>
          ) : null}

          {services.length > 0 ? (
            <div>
              <label className="block text-xs font-medium text-slate-700">Service Package</label>
              <select
                value={bookingForm.serviceId}
                onChange={(e) =>
                  setBookingForm((prev) => ({ ...prev, serviceId: e.target.value }))
                }
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
              >
                {services.map((pkg) => (
                  <option key={pkg._id || pkg.id} value={pkg._id || pkg.id}>
                    {pkg.title} ({formatCurrency(pkg.price)})
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">Event Date</label>
              <input
                type="date"
                required
                value={bookingForm.eventDate}
                onChange={(e) =>
                  setBookingForm((prev) => ({ ...prev, eventDate: e.target.value }))
                }
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">Estimated Guests</label>
              <input
                type="number"
                min="1"
                value={bookingForm.guestCount}
                onChange={(e) =>
                  setBookingForm((prev) => ({ ...prev, guestCount: e.target.value }))
                }
                placeholder="100"
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">
              Event Requirements
            </label>
            <textarea
              rows={3}
              value={bookingForm.requirements}
              onChange={(e) =>
                setBookingForm((prev) => ({ ...prev, requirements: e.target.value }))
              }
              placeholder="Share venue timing, deliverables, or event preferences..."
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setBookingModalOpen(false)}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700"
            >
              Close
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-slate-950 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
            >
              {submitting ? "Submitting..." : "Confirm Booking Request"}
            </button>
          </div>
        </form>
      </Modal>

      <Footer />
    </div>
  );
}
