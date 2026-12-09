import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight, MapPin, Search, ShieldCheck, Star } from "lucide-react";
import celebrationEventImage from "../../assets/event-celebration.jpg";
import EmptyState from "../../components/common/EmptyState";
import ErrorState from "../../components/common/ErrorState";
import Footer from "../../components/common/Footer";
import { SkeletonCardGrid } from "../../components/common/LoadingSkeleton";
import Navbar from "../../components/common/Navbar";
import StatusBadge from "../../components/common/StatusBadge";
import { VENDOR_PROFESSION_LIST } from "../../constants/eventSaarthi";
import { catalogService } from "../../services/catalogService";
import { userService } from "../../services/userService";
import { formatCurrency, getApiErrorMessage } from "../../utils/formatters";

export default function PublicVendorsPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [keyword, setKeyword] = useState(searchParams.get("keyword") || "");
  const [city, setCity] = useState(searchParams.get("city") || "");
  const [profession, setProfession] = useState(searchParams.get("profession") || "");
  const [categoryId, setCategoryId] = useState(searchParams.get("categoryId") || "");
  const [availableDate, setAvailableDate] = useState(searchParams.get("date") || "");
  const [sortBy, setSortBy] = useState("rating");

  const [categories, setCategories] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    catalogService
      .getCategories()
      .then((list) => setCategories(Array.isArray(list) ? list : []))
      .catch(() => setCategories([]));
  }, []);

  const loadVendors = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await userService.searchVendors({
        keyword: keyword.trim() || undefined,
        city: city.trim() || undefined,
        profession: profession || undefined,
        categoryId: categoryId || undefined,
        availableDate: availableDate || undefined,
        sortBy,
        verifiedOnly: true,
        limit: 24,
      });
      setVendors(Array.isArray(response?.vendors) ? response.vendors : []);
      setPagination(response?.pagination || null);
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to load service providers right now."));
      setVendors([]);
    } finally {
      setLoading(false);
    }
  }, [availableDate, categoryId, city, keyword, profession, sortBy]);

  useEffect(() => {
    loadVendors();
  }, [loadVendors]);

  const handleResetFilters = () => {
    setKeyword("");
    setCity("");
    setProfession("");
    setCategoryId("");
    setAvailableDate("");
    setSortBy("rating");
    setSearchParams({});
  };

  return (
    <div className="min-h-screen bg-[var(--es-surface)] text-[var(--es-navy)]">
      <Navbar />

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-[var(--es-navy)]">
              Verified Vendor Marketplace
            </h1>
            <p className="mt-1.5 text-sm text-slate-500">
              Explore multi-discipline event vendors, compare packages, and send direct enquiries.
            </p>
          </div>
          {pagination ? (
            <span className="text-xs font-medium text-slate-500">
              {pagination.total} verified vendor{pagination.total === 1 ? "" : "s"}
            </span>
          ) : null}
        </div>

        <div className="mt-6 grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-6">
          <div className="relative lg:col-span-2">
            <Search
              className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400"
              strokeWidth={1.75}
            />
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Search business or keyword..."
              className="w-full rounded-lg border border-slate-200 py-2 pr-3 pl-9 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>

          <select
            value={profession}
            onChange={(e) => setProfession(e.target.value)}
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
          >
            <option value="">All Vendor Types</option>
            {VENDOR_PROFESSION_LIST.map((prof) => (
              <option key={prof.key} value={prof.key}>
                {prof.label}
              </option>
            ))}
          </select>

          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat._id} value={cat._id}>
                {cat.name}
              </option>
            ))}
          </select>

          <input
            type="text"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="City (Delhi, Mumbai...)"
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
          />

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
          >
            <option value="rating">Top Rated</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="experience">Most Experienced</option>
          </select>
        </div>

        {error ? (
          <div className="mt-6">
            <ErrorState message={error} onRetry={loadVendors} />
          </div>
        ) : null}

        <div className="mt-8">
          {loading ? (
            <SkeletonCardGrid count={6} />
          ) : vendors.length === 0 ? (
            <EmptyState
              title="No matching verified vendors found"
              description="Try clearing your city or vendor type filter to see all verified EventSaarthi providers."
              action={
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="rounded-lg bg-[var(--es-indigo)] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[var(--es-indigo-hover)]"
                >
                  Reset Filters
                </button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {vendors.map((vendor) => {
                const cover =
                  vendor.coverImageUrl ||
                  vendor.portfolio?.[0]?.url ||
                  vendor.logoUrl ||
                  celebrationEventImage;

                return (
                  <Link
                    key={vendor._id}
                    to={`/vendor/${vendor._id}`}
                    className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md"
                  >
                    <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100">
                      <img
                        src={cover}
                        alt={vendor.businessName}
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                      />
                      <div className="absolute top-3 left-3 flex flex-wrap gap-1">
                        {(vendor.professions || []).map((prof) => (
                          <span
                            key={prof}
                            className="rounded-full bg-slate-950/80 px-2.5 py-0.5 text-[11px] font-medium text-white backdrop-blur-xs"
                          >
                            {prof}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-1 flex-col justify-between p-5">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h2 className="text-base font-semibold text-slate-950 group-hover:text-indigo-600">
                            {vendor.businessName}
                          </h2>
                          <StatusBadge status={vendor.verificationStatus} />
                        </div>

                        <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5" strokeWidth={1.75} />
                            {vendor.location?.city || "--"}
                          </span>
                          <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                            {Number(vendor.ratingAvg || 0).toFixed(1)} ({vendor.reviewCount || 0})
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <ShieldCheck className="h-3.5 w-3.5 text-[var(--es-gold)]" />
                            {vendor.experienceYears || 0}+ yrs
                          </span>
                        </div>

                        {vendor.about ? (
                          <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-slate-600">
                            {vendor.about}
                          </p>
                        ) : null}
                      </div>

                      <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3.5 text-xs">
                        <span className="font-semibold text-slate-900">
                          {vendor.minPackagePrice !== undefined && vendor.minPackagePrice !== null
                            ? `From ${formatCurrency(vendor.minPackagePrice)}`
                            : `${vendor.packageCount || 0} packages`}
                        </span>
                        <span className="inline-flex items-center gap-1 font-semibold text-indigo-600">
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
        </div>
      </div>

      <Footer />
    </div>
  );
}
