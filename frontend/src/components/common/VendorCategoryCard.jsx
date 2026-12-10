import { Link } from "react-router-dom";
import {
  Building2,
  Camera,
  Car,
  Music,
  Sparkles,
  UtensilsCrossed,
} from "lucide-react";

const CATEGORY_ICONS = {
  Venue: Building2,
  Caterer: UtensilsCrossed,
  Decorator: Sparkles,
  Photographer: Camera,
  DJ: Music,
  Transportation: Car,
};

export default function VendorCategoryCard({
  professionKey,
  title,
  subtitle,
  imageUrl,
  fallbackImage,
  to,
  ctaLabel = "Explore →",
  badgeText,
  badgeActive = false,
}) {
  const Icon = CATEGORY_ICONS[professionKey] || Sparkles;

  return (
    <Link
      to={to}
      className="group grid min-h-[152px] grid-cols-12 overflow-hidden rounded-2xl border border-[#e7dcdc] bg-white shadow-xs transition hover:border-[#d3bebe] hover:shadow-md"
    >
      <div className="col-span-7 flex flex-col justify-between p-5">
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#f7efef] text-[#8d5252]">
              <Icon className="h-4 w-4" strokeWidth={1.75} />
            </span>
            {badgeText ? (
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                  badgeActive
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                {badgeText}
              </span>
            ) : null}
          </div>

          <h3 className="mt-3 text-base font-semibold tracking-tight text-slate-950">
            {title}
          </h3>
          <p className="mt-1 text-xs text-slate-500">{subtitle}</p>
        </div>

        <span className="mt-3 inline-block text-xs font-semibold text-[#8d5252] transition group-hover:translate-x-0.5">
          {ctaLabel}
        </span>
      </div>

      <div className="relative col-span-5 h-full min-h-[152px] overflow-hidden bg-slate-100">
        <img
          src={imageUrl || fallbackImage}
          alt={title}
          loading="lazy"
          decoding="async"
          onError={(e) => {
            if (fallbackImage && e.currentTarget.src !== fallbackImage) {
              e.currentTarget.src = fallbackImage;
            }
          }}
          className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.04] [clip-path:polygon(16%_0,100%_0,100%_100%,0_100%)]"
        />
      </div>
    </Link>
  );
}
