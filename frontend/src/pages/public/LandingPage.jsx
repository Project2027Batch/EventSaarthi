import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Briefcase,
  MapPin,
  Search,
} from "lucide-react";
import celebrationEventImage from "../../assets/event-celebration.jpg";
import heroEventImage from "../../assets/hero-event.jpg";
import vendorBirthdayImage from "../../assets/vendor-birthday.jpg";
import vendorGuiderImage from "../../assets/vendor-guider.jpg";
import vendorPhotographerImage from "../../assets/vendor-photographer.jpg";
import Footer from "../../components/common/Footer";
import Navbar from "../../components/common/Navbar";
import { VENDOR_SPECIALIZATION_LIST } from "../../constants/eventSaarthi";
import { userService } from "../../services/userService";

const DISCIPLINE_SHOWCASE = [
  {
    key: "photographer_videographer",
    title: "Photographer & Videographer",
    subtitle: "Event coverage, candid reels, and studio deliverable kits.",
    image: vendorPhotographerImage,
    alt: "Photographer holding a DSLR camera capturing an event",
  },
  {
    key: "birthday_party",
    title: "Birthday Party Vendor",
    subtitle: "Themed setups, celebration cakes, and guest-tier packages.",
    image: vendorBirthdayImage,
    alt: "Birthday celebration cake with lit candles",
  },
  {
    key: "event_organizer",
    title: "Event Organizer (Full-Service)",
    subtitle: "End-to-end production, decor, and multi-vendor coordination.",
    image: celebrationEventImage,
    alt: "Illuminated reception hall with floral centerpieces",
  },
  {
    key: "event_guider",
    title: "Event Guider / Coordinator",
    subtitle: "On-ground stage hosting, guest routing, and flow control.",
    image: vendorGuiderImage,
    alt: "Event coordinator guiding guests on stage with a microphone",
  },
];

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Explore portfolios",
    description: "Browse event reference photos and vendor packages by specialization.",
  },
  {
    step: "02",
    title: "Compare providers",
    description: "Inspect deliverables, operating city, and transparent pricing.",
  },
  {
    step: "03",
    title: "Book your specialist",
    description: "Request availability and track confirmations in one place.",
  },
];

