import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import celebrationEventImage from "../../assets/event-celebration.jpg";
import CallbackPopup from "../../components/common/CallbackPopup";
import EmptyState from "../../components/common/EmptyState";
import ErrorState from "../../components/common/ErrorState";
import Footer from "../../components/common/Footer";
import { SkeletonCardGrid } from "../../components/common/LoadingSkeleton";
import Navbar from "../../components/common/Navbar";
import { VENDOR_PROFESSION_LIST } from "../../constants/eventSaarthi";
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
        verifiedOnly: false,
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

  const handleSelectProfession = (nextProfession) => {
    setProfession(nextProfession);
    setCategoryId("");
    if (nextProfession) {
      setSearchParams({ profession: nextProfession });
    } else {
      setSearchParams({});
    }
  };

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
    <div className="min-h-screen bg-slate-50/60 text-slate-900">
      <Navbar />

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-2 border-b border-slate-200 pb-5 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-950">
              {profession ? `${profession} Vendors` : "Explore Vendors"}
            </h1>
            <p className="mt-1 text-xs text-slate-500">
              {profession
                ? `Browse ${profession.toLowerCase()} portfolios, cover galleries, and packages.`
                : "Discover event professionals across photography, venues, catering, decor, and more."}
            </p>
          </div>
          {pagination ? (
            <span className="text-xs font-medium text-slate-500">
              {pagination.total} vendor{pagination.total === 1 ? "" : "s"}
            </span>
          ) : null}
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleSelectProfession("")}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              !profession
                ? "bg-[#ad6d6d] text-white"
                : "border border-slate-200 bg-white text-slate-600 hover:border-[#ad6d6d]/40 hover:text-[#8d5252]"
            }`}
          >
            All Services
          </button>
          {VENDOR_PROFESSION_LIST.map((prof) => {
            const active = profession === prof.key;
            return (
              <button
                key={prof.key}
                type="button"
                onClick={() => handleSelectProfession(prof.key)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? "bg-[#ad6d6d] text-white"
                    : "border border-slate-200 bg-white text-slate-600 hover:border-[#ad6d6d]/40 hover:text-[#8d5252]"
                }`}
              >
                {prof.label}
              </button>
            );
          })}
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Search by business name..."
            className="rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#ad6d6d] focus:ring-2 focus:ring-[#ad6d6d]/15 focus:outline-none lg:col-span-2"
          />

          <input
            type="text"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="Filter by city"
            className="rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#ad6d6d] focus:ring-2 focus:ring-[#ad6d6d]/15 focus:outline-none"
          />

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-[#ad6d6d] focus:ring-2 focus:ring-[#ad6d6d]/15 focus:outline-none"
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

        <div className="mt-7">
          {loading ? (
            <SkeletonCardGrid count={6} />
          ) : vendors.length === 0 ? (
            <EmptyState
              title="No vendors available"
              description="No live portfolios match your selected filters right now."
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
                const metaLine = [
                  cityName,
                  vendor.experienceYears ? `${vendor.experienceYears} yrs exp` : "",
                  vendor.reviewCount > 0
                    ? `${Number(vendor.ratingAvg || 0).toFixed(1)} (${vendor.reviewCount})`
                    : "",
                ]
                  .filter(Boolean)
                  .join(" · ");

                return (
                  <Link
                    key={vendor._id}
                    to={`/vendor/${vendor._id}`}
                    className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:border-[#ad6d6d]/50 hover:shadow-md"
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
                        <span className="absolute right-2.5 bottom-2.5 rounded-full bg-slate-950/75 px-2.5 py-0.5 text-[11px] font-medium text-white">
                          {photoCount} photo{photoCount === 1 ? "" : "s"}
                        </span>
                      ) : null}
                    </div>

                    <div className="flex flex-1 flex-col justify-between p-5">
                      <div>
                        <h2 className="text-base font-semibold text-slate-950">
                          {vendor.businessName}
                        </h2>
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          {(vendor.professions || []).map((prof) => (
                            <span
                              key={prof}
                              className="rounded-full bg-[#FAF0F0] px-2.5 py-0.5 text-[11px] font-medium text-[#8d5252]"
                            >
                              {prof}
                            </span>
                          ))}
                        </div>
                        {metaLine ? (
                          <p className="mt-2 text-xs text-slate-500">{metaLine}</p>
                        ) : null}
                      </div>

                      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                        <span className="font-semibold text-slate-900">
                          {vendor.minPackagePrice !== undefined && vendor.minPackagePrice !== null
                            ? `From ${formatCurrency(vendor.minPackagePrice)}`
                            : vendor.packageCount > 0
                              ? `${vendor.packageCount} package`
                              : "Custom quote"}
                        </span>
                        <span className="font-semibold text-[#8d5252]">View Portfolio →</span>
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
      <CallbackPopup />
    </div>
  );
}
