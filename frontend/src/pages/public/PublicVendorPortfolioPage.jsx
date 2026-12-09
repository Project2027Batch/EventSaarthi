import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CalendarCheck2,
  CheckCircle2,
  MapPin,
  ShieldCheck,
  Star,
} from "lucide-react";
import celebrationEventImage from "../../assets/event-celebration.jpg";
import EmptyState from "../../components/common/EmptyState";
import EnquiryModal from "../../components/common/EnquiryModal";
import ErrorState from "../../components/common/ErrorState";
import Footer from "../../components/common/Footer";
import { SkeletonCardGrid } from "../../components/common/LoadingSkeleton";
import Navbar from "../../components/common/Navbar";
import StatusBadge from "../../components/common/StatusBadge";
import { USER_ROLES } from "../../constants/eventSaarthi";
import { useAuth } from "../../context/AuthContext";
import { userService } from "../../services/userService";
import { formatCurrency, formatDate, getApiErrorMessage } from "../../utils/formatters";

export default function PublicVendorPortfolioPage() {
  const { vendorId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAuthenticated } = useAuth();

  const [vendor, setVendor] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [enquiryOpen, setEnquiryOpen] = useState(false);

  const loadVendorProfile = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [profile, reviewsRes] = await Promise.all([
        userService.getVendorProfile(vendorId),
        userService.getVendorReviews(vendorId, { limit: 10 }).catch(() => ({ reviews: [] })),
      ]);
      setVendor(profile);
      setReviews(Array.isArray(reviewsRes?.reviews) ? reviewsRes.reviews : []);
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to load this vendor portfolio."));
    } finally {
      setLoading(false);
    }
  }, [vendorId]);

  useEffect(() => {
    loadVendorProfile();
  }, [loadVendorProfile]);

  const handleOpenEnquiry = () => {
    if (!isAuthenticated || user?.role !== USER_ROLES.USER) {
      navigate("/login", { state: { from: location } });
      return;
    }
    setEnquiryOpen(true);
  };

  return (
    <div className="min-h-screen bg-slate-50/60 text-slate-900">
      <Navbar />

      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <Link
          to="/vendors"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-950"
        >
          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
          Back to Marketplace
        </Link>

        {loading ? (
          <div className="mt-6">
            <SkeletonCardGrid count={3} />
          </div>
        ) : error ? (
          <div className="mt-6">
            <ErrorState message={error} onRetry={loadVendorProfile} />
          </div>
        ) : vendor ? (
          <div className="mt-6 space-y-8">
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
              <div className="h-56 w-full overflow-hidden bg-slate-900 sm:h-72">
                <img
                  src={
                    vendor.coverImageUrl ||
                    vendor.portfolio?.[0]?.url ||
                    celebrationEventImage
                  }
                  alt={vendor.businessName}
                  className="h-full w-full object-cover"
                />
              </div>

              <div className="flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-center">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-2xl font-bold tracking-tight text-slate-950">
                      {vendor.businessName}
                    </h1>
                    <StatusBadge status={vendor.verificationStatus} />
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" strokeWidth={1.75} />
                      {vendor.location?.address}, {vendor.location?.city}, {vendor.location?.state}
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-slate-800">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      {Number(vendor.ratingAvg || 0).toFixed(1)} ({vendor.reviewCount || 0} reviews)
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <ShieldCheck className="h-3.5 w-3.5 text-[var(--es-gold)]" />
                      {vendor.experienceYears || 0} years experience
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {(vendor.professions || []).map((prof) => (
                      <span
                        key={prof}
                        className="rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700"
                      >
                        {prof}
                      </span>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleOpenEnquiry}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--es-indigo)] px-5 py-3 text-xs font-semibold text-white shadow-xs transition hover:bg-[var(--es-indigo-hover)]"
                >
                  <CalendarCheck2 className="h-4 w-4" strokeWidth={1.75} />
                  Send Enquiry & Request Quote
                </button>
              </div>

              {vendor.about ? (
                <div className="border-t border-slate-100 px-6 py-4 text-sm leading-relaxed text-slate-600">
                  {vendor.about}
                </div>
              ) : null}
            </section>

            <section className="space-y-4">
              <h2 className="text-lg font-bold text-slate-900">Service Packages</h2>
              {Array.isArray(vendor.packages) && vendor.packages.length > 0 ? (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {vendor.packages.map((pkg) => (
                    <div
                      key={pkg._id}
                      className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="text-base font-semibold text-slate-950">{pkg.title}</h3>
                            {pkg.serviceId?.name ? (
                              <p className="text-xs font-medium text-indigo-600">
                                {pkg.serviceId.name}
                              </p>
                            ) : null}
                          </div>
                          <span className="text-base font-bold text-slate-950">
                            {formatCurrency(pkg.price)}
                          </span>
                        </div>
                        {pkg.duration ? (
                          <p className="mt-1 text-xs text-slate-500">Duration: {pkg.duration}</p>
                        ) : null}
                        {pkg.description ? (
                          <p className="mt-2.5 text-xs leading-relaxed text-slate-600">
                            {pkg.description}
                          </p>
                        ) : null}
                        {Array.isArray(pkg.deliverables) && pkg.deliverables.length > 0 ? (
                          <ul className="mt-3 space-y-1">
                            {pkg.deliverables.map((item) => (
                              <li
                                key={item}
                                className="flex items-center gap-1.5 text-xs text-slate-700"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                                {item}
                              </li>
                            ))}
                          </ul>
                        ) : null}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState
                  title="No packages published yet"
                  description="Send an enquiry above to request a custom quotation from this vendor."
                />
              )}
            </section>

            {Array.isArray(vendor.portfolio) && vendor.portfolio.length > 0 ? (
              <section className="space-y-4">
                <h2 className="text-lg font-bold text-slate-900">Portfolio Gallery</h2>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {vendor.portfolio.map((item, index) => (
                    <div
                      key={`${item.url}-${index}`}
                      className="aspect-[4/3] overflow-hidden rounded-xl border border-slate-200 bg-slate-100"
                    >
                      <img
                        src={item.url}
                        alt={`${vendor.businessName} portfolio ${index + 1}`}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  ))}
                </div>
              </section>
            ) : null}

            <section className="space-y-4">
              <h2 className="text-lg font-bold text-slate-900">Customer Reviews</h2>
              {reviews.length === 0 ? (
                <EmptyState
                  title="No reviews yet"
                  description="Reviews from completed customer bookings will appear here."
                />
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {reviews.map((review) => (
                    <div
                      key={review._id}
                      className="rounded-xl border border-slate-200 bg-white p-4"
                    >
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-semibold text-slate-900">
                          {review.customerId?.name || "Verified Customer"}
                        </p>
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600">
                          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                          {review.rating}/5
                        </span>
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-slate-600">
                        {review.comment}
                      </p>
                      <p className="mt-2 text-[11px] text-slate-400">
                        {formatDate(review.createdAt)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        ) : null}
      </div>

      {vendor ? (
        <EnquiryModal
          isOpen={enquiryOpen}
          onClose={() => setEnquiryOpen(false)}
          vendor={vendor}
        />
      ) : null}

      <Footer />
    </div>
  );
}
