import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  ChevronRight,
  MapPin,
  Search,
  ShieldCheck,
} from "lucide-react";
import celebrationEventImage from "../../assets/event-celebration.jpg";
import heroEventImage from "../../assets/hero-event.jpg";
import vendorBirthdayImage from "../../assets/vendor-birthday.jpg";
import vendorGuiderImage from "../../assets/vendor-guider.jpg";
import vendorPhotographerImage from "../../assets/vendor-photographer.jpg";
import EmptyState from "../../components/common/EmptyState";
import ErrorState from "../../components/common/ErrorState";
import Footer from "../../components/common/Footer";
import { SkeletonCardGrid } from "../../components/common/LoadingSkeleton";
import Navbar from "../../components/common/Navbar";
import StatusBadge from "../../components/common/StatusBadge";
import {
  VENDOR_SPECIALIZATIONS,
  VENDOR_SPECIALIZATION_LIST,
} from "../../constants/eventSaarthi";
import { userService } from "../../services/userService";
import { formatCurrency, getApiErrorMessage } from "../../utils/formatters";

const CATEGORY_FALLBACK_IMAGES = {
  photographer_videographer: vendorPhotographerImage,
  birthday_party: vendorBirthdayImage,
  event_organizer: celebrationEventImage,
  event_guider: vendorGuiderImage,
};

