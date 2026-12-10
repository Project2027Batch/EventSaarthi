import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import celebrationEventImage from "../../assets/event-celebration.jpg";
import CallbackPopup from "../../components/common/CallbackPopup";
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
  const [lightboxIndex, setLightboxIndex] = useState(null);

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

  const portfolioItems = Array.isArray(vendor?.portfolio) ? vendor.portfolio : [];
  const primaryCategory = vendor?.professions?.[0] || "";
  const locationParts = [
    vendor?.location?.address,
    vendor?.location?.city,
    vendor?.location?.state,
  ].filter((part) => part && part !== "Not specified");

  return (
    <div className="min-h-screen bg-slate-50/60 text-slate-900">
      <Navbar />

      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <Link
          to={primaryCategory ? `/vendors?profession=${encodeURIComponent(primaryCategory)}` : "/vendors"}
          className="inline-block text-xs font-semibold text-slate-600 hover:text-[#8d5252]"
        >
          ← Back to {primaryCategory ? `${primaryCategory} Vendors` : "Vendors"}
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
                    portfolioItems[0]?.url ||
                    celebrationEventImage
                  }
                  alt={vendor.businessName}
                  fetchPriority="high"
                  loading="eager"
                  decoding="async"
                  onError={(event) => {
                    event.currentTarget.onerror = null;
                    event.currentTarget.src = celebrationEventImage;
                  }}
                  className="h-full w-full object-cover"
                />
              </div>

              <div className="flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-center">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-2xl font-bold tracking-tight text-slate-950">
                      {vendor.businessName}
                    </h1>
                    {vendor.verificationStatus === "Verified" ? (
                      <StatusBadge status={vendor.verificationStatus} />
                    ) : null}
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                    {locationParts.length > 0 ? (
                      <>
                        <span>{locationParts.join(", ")}</span>
                        <span>·</span>
                      </>
                    ) : null}
                    <span className="font-semibold text-slate-800">
                      {Number(vendor.ratingAvg || 0).toFixed(1)} / 5 ({vendor.reviewCount || 0})
                    </span>
                    {vendor.experienceYears ? (
                      <>
                        <span>·</span>
                        <span>{vendor.experienceYears} yrs experience</span>
                      </>
                    ) : null}
                  </div>

                  {Array.isArray(vendor.professions) && vendor.professions.length > 0 ? (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {vendor.professions.map((prof) => (
                        <span
                          key={prof}
                          className="rounded-full bg-[#FAF0F0] px-2.5 py-0.5 text-xs font-medium text-[#8d5252]"
                        >
                          {prof}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </div>

                <button
                  type="button"
                  onClick={handleOpenEnquiry}
                  className="rounded-xl bg-[#ad6d6d] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#965858]"
                >
                  Send Enquiry
                </button>
              </div>

              {vendor.about ? (
                <div className="border-t border-slate-100 px-6 py-4 text-sm leading-relaxed text-slate-600">
                  {vendor.about}
                </div>
              ) : null}
            </section>

            <section className="space-y-4">
              <h2 className="text-lg font-semibold text-slate-900">Packages</h2>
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
                              <p className="text-xs font-medium text-[#8d5252]">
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
                              <li key={item} className="text-xs text-slate-600">
                                • {item}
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
                  title="No packages yet"
                  description="Send an enquiry to request a custom quote."
                />
              )}
            </section>

            {portfolioItems.length > 0 ? (
              <section className="space-y-4">
                <div className="flex items-center gap-2.5">
                  <h2 className="text-lg font-semibold text-slate-900">Portfolio Gallery</h2>
                  <span className="rounded-full bg-[#FAF0F0] px-2.5 py-0.5 text-xs font-semibold text-[#8d5252]">
                    {portfolioItems.length}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                  {portfolioItems.map((item, index) => (
                    <button
                      type="button"
                      key={`${item.url}-${index}`}
                      onClick={() => setLightboxIndex(index)}
                      className="group aspect-[4/3] overflow-hidden rounded-xl border border-slate-200 bg-slate-100 text-left focus:outline-none focus:ring-2 focus:ring-[#ad6d6d]"
                    >
                      <img
                        src={item.url}
                        alt={`${vendor.businessName} portfolio ${index + 1}`}
                        loading="lazy"
                        decoding="async"
                        onError={(event) => {
                          event.currentTarget.onerror = null;
                          event.currentTarget.src = celebrationEventImage;
                        }}
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      />
                    </button>
                  ))}
                </div>
              </section>
            ) : null}

            <section className="space-y-4">
              <h2 className="text-lg font-semibold text-slate-900">Reviews</h2>
              {reviews.length === 0 ? (
                <EmptyState title="No reviews yet" />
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
                        <span className="text-xs font-semibold text-slate-700">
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

      {lightboxIndex !== null && portfolioItems[lightboxIndex] ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-4"
          onClick={() => setLightboxIndex(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxIndex(null)}
            aria-label="Close image preview"
            className="absolute right-4 top-4 rounded-full bg-white/15 p-2 text-white hover:bg-white/25"
          >
            <X className="h-5 w-5" />
          </button>

          {portfolioItems.length > 1 ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setLightboxIndex((prev) =>
                  prev === 0 ? portfolioItems.length - 1 : prev - 1
                );
              }}
              aria-label="Previous photo"
              className="absolute left-4 rounded-full bg-white/15 p-2.5 text-white hover:bg-white/25"
            >
              <ChevronLeft className="h-6 w-6" />
            </button>
          ) : null}

          <div
            className="max-h-[85vh] max-w-4xl overflow-hidden rounded-xl bg-black"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={portfolioItems[lightboxIndex].url}
              alt={`${vendor?.businessName || "Vendor"} reference ${lightboxIndex + 1}`}
              className="max-h-[82vh] max-w-full object-contain"
            />
            <div className="px-4 py-2 text-center text-xs text-slate-300">
              Photo {lightboxIndex + 1} of {portfolioItems.length}
            </div>
          </div>

          {portfolioItems.length > 1 ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setLightboxIndex((prev) =>
                  prev === portfolioItems.length - 1 ? 0 : prev + 1
                );
              }}
              aria-label="Next photo"
              className="absolute right-4 rounded-full bg-white/15 p-2.5 text-white hover:bg-white/25"
            >
              <ChevronRight className="h-6 w-6" />
            </button>
          ) : null}
        </div>
      ) : null}

      <Footer />
      <CallbackPopup />
    </div>
  );
}
