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
    <div className="min-h-screen bg-slate-50/60 text-slate-900">
      <Navbar />

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-2 border-b border-slate-200 pb-5 sm:flex-row sm:items-end">
          <h1 className="text-2xl font-bold tracking-tight text-slate-950">Marketplace</h1>
          {pagination ? (
            <span className="text-xs text-slate-500">
              {pagination.total} verified vendor{pagination.total === 1 ? "" : "s"}
            </span>
          ) : null}
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-6">
          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Search vendor..."
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none lg:col-span-2"
          />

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
            placeholder="City"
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
            <option value="experience">Experience</option>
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
              title="No matching vendors"
              description="Try adjusting your search filters."
              action={
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="rounded-lg bg-slate-950 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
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
                    className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition hover:border-slate-300 hover:shadow-md"
                  >
                    <div className="aspect-[16/10] w-full overflow-hidden bg-slate-100">
                      <img
                        src={cover}
                        alt={vendor.businessName}
                        onError={(event) => {
                          event.currentTarget.onerror = null;
                          event.currentTarget.src = celebrationEventImage;
                        }}
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]"
                      />
                    </div>

                    <div className="flex flex-1 flex-col justify-between p-5">
                      <div>
                        <h2 className="text-base font-semibold text-slate-950">
                          {vendor.businessName}
                        </h2>
                        <p className="mt-1 text-xs text-slate-500">
                          {(vendor.professions || []).join(" · ")}
                        </p>
                        <p className="mt-1.5 text-xs text-slate-500">
                          {vendor.location?.city || "--"} · Rating {Number(vendor.ratingAvg || 0).toFixed(1)}
                        </p>
                      </div>

                      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                        <span className="font-semibold text-slate-900">
                          {vendor.minPackagePrice !== undefined && vendor.minPackagePrice !== null
                            ? `From ${formatCurrency(vendor.minPackagePrice)}`
                            : `${vendor.packageCount || 0} packages`}
                        </span>
                        <span className="font-medium text-slate-700">View →</span>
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
