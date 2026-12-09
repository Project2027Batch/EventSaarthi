import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  GripVertical,
  ImagePlus,
  Images,
  Pencil,
  Trash2,
} from "lucide-react";
import ErrorState from "../../components/common/ErrorState";
import ImageCropper from "../../components/common/ImageCropper";
import { SkeletonCardGrid } from "../../components/common/LoadingSkeleton";
import Modal from "../../components/common/Modal";
import { communicationService } from "../../services/communicationService";
import { showcaseService } from "../../services/showcaseService";
import { getApiErrorMessage } from "../../utils/formatters";

const MAX_IMAGES = 12;

export default function AdminPublicViewPage() {
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [status, setStatus] = useState({ type: "", message: "" });
  const [busy, setBusy] = useState(false);

  const [cropSourceUrl, setCropSourceUrl] = useState("");
  const [replacingId, setReplacingId] = useState(null);
  const [captionInput, setCaptionInput] = useState("");

  const [editingItem, setEditingItem] = useState(null);
  const [editCaption, setEditCaption] = useState("");
  const [dragIndex, setDragIndex] = useState(null);

  useEffect(() => {
    return () => {
      if (cropSourceUrl) {
        URL.revokeObjectURL(cropSourceUrl);
      }
    };
  }, [cropSourceUrl]);

  const loadImages = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await showcaseService.getPublicImages();
      setImages(Array.isArray(list) ? list : []);
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to load public view images."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadImages();
  }, [loadImages]);

  const resetCropState = () => {
    setCropSourceUrl("");
    setReplacingId(null);
    setCaptionInput("");
  };

  const handleSelectNewFile = (event, targetId = null) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setStatus({ type: "", message: "" });
    if (!targetId && images.length >= MAX_IMAGES) {
      setStatus({ type: "error", message: `Maximum ${MAX_IMAGES} images allowed.` });
      return;
    }

    setReplacingId(targetId);
    if (targetId) {
      const existing = images.find((item) => item._id === targetId);
      setCaptionInput(existing?.caption || "");
    } else {
      setCaptionInput("");
    }
    setCropSourceUrl(URL.createObjectURL(file));
  };

  const handleCropAndPublish = async (blob) => {
    setBusy(true);
    setStatus({ type: "", message: "" });
    try {
      const croppedFile = new window.File([blob], "showcase-portrait.jpg", {
        type: "image/jpeg",
      });
      const uploaded = await communicationService.uploadFile(croppedFile, "showcase");
      if (!uploaded?.url) {
        throw new Error("Image upload did not return a URL.");
      }

      if (replacingId) {
        const updated = await showcaseService.updateImage(replacingId, {
          imageUrl: uploaded.url,
          caption: captionInput.trim(),
        });
        setImages((prev) => prev.map((item) => (item._id === replacingId ? updated : item)));
        setStatus({ type: "success", message: "Image updated on public view." });
      } else {
        const created = await showcaseService.addImage({
          imageUrl: uploaded.url,
          ...(captionInput.trim() ? { caption: captionInput.trim() } : {}),
        });
        setImages((prev) => [...prev, created]);
        setStatus({ type: "success", message: "Image published to public home page." });
      }

      resetCropState();
    } catch (err) {
      setStatus({
        type: "error",
        message: getApiErrorMessage(err, "Failed to upload showcase image."),
      });
    } finally {
      setBusy(false);
    }
  };

  const commitOrder = async (nextList) => {
    const previous = images;
    setImages(nextList);
    setStatus({ type: "", message: "" });
    try {
      const saved = await showcaseService.reorderImages(nextList.map((item) => item._id));
      if (Array.isArray(saved)) {
        setImages(saved);
      }
      setStatus({ type: "success", message: "Slide order updated live." });
    } catch (err) {
      setImages(previous);
      setStatus({
        type: "error",
        message: getApiErrorMessage(err, "Unable to save new image position."),
      });
    }
  };

  const handleMoveToIndex = async (fromIndex, toIndex) => {
    if (
      fromIndex === toIndex ||
      toIndex < 0 ||
      toIndex >= images.length ||
      fromIndex < 0 ||
      fromIndex >= images.length
    ) {
      return;
    }
    const reordered = [...images];
    const [moved] = reordered.splice(fromIndex, 1);
    reordered.splice(toIndex, 0, moved);
    await commitOrder(reordered);
  };

  const handleDelete = async (id) => {
    setBusy(true);
    setStatus({ type: "", message: "" });
    try {
      const remaining = await showcaseService.deleteImage(id);
      setImages(Array.isArray(remaining) ? remaining : images.filter((i) => i._id !== id));
      setStatus({ type: "success", message: "Image removed from public view." });
    } catch (err) {
      setStatus({
        type: "error",
        message: getApiErrorMessage(err, "Unable to delete image."),
      });
    } finally {
      setBusy(false);
    }
  };

  const handleSaveCaption = async (e) => {
    e.preventDefault();
    if (!editingItem) return;
    setBusy(true);
    try {
      const updated = await showcaseService.updateImage(editingItem._id, {
        caption: editCaption.trim(),
      });
      setImages((prev) => prev.map((item) => (item._id === editingItem._id ? updated : item)));
      setEditingItem(null);
      setStatus({ type: "success", message: "Caption updated." });
    } catch (err) {
      setStatus({
        type: "error",
        message: getApiErrorMessage(err, "Unable to update caption."),
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Public View</h1>
            <span className="rounded-full bg-[#FAF0F0] px-2.5 py-0.5 text-xs font-semibold text-[#8d5252]">
              {images.length} / {MAX_IMAGES}
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Upload, crop (3:4 vertical), and reorder up to 12 images shown on the public home page.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/#showcase"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <span>View Live Page</span>
            <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} />
          </Link>

          <label
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold text-white transition ${
              images.length >= MAX_IMAGES
                ? "cursor-not-allowed bg-slate-300"
                : "bg-[#ad6d6d] hover:bg-[#965858]"
            }`}
          >
            <ImagePlus className="h-4 w-4" strokeWidth={1.75} />
            <span>{images.length >= MAX_IMAGES ? "Limit Reached (12)" : "Add Image"}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              disabled={busy || images.length >= MAX_IMAGES}
              onChange={(e) => handleSelectNewFile(e, null)}
              className="hidden"
            />
          </label>
        </div>
      </div>

      {status.message ? (
        <div
          className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-xs font-medium ${
            status.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-800"
          }`}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={1.75} />
          <span>{status.message}</span>
        </div>
      ) : null}

      {error ? <ErrorState message={error} onRetry={loadImages} /> : null}

      {loading ? (
        <SkeletonCardGrid count={4} columns="sm:grid-cols-2 lg:grid-cols-4" />
      ) : images.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-white px-6 py-14 text-center">
          <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-stone-200/80 bg-[#FAF8F5] text-[#8d5252]">
            <Images className="h-5 w-5" strokeWidth={1.75} />
          </div>
          <h2 className="text-sm font-semibold text-slate-900">No public view images yet</h2>
          <p className="mt-1 max-w-md text-xs text-slate-500">
            Upload your first portrait image and crop it cleanly to show in the home page vertical slideshow.
          </p>
          <label className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#ad6d6d] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#965858]">
            <ImagePlus className="h-4 w-4" strokeWidth={1.75} />
            <span>Upload First Image</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              disabled={busy}
              onChange={(e) => handleSelectNewFile(e, null)}
              className="hidden"
            />
          </label>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {images.map((item, index) => (
            <div
              key={item._id}
              draggable
              onDragStart={() => setDragIndex(index)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (dragIndex !== null && dragIndex !== index) {
                  handleMoveToIndex(dragIndex, index);
                }
                setDragIndex(null);
              }}
              onDragEnd={() => setDragIndex(null)}
              className={`group flex flex-col overflow-hidden rounded-2xl border bg-white transition ${
                dragIndex === index
                  ? "border-[#ad6d6d] opacity-60"
                  : "border-slate-200 hover:border-slate-300"
              }`}
            >
              <div className="relative aspect-[3/4] w-full overflow-hidden bg-slate-100">
                <img
                  src={item.imageUrl}
                  alt={item.caption || `Showcase slide ${index + 1}`}
                  className="h-full w-full object-cover"
                />

                <div className="absolute top-3 left-3 flex items-center gap-1 rounded-full bg-slate-950/80 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-xs">
                  <GripVertical className="h-3 w-3 text-slate-300" />
                  <span>#{index + 1}</span>
                </div>

                <div className="absolute top-3 right-3 flex items-center gap-1">
                  <label
                    title="Replace & crop photo"
                    className="cursor-pointer rounded-full bg-white/95 p-1.5 text-slate-700 shadow-xs transition hover:bg-white hover:text-[#8d5252]"
                  >
                    <ImagePlus className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      disabled={busy}
                      onChange={(e) => handleSelectNewFile(e, item._id)}
                      className="hidden"
                    />
                  </label>
                  <button
                    type="button"
                    title="Edit caption"
                    onClick={() => {
                      setEditingItem(item);
                      setEditCaption(item.caption || "");
                    }}
                    className="rounded-full bg-white/95 p-1.5 text-slate-700 shadow-xs transition hover:bg-white hover:text-[#8d5252]"
                  >
                    <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </button>
                  <button
                    type="button"
                    title="Remove image"
                    disabled={busy}
                    onClick={() => handleDelete(item._id)}
                    className="rounded-full bg-white/95 p-1.5 text-slate-700 shadow-xs transition hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-2.5 p-3.5">
                <p className="truncate text-xs font-medium text-slate-700">
                  {item.caption || "No caption"}
                </p>

                <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() => handleMoveToIndex(index, index - 1)}
                      aria-label="Move earlier"
                      className="rounded-md border border-slate-200 p-1.5 text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={index === images.length - 1}
                      onClick={() => handleMoveToIndex(index, index + 1)}
                      aria-label="Move later"
                      className="rounded-md border border-slate-200 p-1.5 text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <label className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                    <span>Pos</span>
                    <select
                      aria-label={`Position for slide ${index + 1}`}
                      value={index}
                      onChange={(e) => handleMoveToIndex(index, Number(e.target.value))}
                      className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-800 focus:border-[#ad6d6d] focus:outline-none"
                    >
                      {images.map((_, posIdx) => (
                        <option key={posIdx} value={posIdx}>
                          #{posIdx + 1}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        isOpen={Boolean(cropSourceUrl)}
        onClose={resetCropState}
        title={replacingId ? "Crop Replacement Image" : "Crop & Add Image"}
        subtitle="Vertical 3:4 portrait frame for the public slideshow"
      >
        <div className="space-y-4">
          {cropSourceUrl ? (
            <ImageCropper
              sourceUrl={cropSourceUrl}
              viewWidth={225}
              viewHeight={300}
              outputWidth={750}
              outputHeight={1000}
              shape="rect"
              title="Adjust Vertical Crop"
              subtitle="Drag image and adjust zoom to frame"
              applyLabel={replacingId ? "Save & Update" : "Crop & Publish"}
              busy={busy}
              onCancel={resetCropState}
              onApply={handleCropAndPublish}
              onError={(msg) => setStatus({ type: "error", message: msg })}
            />
          ) : null}

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Caption (Optional)
            </label>
            <input
              type="text"
              maxLength={120}
              value={captionInput}
              onChange={(e) => setCaptionInput(e.target.value)}
              placeholder="e.g. Royal Mandap Floral Setup"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#ad6d6d] focus:outline-none"
            />
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={Boolean(editingItem)}
        onClose={() => setEditingItem(null)}
        title="Edit Image Caption"
      >
        <form onSubmit={handleSaveCaption} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700">Caption</label>
            <input
              type="text"
              maxLength={120}
              value={editCaption}
              onChange={(e) => setEditCaption(e.target.value)}
              placeholder="Short highlight title (optional)"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#ad6d6d] focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditingItem(null)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="rounded-lg bg-[#ad6d6d] px-4 py-2 text-xs font-semibold text-white hover:bg-[#965858] disabled:opacity-60"
            >
              {busy ? "Saving..." : "Save"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
