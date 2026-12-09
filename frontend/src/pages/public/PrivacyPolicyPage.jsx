import { Link } from "react-router-dom";
import Footer from "../../components/common/Footer";
import Navbar from "../../components/common/Navbar";

const PRIVACY_SECTIONS = [
  {
    title: "1. Information We Collect",
    body: [
      "EventSaarthi collects only the information needed to operate user accounts, support event discovery, and coordinate enquiries and bookings between customers and event vendors.",
    ],
    items: [
      "Account and authentication details: Full name, email address, optional phone number, optional city, profile avatar URL, account role (Customer, Vendor, or Admin), and securely hashed passwords.",
      "Customer profile and planning data: Preferred cities, preferred event types, saved addresses, saved event plans (title, event type, target date, city, guest count, budget, and notes), and favorite vendor shortlists.",
      "Vendor business and workspace data: Business name, selected vendor categories, business address and city, optional coordinates, years of experience, business description, verification documents, portfolio images, availability calendar dates, service packages, and profession-specific workspace records.",
      "Enquiries, bookings, communications, and reviews: Event enquiry details, itemized quotes and negotiation notes, booking status records, payment order references, in-app conversation messages, notifications, and post-booking ratings and reviews.",
      "Callback request submissions: Contact details submitted through the callback form, including name, phone number, optional email, event type, city, preferred callback time, and notes.",
    ],
  },
  {
    title: "2. How We Use Your Information",
    body: [
      "Information collected on EventSaarthi is used strictly to deliver and maintain marketplace functionality:",
    ],
    items: [
      "Registering accounts, authenticating sign-ins, managing active sessions, and enforcing role-based access control.",
      "Displaying verified vendor profiles, service packages, availability, and customer reviews on the marketplace.",
      "Routing customer enquiries to selected vendors and supporting quote creation, negotiation, booking confirmation, and real-time chat.",
      "Processing booking payment orders, verifying payment confirmations, and handling cancellation or refund status updates.",
      "Reviewing vendor verification submissions, moderating platform activity, recording administrative governance audit logs, and responding to support or callback requests.",
    ],
  },
  {
    title: "3. Information Shared Between Users and With Third Parties",
    body: [
      "EventSaarthi shares specific details only where necessary to connect customers and vendors or to run core platform services:",
    ],
    items: [
      "Public marketplace visibility: Verified vendor business profiles, service categories, city, experience, packages, portfolio media, and customer review ratings and comments are visible to visitors browsing the marketplace.",
      "Customer and vendor coordination: When a customer sends an enquiry, negotiates a quote, or confirms a booking, relevant contact details (such as name, email, and phone number) and event details (date, location, guest count, and requirements) are shared with that vendor, and vendor business details are visible to the customer to fulfill the event.",
      "Payment processing: When online payments are enabled, order and verification requests are processed through Razorpay. EventSaarthi stores payment order identifiers, transaction IDs, amounts, status, and refund metadata rather than raw card numbers, CVV codes, or banking PINs.",
      "Media and infrastructure providers: Uploaded avatars, verification documents, and portfolio or showcase media may be stored through configured cloud object storage providers (such as Amazon S3 or Cloudinary), and application data is persisted in MongoDB.",
    ],
  },
  {
    title: "4. Data Storage, Security Measures, and Retention",
    body: [
      "EventSaarthi implements technical safeguards appropriate to our application architecture to protect account and transaction records:",
    ],
    items: [
      "Passwords are stored as salted cryptographic hashes (bcryptjs) and never in plain text.",
      "Refresh tokens are stored as SHA-256 hashes on the server and rotated when refreshed or cleared on sign-out.",
      "Protected API routes and real-time WebSocket connections validate signed JSON Web Tokens (JWTs) and enforce role-based authorization.",
      "Access to administrative moderation, vendor verification review, and audit logs is restricted to authorized platform administrator accounts.",
      "We retain account, enquiry, quote, booking, payment, and audit records for as long as your account remains active or as needed to maintain accurate transaction history and resolve booking or payment disputes.",
    ],
  },
  {
    title: "5. Browser Storage, Cookies, and Session Handling",
    body: [
      "EventSaarthi does not use HTTP cookies to store authentication tokens.",
      "Instead, the web application uses browser localStorage to maintain your active sign-in session (access token, refresh token, and basic signed-in user profile details) and, if you check 'Remember me' on the login screen, to pre-fill your email address on future visits. Signing out clears your stored session tokens from localStorage and invalidates your active refresh token on the server.",
    ],
  },
  {
    title: "6. Your Rights and Options",
    body: [
      "You retain control over the personal and business details you provide on EventSaarthi:",
    ],
    items: [
      "Profile updates: Customers and vendors can review and update their name, phone number, city, avatar, event plans, favorites, packages, and vendor profile details directly inside their respective dashboards.",
      "Account access and deletion requests: Automated self-service account deletion is not currently available inside the dashboard. To request correction, export, or deletion of your account data, please contact EventSaarthi support using the details below.",
    ],
  },
  {
    title: "7. Contact Us Regarding Privacy",
    body: [
      "If you have questions about this Privacy Policy, how your information is handled, or would like to submit a data access or deletion request, please reach out to our support team:",
      "Email: eventshaarthi@gmail.com | Phone / WhatsApp: +91 79030 63561 (Monday–Saturday, 10:00 AM – 7:00 PM IST).",
    ],
  },
];

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-slate-50/70 text-slate-900">
      <Navbar />

      <header className="border-b border-slate-200/80 bg-white">
        <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-14 lg:px-8">
          <p className="text-xs font-semibold tracking-wider text-[#ad6d6d] uppercase">
            Legal &amp; Privacy
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
            Privacy Policy
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600">
            This Privacy Policy explains what information EventSaarthi collects from customers,
            event vendors, and visitors, how that information is used and shared to facilitate event
            bookings, and the options available to manage your data.
          </p>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
        <article className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 md:p-10">
          <div className="divide-y divide-slate-200/80">
            {PRIVACY_SECTIONS.map((section) => (
              <section key={section.title} className="py-7 first:pt-0 last:pb-0">
                <h2 className="text-lg font-bold tracking-tight text-slate-950">{section.title}</h2>
                {section.body?.map((paragraph) => (
                  <p
                    key={paragraph}
                    className="mt-3 text-sm leading-relaxed text-slate-600"
                  >
                    {paragraph}
                  </p>
                ))}
                {section.items ? (
                  <ul className="mt-4 list-disc space-y-2.5 pl-5 text-sm leading-relaxed text-slate-600">
                    {section.items.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                ) : null}
              </section>
            ))}
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200/80 pt-6 text-sm">
            <p className="text-slate-600">
              Looking for cancellation or payment refund details?
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/refund-policy"
                className="rounded-lg bg-[#ad6d6d] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#995c5c]"
              >
                View Refund Policy
              </Link>
              <Link
                to="/about"
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                About EventSaarthi
              </Link>
            </div>
          </div>
        </article>
      </main>

      <Footer />
    </div>
  );
}
