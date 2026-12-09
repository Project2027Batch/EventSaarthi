import { useRef, useState } from "react";
import { RotateCcw, ZoomIn, ZoomOut } from "lucide-react";

const MIN_ZOOM = 1;
const MAX_ZOOM = 3;

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function getDisplayMetrics(naturalSize, zoom, viewWidth, viewHeight) {
  if (!naturalSize.width || !naturalSize.height) {
    return { width: viewWidth, height: viewHeight, maxX: 0, maxY: 0 };
  }
  const baseScale = Math.max(
    viewWidth / naturalSize.width,
    viewHeight / naturalSize.height,
  );
  const scale = baseScale * zoom;
  const width = naturalSize.width * scale;
  const height = naturalSize.height * scale;
  return {
    width,
    height,
    maxX: Math.max(0, (width - viewWidth) / 2),
    maxY: Math.max(0, (height - viewHeight) / 2),
  };
}

function exportCroppedBlob({
  imageElement,
  naturalSize,
  zoom,
  offset,
  viewWidth,
  viewHeight,
  outputWidth,
  outputHeight,
}) {
  return new Promise((resolve, reject) => {
    const metrics = getDisplayMetrics(naturalSize, zoom, viewWidth, viewHeight);
    const clampedX = clamp(offset.x, -metrics.maxX, metrics.maxX);
    const clampedY = clamp(offset.y, -metrics.maxY, metrics.maxY);

    const imgLeft = viewWidth / 2 + clampedX - metrics.width / 2;
    const imgTop = viewHeight / 2 + clampedY - metrics.height / 2;
    const scaleX = outputWidth / viewWidth;
    const scaleY = outputHeight / viewHeight;

    const canvas = document.createElement("canvas");
    canvas.width = outputWidth;
    canvas.height = outputHeight;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      reject(new Error("Canvas context is unavailable."));
      return;
    }

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, outputWidth, outputHeight);
    ctx.drawImage(
      imageElement,
      imgLeft * scaleX,
      imgTop * scaleY,
      metrics.width * scaleX,
      metrics.height * scaleY,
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

export default function ImageCropper({
  sourceUrl,
  viewWidth = 224,
  viewHeight = 224,
  outputWidth = 512,
  outputHeight = 512,
  shape = "circle",
  title = "Crop Photo",
  subtitle = "Drag image and adjust zoom to fit",
  applyLabel = "Crop & Upload",
  busy = false,
  onCancel,
  onApply,
  onError,
}) {
  const [naturalSize, setNaturalSize] = useState({ width: 0, height: 0 });
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  const imgRef = useRef(null);
  const dragStateRef = useRef(null);

  const handleImageLoad = (event) => {
    const img = event.currentTarget;
    setNaturalSize({
      width: img.naturalWidth || viewWidth,
      height: img.naturalHeight || viewHeight,
    });
    setZoom(1);
    setOffset({ x: 0, y: 0 });
  };

  const handleZoomChange = (nextZoomValue) => {
    const nextZoom = clamp(Number(nextZoomValue), MIN_ZOOM, MAX_ZOOM);
    const nextMetrics = getDisplayMetrics(naturalSize, nextZoom, viewWidth, viewHeight);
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

    const metrics = getDisplayMetrics(naturalSize, zoom, viewWidth, viewHeight);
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

  const handleConfirm = async () => {
    if (!imgRef.current || !naturalSize.width) return;
    try {
      const blob = await exportCroppedBlob({
        imageElement: imgRef.current,
        naturalSize,
        zoom,
        offset,
        viewWidth,
        viewHeight,
        outputWidth,
        outputHeight,
      });
      await onApply(blob);
    } catch (err) {
      onError?.(err?.message || "Unable to crop selected image.");
    }
  };

  const metrics = getDisplayMetrics(naturalSize, zoom, viewWidth, viewHeight);
  const clampedX = clamp(offset.x, -metrics.maxX, metrics.maxX);
  const clampedY = clamp(offset.y, -metrics.maxY, metrics.maxY);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold text-slate-900">{title}</p>
          <p className="text-[11px] text-slate-500">{subtitle}</p>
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
          style={{ width: viewWidth, height: viewHeight }}
          className="relative cursor-grab overflow-hidden rounded-2xl bg-slate-900 select-none touch-none active:cursor-grabbing"
        >
          <img
            ref={imgRef}
            src={sourceUrl}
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
            className={`pointer-events-none absolute inset-0 ring-2 ring-white/95 shadow-[0_0_0_9999px_rgba(15,23,42,0.5)] ${
              shape === "circle" ? "rounded-full" : "rounded-2xl"
            }`}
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
          onClick={onCancel}
          className="rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100 disabled:opacity-50"
        >
          Cancel
        </button>
        <button
          type="button"
          disabled={busy || !naturalSize.width}
          onClick={handleConfirm}
          className="rounded-lg bg-[#ad6d6d] px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-[#965858] disabled:opacity-60"
        >
          {busy ? "Uploading..." : applyLabel}
        </button>
      </div>
    </div>
  );
}