export default function PublicVendorsPage() {
  const { category: routeCategory } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const activeCategory = routeCategory || searchParams.get("category") || "";
  const activeSpec = activeCategory ? VENDOR_SPECIALIZATIONS[activeCategory] : null;

  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [city, setCity] = useState(searchParams.get("city") || "");
  const [sortBy, setSortBy] = useState("recommended");

  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const hasActiveFilters = Boolean(search.trim() || city.trim());

  const loadVendors = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await userService.searchVendors({
        category: activeCategory,
        search: search.trim(),
        city: city.trim(),
      });

      const list = Array.isArray(response)
        ? response
        : Array.isArray(response?.vendors)
          ? response.vendors
          : Array.isArray(response?.services)
            ? response.services
            : [];
      setVendors(list);
    } catch (err) {
      if (err?.response?.status === 404) {
        setVendors([]);
      } else {
        setError(getApiErrorMessage(err, "Unable to load service providers right now."));
        setVendors([]);
      }
    } finally {
      setLoading(false);
    }
  }, [activeCategory, city, search]);

  useEffect(() => {
    loadVendors();
  }, [loadVendors]);

  const sortedVendors = useMemo(() => {
    const filtered = activeCategory
      ? vendors.filter((v) => {
          const vSpec = v.specialization || v.vendorCategory || v.category;
          return !vSpec || vSpec === activeCategory;
        })
      : vendors;

    const list = [...filtered];
    if (sortBy === "price_asc") {
      return list.sort(
        (a, b) =>
          Number(a.startingPrice ?? a.basePrice ?? a.price ?? 0) -
          Number(b.startingPrice ?? b.basePrice ?? b.price ?? 0),
      );
    }
    if (sortBy === "price_desc") {
      return list.sort(
        (a, b) =>
          Number(b.startingPrice ?? b.basePrice ?? b.price ?? 0) -
          Number(a.startingPrice ?? a.basePrice ?? a.price ?? 0),
      );
    }
    return list;
  }, [activeCategory, sortBy, vendors]);

  const handleCategorySwitch = (nextCategory) => {
    if (!nextCategory) {
      navigate("/vendors");
    } else {
      navigate(`/vendors/${encodeURIComponent(nextCategory)}`);
    }
  };

  const resetFilters = () => {
    setSearch("");
    setCity("");
    setSortBy("recommended");
  };

  const bannerImage = CATEGORY_FALLBACK_IMAGES[activeCategory] || heroEventImage;

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <Navbar />

      <section className="border-b border-slate-200/80 bg-white">
        <div className="mx-auto max-w-7xl px-4 pt-4 pb-8 sm:px-6 lg:px-8">
          <nav className="mb-4 flex items-center gap-1.5 text-xs font-medium text-slate-400">
            <Link to="/" className="transition hover:text-slate-700">
              Home
            </Link>
            <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.75} />
            <Link to="/vendors" className="transition hover:text-slate-700">
              Vendors
            </Link>
            {activeSpec ? (
              <>
                <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span className="text-slate-700">{activeSpec.shortLabel}</span>
              </>
            ) : null}
          </nav>

          <div className="grid items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <h1 className="text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
                {activeSpec ? activeSpec.label : "Event Service Providers"}
              </h1>
              <p className="mt-2 max-w-xl text-sm text-slate-500 sm:text-base">
                Browse portfolios, event reference photos, and packages.
              </p>
            </div>

            <div className="lg:col-span-4">
              <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-slate-100">
                <img
                  src={bannerImage}
                  alt={activeSpec ? activeSpec.label : "Event venue setup"}
                  className="aspect-[16/9] w-full object-cover"
                />
              </div>
            </div>
          </div>

          {!routeCategory ? (
            <div className="mt-8 flex flex-wrap gap-2 border-t border-slate-100 pt-6">
              <button
                type="button"
                onClick={() => handleCategorySwitch("")}
                className={`rounded-lg border px-3.5 py-2 text-xs font-medium transition ${
                  activeCategory === ""
                    ? "border-slate-950 bg-slate-950 text-white"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                }`}
              >
                All
              </button>
              {VENDOR_SPECIALIZATION_LIST.map((spec) => (
                <button
                  key={spec.key}
                  type="button"
                  onClick={() => handleCategorySwitch(spec.key)}
                  className={`rounded-lg border px-3.5 py-2 text-xs font-medium transition ${
                    activeCategory === spec.key
                      ? "border-slate-950 bg-slate-950 text-white"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                  }`}
                >
                  {spec.label}
                </button>
              ))}
            </div>
          ) : null}

          <div className={`${routeCategory ? "mt-8 border-t border-slate-100 pt-6" : "mt-4"} grid grid-cols-1 gap-3 sm:grid-cols-3`}>
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400"
                strokeWidth={1.75}
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search vendor..."
                className="w-full rounded-lg border border-slate-200 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
              />
            </div>

            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="City"
              className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
            />

            <select
              aria-label="Sort vendors"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
            >
              <option value="recommended">Recommended</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        {error ? <ErrorState message={error} onRetry={loadVendors} /> : null}

        {loading ? (
          <SkeletonCardGrid count={6} />
        ) : sortedVendors.length === 0 ? (
          <EmptyState
            icon={null}
            title="No vendors available yet"
            description={
              hasActiveFilters
                ? "Try adjusting your search or filter selection."
                : "Providers in this category will appear here once published."
            }
            action={
              hasActiveFilters ? (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Clear filters
                </button>
              ) : null
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {sortedVendors.map((vendor) => {
              const vendorId = vendor.vendorId || vendor._id || vendor.id;
              const specKey = vendor.specialization || vendor.vendorCategory || activeCategory;
              const specMeta = VENDOR_SPECIALIZATIONS[specKey];
              const coverImg =
                vendor.coverImage ||
                vendor.portfolio?.[0]?.mediaUrl ||
                vendor.portfolio?.[0]?.url ||
                CATEGORY_FALLBACK_IMAGES[specKey] ||
                celebrationEventImage;

              return (
                <Link
                  key={vendorId}
                  to={`/vendor/${encodeURIComponent(vendorId)}`}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:border-slate-300 hover:shadow-md"
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100">
                    <img
                      src={coverImg}
                      alt={vendor.businessName || vendor.name || "Vendor portfolio"}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                    />
                    {vendor.verificationStatus ? (
                      <div className="absolute top-3 right-3">
                        <StatusBadge status={vendor.verificationStatus} />
                      </div>
                    ) : null}
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <p className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                        {specMeta?.shortLabel || specKey || "Event Vendor"}
                      </p>
                      <h2 className="mt-1 text-base font-semibold text-slate-950">
                        {vendor.businessName || vendor.title || vendor.name}
                      </h2>
                      {vendor.description ? (
                        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-500">
                          {vendor.description}
                        </p>
                      ) : null}

                      <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                        {vendor.city ? (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5" strokeWidth={1.75} />
                            {vendor.city}
                          </span>
                        ) : null}
                        {vendor.isVerified ? (
                          <span className="inline-flex items-center gap-1 text-slate-700">
                            <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.75} />
                            Verified
                          </span>
                        ) : null}
                      </div>
                    </div>

                    <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3.5">
                      <div>
                        <span className="block text-[11px] text-slate-400">Starting from</span>
                        <span className="text-sm font-bold text-slate-950">
                          {formatCurrency(
                            vendor.startingPrice ?? vendor.basePrice ?? vendor.price,
                          )}
                        </span>
                      </div>

                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-900">
                        View portfolio
                        <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      <Footer />
    </div>
  );
}
