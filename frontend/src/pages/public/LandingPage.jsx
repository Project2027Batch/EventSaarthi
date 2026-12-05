import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Briefcase, MapPin, Search } from "lucide-react";
import celebrationEventImage from "../../assets/event-celebration.jpg";
import heroEventImage from "../../assets/hero-event.jpg";
import vendorBirthdayImage from "../../assets/vendor-birthday.jpg";
import vendorGuiderImage from "../../assets/vendor-guider.jpg";
import vendorPhotographerImage from "../../assets/vendor-photographer.jpg";
import Footer from "../../components/common/Footer";
import Navbar from "../../components/common/Navbar";
import { VENDOR_PROFESSION_LIST } from "../../constants/eventSaarthi";
import { catalogService } from "../../services/catalogService";

const PROFESSION_IMAGES = {
  Photographer: vendorPhotographerImage,
  Caterer: vendorBirthdayImage,
  Decorator: celebrationEventImage,
  Venue: heroEventImage,
  "Makeup Artist": vendorGuiderImage,
  Transportation: celebrationEventImage,
  DJ: vendorGuiderImage,
};

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Explore verified vendors",
    description:
      "Browse photographers, caterers, venues, decorators, makeup artists, DJs, and transport teams.",
  },
  {
    step: "02",
    title: "Enquire & negotiate quotes",
    description:
      "Send your event brief, compare itemized vendor quotes, and negotiate deliverables directly.",
  },
  {
    step: "03",
    title: "Book, pay & collaborate",
    description:
      "Confirm bookings with verified payment, chat in real time, and track event completion.",
  },
];

export default function LandingPage() {
  const navigate = useNavigate();

  const [searchCity, setSearchCity] = useState("");
  const [searchDate, setSearchDate] = useState("");
  const [searchProfession, setSearchProfession] = useState("");
  const [apiCategories, setApiCategories] = useState([]);

  const fetchCategories = useCallback(async () => {
    try {
      const response = await catalogService.getCategories();
      setApiCategories(Array.isArray(response) ? response : []);
    } catch {
      setApiCategories([]);
    }
  }, []);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  const showcaseCards = useMemo(() => {
    return VENDOR_PROFESSION_LIST.slice(0, 4).map((prof) => ({
      key: prof.key,
      title: prof.label,
      subtitle: prof.description,
      image: PROFESSION_IMAGES[prof.key] || celebrationEventImage,
      alt: `${prof.label} event services`,
    }));
  }, []);

  const handleHeroSearch = (event) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (searchCity.trim()) params.set("city", searchCity.trim());
    if (searchDate) params.set("date", searchDate);
    if (searchProfession) params.set("profession", searchProfession);
    const query = params.toString();
    navigate(`/vendors${query ? `?${query}` : ""}`);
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
            Discover verified photographers, caterers, venues, decorators, and event specialists.
          </p>

          <form
            onSubmit={handleHeroSearch}
            className="mx-auto mt-8 grid max-w-4xl grid-cols-1 divide-y divide-white/15 rounded-2xl border border-white/30 bg-slate-950/45 p-1.5 backdrop-blur-md md:grid-cols-12 md:divide-x md:divide-y-0"
          >
            <div className="flex items-center gap-2.5 px-4 py-3 md:col-span-4">
              <Briefcase className="h-4 w-4 shrink-0 text-white/70" strokeWidth={1.75} />
              <select
                aria-label="Vendor profession"
                value={searchProfession}
                onChange={(e) => setSearchProfession(e.target.value)}
                className="w-full bg-transparent text-sm font-medium text-white focus:outline-none"
              >
                <option value="" className="text-slate-900">
                  All vendor types
                </option>
                {VENDOR_PROFESSION_LIST.map((prof) => (
                  <option key={prof.key} value={prof.key} className="text-slate-900">
                    {prof.label}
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
                placeholder="City (e.g. Delhi, Mumbai)"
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
              Browse Vendor Disciplines
            </h2>
            <p className="mt-1.5 text-sm text-slate-500">
              Inspect verified vendor portfolios, multi-service packages, and availability.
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
          {showcaseCards.map((item) => (
            <Link
              key={item.key}
              to={`/vendors?profession=${encodeURIComponent(item.key)}`}
              className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs transition duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-lg"
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">
                <img
                  src={item.image}
                  alt={item.alt}
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.04]"
                />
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

        {apiCategories.length > 0 ? (
          <div className="mt-10 flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-500 uppercase">Catalog Categories:</span>
            {apiCategories.map((cat) => (
              <Link
                key={cat._id}
                to={`/vendors?categoryId=${cat._id}`}
                className="rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs font-medium text-slate-700 transition hover:border-slate-300 hover:bg-white"
              >
                {cat.name}
              </Link>
            ))}
          </div>
        ) : null}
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
