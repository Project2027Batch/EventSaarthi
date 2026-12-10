import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Clock,
  Headphones,
  Mail,
  Phone,
  Send,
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
  note: "Reach out for booking assistance, vendor onboarding, quote queries, or payment reconciliation.",
};

const INITIAL_FORM = {
  name: "",
  email: "",
  subject: "",
  message: "",
};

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
      `Thank you, ${trimmedName}. Your message regarding "${trimmedSubject}" has been received by our support team.`,
    );
    setShowToast(true);
    setForm(INITIAL_FORM);
  };

  return (
    <div className="min-h-screen bg-slate-50/70 text-slate-900">
      <Navbar />

      <header className="border-b border-slate-200/80 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
          <div className="max-w-2xl">
            <h1 className="text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
              Contact EventSaarthi
            </h1>
            <p className="mt-2.5 text-base leading-relaxed text-slate-600">
              We&apos;re here to help plan your perfect celebration
            </p>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          <aside className="rounded-2xl border border-[#B06E6A]/30 bg-white p-6 sm:p-8 lg:col-span-5">
            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#B06E6A] text-white">
                <Headphones className="h-5 w-5" strokeWidth={1.75} />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-950">{SUPPORT_INFO.title}</h2>
                <p className="text-xs font-medium text-[#B06E6A]">{SUPPORT_INFO.role}</p>
              </div>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-slate-600">{SUPPORT_INFO.note}</p>

            <div className="mt-6 space-y-3 border-t border-slate-100 pt-5 text-sm">
              <a
                href={`mailto:${SUPPORT_INFO.email}`}
                className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-slate-50/60 px-4 py-3 font-medium text-slate-800 transition hover:border-[#B06E6A]/40 hover:bg-[#FAF0F0]/50 hover:text-[#995c58]"
              >
                <Mail className="h-4 w-4 shrink-0 text-[#B06E6A]" strokeWidth={1.75} />
                <span className="truncate">{SUPPORT_INFO.email}</span>
              </a>

              <a
                href={`tel:${SUPPORT_INFO.phone.replace(/\s+/g, "")}`}
                className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-slate-50/60 px-4 py-3 font-medium text-slate-800 transition hover:border-[#B06E6A]/40 hover:bg-[#FAF0F0]/50 hover:text-[#995c58]"
              >
                <Phone className="h-4 w-4 shrink-0 text-[#B06E6A]" strokeWidth={1.75} />
                <span>{SUPPORT_INFO.phone}</span>
              </a>

              <div className="flex items-center gap-3 px-1 pt-1 text-xs text-slate-500">
                <Clock className="h-4 w-4 shrink-0 text-[#B06E6A]" strokeWidth={1.75} />
                <span>{SUPPORT_INFO.hours}</span>
              </div>
            </div>

            <div className="mt-6 rounded-xl border border-[#B06E6A]/20 bg-[#FAF0F0]/60 p-4 text-xs leading-relaxed text-slate-600">
              Event vendors requesting profile verification or portfolio updates can include their
              registered business name in the subject line.
            </div>
          </aside>

          <section
            aria-labelledby="contact-form-heading"
            className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 lg:col-span-7"
          >
            <h2
              id="contact-form-heading"
              className="text-xl font-bold tracking-tight text-slate-950 sm:text-2xl"
            >
              Send Us a Message
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Have a question about vendors, bookings, or onboarding? Write to us below.
            </p>

            <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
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
                  rows={5}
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
        </div>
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
