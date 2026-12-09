import { useCallback, useEffect, useRef, useState } from "react";
import { RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { authService } from "../../services/authService";
import { communicationService } from "../../services/communicationService";
import { getApiErrorMessage } from "../../utils/formatters";
import UserAvatar from "./UserAvatar";

const CROP_VIEW_SIZE = 224;
const OUTPUT_SIZE = 512;
const MIN_ZOOM = 1;
const MAX_ZOOM = 3;

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function getDisplayMetrics(naturalSize, zoom) {
  if (!naturalSize.width || !naturalSize.height) {
    return { width: CROP_VIEW_SIZE, height: CROP_VIEW_SIZE, maxX: 0, maxY: 0 };
  }
  const baseScale = Math.max(
    CROP_VIEW_SIZE / naturalSize.width,
    CROP_VIEW_SIZE / naturalSize.height,
  );
  const scale = baseScale * zoom;
  const width = naturalSize.width * scale;
  const height = naturalSize.height * scale;
  return {
    width,
    height,
    maxX: Math.max(0, (width - CROP_VIEW_SIZE) / 2),
    maxY: Math.max(0, (height - CROP_VIEW_SIZE) / 2),
  };
}

function renderCroppedBlob(imageElement, naturalSize, zoom, offset) {
  return new Promise((resolve, reject) => {
    const metrics = getDisplayMetrics(naturalSize, zoom);
    const clampedX = clamp(offset.x, -metrics.maxX, metrics.maxX);
    const clampedY = clamp(offset.y, -metrics.maxY, metrics.maxY);

    const imgLeft = CROP_VIEW_SIZE / 2 + clampedX - metrics.width / 2;
    const imgTop = CROP_VIEW_SIZE / 2 + clampedY - metrics.height / 2;
    const ratio = OUTPUT_SIZE / CROP_VIEW_SIZE;

    const canvas = document.createElement("canvas");
    canvas.width = OUTPUT_SIZE;
    canvas.height = OUTPUT_SIZE;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      reject(new Error("Canvas context is unavailable."));
      return;
    }

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, OUTPUT_SIZE, OUTPUT_SIZE);
    ctx.drawImage(
      imageElement,
      imgLeft * ratio,
      imgTop * ratio,
      metrics.width * ratio,
      metrics.height * ratio,
    );

    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("Unable to generate cropped image."));
          return;
        }
        resolve(blob);
      },
      "image/jpeg",
      0.92,
    );
  });
}

