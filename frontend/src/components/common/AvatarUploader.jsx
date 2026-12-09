import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { authService } from "../../services/authService";
import { communicationService } from "../../services/communicationService";
import { getApiErrorMessage } from "../../utils/formatters";
import ImageCropper from "./ImageCropper";
import UserAvatar from "./UserAvatar";

export default function AvatarUploader({
  onAvatarChange,
  title = "Profile Photo",
  subtitle = "JPG, PNG or WEBP",
}) {
  const { user, updateLocalUser } = useAuth();
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState({ type: "", message: "" });
  const [cropSourceUrl, setCropSourceUrl] = useState("");

  useEffect(() => {
    return () => {
      if (cropSourceUrl) {
        URL.revokeObjectURL(cropSourceUrl);
      }
    };
  }, [cropSourceUrl]);

  const closeCropper = useCallback(() => {
    setCropSourceUrl("");
  }, []);

  const handleFileSelect = (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setStatus({ type: "", message: "" });
    setCropSourceUrl(URL.createObjectURL(file));
  };

  const handleApplyCrop = async (blob) => {
    setBusy(true);
    setStatus({ type: "", message: "" });
    try {
      const croppedFile = new window.File([blob], "avatar.jpg", { type: "image/jpeg" });
      const uploaded = await communicationService.uploadFile(croppedFile, "uploads");
      if (!uploaded?.url) {
        throw new Error("Upload did not return a file URL.");
      }

      const updatedUser = await authService.updateProfile({ avatarUrl: uploaded.url });
      updateLocalUser(updatedUser);
      onAvatarChange?.(updatedUser?.avatarUrl || uploaded.url);
      closeCropper();
      setStatus({ type: "success", message: "Profile avatar updated." });
    } catch (err) {
      setStatus({
        type: "error",
        message: getApiErrorMessage(err, "Unable to upload cropped avatar."),
      });
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveAvatar = async () => {
    setBusy(true);
    setStatus({ type: "", message: "" });
    try {
      const updatedUser = await authService.updateProfile({ avatarUrl: null });
      updateLocalUser(updatedUser);
      onAvatarChange?.("");
      setStatus({ type: "success", message: "Avatar removed." });
    } catch (err) {
      setStatus({
        type: "error",
        message: getApiErrorMessage(err, "Unable to remove avatar."),
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
      {cropSourceUrl ? (
        <ImageCropper
          sourceUrl={cropSourceUrl}
          viewWidth={224}
          viewHeight={224}
          outputWidth={512}
          outputHeight={512}
          shape="circle"
          title="Crop Profile Photo"
          subtitle="Drag image and adjust zoom to fit"
          applyLabel="Crop & Upload"
          busy={busy}
          onCancel={closeCropper}
          onApply={handleApplyCrop}
          onError={(msg) => setStatus({ type: "error", message: msg })}
        />
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <UserAvatar user={user} size="lg" />
            <div>
              <p className="text-xs font-semibold text-slate-900">{title}</p>
              <p className="text-[11px] text-slate-500">{subtitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <label className="cursor-pointer rounded-lg bg-[#ad6d6d] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#995c5c]">
              {busy ? "Uploading..." : user?.avatarUrl ? "Change Photo" : "Upload Avatar"}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                disabled={busy}
                onChange={handleFileSelect}
              />
            </label>
            {user?.avatarUrl ? (
              <button
                type="button"
                disabled={busy}
                onClick={handleRemoveAvatar}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100 disabled:opacity-50"
              >
                Remove
              </button>
            ) : null}
          </div>
        </div>
      )}

      {status.message ? (
        <p
          className={`mt-2.5 text-[11px] font-medium ${
            status.type === "error" ? "text-rose-600" : "text-emerald-700"
          }`}
        >
          {status.message}
        </p>
      ) : null}
    </div>
  );
}
