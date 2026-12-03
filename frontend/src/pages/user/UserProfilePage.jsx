import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Bookmark, CheckCircle2, MapPin, Trash2 } from "lucide-react";
import EmptyState from "../../components/common/EmptyState";
import ErrorState from "../../components/common/ErrorState";
import { SkeletonCardGrid } from "../../components/common/LoadingSkeleton";
import UserAvatar from "../../components/common/UserAvatar";
import { useAuth } from "../../context/AuthContext";
import { authService } from "../../services/authService";
import { userService } from "../../services/userService";
import { getApiErrorMessage } from "../../utils/formatters";

export default function UserProfilePage() {
  const { user, updateLocalUser } = useAuth();
  const [profileForm, setProfileForm] = useState({
    name: user?.name || "",
    phone: user?.phone || "",
    city: user?.city || "",
    avatarUrl: user?.avatarUrl || user?.avatar || "",
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileStatus, setProfileStatus] = useState({ type: "", message: "" });

  const [savedVendors, setSavedVendors] = useState([]);
  const [loadingSaved, setLoadingSaved] = useState(true);
  const [savedError, setSavedError] = useState(null);

  useEffect(() => {
    setProfileForm({
      name: user?.name || "",
      phone: user?.phone || "",
      city: user?.city || "",
      avatarUrl: user?.avatarUrl || user?.avatar || "",
    });
  }, [user]);

  const loadSavedVendors = useCallback(async () => {
    setLoadingSaved(true);
    setSavedError(null);
    try {
      const response = await userService.getSavedVendors();
      const list = Array.isArray(response)
        ? response
        : Array.isArray(response?.vendors)
          ? response.vendors
          : [];
      setSavedVendors(list);
    } catch (err) {
      setSavedError(getApiErrorMessage(err, "Unable to fetch saved vendors."));
    } finally {
      setLoadingSaved(false);
    }
  }, []);

  useEffect(() => {
    loadSavedVendors();
  }, [loadSavedVendors]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileStatus({ type: "", message: "" });
    setSavingProfile(true);
    try {
      const updated = await authService.updateProfile(profileForm);
      updateLocalUser(updated?.user || updated);
      setProfileStatus({ type: "success", message: "Profile updated successfully." });
    } catch (err) {
      if (import.meta.env.DEV && (err?.response?.status === 404 || err?.code === "ERR_NETWORK")) {
        updateLocalUser({ ...user, ...profileForm });
        setProfileStatus({ type: "success", message: "Profile updated." });
      } else {
        setProfileStatus({
          type: "error",
          message: getApiErrorMessage(err, "Failed to update profile."),
        });
      }
    } finally {
      setSavingProfile(false);
    }
  };

  const handleRemoveSaved = async (vendorId) => {
    try {
      await userService.removeSavedVendor(vendorId);
      setSavedVendors((prev) => prev.filter((item) => (item._id || item.id) !== vendorId));
    } catch (err) {
      setSavedError(getApiErrorMessage(err, "Unable to remove saved vendor."));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Account Profile & Saved Vendors
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Maintain your contact details and manage shortlisted service providers.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
            <UserAvatar user={{ ...user, avatarUrl: profileForm.avatarUrl }} size="lg" />
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Personal Information</h2>
              <p className="text-xs text-slate-500">{user?.email || "Account details"}</p>
            </div>
          </div>

          {profileStatus.message ? (
            <div
              className={`mt-4 flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium ${
                profileStatus.type === "success"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                  : "border-rose-200 bg-rose-50 text-rose-800"
              }`}
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={1.75} />
              <span>{profileStatus.message}</span>
            </div>
          ) : null}

          <form onSubmit={handleSaveProfile} className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Full Name</label>
              <input
                type="text"
                value={profileForm.name}
                onChange={(e) => setProfileForm((prev) => ({ ...prev, name: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Phone Number</label>
              <input
                type="tel"
                value={profileForm.phone}
                onChange={(e) => setProfileForm((prev) => ({ ...prev, phone: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Default City</label>
              <input
                type="text"
                value={profileForm.city}
                onChange={(e) => setProfileForm((prev) => ({ ...prev, city: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Avatar Image URL (Optional)</label>
              <input
                type="url"
                value={profileForm.avatarUrl}
                onChange={(e) => setProfileForm((prev) => ({ ...prev, avatarUrl: e.target.value }))}
                placeholder="https://..."
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={savingProfile}
              className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
            >
              {savingProfile ? "Saving..." : "Save Profile"}
            </button>
          </form>
        </section>

        <section className="space-y-4 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Saved Vendors</h2>
            <Link
              to="/dashboard/user/marketplace"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            >
              Browse Marketplace
            </Link>
          </div>

          {savedError ? <ErrorState message={savedError} onRetry={loadSavedVendors} /> : null}

          {loadingSaved ? (
            <SkeletonCardGrid count={2} columns="md:grid-cols-2" />
          ) : savedVendors.length === 0 ? (
            <EmptyState
              icon={Bookmark}
              title="No saved vendors yet"
              description="Bookmark vendors from the Service Marketplace to compare packages quickly."
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {savedVendors.map((vendor) => {
                const vendorId = vendor._id || vendor.id;
                return (
                  <div
                    key={vendorId}
                    className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-semibold text-slate-900">
                          {vendor.businessName || vendor.name}
                        </h3>
                        <button
                          type="button"
                          onClick={() => handleRemoveSaved(vendorId)}
                          aria-label="Remove saved vendor"
                          className="rounded-md p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                        </button>
                      </div>
                      {vendor.city ? (
                        <p className="mt-2 inline-flex items-center gap-1 text-xs text-slate-500">
                          <MapPin className="h-3.5 w-3.5" strokeWidth={1.75} />
                          {vendor.city}
                        </p>
                      ) : null}
                    </div>
                    <div className="mt-4 border-t border-slate-100 pt-3">
                      <Link
                        to={`/dashboard/user/marketplace?search=${encodeURIComponent(vendor.businessName || vendor.name || "")}`}
                        className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                      >
                        View Packages & Book
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
