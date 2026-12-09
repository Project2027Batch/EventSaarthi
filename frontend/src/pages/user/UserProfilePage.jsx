import { useEffect, useState } from "react";
import { CheckCircle2, Mail, MapPin, Phone, User } from "lucide-react";
import AvatarUploader from "../../components/common/AvatarUploader";
import { useAuth } from "../../context/AuthContext";
import { authService } from "../../services/authService";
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

  useEffect(() => {
    setProfileForm({
      name: user?.name || "",
      phone: user?.phone || "",
      city: user?.city || "",
      avatarUrl: user?.avatarUrl || "",
    });
  }, [user]);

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

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Profile</h1>
        <p className="mt-1 text-sm text-slate-500">
          Update your photo and personal contact details.
        </p>
      </div>

      <section className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 sm:p-7">
        <AvatarUploader
          title={user?.name || "Account Photo"}
          subtitle={user?.email || "JPG, PNG or WEBP"}
          onAvatarChange={(nextUrl) =>
            setProfileForm((prev) => ({ ...prev, avatarUrl: nextUrl || "" }))
          }
        />

        {profileStatus.message ? (
          <div
            className={`flex items-center gap-2 rounded-lg border px-3.5 py-2.5 text-xs font-medium ${
              profileStatus.type === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-rose-200 bg-rose-50 text-rose-800"
            }`}
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={1.75} />
            <span>{profileStatus.message}</span>
          </div>
        ) : null}

        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="profile-name" className="block text-xs font-semibold text-slate-700">
                Full Name
              </label>
              <div className="relative mt-1.5">
                <User
                  className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
                  strokeWidth={1.75}
                />
                <input
                  id="profile-name"
                  type="text"
                  required
                  value={profileForm.name}
                  onChange={(e) => setProfileForm((prev) => ({ ...prev, name: e.target.value }))}
                  className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pr-3 pl-9 text-sm text-slate-900 focus:border-[#ad6d6d] focus:ring-2 focus:ring-[#ad6d6d]/15 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="profile-email" className="block text-xs font-semibold text-slate-700">
                Email Address
              </label>
              <div className="relative mt-1.5">
                <Mail
                  className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
                  strokeWidth={1.75}
                />
                <input
                  id="profile-email"
                  type="email"
                  disabled
                  value={user?.email || ""}
                  className="w-full cursor-not-allowed rounded-lg border border-slate-200 bg-slate-50 py-2.5 pr-3 pl-9 text-sm text-slate-500"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="profile-phone" className="block text-xs font-semibold text-slate-700">
                Phone Number
              </label>
              <div className="relative mt-1.5">
                <Phone
                  className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
                  strokeWidth={1.75}
                />
                <input
                  id="profile-phone"
                  type="tel"
                  value={profileForm.phone}
                  onChange={(e) => setProfileForm((prev) => ({ ...prev, phone: e.target.value }))}
                  placeholder="+91 9876543210"
                  className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#ad6d6d] focus:ring-2 focus:ring-[#ad6d6d]/15 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="profile-city" className="block text-xs font-semibold text-slate-700">
                City
              </label>
              <div className="relative mt-1.5">
                <MapPin
                  className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
                  strokeWidth={1.75}
                />
                <input
                  id="profile-city"
                  type="text"
                  value={profileForm.city}
                  onChange={(e) => setProfileForm((prev) => ({ ...prev, city: e.target.value }))}
                  placeholder="Delhi, Mumbai..."
                  className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#ad6d6d] focus:ring-2 focus:ring-[#ad6d6d]/15 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end border-t border-slate-100 pt-4">
            <button
              type="submit"
              disabled={savingProfile}
              className="rounded-lg bg-[#ad6d6d] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#965858] disabled:opacity-60"
            >
              {savingProfile ? "Saving..." : "Save Profile"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
