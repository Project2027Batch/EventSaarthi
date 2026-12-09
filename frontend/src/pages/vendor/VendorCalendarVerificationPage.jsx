import { useCallback, useEffect, useState } from "react";
import { CalendarDays, CheckCircle2, Plus, ShieldCheck, Trash2 } from "lucide-react";
import AvatarUploader from "../../components/common/AvatarUploader";
import ErrorState from "../../components/common/ErrorState";
import { SkeletonTable } from "../../components/common/LoadingSkeleton";
import StatusBadge from "../../components/common/StatusBadge";
import { VENDOR_PROFESSION_LIST } from "../../constants/eventSaarthi";
import { useAuth } from "../../context/AuthContext";
import { authService } from "../../services/authService";
import { communicationService } from "../../services/communicationService";
import { vendorService } from "../../services/vendorService";
import { formatDate, getApiErrorMessage } from "../../utils/formatters";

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
    professions: user?.vendorCategories?.length ? user.vendorCategories : ["Photographer"],
    city: "",
    state: "",
    address: "",
    longitude: "77.2090",
    latitude: "28.6139",
    experienceYears: "2",
    about: "",
    documentType: "BUSINESS_LICENSE",
    documentUrl: "",
    portfolioUrl: "",
  });

  const [blockDateInput, setBlockDateInput] = useState("");
  const [uploadingField, setUploadingField] = useState("");

  const handleS3Upload = async (field, folder, file) => {
    if (!file) return;
    setUploadingField(field);
    setFeedback({ type: "", message: "" });
    try {
      const uploaded = await communicationService.uploadFile(file, folder);
      if (uploaded?.url) {
        setForm((prev) => ({ ...prev, [field]: uploaded.url }));
        setFeedback({
          type: "success",
          message: `Uploaded to ${uploaded.bucket ? `S3 (${uploaded.bucket})` : "storage"}. Save profile to apply.`,
        });
      }
    } catch (err) {
      setFeedback({
        type: "error",
        message: getApiErrorMessage(err, "Unable to upload file to S3."),
      });
    } finally {
      setUploadingField("");
    }
  };

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await vendorService.getMyProfile();
      setProfile(data);
      if (data) {
        setForm((prev) => ({
          businessName: data.businessName || "",
          phone: prev.phone || "",
          professions: data.professions?.length ? data.professions : ["Photographer"],
          city: data.location?.city || "",
          state: data.location?.state || "",
          address: data.location?.address || "",
          longitude: String(data.location?.coordinates?.coordinates?.[0] ?? 77.209),
          latitude: String(data.location?.coordinates?.coordinates?.[1] ?? 28.6139),
          experienceYears: String(data.experienceYears ?? 0),
          about: data.about || "",
          documentType: data.documents?.[0]?.type || "BUSINESS_LICENSE",
          documentUrl: data.documents?.[0]?.url || "",
          portfolioUrl: data.portfolio?.[0]?.url || "",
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

  const toggleProfession = (profKey) => {
    setForm((prev) => {
      const exists = prev.professions.includes(profKey);
      if (exists && prev.professions.length === 1) {
        return prev; // At least one profession is required
      }
      return {
        ...prev,
        professions: exists
          ? prev.professions.filter((p) => p !== profKey)
          : [...prev.professions, profKey],
      };
    });
  };

  const handleSaveProfile = async (submitForVerification = false) => {
    setFeedback({ type: "", message: "" });
    if (!form.businessName.trim() || !form.city.trim() || !form.state.trim() || !form.address.trim()) {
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
      ...(form.documentUrl.trim()
        ? {
            documents: [
              {
                type: form.documentType.trim() || "BUSINESS_LICENSE",
                url: form.documentUrl.trim(),
              },
            ],
          }
        : {}),
      ...(form.portfolioUrl.trim()
        ? {
            portfolio: [{ url: form.portfolioUrl.trim(), type: "image" }],
          }
        : {}),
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
            ? "Vendor profile created and submitted for admin verification!"
            : "Vendor profile created! You can now configure your multi-type workspaces.",
        });
      } else {
        await vendorService.updateProfile(profile._id, {
          ...payload,
          ...(submitForVerification ? { submitForVerification: true } : {}),
        });
        setFeedback({
          type: "success",
          message: submitForVerification
            ? "Profile submitted for admin verification!"
            : "Vendor profile and selected vendor types updated!",
        });
      }
      await loadProfile();
    } catch (err) {
      setFeedback({
        type: "error",
        message: getApiErrorMessage(err, "Unable to save vendor profile."),
      });
    } finally {
      setSaving(false);
    }
  };

  const handleAddBlockedDate = async (e) => {
    e.preventDefault();
    if (!profile?._id || !blockDateInput) return;
    const nextAvailability = [
      ...(profile.availability || []),
      { date: new Date(`${blockDateInput}T00:00:00Z`).toISOString(), status: "blocked" },
    ];
    try {
      await vendorService.updateProfile(profile._id, { availability: nextAvailability });
      setBlockDateInput("");
      await loadProfile();
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to block date."));
    }
  };

  const handleRemoveBlockedDate = async (index) => {
    if (!profile?._id) return;
    const nextAvailability = (profile.availability || []).filter((_, i) => i !== index);
    try {
      await vendorService.updateProfile(profile._id, { availability: nextAvailability });
      await loadProfile();
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to remove availability entry."));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Vendor Profile, Multi-Types & Verification
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Select multiple vendor professions, submit verification documents, and manage unavailable dates.
          </p>
        </div>
        {profile ? <StatusBadge status={profile.verificationStatus} /> : null}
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
          <strong>Admin Review Note:</strong> {profile.verificationReason}
        </div>
      ) : null}

      {loading ? (
        <SkeletonTable rows={5} columns={3} />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-7">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <ShieldCheck className="h-5 w-5 text-[#ad6d6d]" />
              <h2 className="text-base font-semibold text-slate-900">
                Business Profile & Multi-Type Selection
              </h2>
            </div>

            <AvatarUploader />

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Business Name
              </label>
              <input
                type="text"
                value={form.businessName}
                onChange={(e) => setForm((p) => ({ ...p, businessName: e.target.value }))}
                placeholder="Himalayan Frames & Events"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Vendor Types / Professions (Select one or multiple)
              </label>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {VENDOR_PROFESSION_LIST.map((prof) => {
                  const checked = form.professions.includes(prof.key);
                  return (
                    <label
                      key={prof.key}
                      className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition ${
                        checked
                          ? "border-[#ad6d6d] bg-[#FAF0F0] text-[#8d5252]"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleProfession(prof.key)}
                      />
                      <span>{prof.label}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Phone Number</label>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                  placeholder="+91 9876543210"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">City</label>
                <input
                  type="text"
                  value={form.city}
                  onChange={(e) => setForm((p) => ({ ...p, city: e.target.value }))}
                  placeholder="Delhi"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">State</label>
                <input
                  type="text"
                  value={form.state}
                  onChange={(e) => setForm((p) => ({ ...p, state: e.target.value }))}
                  placeholder="Delhi"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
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
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Street Address</label>
              <input
                type="text"
                value={form.address}
                onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
                placeholder="Sector 17, Chandigarh"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">About Business</label>
              <textarea
                rows={2}
                value={form.about}
                onChange={(e) => setForm((p) => ({ ...p, about: e.target.value }))}
                placeholder="Describe your event expertise across your selected vendor services..."
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <label className="block text-xs font-semibold text-slate-700">
                    Compliance Document URL
                  </label>
                  <label className="cursor-pointer text-[11px] font-semibold text-[#8d5252] hover:underline">
                    {uploadingField === "documentUrl" ? "Uploading..." : "Upload to S3"}
                    <input
                      type="file"
                      accept="image/*,application/pdf"
                      className="hidden"
                      disabled={Boolean(uploadingField)}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        e.target.value = "";
                        handleS3Upload("documentUrl", "vendors/documents", file);
                      }}
                    />
                  </label>
                </div>
                <input
                  type="url"
                  value={form.documentUrl}
                  onChange={(e) => setForm((p) => ({ ...p, documentUrl: e.target.value }))}
                  placeholder="https://..."
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <div className="flex items-center justify-between gap-2">
                  <label className="block text-xs font-semibold text-slate-700">
                    Featured Portfolio Image URL
                  </label>
                  <label className="cursor-pointer text-[11px] font-semibold text-[#8d5252] hover:underline">
                    {uploadingField === "portfolioUrl" ? "Uploading..." : "Upload Photo"}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      disabled={Boolean(uploadingField)}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        e.target.value = "";
                        handleS3Upload("portfolioUrl", "vendors/portfolio", file);
                      }}
                    />
                  </label>
                </div>
                <input
                  type="url"
                  value={form.portfolioUrl}
                  onChange={(e) => setForm((p) => ({ ...p, portfolioUrl: e.target.value }))}
                  placeholder="https://..."
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-4">
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSaveProfile(false)}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60"
              >
                {saving ? "Saving..." : "Save Profile"}
              </button>
              {(!profile || ["Draft", "Rejected"].includes(profile.verificationStatus)) ? (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleSaveProfile(true)}
                  className="rounded-lg bg-slate-950 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
                >
                  Save & Submit for Verification
                </button>
              ) : null}
            </div>
          </section>

          <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <CalendarDays className="h-5 w-5 text-[#ad6d6d]" />
              <h2 className="text-base font-semibold text-slate-900">Availability Calendar</h2>
            </div>

            {!profile ? (
              <p className="text-xs text-slate-500">
                Save your vendor profile first to manage blocked and booked dates.
              </p>
            ) : (
              <>
                <form onSubmit={handleAddBlockedDate} className="flex gap-2">
                  <input
                    type="date"
                    required
                    value={blockDateInput}
                    onChange={(e) => setBlockDateInput(e.target.value)}
                    className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1 rounded-lg bg-slate-950 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    <Plus className="h-4 w-4" />
                    Block Date
                  </button>
                </form>

                {Array.isArray(profile.availability) && profile.availability.length > 0 ? (
                  <ul className="divide-y divide-slate-100">
                    {profile.availability.map((entry, idx) => (
                      <li key={idx} className="flex items-center justify-between py-2.5 text-xs">
                        <div>
                          <p className="font-semibold text-slate-900">{formatDate(entry.date)}</p>
                          <p className="text-slate-500 capitalize">{entry.status}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveBlockedDate(idx)}
                          className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="py-6 text-center text-xs text-slate-500">
                    All dates are currently open for customer bookings.
                  </p>
                )}
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
