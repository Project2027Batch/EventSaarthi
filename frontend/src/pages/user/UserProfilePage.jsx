import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Bookmark, CheckCircle2, MapPin, Trash2 } from "lucide-react";
import AvatarUploader from "../../components/common/AvatarUploader";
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
    avatarUrl: user?.avatarUrl || "",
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
      avatarUrl: user?.avatarUrl || "",
    });
  }, [user]);

  const loadSavedVendors = useCallback(async () => {
    setLoadingSaved(true);
    setSavedError(null);
    try {
      const response = await userService.getFavorites();
      setSavedVendors(Array.isArray(response) ? response : []);
    } catch (err) {
      setSavedError(getApiErrorMessage(err, "Unable to fetch favorite vendors."));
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
      const updated = await authService.updateProfile({
        name: profileForm.name.trim(),
        phone: profileForm.phone.trim() || null,
        city: profileForm.city.trim() || null,
        avatarUrl: profileForm.avatarUrl.trim() || null,
      });
      updateLocalUser(updated);
      setProfileStatus({ type: "success", message: "Profile updated successfully." });
    } catch (err) {
      setProfileStatus({
        type: "error",
        message: getApiErrorMessage(err, "Failed to update profile."),
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleRemoveSaved = async (vendorId) => {
    try {
      await userService.toggleFavorite(vendorId);
      setSavedVendors((prev) => prev.filter((item) => item._id !== vendorId));
    } catch (err) {
      setSavedError(getApiErrorMessage(err, "Unable to remove saved vendor."));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Account Profile & Favorite Vendors
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Update your contact information and manage shortlisted event vendors.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
            <UserAvatar user={{ ...user, avatarUrl: profileForm.avatarUrl }} size="lg" />
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Personal Information</h2>
              <p className="text-xs text-slate-500">{user?.email || "Account details"}</p>
            </div>
          </div>

          <AvatarUploader
            onAvatarChange={(nextUrl) =>
              setProfileForm((prev) => ({ ...prev, avatarUrl: nextUrl || "" }))
            }
          />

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

          <form onSubmit={handleSaveProfile} className="mt-4 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Full Name</label>
              <input
                type="text"
                required
                value={profileForm.name}
                onChange={(e) => setProfileForm((prev) => ({ ...prev, name: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Phone Number</label>
              <input
                type="tel"
                value={profileForm.phone}
                onChange={(e) => setProfileForm((prev) => ({ ...prev, phone: e.target.value }))}
                placeholder="+91..."
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">City</label>
              <input
                type="text"
                value={profileForm.city}
                onChange={(e) => setProfileForm((prev) => ({ ...prev, city: e.target.value }))}
                placeholder="Delhi, Mumbai..."
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Avatar Image URL (Optional)
              </label>
              <input
                type="url"
                value={profileForm.avatarUrl}
                onChange={(e) =>
                  setProfileForm((prev) => ({ ...prev, avatarUrl: e.target.value }))
                }
                placeholder="https://..."
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={savingProfile}
              className="w-full rounded-lg bg-slate-950 px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
            >
              {savingProfile ? "Saving Changes..." : "Save Profile"}
            </button>
          </form>
        </section>

        <section className="space-y-4 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Favorite Vendors</h2>
            <Link
              to="/dashboard/user/marketplace"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            >
              Browse Marketplace
            </Link>
          </div>

          {savedError ? <ErrorState message={savedError} onRetry={loadSavedVendors} /> : null}

          {loadingSaved ? (
            <SkeletonCardGrid count={2} columns="sm:grid-cols-2" />
          ) : savedVendors.length === 0 ? (
            <EmptyState
              icon={Bookmark}
              title="No favorite vendors yet"
              description="Bookmark vendors in the marketplace to quickly compare and enquire later."
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {savedVendors.map((vendor) => (
                <div
                  key={vendor._id}
                  className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-semibold text-slate-900">
                          {vendor.businessName}
                        </h3>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {(vendor.professions || []).join(", ")}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveSaved(vendor._id)}
                        aria-label={`Remove ${vendor.businessName}`}
                        className="rounded-md p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                      </button>
                    </div>

                    <p className="mt-3 inline-flex items-center gap-1 text-xs text-slate-500">
                      <MapPin className="h-3.5 w-3.5" strokeWidth={1.75} />
                      {vendor.location?.city || "Location available on profile"}
                    </p>
                  </div>

                  <Link
                    to={`/vendor/${vendor._id}`}
                    className="mt-4 inline-flex items-center justify-center rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100"
                  >
                    View Portfolio
                  </Link>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
