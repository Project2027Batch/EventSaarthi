import { useCallback, useEffect, useRef, useState } from "react";
import { AlertCircle, ChevronLeft, ChevronRight, RefreshCw, X } from "lucide-react";
import authLoginImage from "../../assets/auth-login.webp";
import authRegisterCustomerImage from "../../assets/auth-register-customer.webp";
import authRegisterVendorImage from "../../assets/auth-register-vendor.webp";
import celebrationEventImage from "../../assets/event-celebration.jpg";
import heroEventImage from "../../assets/hero-event.jpg";
import { showcaseService } from "../../services/showcaseService";

const PROFESSIONAL_TITLES = [
  "Royal Reception Moments",
  "Grand Venue Illumination",
  "Bridal Mehndi & Artistry",
  "Sangeet & Live Celebration",
  "Sacred Mandap Styling",
  "Evening Stage & Floral Decor",
  "Signature Portrait Coverage",
  "Curated Hospitality & Dining",
  "Candid Family Celebrations",
  "Festive Lights & Ambience",
  "Heritage Courtyard Setup",
  "Timeless Wedding Highlights",
];

const FALLBACK_SHOWCASE_IMAGES = [
  {
    _id: "fallback-1",
    imageUrl: authRegisterCustomerImage,
    caption: "Courtyard Wedding Celebration",
  },
  {
    _id: "fallback-2",
    imageUrl: authLoginImage,
    caption: "Traditional Mandap Ceremony",
  },
  {
    _id: "fallback-3",
    imageUrl: authRegisterVendorImage,
    caption: "Photography, Decor & Live Music",
  },
  {
    _id: "fallback-4",
    imageUrl: celebrationEventImage,
    caption: "Ambient Reception Lighting",
  },
  {
    _id: "fallback-5",
    imageUrl: heroEventImage,
    caption: "Grand Ballroom Setup",
  },
];

const AUTO_SCROLL_PX_PER_SEC = 42;

