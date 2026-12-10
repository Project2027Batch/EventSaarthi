import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  ClipboardList,
  Layers,
  Plus,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import DataTable from "../../components/common/DataTable";
import ErrorState from "../../components/common/ErrorState";
import { SkeletonStatGrid } from "../../components/common/LoadingSkeleton";
import StatCard from "../../components/common/StatCard";
import StatusBadge from "../../components/common/StatusBadge";
import UserAvatar from "../../components/common/UserAvatar";
import VendorCategoryCard from "../../components/common/VendorCategoryCard";
import celebrationEventImage from "../../assets/event-celebration.jpg";
import heroEventImage from "../../assets/hero-event.jpg";
import vendorBirthdayImage from "../../assets/vendor-birthday.jpg";
import vendorGuiderImage from "../../assets/vendor-guider.jpg";
import vendorPhotographerImage from "../../assets/vendor-photographer.jpg";
import { VENDOR_PROFESSION_LIST } from "../../constants/eventSaarthi";
import { useAuth } from "../../context/AuthContext";
import { communicationService } from "../../services/communicationService";
import { vendorService } from "../../services/vendorService";
import { formatCurrency, formatDate, getApiErrorMessage } from "../../utils/formatters";

const VENDOR_BANNER_FALLBACKS = {
  Venue: heroEventImage,
  Caterer: vendorBirthdayImage,
  Decorator: celebrationEventImage,
  Photographer: vendorPhotographerImage,
  DJ: celebrationEventImage,
  Transportation: vendorGuiderImage,
};

const DASHBOARD_SUMMARIES = {
  Venue: "Halls, capacity & day rates",
  Caterer: "Per-plate tiers, menus & staff",
  Decorator: "Themes, base pricing & materials",
  Photographer: "Camera gear, deliverables & shoots",
  DJ: "Genres, sound rigs & lighting",
  Transportation: "Vehicle fleet & service routes",
};

