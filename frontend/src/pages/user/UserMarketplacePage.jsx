import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Bookmark,
  CheckCircle2,
  Filter,
  GitCompare,
  MapPin,
  Search,
  Star,
  Store,
} from "lucide-react";
import celebrationEventImage from "../../assets/event-celebration.jpg";
import EmptyState from "../../components/common/EmptyState";
import EnquiryModal from "../../components/common/EnquiryModal";
import ErrorState from "../../components/common/ErrorState";
import { SkeletonCardGrid } from "../../components/common/LoadingSkeleton";
import Modal from "../../components/common/Modal";
import StatusBadge from "../../components/common/StatusBadge";
import { VENDOR_PROFESSION_LIST } from "../../constants/eventSaarthi";
import { catalogService } from "../../services/catalogService";
import { userService } from "../../services/userService";
import { formatCurrency, getApiErrorMessage } from "../../utils/formatters";

export default function UserMarketplacePage() {
  const [searchParams] = useSearchParams();
  const [filters, setFilters] = useState({
    keyword: searchParams.get("keyword") || "",
    profession: searchParams.get("profession") || "",
    categoryId: searchParams.get("categoryId") || "",
    city: searchParams.get("city") || "",
    maxPrice: "",
    availableDate: "",
    sortBy: "rating",
  });

  const [categories, setCategories] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [favoriteIds, setFavoriteIds] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [selectedVendor, setSelectedVendor] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [enquiryVendor, setEnquiryVendor] = useState(null);

  const [compareIds, setCompareIds] = useState([]);
  const [compareData, setCompareData] = useState(null);
  const [comparing, setComparing] = useState(false);

  useEffect(() => {
    catalogService
      .getCategories()
      .then((list) => setCategories(Array.isArray(list) ? list : []))
      .catch(() => setCategories([]));
  }, []);

  const loadMarketplace = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [vendorsRes, favsRes] = await Promise.all([
        userService.searchVendors({
          keyword: filters.keyword.trim() || undefined,
          profession: filters.profession || undefined,
          categoryId: filters.categoryId || undefined,
          city: filters.city.trim() || undefined,
          maxPrice: filters.maxPrice ? Number(filters.maxPrice) : undefined,
          availableDate: filters.availableDate || undefined,
          sortBy: filters.sortBy,
          verifiedOnly: true,
        }),
        userService.getFavorites().catch(() => []),
      ]);

      setVendors(Array.isArray(vendorsRes?.vendors) ? vendorsRes.vendors : []);
      const favList = Array.isArray(favsRes) ? favsRes : [];
      setFavoriteIds(new Set(favList.map((v) => v._id)));
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to query the vendor marketplace."));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadMarketplace();
  }, [loadMarketplace]);

  const handleToggleFavorite = async (vendorId) => {
    try {
      const res = await userService.toggleFavorite(vendorId);
      setFavoriteIds((prev) => {
        const next = new Set(prev);
        if (res?.isFavorite) next.add(vendorId);
        else next.delete(vendorId);
        return next;
      });
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to update favorite status."));
    }
  };

  const handleOpenDetails = async (vendor) => {
    setSelectedVendor(vendor);
    setDetailLoading(true);
    try {
      const fullProfile = await userService.getVendorProfile(vendor._id);
      setSelectedVendor(fullProfile);
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to fetch vendor details."));
    } finally {
      setDetailLoading(false);
    }
  };

  const handleToggleCompare = (vendorId) => {
    setCompareIds((prev) => {
      if (prev.includes(vendorId)) return prev.filter((id) => id !== vendorId);
      if (prev.length >= 4) return prev;
      return [...prev, vendorId];
    });
  };

  const handleRunCompare = async () => {
    if (compareIds.length < 2) return;
    setComparing(true);
    try {
      const res = await userService.compareVendors(compareIds);
      setCompareData(res?.vendors || []);
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to compare selected vendors."));
    } finally {
      setComparing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Explore Vendors</h1>
          <p className="mt-1 text-sm text-slate-500">
            Search verified multi-discipline vendors, compare packages, and send direct enquiries.
          </p>
        </div>

        {compareIds.length >= 2 ? (
          <button
            type="button"
            disabled={comparing}
            onClick={handleRunCompare}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            <GitCompare className="h-4 w-4" />
            Compare {compareIds.length} Vendors
          </button>
        ) : null}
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
              value={filters.keyword}
              onChange={(e) => setFilters((prev) => ({ ...prev, keyword: e.target.value }))}
              placeholder="Search business or keyword..."
              className="w-full rounded-lg border border-slate-300 py-2 pr-3 pl-9 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>

          <select
            value={filters.profession}
            onChange={(e) => setFilters((prev) => ({ ...prev, profession: e.target.value }))}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
          >
            <option value="">All Vendor Types</option>
            {VENDOR_PROFESSION_LIST.map((prof) => (
              <option key={prof.key} value={prof.key}>
                {prof.label}
              </option>
            ))}
          </select>

          <select
            value={filters.categoryId}
            onChange={(e) => setFilters((prev) => ({ ...prev, categoryId: e.target.value }))}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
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
            value={filters.city}
            onChange={(e) => setFilters((prev) => ({ ...prev, city: e.target.value }))}
            placeholder="City"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
          />

          <input
            type="number"
            min="0"
            value={filters.maxPrice}
            onChange={(e) => setFilters((prev) => ({ ...prev, maxPrice: e.target.value }))}
            placeholder="Max Package Price"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
          />
        </div>
      </div>

      {error ? <ErrorState message={error} onRetry={loadMarketplace} /> : null}

      {loading ? (
        <SkeletonCardGrid count={6} />
      ) : vendors.length === 0 ? (
        <EmptyState
          icon={Store}
          title="No matching vendors found"
          description="Adjust your search filters to view available verified vendors."
          action={
            <button
              type="button"
              onClick={() =>
                setFilters({
                  keyword: "",
                  profession: "",
                  categoryId: "",
                  city: "",
                  maxPrice: "",
                  availableDate: "",
                  sortBy: "rating",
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
          {vendors.map((vendor) => {
            const isSaved = favoriteIds.has(vendor._id);
            const isCompared = compareIds.includes(vendor._id);
            const cover =
              vendor.coverImageUrl || vendor.portfolio?.[0]?.url || celebrationEventImage;

            return (
              <div
                key={vendor._id}
                className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white"
              >
                <div className="relative h-44 bg-slate-100">
                  <img
                    src={cover}
                    alt={vendor.businessName}
                    onError={(event) => {
                      event.currentTarget.onerror = null;
                      event.currentTarget.src = celebrationEventImage;
                    }}
                    className="h-full w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => handleToggleFavorite(vendor._id)}
                    aria-label="Toggle favorite"
                    className={`absolute top-3 right-3 rounded-full p-2 shadow-sm transition ${
                      isSaved
                        ? "bg-indigo-600 text-white"
                        : "bg-white/95 text-slate-600 hover:text-slate-950"
                    }`}
                  >
                    <Bookmark className="h-4 w-4" fill={isSaved ? "currentColor" : "none"} />
                  </button>
                </div>

                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-base font-semibold text-slate-950">
                        {vendor.businessName}
                      </h3>
                      <StatusBadge status={vendor.verificationStatus} />
                    </div>

                    <div className="mt-2 flex flex-wrap gap-1">
                      {(vendor.professions || []).map((prof) => (
                        <span
                          key={prof}
                          className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-700"
                        >
                          {prof}
                        </span>
                      ))}
                    </div>

                    <div className="mt-2.5 flex items-center gap-3 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" />
                        {vendor.location?.city || "--"}
                      </span>
                      <span className="inline-flex items-center gap-1 font-medium text-slate-800">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                        {Number(vendor.ratingAvg || 0).toFixed(1)} ({vendor.reviewCount || 0})
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 space-y-2 border-t border-slate-100 pt-3.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-900">
                        {vendor.minPackagePrice !== null && vendor.minPackagePrice !== undefined
                          ? `From ${formatCurrency(vendor.minPackagePrice)}`
                          : `${vendor.packageCount || 0} packages`}
                      </span>
                      <label className="inline-flex cursor-pointer items-center gap-1.5 text-slate-600">
                        <input
                          type="checkbox"
                          checked={isCompared}
                          onChange={() => handleToggleCompare(vendor._id)}
                          className="rounded border-slate-300"
                        />
                        Compare
                      </label>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleOpenDetails(vendor)}
                        className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        Packages
                      </button>
                      <button
                        type="button"
                        onClick={() => setEnquiryVendor(vendor)}
                        className="flex-1 rounded-lg bg-slate-950 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                      >
                        Send Enquiry
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        isOpen={Boolean(selectedVendor)}
        onClose={() => setSelectedVendor(null)}
        title={selectedVendor?.businessName || "Vendor Details"}
        subtitle={(selectedVendor?.professions || []).join(" • ")}
        size="lg"
      >
        {detailLoading ? (
          <p className="py-6 text-center text-sm text-slate-500">Loading vendor packages...</p>
        ) : selectedVendor ? (
          <div className="space-y-4">
            {selectedVendor.about ? (
              <p className="text-sm leading-relaxed text-slate-600">{selectedVendor.about}</p>
            ) : null}

            <h3 className="text-sm font-semibold text-slate-900">Published Packages</h3>
            {Array.isArray(selectedVendor.packages) && selectedVendor.packages.length > 0 ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {selectedVendor.packages.map((pkg) => (
                  <div
                    key={pkg._id}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold text-slate-900">{pkg.title}</p>
                      <span className="text-sm font-bold text-slate-950">
                        {formatCurrency(pkg.price)}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      {pkg.serviceId?.name ? `${pkg.serviceId.name} • ` : ""}
                      {pkg.duration}
                    </p>
                    {Array.isArray(pkg.deliverables) && pkg.deliverables.length > 0 ? (
                      <ul className="mt-2 space-y-1">
                        {pkg.deliverables.map((d) => (
                          <li key={d} className="flex items-center gap-1.5 text-xs text-slate-700">
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                            {d}
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500">No fixed packages listed yet.</p>
            )}

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => {
                  const target = selectedVendor;
                  setSelectedVendor(null);
                  setEnquiryVendor(target);
                }}
                className="rounded-lg bg-slate-950 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
              >
                Send Enquiry to {selectedVendor.businessName}
              </button>
            </div>
          </div>
        ) : null}
      </Modal>

      <Modal
        isOpen={Boolean(compareData)}
        onClose={() => setCompareData(null)}
        title="Vendor Comparison"
        subtitle="Side-by-side price, rating, and experience comparison"
        size="xl"
      >
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
            <thead className="bg-slate-50">
              <tr>
                <th className="px-4 py-3 font-semibold text-slate-600">Vendor</th>
                <th className="px-4 py-3 font-semibold text-slate-600">Types</th>
                <th className="px-4 py-3 font-semibold text-slate-600">City</th>
                <th className="px-4 py-3 font-semibold text-slate-600">Price Range</th>
                <th className="px-4 py-3 font-semibold text-slate-600">Rating</th>
                <th className="px-4 py-3 font-semibold text-slate-600">Experience</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(compareData || []).map((item) => (
                <tr key={item.vendorId}>
                  <td className="px-4 py-3 font-semibold text-slate-900">{item.businessName}</td>
                  <td className="px-4 py-3 text-slate-600">{(item.professions || []).join(", ")}</td>
                  <td className="px-4 py-3 text-slate-600">{item.city}</td>
                  <td className="px-4 py-3 font-semibold text-slate-900">
                    {item.priceRange?.min !== null && item.priceRange?.min !== undefined
                      ? `${formatCurrency(item.priceRange.min)} - ${formatCurrency(item.priceRange.max)}`
                      : "--"}
                  </td>
                  <td className="px-4 py-3 text-slate-700">
                    {Number(item.ratingAvg || 0).toFixed(1)} ({item.reviewCount})
                  </td>
                  <td className="px-4 py-3 text-slate-600">{item.experienceYears} yrs</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Modal>

      {enquiryVendor ? (
        <EnquiryModal
          isOpen={Boolean(enquiryVendor)}
          onClose={() => setEnquiryVendor(null)}
          vendor={enquiryVendor}
        />
      ) : null}
    </div>
  );
}
