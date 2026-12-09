import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import celebrationEventImage from "../../assets/event-celebration.jpg";
import heroEventImage from "../../assets/hero-event.jpg";
import homePageHeroImage from "../../assets/home-page-image.webp";
import vendorBirthdayImage from "../../assets/vendor-birthday.jpg";
import vendorGuiderImage from "../../assets/vendor-guider.jpg";
import vendorPhotographerImage from "../../assets/vendor-photographer.jpg";
import CallbackPopup from "../../components/common/CallbackPopup";
import Footer from "../../components/common/Footer";
import Navbar from "../../components/common/Navbar";
import VendorCategoryCard from "../../components/common/VendorCategoryCard";
import VerticalShowcaseSlideshow from "../../components/common/VerticalShowcaseSlideshow";
import { VENDOR_PROFESSION_LIST } from "../../constants/eventSaarthi";
import { communicationService } from "../../services/communicationService";

const PROFESSION_IMAGES = {
  Photographer: vendorPhotographerImage,
  Caterer: vendorBirthdayImage,
  Decorator: celebrationEventImage,
  Venue: heroEventImage,
  Transportation: celebrationEventImage,
  DJ: vendorGuiderImage,
};

const PROFESSION_TITLES = {
  Venue: "Venue Services",
  Caterer: "Catering & Food",
  Decorator: "Decoration",
  Photographer: "Photography & Videography",
  DJ: "Entertainment & DJ",
  Transportation: "Transportation & Fleet",
};

const PROFESSION_SUMMARIES = {
  Venue: "Banquets, lawns & event halls",
  Caterer: "Menus, dining & service staff",
  Decorator: "Stage, floral & venue styling",
  Photographer: "Weddings, events & portraits",
  DJ: "Music sets, sound & lighting",
  Transportation: "Guest shuttles & luxury cars",
};

const DISPLAY_PROFESSION_ORDER = [
  "Venue",
  "Caterer",
  "Decorator",
  "Photographer",
  "DJ",
  "Transportation",
];

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Choose a Vendor",
    description: "Compare verified profiles, photos, and starting prices by city.",
  },
  {
    step: "02",
    title: "Request a Quote",
    description: "Share your event details and get pricing directly from the vendor.",
  },
  {
    step: "03",
    title: "Confirm Booking",
    description: "Accept your quote, pay securely, and coordinate in one place.",
  },
];

