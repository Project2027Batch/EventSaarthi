import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ImagePlus,
  Images,
  Star,
  Trash2,
} from "lucide-react";
import EmptyState from "../../components/common/EmptyState";
import ErrorState from "../../components/common/ErrorState";
import ImageCropper from "../../components/common/ImageCropper";
import { SkeletonCardGrid } from "../../components/common/LoadingSkeleton";
import Modal from "../../components/common/Modal";
import { useAuth } from "../../context/AuthContext";
import { communicationService } from "../../services/communicationService";
import { vendorService } from "../../services/vendorService";
import { getApiErrorMessage } from "../../utils/formatters";

const MAX_PORTFOLIO_ITEMS = 24;

export default function VendorPortfolioPage() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState({ type: "", message: "" });
  const [cropSourceUrl, setCropSourceUrl] = useState("");
  const [replaceIndex, setReplaceIndex] = useState(null);

  useEffect(() => {
    return () => {
      if (cropSourceUrl) {
        URL.revokeObjectURL(cropSourceUrl);
      }
    };
  }, [cropSourceUrl]);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const myProfile = await vendorService.getMyProfile();
      setProfile(myProfile);
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to load portfolio."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const portfolio = Array.isArray(profile?.portfolio) ? profile.portfolio : [];
  const activeCategory =
    profile?.professions?.[0] || user?.vendorCategories?.[0] || "Vendor";

  const persistPortfolio = async (nextPortfolio, successMessage) => {
    if (!profile?._id) return;
    setSaving(true);
    setStatus({ type: "", message: "" });
    try {
      const cleanList = nextPortfolio.map((item) => ({
        url: item.url,
        type: item.type || "image",
      }));
      const updated = await vendorService.updateProfile(profile._id, {
        portfolio: cleanList,
      });
      setProfile(updated);
      setStatus({ type: "success", message: successMessage });
    } catch (err) {
      setStatus({
        type: "error",
        message: getApiErrorMessage(err, "Unable to update portfolio."),
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSelectFile = (event, targetIndex = null) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setStatus({ type: "", message: "" });
    if (targetIndex === null && portfolio.length >= MAX_PORTFOLIO_ITEMS) {
      setStatus({
        type: "error",
        message: `You can upload up to ${MAX_PORTFOLIO_ITEMS} portfolio photos.`,
      });
      return;
    }

    setReplaceIndex(targetIndex);
    setCropSourceUrl(URL.createObjectURL(file));
  };

  const closeCropModal = () => {
    setCropSourceUrl("");
    setReplaceIndex(null);
  };

  const handleCropAndUpload = async (blob) => {
    setSaving(true);
    setStatus({ type: "", message: "" });
    try {
      const croppedFile = new window.File([blob], "vendor-portfolio.jpg", {
        type: "image/jpeg",
      });
      const uploaded = await communicationService.uploadFile(
        croppedFile,
        "vendors/portfolio"
      );
      if (!uploaded?.url) {
        throw new Error("Image upload did not return a URL.");
      }

      const nextPortfolio = [...portfolio];
      const entry = { url: uploaded.url, type: "image" };
      if (replaceIndex !== null && replaceIndex >= 0 && replaceIndex < nextPortfolio.length) {
        nextPortfolio[replaceIndex] = entry;
      } else {
        nextPortfolio.push(entry);
      }

      closeCropModal();
      await persistPortfolio(
        nextPortfolio,
        replaceIndex !== null ? "Portfolio photo updated." : "Photo added to portfolio."
      );
    } catch (err) {
      setStatus({
        type: "error",
        message: getApiErrorMessage(err, "Unable to upload portfolio photo."),
      });
      setSaving(false);
    }
  };

  const handleMove = async (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= portfolio.length) return;
    const next = [...portfolio];
    [next[index], next[target]] = [next[target], next[index]];
    await persistPortfolio(next, "Portfolio order updated.");
  };

  const handleSetCover = async (index) => {
    if (index <= 0 || index >= portfolio.length) return;
    const next = [...portfolio];
    const [chosen] = next.splice(index, 1);
    next.unshift(chosen);
    await persistPortfolio(next, "Cover photo updated.");
  };

  const handleDelete = async (index) => {
    const next = portfolio.filter((_, idx) => idx !== index);
    await persistPortfolio(next, "Photo removed from portfolio.");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Portfolio
            </h1>
            {profile ? (
              <span className="rounded-full bg-[#FAF0F0] px-2.5 py-0.5 text-xs font-semibold text-[#8d5252]">
                {portfolio.length} / {MAX_PORTFOLIO_ITEMS}
              </span>
            ) : null}
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Showcase your {activeCategory.toLowerCase()} work to customers exploring your profile.
          </p>
        </div>

        {profile ? (
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#ad6d6d] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#965b5b]">
            <ImagePlus className="h-4 w-4" />
            Add Photo
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              disabled={saving}
              onChange={(e) => handleSelectFile(e, null)}
            />
          </label>
        ) : null}
      </div>

      {error ? <ErrorState message={error} onRetry={loadProfile} /> : null}

      {status.message ? (
        <div
          className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-xs font-medium ${
            status.type === "error"
              ? "border-rose-200 bg-rose-50 text-rose-700"
              : "border-emerald-200 bg-emerald-50 text-emerald-800"
          }`}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{status.message}</span>
        </div>
      ) : null}

      {loading ? (
        <SkeletonCardGrid count={3} />
      ) : !profile ? (
        <EmptyState
          icon={Images}
          title="Complete your business profile first"
          description="Set up your vendor business profile to start uploading portfolio photos."
          action={
            <Link
              to="/dashboard/vendor/calendar"
              className="rounded-lg bg-[#ad6d6d] px-4 py-2 text-xs font-semibold text-white hover:bg-[#965b5b]"
            >
              Setup Vendor Profile
            </Link>
          }
        />
      ) : portfolio.length === 0 ? (
        <EmptyState
          icon={Images}
          title="No portfolio photos yet"
          description="Upload cropped showcase photos of your past events to build trust with clients."
          action={
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#ad6d6d] px-4 py-2 text-xs font-semibold text-white hover:bg-[#965b5b]">
              <ImagePlus className="h-4 w-4" />
              Upload First Photo
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                disabled={saving}
                onChange={(e) => handleSelectFile(e, null)}
              />
            </label>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {portfolio.map((item, index) => (
            <article
              key={`${item.url}-${index}`}
              className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs"
            >
              <div className="relative aspect-[4/3] bg-slate-100">
                <img
                  src={item.url}
                  alt={`Portfolio work ${index + 1}`}
                  className="h-full w-full object-cover"
                />
                <span className="absolute left-2.5 top-2.5 rounded-full bg-slate-950/75 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                  {index === 0 ? "Cover" : `#${index + 1}`}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-slate-100 px-3 py-2.5">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={saving || index === 0}
                    onClick={() => handleMove(index, -1)}
                    title="Move left"
                    className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={saving || index === portfolio.length - 1}
                    onClick={() => handleMove(index, 1)}
                    title="Move right"
                    className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                  >
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                  {index > 0 ? (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleSetCover(index)}
                      title="Set as cover photo"
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                    >
                      <Star className="h-3 w-3 text-[#ad6d6d]" />
                      Cover
                    </button>
                  ) : null}
                </div>

                <div className="flex items-center gap-1.5">
                  <label className="cursor-pointer rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50">
                    Replace
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      disabled={saving}
                      onChange={(e) => handleSelectFile(e, index)}
                    />
                  </label>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleDelete(index)}
                    title="Delete photo"
                    className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50 disabled:opacity-40"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(cropSourceUrl)}
        onClose={closeCropModal}
        title={replaceIndex !== null ? "Replace Portfolio Photo" : "Crop Portfolio Photo"}
        size="md"
      >
        {cropSourceUrl ? (
          <ImageCropper
            sourceUrl={cropSourceUrl}
            viewWidth={320}
            viewHeight={240}
            outputWidth={1200}
            outputHeight={900}
            shape="rect"
            title="Crop Photo (4:3)"
            subtitle="Drag image and adjust zoom to frame your showcase photo"
            applyLabel="Save to Portfolio"
            busy={saving}
            onCancel={closeCropModal}
            onApply={handleCropAndUpload}
            onError={(msg) => setStatus({ type: "error", message: msg })}
          />
        ) : null}
      </Modal>
    </div>
  );
}