export default function AvatarUploader({
  onAvatarChange,
  title = "Profile Photo",
  subtitle = "JPG, PNG or WEBP",
}) {
  const { user, updateLocalUser } = useAuth();
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState({ type: "", message: "" });

  const [cropSourceUrl, setCropSourceUrl] = useState("");
  const [naturalSize, setNaturalSize] = useState({ width: 0, height: 0 });
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  const cropImgRef = useRef(null);
  const dragStateRef = useRef(null);

  useEffect(() => {
    return () => {
      if (cropSourceUrl) {
        URL.revokeObjectURL(cropSourceUrl);
      }
    };
  }, [cropSourceUrl]);

  const closeCropper = useCallback(() => {
    setCropSourceUrl("");
    setNaturalSize({ width: 0, height: 0 });
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    dragStateRef.current = null;
  }, []);

  const handleFileSelect = (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setStatus({ type: "", message: "" });
    const objectUrl = URL.createObjectURL(file);
    setCropSourceUrl(objectUrl);
    setNaturalSize({ width: 0, height: 0 });
    setZoom(1);
    setOffset({ x: 0, y: 0 });
  };

  const handleImageLoad = (event) => {
    const img = event.currentTarget;
    setNaturalSize({
      width: img.naturalWidth || CROP_VIEW_SIZE,
      height: img.naturalHeight || CROP_VIEW_SIZE,
    });
    setOffset({ x: 0, y: 0 });
  };

  const handleZoomChange = (nextZoomValue) => {
    const nextZoom = clamp(Number(nextZoomValue), MIN_ZOOM, MAX_ZOOM);
    const nextMetrics = getDisplayMetrics(naturalSize, nextZoom);
    setZoom(nextZoom);
    setOffset((prev) => ({
      x: clamp(prev.x, -nextMetrics.maxX, nextMetrics.maxX),
      y: clamp(prev.y, -nextMetrics.maxY, nextMetrics.maxY),
    }));
  };

  const handlePointerDown = (event) => {
    if (!naturalSize.width) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    dragStateRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: offset.x,
      originY: offset.y,
    };
  };

  const handlePointerMove = (event) => {
    const drag = dragStateRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    const metrics = getDisplayMetrics(naturalSize, zoom);
    const nextX = drag.originX + (event.clientX - drag.startX);
    const nextY = drag.originY + (event.clientY - drag.startY);

    setOffset({
      x: clamp(nextX, -metrics.maxX, metrics.maxX),
      y: clamp(nextY, -metrics.maxY, metrics.maxY),
    });
  };

  const handlePointerUp = (event) => {
    if (dragStateRef.current?.pointerId === event.pointerId) {
      dragStateRef.current = null;
    }
  };

  const handleApplyCrop = async () => {
    if (!cropImgRef.current || !naturalSize.width) return;

    setBusy(true);
    setStatus({ type: "", message: "" });
    try {
      const blob = await renderCroppedBlob(cropImgRef.current, naturalSize, zoom, offset);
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

  const metrics = getDisplayMetrics(naturalSize, zoom);
  const clampedX = clamp(offset.x, -metrics.maxX, metrics.maxX);
  const clampedY = clamp(offset.y, -metrics.maxY, metrics.maxY);

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
      {cropSourceUrl ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-900">Crop Profile Photo</p>
              <p className="text-[11px] text-slate-500">Drag image and adjust zoom to fit</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setZoom(1);
                setOffset({ x: 0, y: 0 });
              }}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-slate-600 transition hover:bg-slate-200/70 hover:text-slate-900"
            >
              <RotateCcw className="h-3 w-3" strokeWidth={1.75} />
              <span>Reset</span>
            </button>
          </div>

          <div className="flex justify-center">
            <div
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              style={{ width: CROP_VIEW_SIZE, height: CROP_VIEW_SIZE }}
              className="relative cursor-grab overflow-hidden rounded-2xl bg-slate-900 select-none touch-none active:cursor-grabbing"
            >
              <img
                ref={cropImgRef}
                src={cropSourceUrl}
                alt="Crop preview"
                draggable={false}
                onLoad={handleImageLoad}
                style={{
                  width: metrics.width,
                  height: metrics.height,
                  left: "50%",
                  top: "50%",
                  transform: `translate(calc(-50% + ${clampedX}px), calc(-50% + ${clampedY}px))`,
                }}
                className="pointer-events-none absolute max-w-none"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-full ring-2 ring-white/95 shadow-[0_0_0_9999px_rgba(15,23,42,0.5)]"
              />
            </div>
          </div>

          <div className="flex items-center gap-2.5 px-1">
            <button
              type="button"
              onClick={() => handleZoomChange(zoom - 0.15)}
              aria-label="Zoom out"
              className="rounded-md p-1 text-slate-500 transition hover:bg-slate-200/70 hover:text-slate-800"
            >
              <ZoomOut className="h-4 w-4" strokeWidth={1.75} />
            </button>
            <input
              type="range"
              min={MIN_ZOOM}
              max={MAX_ZOOM}
              step={0.05}
              value={zoom}
              onChange={(e) => handleZoomChange(e.target.value)}
              aria-label="Zoom"
              className="h-1.5 flex-1 cursor-pointer accent-[#ad6d6d]"
            />
            <button
              type="button"
              onClick={() => handleZoomChange(zoom + 0.15)}
              aria-label="Zoom in"
              className="rounded-md p-1 text-slate-500 transition hover:bg-slate-200/70 hover:text-slate-800"
            >
              <ZoomIn className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={closeCropper}
              className="rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={busy || !naturalSize.width}
              onClick={handleApplyCrop}
              className="rounded-lg bg-[#ad6d6d] px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-[#965858] disabled:opacity-60"
            >
              {busy ? "Uploading..." : "Crop & Upload"}
            </button>
          </div>
        </div>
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
