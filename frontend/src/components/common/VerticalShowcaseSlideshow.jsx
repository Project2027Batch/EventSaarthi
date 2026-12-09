import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { showcaseService } from "../../services/showcaseService";

export default function VerticalShowcaseSlideshow() {
  const [images, setImages] = useState([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [lightboxItem, setLightboxItem] = useState(null);
  const trackRef = useRef(null);

  const loadImages = useCallback(() => {
    showcaseService
      .getPublicImages()
      .then((list) => {
        if (Array.isArray(list)) {
          setImages(list.slice(0, 12));
        }
      })
      .catch(() => {
        // Keep section hidden when showcase endpoint is unreachable
      });
  }, []);

  useEffect(() => {
    loadImages();
    const onFocus = () => loadImages();
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [loadImages]);

  useEffect(() => {
    if (images.length <= 1 || paused || lightboxItem) return undefined;

    const timer = window.setInterval(() => {
      setActiveIndex((prev) => {
        const next = (prev + 1) % images.length;
        const container = trackRef.current;
        if (container) {
          const child = container.children[next];
          if (child) {
            container.scrollTo({
              left: child.offsetLeft - container.offsetLeft,
              behavior: "smooth",
            });
          }
        }
        return next;
      });
    }, 3500);

    return () => window.clearInterval(timer);
  }, [images.length, paused, lightboxItem]);

  useEffect(() => {
    if (!lightboxItem) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        setLightboxItem(null);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [lightboxItem]);

  const scrollToSlide = (targetIndex) => {
    if (!images.length) return;
    const normalized = (targetIndex + images.length) % images.length;
    setActiveIndex(normalized);
    const container = trackRef.current;
    if (container) {
      const child = container.children[normalized];
      if (child) {
        container.scrollTo({
          left: child.offsetLeft - container.offsetLeft,
          behavior: "smooth",
        });
      }
    }
  };

  if (images.length === 0) {
    return null;
  }

  return (
    <section
      id="showcase"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="scroll-mt-16 border-t border-slate-200/80 bg-white"
    >
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold tracking-wider text-[#ad6d6d] uppercase">
              Gallery
            </p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight text-slate-950">
              Celebration Moments
            </h2>
          </div>

          {images.length > 1 ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Previous slide"
                onClick={() => scrollToSlide(activeIndex - 1)}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 transition hover:border-[#ad6d6d] hover:text-[#8d5252]"
              >
                <ChevronLeft className="h-4 w-4" strokeWidth={1.75} />
              </button>
              <button
                type="button"
                aria-label="Next slide"
                onClick={() => scrollToSlide(activeIndex + 1)}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 transition hover:border-[#ad6d6d] hover:text-[#8d5252]"
              >
                <ChevronRight className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>
          ) : null}
        </div>

        <div
          ref={trackRef}
          className="mt-7 flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {images.map((item, idx) => (
            <button
              key={item._id || idx}
              type="button"
              onClick={() => setLightboxItem(item)}
              className="group relative aspect-[3/4] w-[72%] shrink-0 snap-start overflow-hidden rounded-2xl border border-slate-200/90 bg-slate-100 text-left sm:w-[44%] md:w-[31%] lg:w-[23.8%]"
            >
              <img
                src={item.imageUrl}
                alt={item.caption || `Celebration highlight ${idx + 1}`}
                loading="lazy"
                className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
              />
              {item.caption ? (
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/80 via-slate-950/35 to-transparent p-4">
                  <p className="truncate text-xs font-medium text-white">{item.caption}</p>
                </div>
              ) : null}
            </button>
          ))}
        </div>

        {images.length > 1 ? (
          <div className="mt-5 flex items-center justify-center gap-1.5">
            {images.map((item, idx) => (
              <button
                key={item._id || idx}
                type="button"
                aria-label={`Go to slide ${idx + 1}`}
                onClick={() => scrollToSlide(idx)}
                className={`h-1.5 rounded-full transition-all ${
                  idx === activeIndex
                    ? "w-6 bg-[#ad6d6d]"
                    : "w-1.5 bg-slate-300 hover:bg-slate-400"
                }`}
              />
            ))}
          </div>
        ) : null}
      </div>

      {lightboxItem ? (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxItem(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[90vh] w-full max-w-md overflow-hidden rounded-2xl bg-slate-900 shadow-2xl"
          >
            <button
              type="button"
              aria-label="Close preview"
              onClick={() => setLightboxItem(null)}
              className="absolute top-3 right-3 z-10 rounded-full bg-slate-950/75 p-2 text-white transition hover:bg-slate-950"
            >
              <X className="h-4 w-4" />
            </button>
            <img
              src={lightboxItem.imageUrl}
              alt={lightboxItem.caption || "Showcase highlight"}
              className="aspect-[3/4] w-full object-cover"
            />
            {lightboxItem.caption ? (
              <div className="px-4 py-3 text-center text-xs font-medium text-white">
                {lightboxItem.caption}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </section>
  );
}