export default function VerticalShowcaseSlideshow() {
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [lightboxItem, setLightboxItem] = useState(null);

  const trackRef = useRef(null);
  const scrollPosRef = useRef(0);
  const targetOffsetRef = useRef(null);
  const activeIndexRef = useRef(0);

  const loadImages = useCallback(() => {
    setError(false);
    showcaseService
      .getPublicImages()
      .then((list) => {
        setImages(Array.isArray(list) ? list.slice(0, 12) : []);
      })
      .catch(() => {
        setImages([]);
        setError(true);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    loadImages();
    const onFocus = () => loadImages();
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [loadImages]);

  const usingFallback = !loading && images.length === 0;
  const displayedImages = usingFallback ? FALLBACK_SHOWCASE_IMAGES : images;
  const canAnimate = !loading && displayedImages.length > 1;
  const loopImages = canAnimate ? [...displayedImages, ...displayedImages] : displayedImages;

  useEffect(() => {
    if (activeIndex >= displayedImages.length) {
      activeIndexRef.current = 0;
      setActiveIndex(0);
      scrollPosRef.current = 0;
      targetOffsetRef.current = null;
      if (trackRef.current) {
        trackRef.current.style.transform = "translate3d(0px, 0, 0)";
      }
    }
  }, [activeIndex, displayedImages.length]);

  useEffect(() => {
    if (!canAnimate) return undefined;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

    let rafId = 0;
    let lastTime = Date.now();

    const step = () => {
      const now = Date.now();
      const dt = Math.min(now - lastTime, 50);
      lastTime = now;

      const track = trackRef.current;
      const count = displayedImages.length;

      if (track && track.children.length >= count * 2) {
        const firstCard = track.children[0];
        const loopStartCard = track.children[count];
        const loopWidth = loopStartCard.offsetLeft - firstCard.offsetLeft;
        const singleCardStep = loopWidth / count;

        if (loopWidth > 0) {
          if (targetOffsetRef.current !== null) {
            const diff = targetOffsetRef.current - scrollPosRef.current;
            if (Math.abs(diff) < 0.75) {
              scrollPosRef.current = ((targetOffsetRef.current % loopWidth) + loopWidth) % loopWidth;
              targetOffsetRef.current = null;
            } else {
              scrollPosRef.current += diff * Math.min(1, dt * 0.014);
            }
          } else if (!paused && !lightboxItem && !prefersReducedMotion) {
            scrollPosRef.current += (AUTO_SCROLL_PX_PER_SEC * dt) / 1000;
          }

          if (scrollPosRef.current >= loopWidth) {
            scrollPosRef.current -= loopWidth;
            if (targetOffsetRef.current !== null) {
              targetOffsetRef.current -= loopWidth;
            }
          } else if (scrollPosRef.current < 0) {
            scrollPosRef.current += loopWidth;
            if (targetOffsetRef.current !== null) {
              targetOffsetRef.current += loopWidth;
            }
          }

          track.style.transform = `translate3d(${-scrollPosRef.current}px, 0, 0)`;

          if (singleCardStep > 0) {
            const normalized = ((scrollPosRef.current % loopWidth) + loopWidth) % loopWidth;
            const nextIdx = Math.round(normalized / singleCardStep) % count;
            if (nextIdx !== activeIndexRef.current) {
              activeIndexRef.current = nextIdx;
              setActiveIndex(nextIdx);
            }
          }
        }
      }

      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [canAnimate, displayedImages.length, paused, lightboxItem]);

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
    const track = trackRef.current;
    const count = displayedImages.length;
    if (!track || count <= 1 || track.children.length < count * 2) return;

    const firstCard = track.children[0];
    const loopStartCard = track.children[count];
    const loopWidth = loopStartCard.offsetLeft - firstCard.offsetLeft;
    if (loopWidth <= 0) return;

    const normalizedIndex = ((targetIndex % count) + count) % count;
    const targetCard = track.children[normalizedIndex];
    const desiredOffset = targetCard.offsetLeft - firstCard.offsetLeft;

    const current = scrollPosRef.current;
    let candidate = desiredOffset;
    if (candidate - current < -loopWidth / 2) {
      candidate += loopWidth;
    } else if (candidate - current > loopWidth / 2) {
      candidate -= loopWidth;
    }

    targetOffsetRef.current = candidate;
    activeIndexRef.current = normalizedIndex;
    setActiveIndex(normalizedIndex);
  };

  const getCardTitle = (item, idx) =>
    item?.caption?.trim() || PROFESSIONAL_TITLES[idx % PROFESSIONAL_TITLES.length];

  return (
    <section
      id="showcase"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="scroll-mt-16 bg-white"
    >
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.18em] text-[#ad6d6d] uppercase">
              Gallery
            </p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">
              Celebration Moments
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Curated weddings, venues, floral styling, and live celebration highlights.
            </p>
          </div>

          {canAnimate ? (
            <div className="flex items-center gap-2.5">
              <span className="text-xs font-medium text-slate-400 tabular-nums">
                {String(activeIndex + 1).padStart(2, "0")} /{" "}
                {String(displayedImages.length).padStart(2, "0")}
              </span>
              <button
                type="button"
                aria-label="Previous slide"
                onClick={() => scrollToSlide(activeIndexRef.current - 1)}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 transition hover:border-[#ad6d6d] hover:text-[#8d5252]"
              >
                <ChevronLeft className="h-4 w-4" strokeWidth={1.75} />
              </button>
              <button
                type="button"
                aria-label="Next slide"
                onClick={() => scrollToSlide(activeIndexRef.current + 1)}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 transition hover:border-[#ad6d6d] hover:text-[#8d5252]"
              >
                <ChevronRight className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>
          ) : null}
        </div>

        {error ? (
          <div
            role="status"
            className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs text-slate-600"
          >
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 text-[#ad6d6d]" strokeWidth={1.75} />
              <span>
                Unable to load live gallery updates right now. Showing featured celebration highlights.
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                loadImages();
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-semibold text-slate-700 transition hover:bg-slate-100"
            >
              <RefreshCw className="h-3 w-3" strokeWidth={1.75} />
              Retry
            </button>
          </div>
        ) : null}

        {loading ? (
          <div className="mt-7 flex gap-4 overflow-hidden pb-2">
            {[0, 1, 2, 3].map((slot) => (
              <div
                key={slot}
                className="aspect-[3/4] w-[72%] shrink-0 animate-pulse rounded-2xl border border-slate-200 bg-slate-100 sm:w-[44%] md:w-[31%] lg:w-[23.8%]"
              />
            ))}
          </div>
        ) : (
          <>
            <div className="relative mt-7 overflow-hidden">
              <div
                ref={trackRef}
                className="flex gap-4 will-change-transform"
              >
                {loopImages.map((item, rawIdx) => {
                  const sourceIdx = rawIdx % displayedImages.length;
                  const title = getCardTitle(item, sourceIdx);
                  return (
                    <button
                      key={`${item._id || sourceIdx}-${rawIdx}`}
                      type="button"
                      onClick={() => setLightboxItem({ ...item, resolvedTitle: title })}
                      className="group relative aspect-[3/4] w-[72%] shrink-0 overflow-hidden rounded-2xl border border-slate-200/90 bg-slate-100 text-left sm:w-[44%] md:w-[31%] lg:w-[23.8%]"
                    >
                      <img
                        src={item.imageUrl}
                        alt={title}
                        loading="lazy"
                        decoding="async"
                        onError={(event) => {
                          event.currentTarget.onerror = null;
                          event.currentTarget.src = celebrationEventImage;
                        }}
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                      />
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/75 via-slate-950/20 to-transparent px-4 pt-10 pb-3.5">
                        <p className="truncate text-xs font-medium tracking-wide text-white sm:text-sm">
                          {title}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>

              {canAnimate ? (
                <>
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-0 hidden w-8 bg-gradient-to-r from-white to-transparent lg:block"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 right-0 hidden w-8 bg-gradient-to-l from-white to-transparent lg:block"
                  />
                </>
              ) : null}
            </div>

            {canAnimate ? (
              <div className="mt-5 flex items-center justify-center gap-1.5">
                {displayedImages.map((item, idx) => (
                  <button
                    key={item._id || idx}
                    type="button"
                    aria-label={`Go to slide ${idx + 1}`}
                    onClick={() => scrollToSlide(idx)}
                    className={`h-1.5 rounded-full transition-all duration-300 ${
                      idx === activeIndex
                        ? "w-6 bg-[#ad6d6d]"
                        : "w-1.5 bg-slate-300 hover:bg-slate-400"
                    }`}
                  />
                ))}
              </div>
            ) : null}
          </>
        )}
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
              alt={lightboxItem.resolvedTitle || "Celebration Moment"}
              onError={(event) => {
                event.currentTarget.onerror = null;
                event.currentTarget.src = celebrationEventImage;
              }}
              className="aspect-[3/4] w-full object-cover"
            />
            {lightboxItem.resolvedTitle ? (
              <div className="px-4 py-3 text-center text-xs font-medium text-white sm:text-sm">
                {lightboxItem.resolvedTitle}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </section>
  );
}
