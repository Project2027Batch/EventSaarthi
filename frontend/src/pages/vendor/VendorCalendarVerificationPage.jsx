import { useCallback, useEffect, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import AvatarUploader from "../../components/common/AvatarUploader";
import ErrorState from "../../components/common/ErrorState";
import { SkeletonTable } from "../../components/common/LoadingSkeleton";
import StatusBadge from "../../components/common/StatusBadge";
import VendorPublishBanner from "../../components/vendor/VendorPublishBanner";
import { useAuth } from "../../context/AuthContext";
import { authService } from "../../services/authService";
import { vendorService } from "../../services/vendorService";
import { getApiErrorMessage } from "../../utils/formatters";

export default function VendorCalendarVerificationPage() {
  const { user, updateLocalUser } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", message: "" });

  const [form, setForm] = useState({
    businessName: "",
    phone: user?.phone || "",
    professions: user?.vendorCategories?.length ? [user.vendorCategories[0]] : ["Photographer"],
    city: user?.city || "",
    state: "",
    address: "",
    longitude: "77.2090",
    latitude: "28.6139",
    experienceYears: "",
    about: "",
  });

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await vendorService.getMyProfile();
      setProfile(data);
      if (data) {
        const cleanField = (val) => (!val || val === "Not specified" ? "" : val);
        setForm((prev) => ({
          businessName: data.businessName || "",
          phone: prev.phone || "",
          professions: data.professions?.length ? [data.professions[0]] : prev.professions,
          city: cleanField(data.location?.city) || prev.city || "",
          state: cleanField(data.location?.state),
          address: cleanField(data.location?.address),
          longitude: String(data.location?.coordinates?.coordinates?.[0] ?? 77.209),
          latitude: String(data.location?.coordinates?.coordinates?.[1] ?? 28.6139),
          experienceYears: String(data.experienceYears ?? ""),
          about: data.about || "",
        }));
      }
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to load vendor profile."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const handleSaveProfile = async (submitForVerification = false) => {
    setFeedback({ type: "", message: "" });
    if (
      !form.businessName.trim() ||
      !form.city.trim() ||
      !form.state.trim() ||
      !form.address.trim()
    ) {
      setFeedback({
        type: "error",
        message: "Business name, city, state, and street address are required.",
      });
      return;
    }

    const payload = {
      businessName: form.businessName.trim(),
      professions: form.professions,
      location: {
        city: form.city.trim(),
        state: form.state.trim(),
        address: form.address.trim(),
        coordinates: {
          type: "Point",
          coordinates: [
            Number(form.longitude || 77.209),
            Number(form.latitude || 28.6139),
          ],
        },
      },
      experienceYears: Number.parseInt(form.experienceYears || "0", 10),
      ...(form.about.trim() ? { about: form.about.trim() } : {}),
    };

    setSaving(true);
    try {
      const updatedAccount = await authService.updateProfile({
        phone: form.phone.trim() || null,
        city: form.city.trim(),
        vendorCategories: form.professions,
      });
      if (updatedAccount) {
        updateLocalUser(updatedAccount);
      }

      if (!profile) {
        const created = await vendorService.createProfile(payload);
        if (submitForVerification && created?._id) {
          await vendorService.updateProfile(created._id, { submitForVerification: true });
        }
        setFeedback({
          type: "success",
          message: submitForVerification
            ? "Profile created and submitted for verification."
            : "Business profile created successfully.",
        });
      } else {
        await vendorService.updateProfile(profile._id, {
          ...payload,
          ...(submitForVerification ? { submitForVerification: true } : {}),
        });
        setFeedback({
          type: "success",
          message: submitForVerification
            ? "Profile submitted for verification."
            : "Business profile updated successfully.",
        });
      }
      await loadProfile();
    } catch (err) {
      setFeedback({
        type: "error",
        message: getApiErrorMessage(err, "Unable to save business profile."),
      });
    } finally {
      setSaving(false);
    }
  };

  const canSubmitVerification =
    !profile || ["Draft", "Rejected"].includes(profile.verificationStatus);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Profile</h1>
          <p className="mt-1 text-sm text-slate-500">
            Update your photo and business details.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {form.professions[0] ? (
            <span className="rounded-full bg-[#FAF0F0] px-3 py-1 text-xs font-semibold text-[#8d5252]">
              {form.professions[0]}
            </span>
          ) : null}
          {profile?.verificationStatus && profile.verificationStatus !== "Not Created" ? (
            <StatusBadge status={profile.verificationStatus} />
          ) : null}
        </div>
      </div>

      {error ? <ErrorState message={error} onRetry={loadProfile} /> : null}

      {feedback.message ? (
        <div
          className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-xs font-medium ${
            feedback.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-800"
          }`}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{feedback.message}</span>
        </div>
      ) : null}

      {profile?.verificationReason ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          <strong>Review Note:</strong> {profile.verificationReason}
        </div>
      ) : null}

      {!loading ? (
        <VendorPublishBanner
          profile={profile}
          category={form.professions[0]}
          onPublished={loadProfile}
          onlyWhenReady
        />
      ) : null}

      {loading ? (
        <SkeletonTable rows={5} columns={3} />
      ) : (
        <section className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 sm:p-7">
          <AvatarUploader
            title={form.businessName || user?.name || "Business Photo"}
            subtitle={user?.email || "JPG, PNG or WEBP"}
          />

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Business Name
              </label>
              <input
                type="text"
                value={form.businessName}
                onChange={(e) => setForm((p) => ({ ...p, businessName: e.target.value }))}
                placeholder="Enter business or studio name"
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#ad6d6d] focus:ring-2 focus:ring-[#ad6d6d]/15 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Phone Number
                </label>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                  placeholder="Enter phone number"
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#ad6d6d] focus:ring-2 focus:ring-[#ad6d6d]/15 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">City</label>
                <input
                  type="text"
                  value={form.city}
                  onChange={(e) => setForm((p) => ({ ...p, city: e.target.value }))}
                  placeholder="Enter city"
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#ad6d6d] focus:ring-2 focus:ring-[#ad6d6d]/15 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">State</label>
                <input
                  type="text"
                  value={form.state}
                  onChange={(e) => setForm((p) => ({ ...p, state: e.target.value }))}
                  placeholder="Enter state or region"
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#ad6d6d] focus:ring-2 focus:ring-[#ad6d6d]/15 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Experience (Years)
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={form.experienceYears}
                  onChange={(e) => setForm((p) => ({ ...p, experienceYears: e.target.value }))}
                  placeholder="Enter years of experience"
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#ad6d6d] focus:ring-2 focus:ring-[#ad6d6d]/15 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Street Address
              </label>
              <input
                type="text"
                value={form.address}
                onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
                placeholder="Enter street address"
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#ad6d6d] focus:ring-2 focus:ring-[#ad6d6d]/15 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                About Business
              </label>
              <textarea
                rows={3}
                value={form.about}
                onChange={(e) => setForm((p) => ({ ...p, about: e.target.value }))}
                placeholder="Share a brief overview of your business, services, and expertise..."
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#ad6d6d] focus:ring-2 focus:ring-[#ad6d6d]/15 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap justify-end gap-2.5 border-t border-slate-100 pt-4">
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSaveProfile(false)}
              className={
                canSubmitVerification
                  ? "rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60"
                  : "rounded-lg bg-[#ad6d6d] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#965858] disabled:opacity-60"
              }
            >
              {saving ? "Saving..." : "Save Profile"}
            </button>
            {canSubmitVerification ? (
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSaveProfile(true)}
                className="rounded-lg bg-[#ad6d6d] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#965858] disabled:opacity-60"
              >
                Save &amp; Submit
              </button>
            ) : null}
          </div>
        </section>
      )}
    </div>
  );
}
