import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Briefcase, Check, ChevronDown, MapPin, Search } from "lucide-react";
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
  const [professionOpen, setProfessionOpen] = useState(false);
  const [apiCategories, setApiCategories] = useState([]);
  const professionDropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        professionDropdownRef.current &&
        !professionDropdownRef.current.contains(event.target)
      ) {
        setProfessionOpen(false);
      }
    };
    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setProfessionOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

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

  const selectedProfessionLabel = useMemo(() => {
    if (!searchProfession) return "All vendor types";
    const match = VENDOR_PROFESSION_LIST.find((prof) => prof.key === searchProfession);
    return match ? match.label : "All vendor types";
  }, [searchProfession]);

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
            className="mx-auto mt-8 grid max-w-4xl grid-cols-1 divide-y divide-white/15 rounded-2xl border border-white/25 bg-[var(--es-navy)]/55 p-1.5 shadow-2xl backdrop-blur-md md:grid-cols-12 md:divide-x md:divide-y-0"
          >
            <div ref={professionDropdownRef} className="relative flex items-center md:col-span-4">
              <button
                type="button"
                aria-label="Vendor profession"
                aria-haspopup="listbox"
                aria-expanded={professionOpen}
                onClick={() => setProfessionOpen((prev) => !prev)}
                className="flex w-full items-center justify-between gap-2.5 rounded-xl px-4 py-3 text-left text-sm font-medium text-white transition hover:bg-white/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--es-indigo)]"
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <Briefcase className="h-4 w-4 shrink-0 text-[var(--es-gold)]" strokeWidth={1.75} />
                  <span className="truncate">{selectedProfessionLabel}</span>
                </span>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-white/70 transition-transform duration-200 ${
                    professionOpen ? "rotate-180 text-white" : ""
                  }`}
                  strokeWidth={1.75}
                />
              </button>

              {professionOpen ? (
                <ul
                  role="listbox"
                  aria-label="Vendor profession options"
                  className="absolute top-full left-0 z-30 mt-2.5 w-full min-w-[220px] overflow-hidden rounded-xl border border-white/20 bg-[#0F172A]/95 p-1.5 text-left shadow-2xl backdrop-blur-xl"
                >
                  <li role="option" aria-selected={searchProfession === ""}>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchProfession("");
                        setProfessionOpen(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm transition ${
                        searchProfession === ""
                          ? "bg-[var(--es-indigo)] font-medium text-white"
                          : "text-slate-200 hover:bg-white/10 hover:text-white"
                      }`}
                    >
                      <span>All vendor types</span>
                      {searchProfession === "" ? (
                        <Check className="h-3.5 w-3.5 text-[var(--es-gold)]" strokeWidth={2.25} />
                      ) : null}
                    </button>
                  </li>
                  {VENDOR_PROFESSION_LIST.map((prof) => {
                    const isSelected = searchProfession === prof.key;
                    return (
                      <li key={prof.key} role="option" aria-selected={isSelected}>
                        <button
                          type="button"
                          onClick={() => {
                            setSearchProfession(prof.key);
                            setProfessionOpen(false);
                          }}
                          className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm transition ${
                            isSelected
                              ? "bg-[var(--es-indigo)] font-medium text-white"
                              : "text-slate-200 hover:bg-white/10 hover:text-white"
                          }`}
                        >
                          <span>{prof.label}</span>
                          {isSelected ? (
                            <Check className="h-3.5 w-3.5 text-[var(--es-gold)]" strokeWidth={2.25} />
                          ) : null}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              ) : null}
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
                className="inline-flex h-full w-full items-center justify-center gap-2 rounded-xl bg-[var(--es-indigo)] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[var(--es-indigo-hover)]"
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
            <h2 className="text-2xl font-bold tracking-tight text-[var(--es-navy)] sm:text-3xl">
              Browse Vendor Disciplines
            </h2>
            <p className="mt-1.5 text-sm text-[var(--es-slate)]">
              Inspect verified vendor portfolios, multi-service packages, and availability.
            </p>
          </div>
          <Link
            to="/vendors"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--es-indigo)] transition hover:text-[var(--es-indigo-hover)]"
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
                  <h3 className="text-base font-semibold text-[var(--es-navy)] transition group-hover:text-[var(--es-indigo)]">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--es-slate)]">
                    {item.subtitle}
                  </p>
                </div>
                <div className="mt-5 flex items-center gap-1.5 border-t border-slate-100 pt-3.5 text-xs font-semibold text-[var(--es-navy)] transition group-hover:text-[var(--es-indigo)]">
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
                className="rounded-full border border-slate-200 bg-[var(--es-surface)] px-3.5 py-1.5 text-xs font-medium text-slate-700 transition hover:border-[var(--es-indigo)]/40 hover:bg-indigo-50/60 hover:text-[var(--es-indigo)]"
              >
                {cat.name}
              </Link>
            ))}
          </div>
        ) : null}
      </section>

      <section id="workflow" className="border-t border-slate-200/80 bg-[var(--es-surface)]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-bold tracking-tight text-[var(--es-navy)] sm:text-3xl">
            How it works
          </h2>

          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
            {WORKFLOW_STEPS.map((item) => (
              <div
                key={item.step}
                className="rounded-2xl border border-slate-200/90 bg-white p-7 transition hover:border-indigo-200/80 hover:shadow-xs"
              >
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/70 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                  <span className="h-1.5 w-1.5 rounded-full bg-[var(--es-gold)]" />
                  Step {item.step}
                </span>
                <h3 className="mt-3 text-base font-semibold text-[var(--es-navy)]">{item.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[var(--es-slate)]">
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
