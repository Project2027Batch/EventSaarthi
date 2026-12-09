import { Link } from "react-router-dom";
import Footer from "../../components/common/Footer";
import Navbar from "../../components/common/Navbar";

const REFUND_SECTIONS = [
  {
    title: "1. How Bookings and Payments Work on EventSaarthi",
    body: [
      "When you accept an itemized quote from a vendor on EventSaarthi, a booking is created in 'Payment Pending' status. Your event date is confirmed only after payment is completed and verified through the integrated payment checkout (Razorpay in live environments, or mock verification mode during non-production testing).",
      "Once payment succeeds, the booking moves to 'Confirmed' status, and both the customer and vendor receive confirmation updates.",
    ],
  },
  {
    title: "2. Customer Cancellation Requests",
    body: [
      "Customers can request cancellation directly from their Bookings dashboard by providing a cancellation reason. How a cancellation is handled depends on the current payment and booking stage:",
    ],
    items: [
      "Unpaid bookings ('Payment Pending'): Cancelling a booking before any payment is made immediately marks the booking as 'Cancelled'. No refund is needed because no funds were collected.",
      "Paid bookings ('Confirmed' or 'In Progress'): Submitting a cancellation request places the booking into 'Cancellation Requested' status. A paid booking is not automatically refunded upon clicking cancel; instead, the request is reviewed by the vendor and platform administrators before any refund is approved and initiated.",
    ],
  },
  {
    title: "3. Vendor Cancellation or Quote Rejection",
    body: [
      "Before a quote is accepted, either party may decline or stop negotiation without any payment obligation.",
      "If a vendor is unable to fulfill a confirmed, paid booking or cancels due to unavoidable circumstances, the booking can be escalated through EventSaarthi support or platform administration for review and transition to 'Refund Pending' so a refund can be processed back through the payment gateway.",
    ],
  },
  {
    title: "4. Payment Failures and Duplicate Payments",
    body: [
      "If a payment attempt fails or is interrupted before signature verification, the payment record remains failed or pending and the booking stays unconfirmed.",
      "In the event a bank or payment app debits your account during a failed checkout or you accidentally complete a duplicate payment for the same booking, please contact EventSaarthi support immediately with your booking ID, payment reference, and transaction timestamp so we can verify the status with the payment gateway and assist with reconciliation or refund.",
    ],
  },
  {
    title: "5. Refund Eligibility, Review Process, and Timelines",
    body: [
      "EventSaarthi reviews refund requests on a case-by-case basis rather than applying fixed automated cancellation percentages. Eligibility depends on the booking stage, whether payment was verified, the deliverables agreed upon in the accepted quote, vendor preparation or incurred commitments, and the circumstances of the cancellation.",
    ],
    items: [
      "Step 1 — Submit Request: Cancel the booking from your Customer Bookings dashboard with a clear reason, or email support with your booking details.",
      "Step 2 — Review & Verification: Platform administrators and the vendor review the booking record, payment confirmation, and cancellation reason.",
      "Step 3 — Refund Initiation & Gateway Settlement: When a refund is approved, the booking transitions to 'Refund Pending' and the refund is issued through the payment provider. Once the gateway confirms settlement via webhook, the booking and payment records update to 'Refunded'.",
      "Processing Timelines: Actual credit timelines depend on payment gateway processing and your issuing bank or UPI/card provider's settlement schedule after the refund is initiated.",
    ],
  },
  {
    title: "6. Payment Gateway and Transaction Conditions",
    body: [
      "All online refunds are processed back through the payment gateway used for the original verified transaction and cannot be issued in cash or to unrelated accounts. Gateway processing conditions, bank clearing windows, and any agreed quote terms or non-refundable vendor commitments may affect the final refundable amount.",
    ],
  },
  {
    title: "7. Situations Where Refunds May Not Apply",
    body: [
      "A refund request may not be eligible in the following situations:",
    ],
    items: [
      "Bookings that were cancelled while still in 'Payment Pending' status with no successful payment recorded.",
      "Events already marked as 'Completed' where services have been delivered as agreed, unless a verified service non-delivery dispute is raised with support.",
      "Requests lacking a valid booking or verified payment transaction on EventSaarthi.",
      "Transactions completed outside the EventSaarthi platform where payment cannot be verified by our system.",
    ],
  },
  {
    title: "8. Contact Support for Refund Issues",
    body: [
      "If you need help with a cancellation request, failed payment, duplicate charge, or refund status, please contact our support team with your registered email and booking reference:",
      "Email: eventshaarthi@gmail.com | Phone / WhatsApp: +91 79030 63561 (Monday–Saturday, 10:00 AM – 7:00 PM IST).",
    ],
  },
];

export default function RefundPolicyPage() {
  return (
    <div className="min-h-screen bg-slate-50/70 text-slate-900">
      <Navbar />

      <header className="border-b border-slate-200/80 bg-white">
        <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-14 lg:px-8">
          <p className="text-xs font-semibold tracking-wider text-[#ad6d6d] uppercase">
            Bookings &amp; Payments
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
            Refund Policy
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600">
            This Refund Policy outlines how cancellations, payment failures, duplicate charges, and
            refund reviews work for bookings made on EventSaarthi.
          </p>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
        <article className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 md:p-10">
          <div className="divide-y divide-slate-200/80">
            {REFUND_SECTIONS.map((section) => (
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
              Want to review how we handle account and payment data?
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/privacy-policy"
                className="rounded-lg bg-[#ad6d6d] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#995c5c]"
              >
                View Privacy Policy
              </Link>
              <Link
                to="/vendors"
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                Explore Marketplace
              </Link>
            </div>
          </div>
        </article>
      </main>

      <Footer />
    </div>
  );
}
