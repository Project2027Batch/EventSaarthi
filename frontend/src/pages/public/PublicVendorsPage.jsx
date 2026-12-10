import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight, MapPin, Search } from "lucide-react";
import celebrationEventImage from "../../assets/event-celebration.jpg";
import CallbackPopup from "../../components/common/CallbackPopup";
import EmptyState from "../../components/common/EmptyState";
import ErrorState from "../../components/common/ErrorState";
import Footer from "../../components/common/Footer";
import { SkeletonCardGrid } from "../../components/common/LoadingSkeleton";
import Navbar from "../../components/common/Navbar";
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

  const [vendors, setVendors] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    setKeyword(searchParams.get("keyword") || "");
    setCity(searchParams.get("city") || "");
    setProfession(searchParams.get("profession") || "");
    setCategoryId(searchParams.get("categoryId") || "");
    setAvailableDate(searchParams.get("date") || "");
  }, [searchParams]);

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
        liveOnly: true,
        limit: 24,
      });
      setVendors(Array.isArray(response?.vendors) ? response.vendors : []);
      setPagination(response?.pagination || null);
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to load vendors."));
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
    <div className="flex min-h-screen flex-col bg-slate-50/50 text-slate-900">
      <Navbar />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-3 border-b border-slate-200/80 pb-6 sm:flex-row sm:items-end">
          <div>
            {profession ? (
              <Link
                to="/#categories"
                className="mb-2 inline-block text-xs font-medium text-slate-500 transition hover:text-[#8d5252]"
              >
                ← All Categories
              </Link>
            ) : null}
            <h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
              {profession ? `${profession}` : "Explore Vendors"}
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              {profession
                ? `Discover verified ${profession.toLowerCase()} portfolios, cover work, and transparent pricing.`
                : "Discover trusted event professionals across every category."}
            </p>
          </div>

          {pagination ? (
            <span className="inline-flex w-fit items-center rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-600">
              {pagination.total} vendor{pagination.total === 1 ? "" : "s"}
            </span>
          ) : null}
        </div>

        <div className="mt-6 grid grid-cols-1 gap-3 rounded-2xl border border-slate-200/90 bg-white p-3 shadow-xs sm:grid-cols-12">
          <div className="relative sm:col-span-6">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
              strokeWidth={1.75}
            />
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Search by studio or vendor name..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pr-3.5 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#ad6d6d] focus:bg-white focus:ring-2 focus:ring-[#ad6d6d]/15 focus:outline-none"
            />
          </div>

          <div className="relative sm:col-span-3">
            <MapPin
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
              strokeWidth={1.75}
            />
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="City"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pr-3.5 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#ad6d6d] focus:bg-white focus:ring-2 focus:ring-[#ad6d6d]/15 focus:outline-none"
            />
          </div>

          <div className="sm:col-span-3">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#ad6d6d] focus:bg-white focus:ring-2 focus:ring-[#ad6d6d]/15 focus:outline-none"
            >
              <option value="rating">Top Rated</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="experience">Most Experienced</option>
            </select>
          </div>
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
              title="No vendors available"
              description="No live portfolios match your current search."
              action={
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="rounded-lg bg-[#ad6d6d] px-4 py-2 text-xs font-semibold text-white hover:bg-[#965858]"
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
                const cityName =
                  vendor.location?.city && vendor.location.city !== "Not specified"
                    ? vendor.location.city
                    : "";
                const photoCount = Array.isArray(vendor.portfolio) ? vendor.portfolio.length : 0;

                return (
                  <Link
                    key={vendor._id}
                    to={`/vendor/${vendor._id}`}
                    className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs transition duration-200 hover:-translate-y-0.5 hover:border-[#ad6d6d]/50 hover:shadow-md"
                  >
                    <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100">
                      <img
                        src={cover}
                        alt={vendor.businessName}
                        onError={(event) => {
                          event.currentTarget.onerror = null;
                          event.currentTarget.src = celebrationEventImage;
                        }}
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                      />
                      {photoCount > 0 ? (
                        <span className="absolute right-3 bottom-3 rounded-full bg-slate-950/75 px-2.5 py-0.5 text-[11px] font-medium text-white backdrop-blur-xs">
                          {photoCount} photo{photoCount === 1 ? "" : "s"}
                        </span>
                      ) : null}
                    </div>

                    <div className="flex flex-1 flex-col justify-between p-5">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h2 className="truncate text-base font-semibold text-slate-950">
                            {vendor.businessName}
                          </h2>
                          {vendor.reviewCount > 0 ? (
                            <span className="shrink-0 rounded-md bg-amber-50 px-1.5 py-0.5 text-[11px] font-semibold text-amber-700">
                              ★ {Number(vendor.ratingAvg || 0).toFixed(1)}
                            </span>
                          ) : null}
                        </div>

                        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          {(vendor.professions || []).map((prof) => (
                            <span
                              key={prof}
                              className="rounded-full bg-[#FAF0F0] px-2.5 py-0.5 text-[11px] font-medium text-[#8d5252]"
                            >
                              {prof}
                            </span>
                          ))}
                          {cityName ? (
                            <span className="inline-flex items-center gap-1 text-slate-500">
                              <MapPin className="h-3 w-3 text-slate-400" />
                              {cityName}
                            </span>
                          ) : null}
                          {vendor.experienceYears ? (
                            <span>· {vendor.experienceYears} yrs exp</span>
                          ) : null}
                        </div>
                      </div>

                      <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3.5 text-xs">
                        <span className="font-semibold text-slate-900">
                          {vendor.minPackagePrice !== undefined && vendor.minPackagePrice !== null
                            ? `From ${formatCurrency(vendor.minPackagePrice)}`
                            : vendor.packageCount > 0
                              ? `${vendor.packageCount} package`
                              : "Custom quote"}
                        </span>
                        <span className="inline-flex items-center gap-1 font-semibold text-[#8d5252]">
                          <span>View Portfolio</span>
                          <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </main>

      <Footer />
      <CallbackPopup />
    </div>
  );
}
