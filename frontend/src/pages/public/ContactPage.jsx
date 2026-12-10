import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Clock,
  Headphones,
  Mail,
  MessageSquare,
  Phone,
  Send,
  User,
  X,
} from "lucide-react";
import Footer from "../../components/common/Footer";
import Navbar from "../../components/common/Navbar";

const SUPPORT_INFO = {
  title: "EventSaarthi Support",
  role: "Customer & Vendor Helpdesk",
  email: "eventsaarthi@gmail.com",
  phone: "+91 79030 63561",
  hours: "Mon – Sat · 10:00 AM – 7:00 PM IST",
  note: "For booking assistance, vendor onboarding, quote queries, or payment reconciliation.",
};

const TEAM_MEMBERS = [
  {
    name: "Raushan Kumar",
    role: "Core Project Team",
    email: "raushan.kumar@eventsaarthi.com",
    phone: "+91 98000 10101",
  },
  {
    name: "Suraj Kumar Shah",
    role: "Core Project Team",
    email: "suraj.shah@eventsaarthi.com",
    phone: "+91 98000 10102",
  },
  {
    name: "Nayan",
    role: "Core Project Team",
    email: "nayan@eventsaarthi.com",
    phone: "+91 98000 10103",
  },
  {
    name: "Omchandra",
    role: "Core Project Team",
    email: "omchandra@eventsaarthi.com",
    phone: "+91 98000 10104",
  },
  {
    name: "Krishna",
    role: "Core Project Team",
    email: "krishna@eventsaarthi.com",
    phone: "+91 98000 10105",
  },
];

const INITIAL_FORM = {
  name: "",
  email: "",
  subject: "",
  message: "",
};

function getInitials(name) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