export default function LandingPage() {
  const navigate = useNavigate();

  const [searchCity, setSearchCity] = useState("");
  const [searchProfession, setSearchProfession] = useState("");
  const [s3Banners, setS3Banners] = useState({});

  useEffect(() => {
    communicationService
      .getMediaConfig()
      .then((cfg) => {
        if (cfg?.banners && typeof cfg.banners === "object") {
          setS3Banners(cfg.banners);
        }
      })
      .catch(() => {
        // Keep bundled fallback images when offline or unconfigured
      });
  }, []);

  const showcaseCards = useMemo(() => {
    const ordered = [...VENDOR_PROFESSION_LIST].sort(
      (a, b) =>
        DISPLAY_PROFESSION_ORDER.indexOf(a.key) - DISPLAY_PROFESSION_ORDER.indexOf(b.key),
    );
    return ordered.map((prof) => ({
      key: prof.key,
      title: PROFESSION_TITLES[prof.key] || prof.label,
      subtitle: PROFESSION_SUMMARIES[prof.key] || prof.shortLabel,
      imageUrl: s3Banners[prof.key] || "",
      fallbackImage: PROFESSION_IMAGES[prof.key] || celebrationEventImage,
    }));
  }, [s3Banners]);

  const handleHeroSearch = (event) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (searchCity.trim()) params.set("city", searchCity.trim());
    if (searchProfession) params.set("profession", searchProfession);
    const query = params.toString();
    navigate(`/vendors${query ? `?${query}` : ""}`);
  };

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <Navbar />

      <section className="relative flex min-h-[480px] w-full items-center overflow-hidden bg-slate-950 sm:min-h-[520px]">
        <img
          src={homePageHeroImage}
          alt="Event venue with ambient lighting"
          onError={(event) => {
            event.currentTarget.onerror = null;
            event.currentTarget.src = heroEventImage;
          }}
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-slate-950/65" />

        <div className="relative z-10 mx-auto w-full max-w-4xl px-4 py-16 text-center sm:px-6">
          <h1 className="text-3xl font-semibold tracking-tight text-white [text-shadow:0_2px_16px_rgba(0,0,0,0.45)] sm:text-4xl lg:text-[42px]">
            Book Trusted Vendors for Your Event
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-sm font-normal text-slate-100 [text-shadow:0_1px_10px_rgba(0,0,0,0.45)] sm:text-base">
            Photographers, caterers, decorators, and venues across India.
          </p>

          <form
            onSubmit={handleHeroSearch}
            className="mx-auto mt-7 flex max-w-xl flex-col gap-1.5 rounded-2xl bg-white p-1.5 shadow-xl shadow-slate-950/30 sm:flex-row sm:items-center sm:gap-0 sm:rounded-full sm:p-1"
          >
            <div className="flex-1 px-3 sm:px-4">
              <select
                aria-label="Service type"
                value={searchProfession}
                onChange={(e) => setSearchProfession(e.target.value)}
                className="h-9 w-full bg-transparent text-xs font-medium text-slate-800 focus:outline-none sm:text-sm"
              >
                <option value="">All services</option>
                {VENDOR_PROFESSION_LIST.map((prof) => (
                  <option key={prof.key} value={prof.key}>
                    {prof.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex-1 border-t border-slate-200 px-3 pt-1.5 sm:border-t-0 sm:border-l sm:px-4 sm:pt-0">
              <input
                type="text"
                aria-label="City"
                value={searchCity}
                onChange={(e) => setSearchCity(e.target.value)}
                placeholder="Enter city"
                className="h-9 w-full bg-transparent text-xs font-medium text-slate-800 placeholder:font-normal placeholder:text-slate-400 focus:outline-none sm:text-sm"
              />
            </div>

            <button
              type="submit"
              className="h-9 shrink-0 rounded-xl bg-[#ad6d6d] px-6 text-xs font-semibold text-white transition hover:bg-[#995c5c] sm:rounded-full sm:text-sm"
            >
              Search
            </button>
          </form>
        </div>
      </section>

      <section
        id="categories"
        className="mx-auto max-w-7xl scroll-mt-16 px-4 py-16 sm:px-6 lg:px-8"
      >
        <div className="flex items-end justify-between gap-4">
          <h2 className="text-2xl font-semibold tracking-tight text-slate-950">
            Browse by Service
          </h2>
          <Link
            to="/vendors"
            className="text-sm font-medium text-slate-700 transition hover:text-slate-950"
          >
            View all →
          </Link>
        </div>

        <div className="mt-7 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {showcaseCards.map((item) => (
            <VendorCategoryCard
              key={item.key}
              professionKey={item.key}
              title={item.title}
              subtitle={item.subtitle}
              imageUrl={item.imageUrl}
              fallbackImage={item.fallbackImage}
              to={`/vendors?profession=${encodeURIComponent(item.key)}`}
              ctaLabel="Explore →"
            />
          ))}
        </div>
      </section>

      <section id="workflow" className="scroll-mt-16 border-t border-slate-200/80 bg-slate-50/70">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-semibold tracking-tight text-slate-950">
            How It Works
          </h2>

          <div className="mt-7 grid grid-cols-1 gap-5 md:grid-cols-3">
            {WORKFLOW_STEPS.map((item) => (
              <div key={item.step} className="rounded-xl border border-slate-200 bg-white p-6">
                <span className="text-xs font-semibold text-[#ad6d6d]">{item.step}</span>
                <h3 className="mt-2 text-base font-semibold text-slate-950">{item.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <VerticalShowcaseSlideshow />

      <section id="about" className="scroll-mt-16 border-t border-slate-200/80 bg-white">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-6">
            <div className="aspect-[4/3] overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
              <img
                src={celebrationEventImage}
                alt="Event celebration venue setup"
                className="h-full w-full object-cover"
              />
            </div>
          </div>

          <div className="lg:col-span-6">
            <p className="text-xs font-semibold tracking-wider text-[#ad6d6d] uppercase">
              About EventSaarthi
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">
              Simple event planning without the back-and-forth
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-slate-600">
              EventSaarthi brings verified photographers, caterers, decorators, and venues together
              so families and teams can compare real profiles, request quotes, and manage bookings
              in one place.
            </p>

            <div className="mt-6 grid grid-cols-1 gap-4 border-t border-slate-200 pt-6 sm:grid-cols-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-950">Verified Profiles</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Vendors reviewed before listing.
                </p>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-950">Direct Quotes</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Clear itemized pricing from vendors.
                </p>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-950">One Workspace</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Messages, bookings, and updates together.
                </p>
              </div>
            </div>

            <div className="mt-7">
              <Link
                to="/vendors"
                className="inline-block rounded-lg bg-[#ad6d6d] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#995c5c]"
              >
                Explore Vendors
              </Link>
            </div>
          </div>
        </div>
      </section>

      <Footer />
      <CallbackPopup />
    </div>
  );
}
