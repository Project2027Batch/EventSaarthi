import { Link } from "react-router-dom";
import celebrationEventImage from "../../assets/event-celebration.jpg";
import Footer from "../../components/common/Footer";
import Navbar from "../../components/common/Navbar";
import { USER_ROLES } from "../../constants/eventSaarthi";

const PLATFORM_PILLARS = [
  {
    title: "Structured Vendor Discovery",
    description:
      "Search and filter event service providers by city, service category, vendor type, rating, pricing, and date availability without sifting through unverified listings.",
  },
  {
    title: "Side-by-Side Comparison",
    description:
      "Review business profiles, service packages, deliverables, experience, and customer feedback in one consistent format before reaching out.",
  },
  {
    title: "Direct Enquiries & Itemized Quotes",
    description:
      "Send clear event requirements including dates, venue city, and guest counts, then receive itemized quotations and negotiate deliverables directly.",
  },
  {
    title: "Integrated Booking & Messaging",
    description:
      "Move smoothly from accepted quote to payment confirmation and real-time conversations with all booking updates organized in one dashboard.",
  },
];

const VENDOR_BENEFITS = [
  {
    title: "Showcase Services & Packages",
    description:
      "Publish structured service packages with transparent pricing, durations, deliverables, and portfolio media so customers understand your offering upfront.",
  },
  {
    title: "Multi-Profession Workspaces",
    description:
      "Manage dedicated operational workspaces tailored to Photography, Catering, Decoration, Venues, DJs, and Transportation from a single vendor account.",
  },
  {
    title: "Lead Pipeline & Calendar Control",
    description:
      "Respond to incoming customer enquiries with itemized quotes, handle quote revisions, track confirmed bookings, and block unavailable dates.",
  },
];

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-slate-50/70 text-slate-900">
      <Navbar />

      <section className="border-b border-slate-200/80 bg-white">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-7">
            <p className="text-xs font-semibold tracking-wider text-[#ad6d6d] uppercase">
              About EventSaarthi
            </p>
            <h1 className="mt-2.5 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
              Making event vendor discovery and booking clear, structured, and reliable.
            </h1>
            <p className="mt-4 text-base leading-relaxed text-slate-600">
              EventSaarthi is an event vendor discovery and booking platform built to connect
              individuals, families, and event organizers with verified event service providers
              across core categories including venues, catering, decoration, photography,
              entertainment and DJ services, and transportation.
            </p>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              From early vendor exploration to itemized quotations, confirmed payments, and
              real-time coordination, EventSaarthi brings the entire event hiring workflow into one
              unified workspace.
            </p>

            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                to="/vendors"
                className="rounded-lg bg-[#ad6d6d] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#995c5c]"
              >
                Explore Marketplace
              </Link>
              <Link
                to={`/register?role=${USER_ROLES.VENDOR}`}
                className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-50"
              >
                Partner as a Vendor
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="aspect-[4/3] overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 shadow-sm">
              <img
                src={celebrationEventImage}
                alt="Prepared event venue with warm lighting and floral table setup"
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-6xl space-y-12 px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-7 sm:p-8">
            <p className="text-xs font-semibold tracking-wider text-[#ad6d6d] uppercase">
              Why We Built EventSaarthi
            </p>
            <h2 className="mt-2 text-xl font-bold tracking-tight text-slate-950">
              Solving fragmented event planning
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              Planning a wedding, reception, birthday celebration, or corporate gathering typically
              requires coordinating several independent vendors at the same time. Hosts often spend
              days chasing scattered phone numbers, repeating their event details, and trying to
              compare inconsistent verbal quotes without knowing availability or deliverables upfront.
            </p>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              EventSaarthi was created to replace that fragmented process with a structured digital
              marketplace where customers and vendors work from shared event briefs, transparent
              service packages, documented quotes, and clear booking stages.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-7 sm:p-8">
            <p className="text-xs font-semibold tracking-wider text-[#ad6d6d] uppercase">
              Mission &amp; Vision
            </p>
            <h2 className="mt-2 text-xl font-bold tracking-tight text-slate-950">
              Built for transparency and convenience
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              <strong>Our Mission:</strong> To give event hosts a dependable place to discover,
              evaluate, and book event professionals with clear expectations around scope, pricing,
              and schedule—while equipping vendors with practical tools to grow and manage their
              operations.
            </p>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              <strong>Our Vision:</strong> An event services ecosystem where every enquiry, quote
              revision, booking confirmation, and customer review happens transparently, reducing
              miscommunication and saving time for both families and service businesses.
            </p>
          </div>
        </section>

        <section className="space-y-6">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wider text-[#ad6d6d] uppercase">
              For Customers
            </p>
            <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-950">
              How EventSaarthi helps hosts plan with confidence
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Whether you are organizing an intimate gathering or a multi-day celebration, your
              customer dashboard keeps event plans, vendor shortlists, enquiries, quotes, and
              messages organized together.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {PLATFORM_PILLARS.map((item) => (
              <div
                key={item.title}
                className="rounded-2xl border border-slate-200 bg-white p-6"
              >
                <h3 className="text-base font-semibold text-slate-950">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.description}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-6">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-wider text-[#ad6d6d] uppercase">
              For Event Vendors
            </p>
            <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-950">
              Helping service businesses showcase and manage bookings
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Event businesses frequently offer more than one service. EventSaarthi supports
              verified vendor profiles, package publishing, and dedicated workspaces so teams can
              present their work professionally and respond quickly to qualified enquiries.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {VENDOR_BENEFITS.map((item) => (
              <div
                key={item.title}
                className="rounded-2xl border border-slate-200 bg-white p-6"
              >
                <h3 className="text-base font-semibold text-slate-950">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.description}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-7 sm:p-9">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold tracking-wider text-[#ad6d6d] uppercase">
                Our Commitment
              </p>
              <h2 className="mt-1.5 text-xl font-bold tracking-tight text-slate-950">
                Verification, clarity, and direct communication
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                Vendor profiles undergo administrative verification review before appearing in the
                verified marketplace, and completed bookings allow customers to leave authentic
                reviews. Our goal is to keep every step—from discovery to event day—straightforward
                and accountable.
              </p>
            </div>

            <div className="flex shrink-0 flex-wrap gap-3">
              <Link
                to="/vendors"
                className="rounded-lg bg-[#ad6d6d] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#995c5c]"
              >
                Browse Vendors
              </Link>
              <Link
                to="/refund-policy"
                className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                Read Refund Policy
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