export default function ContactPage() {
  const [form, setForm] = useState(INITIAL_FORM);
  const [submittedNotice, setSubmittedNotice] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [showToast, setShowToast] = useState(false);

  useEffect(() => {
    if (!showToast) return undefined;
    const timer = setTimeout(() => setShowToast(false), 5000);
    return () => clearTimeout(timer);
  }, [showToast]);

  const handleChange = (field) => (event) => {
    setForm((prev) => ({ ...prev, [field]: event.target.value }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    setErrorMessage("");
    setSubmittedNotice("");

    const trimmedName = form.name.trim();
    const trimmedEmail = form.email.trim();
    const trimmedSubject = form.subject.trim();
    const trimmedMessage = form.message.trim();

    if (!trimmedName || !trimmedEmail || !trimmedSubject || !trimmedMessage) {
      setErrorMessage("Please complete your name, email, subject, and message.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorMessage("Please enter a valid email address.");
      return;
    }

    setSubmittedNotice(
      `Thank you, ${trimmedName}. Your message regarding "${trimmedSubject}" has been received by our team.`,
    );
    setShowToast(true);
    setForm(INITIAL_FORM);
  };

  return (
    <div className="min-h-screen bg-slate-50/70 text-slate-900">
      <Navbar />

      <header className="border-b border-slate-200/80 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#B06E6A]/25 bg-[#FAF0F0] px-3 py-1 text-xs font-semibold tracking-wider text-[#B06E6A] uppercase">
              Get In Touch
            </span>
            <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
              Contact EventSaarthi
            </h1>
            <p className="mt-3 text-base leading-relaxed text-slate-600">
              We&apos;re here to help plan your perfect celebration
            </p>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-12 px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        <section aria-labelledby="directory-heading" className="space-y-6">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold tracking-wider text-[#B06E6A] uppercase">
                Reach Out Directly
              </p>
              <h2
                id="directory-heading"
                className="mt-1 text-2xl font-bold tracking-tight text-slate-950"
              >
                Team &amp; Support Directory
              </h2>
            </div>
            <p className="text-xs text-slate-500">
              Connect with our support desk or project team members directly.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <div className="flex flex-col justify-between rounded-2xl border border-[#B06E6A]/35 bg-gradient-to-br from-[#FAF0F0] via-white to-white p-6 shadow-xs">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#B06E6A] text-white shadow-xs">
                    <Headphones className="h-5 w-5" strokeWidth={1.75} />
                  </div>
                  <span className="rounded-full bg-[#B06E6A]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#995c58]">
                    Official Support
                  </span>
                </div>

                <h3 className="mt-4 text-base font-bold text-slate-950">{SUPPORT_INFO.title}</h3>
                <p className="mt-0.5 text-xs font-medium text-[#B06E6A]">{SUPPORT_INFO.role}</p>
                <p className="mt-2.5 text-xs leading-relaxed text-slate-600">{SUPPORT_INFO.note}</p>
              </div>

              <div className="mt-5 space-y-2 border-t border-[#B06E6A]/15 pt-4 text-xs">
                <a
                  href={`mailto:${SUPPORT_INFO.email}`}
                  className="flex items-center gap-2 font-medium text-slate-700 transition hover:text-[#B06E6A]"
                >
                  <Mail className="h-3.5 w-3.5 shrink-0 text-[#B06E6A]" strokeWidth={1.75} />
                  <span className="truncate">{SUPPORT_INFO.email}</span>
                </a>
                <a
                  href={`tel:${SUPPORT_INFO.phone.replace(/\s+/g, "")}`}
                  className="flex items-center gap-2 font-medium text-slate-700 transition hover:text-[#B06E6A]"
                >
                  <Phone className="h-3.5 w-3.5 shrink-0 text-[#B06E6A]" strokeWidth={1.75} />
                  <span>{SUPPORT_INFO.phone}</span>
                </a>
                <p className="flex items-center gap-2 text-slate-500">
                  <Clock className="h-3.5 w-3.5 shrink-0 text-[#B06E6A]" strokeWidth={1.75} />
                  <span>{SUPPORT_INFO.hours}</span>
                </p>
              </div>
            </div>

            {TEAM_MEMBERS.map((member) => (
              <div
                key={member.name}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 transition hover:border-[#B06E6A]/40 hover:shadow-sm"
              >
                <div>
                  <div className="flex items-center gap-3.5">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FAF0F0] text-sm font-bold text-[#B06E6A] ring-1 ring-[#B06E6A]/20">
                      {getInitials(member.name)}
                    </div>
                    <div className="min-w-0">
                      <h3 className="truncate text-base font-semibold text-slate-950">
                        {member.name}
                      </h3>
                      <p className="text-xs font-medium text-slate-500">{member.role}</p>
                    </div>
                  </div>
                </div>

                <div className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-xs">
                  <a
                    href={`mailto:${member.email}`}
                    className="flex items-center gap-2 text-slate-700 transition hover:text-[#B06E6A]"
                  >
                    <Mail className="h-3.5 w-3.5 shrink-0 text-[#B06E6A]" strokeWidth={1.75} />
                    <span className="truncate">{member.email}</span>
                  </a>
                  <a
                    href={`tel:${member.phone.replace(/\s+/g, "")}`}
                    className="flex items-center gap-2 text-slate-700 transition hover:text-[#B06E6A]"
                  >
                    <Phone className="h-3.5 w-3.5 shrink-0 text-[#B06E6A]" strokeWidth={1.75} />
                    <span>{member.phone}</span>
                  </a>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section
          aria-labelledby="contact-form-heading"
          className="grid grid-cols-1 gap-8 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 lg:grid-cols-12"
        >
          <div className="space-y-4 lg:col-span-5">
            <p className="text-xs font-semibold tracking-wider text-[#B06E6A] uppercase">
              Direct Inquiry
            </p>
            <h2
              id="contact-form-heading"
              className="text-2xl font-bold tracking-tight text-slate-950"
            >
              Send Us a Message
            </h2>
            <p className="text-sm leading-relaxed text-slate-600">
              Have a question about finding the right vendor, setting up your business workspace, or
              managing an upcoming booking? Write to us and our team will get back to you promptly.
            </p>

            <div className="space-y-3 rounded-xl border border-[#B06E6A]/20 bg-[#FAF0F0]/60 p-4 text-xs text-slate-700">
              <div className="flex items-start gap-2.5">
                <MessageSquare
                  className="mt-0.5 h-4 w-4 shrink-0 text-[#B06E6A]"
                  strokeWidth={1.75}
                />
                <p>
                  For urgent event-day support, reach us directly at{" "}
                  <a
                    href={`mailto:${SUPPORT_INFO.email}`}
                    className="font-semibold text-[#995c58] underline-offset-2 hover:underline"
                  >
                    {SUPPORT_INFO.email}
                  </a>{" "}
                  or call <span className="font-semibold">{SUPPORT_INFO.phone}</span>.
                </p>
              </div>
              <div className="flex items-start gap-2.5">
                <User className="mt-0.5 h-4 w-4 shrink-0 text-[#B06E6A]" strokeWidth={1.75} />
                <p>
                  Event vendors looking to get verified faster can include their registered business
                  name in the subject line.
                </p>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-4 lg:col-span-7">
            {errorMessage ? (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700"
              >
                {errorMessage}
              </div>
            ) : null}

            {submittedNotice ? (
              <div
                role="status"
                className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>{submittedNotice}</span>
              </div>
            ) : null}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="contact-name" className="block text-xs font-semibold text-slate-700">
                  Name
                </label>
                <input
                  id="contact-name"
                  type="text"
                  required
                  value={form.name}
                  onChange={handleChange("name")}
                  placeholder="Your full name"
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#B06E6A] focus:ring-2 focus:ring-[#B06E6A]/15 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="contact-email"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Email
                </label>
                <input
                  id="contact-email"
                  type="email"
                  required
                  value={form.email}
                  onChange={handleChange("email")}
                  placeholder="you@example.com"
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#B06E6A] focus:ring-2 focus:ring-[#B06E6A]/15 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="contact-subject"
                className="block text-xs font-semibold text-slate-700"
              >
                Subject
              </label>
              <input
                id="contact-subject"
                type="text"
                required
                value={form.subject}
                onChange={handleChange("subject")}
                placeholder="How can we help with your celebration?"
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#B06E6A] focus:ring-2 focus:ring-[#B06E6A]/15 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="contact-message"
                className="block text-xs font-semibold text-slate-700"
              >
                Message
              </label>
              <textarea
                id="contact-message"
                rows={4}
                required
                value={form.message}
                onChange={handleChange("message")}
                placeholder="Share your event details, questions, or feedback..."
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#B06E6A] focus:ring-2 focus:ring-[#B06E6A]/15 focus:outline-none"
              />
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#B06E6A] px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#995c58]"
              >
                <Send className="h-4 w-4" strokeWidth={1.75} />
                <span>Send Message</span>
              </button>
            </div>
          </form>
        </section>
      </main>

      {showToast ? (
        <div
          role="status"
          aria-live="polite"
          className="fixed right-5 bottom-5 z-50 flex max-w-sm items-start gap-3 rounded-xl border border-[#B06E6A]/30 bg-white p-4 shadow-xl"
        >
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#B06E6A]" strokeWidth={1.75} />
          <div className="min-w-0 flex-1 text-xs">
            <p className="font-semibold text-slate-950">Message sent</p>
            <p className="mt-0.5 text-slate-600">
              Thanks for reaching out to EventSaarthi. We&apos;ll reply shortly.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowToast(false)}
            aria-label="Dismiss notification"
            className="rounded p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : null}

      <Footer />
    </div>
  );
}
