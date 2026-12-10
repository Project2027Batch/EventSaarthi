import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ImagePlus,
  Images,
  Trash2,
  Upload,
} from "lucide-react";
import ErrorState from "../../components/common/ErrorState";
import ImageCropper from "../../components/common/ImageCropper";
import { SkeletonCardGrid } from "../../components/common/LoadingSkeleton";
import Modal from "../../components/common/Modal";
import VendorPublishBanner from "../../components/vendor/VendorPublishBanner";
import { useAuth } from "../../context/AuthContext";
import { communicationService } from "../../services/communicationService";
import { vendorService } from "../../services/vendorService";
import { getApiErrorMessage } from "../../utils/formatters";

const MAX_REFERENCE_IMAGES = 16;

export default function VendorPortfolioPage() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState({ type: "", message: "" });

  // cropMode: "cover" | "reference" | null
  const [cropState, setCropState] = useState({
    mode: null,
    sourceUrl: "",
    replaceIndex: null,
  });

  useEffect(() => {
    return () => {
      if (cropState.sourceUrl) {
        URL.revokeObjectURL(cropState.sourceUrl);
      }
    };
  }, [cropState.sourceUrl]);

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

  const activeCategory =
    profile?.professions?.[0] || user?.vendorCategories?.[0] || "Photographer";
  const coverImageUrl = profile?.coverImageUrl || "";
  const referenceImages = Array.isArray(profile?.portfolio) ? profile.portfolio : [];

  const saveVendorFields = async (fields, successMessage) => {
    let updated;
    if (profile?._id) {
      updated = await vendorService.updateProfile(profile._id, fields);
    } else {
      updated = await vendorService.createProfile({
        businessName: user?.name || "Vendor Studio",
        professions: [activeCategory],
        location: {
          city: user?.city || "Not specified",
          state: "Not specified",
          address: "Not specified",
          coordinates: { type: "Point", coordinates: [77.209, 28.6139] },
        },
        ...fields,
      });
    }
    setProfile(updated);
    setStatus({ type: "success", message: successMessage });
  };

  const closeCropModal = () => {
    setCropState({ mode: null, sourceUrl: "", replaceIndex: null });
  };

  const handleSelectCoverFile = (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setStatus({ type: "", message: "" });
    setCropState({
      mode: "cover",
      sourceUrl: URL.createObjectURL(file),
      replaceIndex: null,
    });
  };

  const handleRemoveCover = async () => {
    if (!profile?._id) return;
    setSaving(true);
    setStatus({ type: "", message: "" });
    try {
      await saveVendorFields({ coverImageUrl: null }, "Cover image removed.");
    } catch (err) {
      setStatus({
        type: "error",
        message: getApiErrorMessage(err, "Unable to remove cover image."),
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSelectReferenceFiles = async (event, targetIndex = null) => {
    const files = Array.from(event.target.files || []);
    event.target.value = "";
    if (files.length === 0) return;

    setStatus({ type: "", message: "" });

    if (targetIndex === null && referenceImages.length >= MAX_REFERENCE_IMAGES) {
      setStatus({
        type: "error",
        message: `Maximum ${MAX_REFERENCE_IMAGES} reference images allowed.`,
      });
      return;
    }

    // Single file opens interactive cropper for exact framing
    if (files.length === 1) {
      setCropState({
        mode: "reference",
        sourceUrl: URL.createObjectURL(files[0]),
        replaceIndex: targetIndex,
      });
      return;
    }

    // Multi-file selection uploads batch cleanly up to the 16-image limit
    const remainingSlots = MAX_REFERENCE_IMAGES - referenceImages.length;
    const filesToUpload = files.slice(0, remainingSlots);
    setSaving(true);
    try {
      const uploadedItems = [];
      for (const file of filesToUpload) {
        const uploaded = await communicationService.uploadFile(file, "vendors/portfolio");
        if (uploaded?.url) {
          uploadedItems.push({ url: uploaded.url, type: "image" });
        }
      }

      if (uploadedItems.length === 0) {
        throw new Error("No images were uploaded.");
      }

      const nextPortfolio = [
        ...referenceImages.map((item) => ({ url: item.url, type: item.type || "image" })),
        ...uploadedItems,
      ].slice(0, MAX_REFERENCE_IMAGES);

      await saveVendorFields(
        { portfolio: nextPortfolio },
        `${uploadedItems.length} reference image${uploadedItems.length > 1 ? "s" : ""} added.`
      );
    } catch (err) {
      setStatus({
        type: "error",
        message: getApiErrorMessage(err, "Unable to upload reference images."),
      });
    } finally {
      setSaving(false);
    }
  };

  const handleCropAndUpload = async (blob) => {
    const { mode, replaceIndex } = cropState;
    setSaving(true);
    setStatus({ type: "", message: "" });
    try {
      const filename = mode === "cover" ? "vendor-cover.jpg" : "vendor-reference.jpg";
      const croppedFile = new window.File([blob], filename, { type: "image/jpeg" });
      const uploaded = await communicationService.uploadFile(
        croppedFile,
        "vendors/portfolio"
      );
      if (!uploaded?.url) {
        throw new Error("Image upload did not return a URL.");
      }

      if (mode === "cover") {
        await saveVendorFields({ coverImageUrl: uploaded.url }, "Cover image saved.");
        closeCropModal();
      } else {
        const cleanCurrent = referenceImages.map((item) => ({
          url: item.url,
          type: item.type || "image",
        }));
        const entry = { url: uploaded.url, type: "image" };
        if (replaceIndex !== null && replaceIndex >= 0 && replaceIndex < cleanCurrent.length) {
          cleanCurrent[replaceIndex] = entry;
        } else {
          cleanCurrent.push(entry);
        }
        await saveVendorFields(
          { portfolio: cleanCurrent.slice(0, MAX_REFERENCE_IMAGES) },
          replaceIndex !== null ? "Reference image updated." : "Reference image added."
        );
        closeCropModal();
      }
    } catch (err) {
      closeCropModal();
      setStatus({
        type: "error",
        message: getApiErrorMessage(err, "Unable to upload photo."),
      });
    } finally {
      setSaving(false);
    }
  };

  const handleMoveReference = async (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= referenceImages.length) return;
    const next = referenceImages.map((item) => ({
      url: item.url,
      type: item.type || "image",
    }));
    [next[index], next[target]] = [next[target], next[index]];

    setSaving(true);
    setStatus({ type: "", message: "" });
    try {
      await saveVendorFields({ portfolio: next }, "Reference image order updated.");
    } catch (err) {
      setStatus({
        type: "error",
        message: getApiErrorMessage(err, "Unable to reorder reference images."),
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteReference = async (index) => {
    const next = referenceImages
      .filter((_, idx) => idx !== index)
      .map((item) => ({ url: item.url, type: item.type || "image" }));

    setSaving(true);
    setStatus({ type: "", message: "" });
    try {
      await saveVendorFields({ portfolio: next }, "Reference image removed.");
    } catch (err) {
      setStatus({
        type: "error",
        message: getApiErrorMessage(err, "Unable to remove reference image."),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Portfolio</h1>
            <span className="rounded-full bg-[#FAF0F0] px-2.5 py-0.5 text-xs font-semibold text-[#8d5252]">
              {activeCategory}
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Upload 1 cover image and up to 16 reference images shown in the public{" "}
            {activeCategory} category.
          </p>
        </div>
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

      {!loading ? (
        <VendorPublishBanner
          profile={profile}
          category={activeCategory}
          onPublished={loadProfile}
          onlyWhenReady
        />
      ) : null}

      {loading ? (
        <SkeletonCardGrid count={3} />
      ) : (
        <div className="space-y-6">
          {/* Cover Image Upload Box (1 Image) */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-semibold text-slate-900">Cover Image</h2>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                    {coverImageUrl ? "1 / 1" : "0 / 1"}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-slate-500">
                  Displayed as your main banner and card photo in the {activeCategory} public listing.
                </p>
              </div>

              {coverImageUrl ? (
                <div className="flex items-center gap-2">
                  <label className="cursor-pointer rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50">
                    Change Cover
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      disabled={saving}
                      onChange={handleSelectCoverFile}
                    />
                  </label>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleRemoveCover}
                    className="rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 disabled:opacity-50"
                  >
                    Remove
                  </button>
                </div>
              ) : null}
            </div>

            {coverImageUrl ? (
              <div className="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                <div className="relative aspect-[16/9] max-h-72 w-full">
                  <img
                    src={coverImageUrl}
                    alt="Vendor cover preview"
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute left-3 top-3 rounded-full bg-slate-950/75 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                    Cover
                  </span>
                </div>
              </div>
            ) : (
              <label className="mt-4 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/70 px-6 py-10 text-center transition hover:border-[#ad6d6d]/60 hover:bg-[#FAF0F0]/30">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#FAF0F0] text-[#ad6d6d]">
                  <Upload className="h-5 w-5" strokeWidth={1.75} />
                </span>
                <span className="mt-3 text-sm font-semibold text-slate-900">
                  Upload Cover Image
                </span>
                <span className="mt-1 text-xs text-slate-500">
                  JPG, PNG, or WEBP · Recommended 16:9 landscape
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  disabled={saving}
                  onChange={handleSelectCoverFile}
                />
              </label>
            )}
          </section>

          {/* Reference Images Upload Section (Up to 16 Images) */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-semibold text-slate-900">Reference Images</h2>
                  <span className="rounded-full bg-[#FAF0F0] px-2.5 py-0.5 text-[11px] font-semibold text-[#8d5252]">
                    {referenceImages.length} / {MAX_REFERENCE_IMAGES}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-slate-500">
                  Upload up to {MAX_REFERENCE_IMAGES} portfolio photos showcasing your{" "}
                  {activeCategory.toLowerCase()} work.
                </p>
              </div>

              {referenceImages.length < MAX_REFERENCE_IMAGES ? (
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#ad6d6d] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#965858]">
                  <ImagePlus className="h-4 w-4" />
                  {saving ? "Uploading..." : "Add Reference Image"}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    className="hidden"
                    disabled={saving}
                    onChange={(e) => handleSelectReferenceFiles(e, null)}
                  />
                </label>
              ) : null}
            </div>

            {referenceImages.length === 0 ? (
              <label className="mt-4 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/70 px-6 py-12 text-center transition hover:border-[#ad6d6d]/60 hover:bg-[#FAF0F0]/30">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#FAF0F0] text-[#ad6d6d]">
                  <Images className="h-5 w-5" strokeWidth={1.75} />
                </span>
                <span className="mt-3 text-sm font-semibold text-slate-900">
                  Upload Reference Images (Up to {MAX_REFERENCE_IMAGES})
                </span>
                <span className="mt-1 text-xs text-slate-500">
                  Choose a single image to crop, or select multiple images to upload together
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  className="hidden"
                  disabled={saving}
                  onChange={(e) => handleSelectReferenceFiles(e, null)}
                />
              </label>
            ) : (
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {referenceImages.map((item, index) => (
                  <article
                    key={`${item.url}-${index}`}
                    className="overflow-hidden rounded-xl border border-slate-200 bg-white"
                  >
                    <div className="relative aspect-[4/3] bg-slate-100">
                      <img
                        src={item.url}
                        alt={`Reference ${index + 1}`}
                        className="h-full w-full object-cover"
                      />
                      <span className="absolute left-2 top-2 rounded-full bg-slate-950/75 px-2 py-0.5 text-[11px] font-semibold text-white">
                        #{index + 1}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-1 border-t border-slate-100 px-2.5 py-2">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={saving || index === 0}
                          onClick={() => handleMoveReference(index, -1)}
                          title="Move left"
                          className="rounded-md border border-slate-200 p-1 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                        >
                          <ArrowLeft className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={saving || index === referenceImages.length - 1}
                          onClick={() => handleMoveReference(index, 1)}
                          title="Move right"
                          className="rounded-md border border-slate-200 p-1 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                        >
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center gap-1">
                        <label className="cursor-pointer rounded-md border border-slate-200 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50">
                          Replace
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            className="hidden"
                            disabled={saving}
                            onChange={(e) => handleSelectReferenceFiles(e, index)}
                          />
                        </label>
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => handleDeleteReference(index)}
                          title="Delete image"
                          className="rounded-md border border-rose-200 p-1 text-rose-600 hover:bg-rose-50 disabled:opacity-40"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </article>
                ))}

                {referenceImages.length < MAX_REFERENCE_IMAGES ? (
                  <label className="flex aspect-[4/3] cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/60 p-4 text-center transition hover:border-[#ad6d6d]/60 hover:bg-[#FAF0F0]/30">
                    <ImagePlus className="h-5 w-5 text-[#ad6d6d]" />
                    <span className="mt-2 text-xs font-semibold text-slate-800">Add More</span>
                    <span className="mt-0.5 text-[11px] text-slate-500">
                      {MAX_REFERENCE_IMAGES - referenceImages.length} slots left
                    </span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      multiple
                      className="hidden"
                      disabled={saving}
                      onChange={(e) => handleSelectReferenceFiles(e, null)}
                    />
                  </label>
                ) : null}
              </div>
            )}
          </section>
        </div>
      )}

      <Modal
        isOpen={Boolean(cropState.sourceUrl)}
        onClose={closeCropModal}
        title={
          cropState.mode === "cover"
            ? "Crop Cover Image"
            : cropState.replaceIndex !== null
              ? "Replace Reference Image"
              : "Crop Reference Image"
        }
        size="md"
      >
        {cropState.sourceUrl ? (
          <ImageCropper
            sourceUrl={cropState.sourceUrl}
            viewWidth={cropState.mode === "cover" ? 368 : 320}
            viewHeight={cropState.mode === "cover" ? 207 : 240}
            outputWidth={cropState.mode === "cover" ? 1600 : 1200}
            outputHeight={cropState.mode === "cover" ? 900 : 900}
            shape="rect"
            title={cropState.mode === "cover" ? "Crop Cover (16:9)" : "Crop Photo (4:3)"}
            subtitle="Drag image and adjust zoom to fit cleanly"
            applyLabel={cropState.mode === "cover" ? "Save Cover Image" : "Save Image"}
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