export default function VendorOverviewPage() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [overview, setOverview] = useState(null);
  const [recentBookings, setRecentBookings] = useState([]);
  const [recentEnquiries, setRecentEnquiries] = useState([]);
  const [mediaConfig, setMediaConfig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadVendorOverview = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [profileRes, overviewRes, bookingsRes, enquiriesRes, mediaRes] = await Promise.all([
        vendorService.getMyProfile(),
        vendorService.getOverview(),
        vendorService.getBookings().catch(() => []),
        vendorService.getEnquiries().catch(() => []),
        communicationService.getMediaConfig().catch(() => null),
      ]);
      setProfile(profileRes);
      setOverview(overviewRes);
      setRecentBookings(Array.isArray(bookingsRes) ? bookingsRes.slice(0, 5) : []);
      setRecentEnquiries(Array.isArray(enquiriesRes) ? enquiriesRes.slice(0, 4) : []);
      setMediaConfig(mediaRes);
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to load vendor dashboard."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadVendorOverview();
  }, [loadVendorOverview]);

  const bookingColumns = [
    {
      key: "customer",
      label: "Customer",
      render: (row) => (
        <div>
          <p className="font-semibold text-slate-900">
            {row.customerId?.name || "Customer"}
          </p>
          <p className="text-xs text-slate-500">{row.customerId?.email || "--"}</p>
        </div>
      ),
    },
    {
      key: "eventDate",
      label: "Event Date",
      render: (row) => formatDate(row.eventDate),
    },
    {
      key: "totalAmount",
      label: "Amount",
      render: (row) => (
        <span className="font-semibold text-slate-900">
          {formatCurrency(row.totalAmount)}
        </span>
      ),
    },
    {
      key: "status",
      label: "Status",
      render: (row) => <StatusBadge status={row.status} />,
    },
  ];

  const displayTitle = profile?.businessName || user?.name || "Vendor Studio";
  const selectedCategories = profile?.professions?.length
    ? profile.professions
    : user?.vendorCategories || [];
  const visibleProfessions = VENDOR_PROFESSION_LIST.filter((prof) =>
    selectedCategories.includes(prof.key),
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200/80 pb-5 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3.5">
          <Link to="/dashboard/vendor/calendar" title="Update avatar & profile" className="shrink-0">
            <UserAvatar user={user} size="lg" />
          </Link>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-slate-950 sm:text-2xl">
                {displayTitle}
              </h1>
              <StatusBadge status={overview?.verificationStatus || "Not Created"} />
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              {selectedCategories.length > 0 ? (
                selectedCategories.map((prof) => (
                  <span
                    key={prof}
                    className="rounded-full bg-[#FAF0F0] px-2.5 py-0.5 text-xs font-medium text-[#8d5252]"
                  >
                    {prof}
                  </span>
                ))
              ) : (
                <span className="text-xs text-slate-500">
                  Complete your business profile to get started
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            to="/dashboard/vendor/calendar"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <ShieldCheck className="h-4 w-4" strokeWidth={1.75} />
            {profile ? "Edit Profile" : "Setup Vendor Profile"}
          </Link>
          <Link
            to="/dashboard/vendor/services"
            className="inline-flex items-center gap-2 rounded-lg bg-[#ad6d6d] px-4 py-2 text-xs font-semibold text-white hover:bg-[#965858]"
          >
            <Plus className="h-4 w-4" strokeWidth={1.75} />
            Add Package
          </Link>
        </div>
      </div>

      {!loading && !profile ? (
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#ad6d6d]/25 bg-[#FAF0F0]/70 p-5 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Complete Your Business Profile
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              Add your studio name, city, phone number, and verification document to publish your{" "}
              {selectedCategories[0] || "vendor"} profile.
            </p>
          </div>
          <Link
            to="/dashboard/vendor/calendar"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#ad6d6d] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#965858]"
          >
            Create Profile Now
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      ) : null}

      {error ? <ErrorState message={error} onRetry={loadVendorOverview} /> : null}

      {loading ? (
        <SkeletonStatGrid count={4} />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Customer Enquiries"
            value={overview?.totalEnquiries ?? 0}
            subtitle={`${overview?.openEnquiries ?? 0} open waiting for quote`}
            icon={ClipboardList}
          />
          <StatCard
            label="Active Bookings"
            value={overview?.activeBookings ?? 0}
            subtitle={`${overview?.pendingRequests ?? 0} awaiting customer payment`}
            icon={CheckCircle2}
          />
          <StatCard
            label="Published Packages"
            value={overview?.packageCount ?? 0}
            subtitle={`${overview?.workspaceCount ?? 0} active profession workspaces`}
            icon={Briefcase}
          />
          <StatCard
            label="Net Vendor Revenue"
            value={formatCurrency(overview?.totalRevenue ?? 0)}
            subtitle="Paid & verified earnings"
            icon={Wallet}
          />
        </div>
      )}

      <section className="space-y-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Your Service Workspace
          </h2>
          <p className="text-xs text-slate-500">
            Manage dedicated tools, pricing, and calendar for your assigned category.
          </p>
        </div>

        {visibleProfessions.length === 0 ? (
          <div className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5">
            <div>
              <p className="text-sm font-semibold text-slate-900">No vendor category assigned yet</p>
              <p className="mt-0.5 text-xs text-slate-500">
                Choose your vendor category in Profile &amp; Verification to unlock your workspace.
              </p>
            </div>
            <Link
              to="/dashboard/vendor/calendar"
              className="shrink-0 rounded-lg bg-[#ad6d6d] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#965858]"
            >
              Select Category →
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {visibleProfessions.map((prof) => {
              const isEnabled = Boolean(profile?.professions?.includes(prof.key));
              return (
                <VendorCategoryCard
                  key={prof.key}
                  professionKey={prof.key}
                  title={prof.label}
                  subtitle={DASHBOARD_SUMMARIES[prof.key] || prof.description}
                  imageUrl={mediaConfig?.banners?.[prof.key] || ""}
                  fallbackImage={VENDOR_BANNER_FALLBACKS[prof.key] || celebrationEventImage}
                  to={`/dashboard/vendor/workspace?type=${encodeURIComponent(prof.key)}`}
                  ctaLabel="Open Workspace →"
                  badgeText={isEnabled ? "Active" : "Assigned"}
                  badgeActive
                />
              );
            })}
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <section className="space-y-4 xl:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Recent Bookings</h2>
            <Link
              to="/dashboard/vendor/bookings"
              className="text-xs font-semibold text-[#8d5252] hover:underline"
            >
              Open Pipeline
            </Link>
          </div>

          <DataTable
            columns={bookingColumns}
            data={recentBookings}
            loading={loading}
            emptyTitle="No bookings yet"
            emptyDescription="Respond to customer enquiries with quotes to convert leads into confirmed bookings."
          />
        </section>

        <section className="space-y-4 xl:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">
              Workspace &amp; Leads
            </h2>
            <Link
              to="/dashboard/vendor/workspace"
              className="text-xs font-semibold text-[#8d5252] hover:underline"
            >
              Open Workspace
            </Link>
          </div>

          <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
            <Link
              to="/dashboard/vendor/workspace"
              className="flex items-center justify-between px-4 py-3.5 transition hover:bg-slate-50"
            >
              <div className="flex items-center gap-3">
                <Layers className="h-4 w-4 text-[#ad6d6d]" />
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {selectedCategories[0] ? `${selectedCategories[0]} Workspace` : "Service Workspace"}
                  </p>
                  <p className="text-xs text-slate-500">
                    Manage studio equipment, menus, halls, or schedule
                  </p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-slate-400" />
            </Link>

            <Link
              to="/dashboard/vendor/bookings"
              className="flex items-center justify-between px-4 py-3.5 transition hover:bg-slate-50"
            >
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  Incoming Enquiries ({recentEnquiries.length})
                </p>
                <p className="text-xs text-slate-500">
                  Review customer briefs and send itemized quotations
                </p>
              </div>
              <ArrowRight className="h-4 w-4 text-slate-400" />
            </Link>

            <Link
              to="/dashboard/vendor/services"
              className="flex items-center justify-between px-4 py-3.5 transition hover:bg-slate-50"
            >
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  Packages & Pricing ({profile?.packages?.length || 0})
                </p>
                <p className="text-xs text-slate-500">
                  Publish packages mapped to marketplace services
                </p>
              </div>
              <ArrowRight className="h-4 w-4 text-slate-400" />
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