export default function LandingPage() {
  const navigate = useNavigate();

  const [searchCity, setSearchCity] = useState("");
  const [searchDate, setSearchDate] = useState("");
  const [searchCategory, setSearchCategory] = useState("");
  const [apiCategories, setApiCategories] = useState([]);

  const fetchCategories = useCallback(async () => {
    try {
      const response = await userService.getServiceCategories();
      const list = Array.isArray(response)
        ? response
        : Array.isArray(response?.categories)
          ? response.categories
          : [];
      setApiCategories(list);
    } catch {
      setApiCategories([]);
    }
  }, []);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  const portfolioCategories = useMemo(() => {
    const apiMap = new Map(
      apiCategories.map((cat) => [
        cat.slug || cat.key || cat._id || cat.name,
        cat,
      ]),
    );

    const primaryCards = DISCIPLINE_SHOWCASE.map((item) => {
      const live = apiMap.get(item.key);
      return {
        ...item,
        vendorCount: live?.vendorCount,
      };
    });

    const knownKeys = new Set(DISCIPLINE_SHOWCASE.map((item) => item.key));
    const extraCards = apiCategories
      .filter((cat) => {
        const key = cat.slug || cat.key || cat._id || cat.name;
        return key && !knownKeys.has(key);
      })
      .map((cat) => ({
        key: cat.slug || cat.key || cat._id || cat.name,
        title: cat.name || cat.label,
        subtitle: cat.description || "Verified event specialists and service packages.",
        image: celebrationEventImage,
        alt: cat.name || "Event service category",
        vendorCount: cat.vendorCount,
      }));

    return [...primaryCards, ...extraCards];
  }, [apiCategories]);

  const handleHeroSearch = (event) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (searchCity.trim()) params.set("city", searchCity.trim());
    if (searchDate) params.set("date", searchDate);
    const query = params.toString();
    const basePath = searchCategory
      ? `/vendors/${encodeURIComponent(searchCategory)}`
      : "/vendors";
    navigate(`${basePath}${query ? `?${query}` : ""}`);
  };

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <Navbar />

      <section className="relative flex min-h-[560px] w-full items-center overflow-hidden bg-slate-950 sm:min-h-[620px]">
        <img
          src={heroEventImage}
          alt="Curated event hall prepared with warm ambient lighting and floral arrangements"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-slate-950/65 via-slate-950/55 to-slate-950/80" />

        <div className="relative z-10 mx-auto w-full max-w-5xl px-4 py-16 text-center sm:px-6">
          <h1 className="text-3xl font-semibold tracking-[-0.02em] text-white sm:text-[44px] sm:leading-tight">
            Every event, seamlessly arranged.
          </h1>
          <p className="mt-3 text-sm font-normal text-white/85 sm:text-base">
            Discover verified photographers, planners, and coordinators.
          </p>

          <form
            onSubmit={handleHeroSearch}
            className="mx-auto mt-8 grid max-w-4xl grid-cols-1 divide-y divide-white/15 rounded-2xl border border-white/30 bg-slate-950/45 p-1.5 backdrop-blur-md md:grid-cols-12 md:divide-x md:divide-y-0"
          >
            <div className="flex items-center gap-2.5 px-4 py-3 md:col-span-4">
              <Briefcase className="h-4 w-4 shrink-0 text-white/70" strokeWidth={1.75} />
              <select
                aria-label="Service category"
                value={searchCategory}
                onChange={(e) => setSearchCategory(e.target.value)}
                className="w-full bg-transparent text-sm font-medium text-white focus:outline-none"
              >
                <option value="" className="text-slate-900">
                  All categories
                </option>
                {(apiCategories.length > 0
                  ? apiCategories.map((c) => ({
                      key: c.slug || c.key || c.name,
                      label: c.name || c.label,
                    }))
                  : VENDOR_SPECIALIZATION_LIST.map((s) => ({
                      key: s.key,
                      label: s.label,
                    }))
                ).map((opt) => (
                  <option key={opt.key} value={opt.key} className="text-slate-900">
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2.5 px-4 py-3 md:col-span-3">
              <MapPin className="h-4 w-4 shrink-0 text-white/70" strokeWidth={1.75} />
              <input
                type="text"
                aria-label="Event city"
                value={searchCity}
                onChange={(e) => setSearchCity(e.target.value)}
                placeholder="City"
                className="w-full bg-transparent text-sm text-white placeholder:text-white/65 focus:outline-none"
              />
            </div>

            <div className="flex items-center px-4 py-3 md:col-span-3">
              <input
                type="date"
                aria-label="Event date"
                value={searchDate}
                onChange={(e) => setSearchDate(e.target.value)}
                className="w-full bg-transparent text-sm text-white [color-scheme:dark] focus:outline-none"
              />
            </div>

            <div className="p-1 md:col-span-2">
              <button
                type="submit"
                className="inline-flex h-full w-full items-center justify-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-slate-100"
              >
                <Search className="h-4 w-4" strokeWidth={1.75} />
                <span>Search</span>
              </button>
            </div>
          </form>
        </div>
      </section>

      <section id="categories" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
              Browse Vendor Portfolios
            </h2>
            <p className="mt-1.5 text-sm text-slate-500">
              Select a category to inspect vendor portfolios, event reference photos, and service packages.
            </p>
          </div>
          <Link
            to="/vendors"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-800 transition hover:text-slate-950"
          >
            View all vendors
            <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {portfolioCategories.map((item) => (
            <Link
              key={item.key}
              to={`/vendors/${encodeURIComponent(item.key)}`}
              className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs transition duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-lg"
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">
                <img
                  src={item.image}
                  alt={item.alt}
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.04]"
                />
                {typeof item.vendorCount === "number" ? (
                  <span className="absolute top-3 right-3 rounded-full bg-white/95 px-2.5 py-0.5 text-[11px] font-semibold text-slate-800 shadow-xs">
                    {item.vendorCount} vendors
                  </span>
                ) : null}
              </div>
              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <h3 className="text-base font-semibold text-slate-950 group-hover:text-indigo-600">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                    {item.subtitle}
                  </p>
                </div>
                <div className="mt-5 flex items-center gap-1.5 border-t border-slate-100 pt-3.5 text-xs font-semibold text-slate-900 group-hover:text-indigo-600">
                  <span>Explore vendors</span>
                  <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" strokeWidth={1.75} />
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section id="workflow" className="border-t border-slate-200/80 bg-slate-50/70">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
            How it works
          </h2>

          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
            {WORKFLOW_STEPS.map((item) => (
              <div
                key={item.step}
                className="rounded-2xl border border-slate-200/90 bg-white p-7"
              >
                <span className="text-xs font-semibold text-slate-400">{item.step}</span>
                <h3 className="mt-3 text-base font-semibold text-slate-950">{item.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-500">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
