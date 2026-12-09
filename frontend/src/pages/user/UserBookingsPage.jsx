import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  CheckCircle2,
  ClipboardList,
  CreditCard,
  MessageSquare,
  Star,
  XCircle,
} from "lucide-react";
import DataTable from "../../components/common/DataTable";
import EmptyState from "../../components/common/EmptyState";
import ErrorState from "../../components/common/ErrorState";
import Modal from "../../components/common/Modal";
import StatusBadge from "../../components/common/StatusBadge";
import { userService } from "../../services/userService";
import { formatCurrency, formatDate, getApiErrorMessage } from "../../utils/formatters";

export default function UserBookingsPage() {
  const [activeTab, setActiveTab] = useState("bookings");
  const [enquiries, setEnquiries] = useState([]);
  const [quotes, setQuotes] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [feedback, setFeedback] = useState("");
  const [busyId, setBusyId] = useState(null);

  const [negotiateTarget, setNegotiateTarget] = useState(null);
  const [negotiateMsg, setNegotiateMsg] = useState("");

  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState("");

  const [reviewTarget, setReviewTarget] = useState(null);
  const [reviewForm, setReviewForm] = useState({ rating: 5, comment: "" });

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [enqRes, quoteRes, bookRes] = await Promise.all([
        userService.getEnquiries(),
        userService.getQuotes(),
        userService.getBookings(),
      ]);
      setEnquiries(Array.isArray(enqRes) ? enqRes : []);
      setQuotes(Array.isArray(quoteRes) ? quoteRes : []);
      setBookings(Array.isArray(bookRes) ? bookRes : []);
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to load your enquiries, quotes, and bookings."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleAcceptQuote = async (quoteId) => {
    setBusyId(quoteId);
    setFeedback("");
    try {
      await userService.acceptQuote(quoteId);
      setFeedback("Quote accepted! Complete payment under Bookings to confirm your date.");
      setActiveTab("bookings");
      await loadAll();
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to accept quote."));
    } finally {
      setBusyId(null);
    }
  };

  const handleRejectQuote = async (quoteId) => {
    setBusyId(quoteId);
    try {
      await userService.rejectQuote(quoteId);
      await loadAll();
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to reject quote."));
    } finally {
      setBusyId(null);
    }
  };

  const handleNegotiateSubmit = async (e) => {
    e.preventDefault();
    if (!negotiateTarget || !negotiateMsg.trim()) return;
    setBusyId(negotiateTarget._id);
    try {
      await userService.negotiateQuote(negotiateTarget._id, negotiateMsg.trim());
      setNegotiateTarget(null);
      setNegotiateMsg("");
      await loadAll();
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to submit negotiation request."));
    } finally {
      setBusyId(null);
    }
  };

  const handlePayBooking = async (booking) => {
    setBusyId(booking._id);
    setFeedback("");
    try {
      const order = await userService.createPaymentOrder(booking._id);

      if (order.mode === "mock" && order.mockVerification) {
        await userService.verifyPayment({
          razorpay_order_id: order.gatewayOrderId,
          razorpay_payment_id: order.mockVerification.razorpay_payment_id,
          razorpay_signature: order.mockVerification.razorpay_signature,
        });
        setFeedback("Payment verified (test mode) and booking confirmed!");
        await loadAll();
        return;
      }

      if (order.mode === "razorpay" && window.Razorpay) {
        const checkout = new window.Razorpay({
          key: order.keyId,
          amount: order.amount,
          currency: order.currency,
          order_id: order.gatewayOrderId,
          handler: async (razorpayResult) => {
            await userService.verifyPayment(razorpayResult);
            setFeedback("Payment verified and booking confirmed!");
            await loadAll();
          },
        });
        checkout.open();
      } else {
        setError("Razorpay Checkout script is not loaded.");
      }
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to process booking payment."));
    } finally {
      setBusyId(null);
    }
  };

  const handleCancelBooking = async () => {
    if (!cancelTarget || !cancelReason.trim()) return;
    setBusyId(cancelTarget._id);
    try {
      await userService.cancelBooking(cancelTarget._id, cancelReason.trim());
      setCancelTarget(null);
      setCancelReason("");
      await loadAll();
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to cancel booking."));
    } finally {
      setBusyId(null);
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!reviewTarget || !reviewForm.comment.trim()) return;
    setBusyId(reviewTarget._id);
    try {
      await userService.submitReview({
        bookingId: reviewTarget._id,
        rating: Number(reviewForm.rating),
        comment: reviewForm.comment.trim(),
      });
      setReviewTarget(null);
      setReviewForm({ rating: 5, comment: "" });
      setFeedback("Thank you! Your vendor review has been published.");
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to submit review."));
    } finally {
      setBusyId(null);
    }
  };

  const bookingColumns = [
    {
      key: "vendor",
      label: "Vendor",
      render: (row) => (
        <div>
          <p className="font-semibold text-slate-900">
            {row.vendorId?.businessName || "Vendor"}
          </p>
          <p className="text-xs text-slate-500">
            {(row.vendorId?.professions || []).join(", ") || "--"}
          </p>
        </div>
      ),
    },
    {
      key: "eventDate",
      label: "Event Date",
      render: (row) => formatDate(row.eventDate),
    },
    {
      key: "totalAmount",
      label: "Amount",
      render: (row) => (
        <span className="font-semibold text-slate-900">
          {formatCurrency(row.totalAmount)}
        </span>
      ),
    },
    {
      key: "status",
      label: "Status",
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: "actions",
      label: "Actions",
      render: (row) => {
        const canPay = row.status === "PAYMENT_PENDING";
        const canCancel = ["PAYMENT_PENDING", "CONFIRMED", "IN_PROGRESS"].includes(row.status);
        const canReview = row.status === "COMPLETED";

        return (
          <div className="flex flex-wrap items-center gap-1.5">
            {canPay ? (
              <button
                type="button"
                disabled={busyId === row._id}
                onClick={() => handlePayBooking(row)}
                className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                <CreditCard className="h-3.5 w-3.5" />
                Pay Now
              </button>
            ) : null}

            <Link
              to="/dashboard/user/messages"
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <MessageSquare className="h-3.5 w-3.5" />
              Chat
            </Link>

            {canReview ? (
              <button
                type="button"
                onClick={() => {
                  setReviewTarget(row);
                  setReviewForm({ rating: 5, comment: "" });
                }}
                className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 hover:bg-amber-100"
              >
                <Star className="h-3.5 w-3.5" />
                Review
              </button>
            ) : null}

            {canCancel ? (
              <button
                type="button"
                onClick={() => {
                  setCancelTarget(row);
                  setCancelReason("");
                }}
                className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-100"
              >
                <XCircle className="h-3.5 w-3.5" />
                Cancel
              </button>
            ) : null}
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Enquiries, Quotes & Bookings
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Follow your entire event workflow from initial enquiry to quote negotiation, payment, and review.
        </p>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { key: "bookings", label: `Bookings (${bookings.length})` },
          { key: "quotes", label: `Quotes (${quotes.length})` },
          { key: "enquiries", label: `Enquiries (${enquiries.length})` },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`rounded-lg px-4 py-2 text-xs font-semibold transition ${
              activeTab === tab.key
                ? "bg-[var(--es-indigo)] text-white shadow-xs ring-1 ring-[var(--es-gold)]/45"
                : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {feedback ? (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      ) : null}

      {error ? <ErrorState message={error} onRetry={loadAll} /> : null}

      {activeTab === "bookings" ? (
        <DataTable
          columns={bookingColumns}
          data={bookings}
          loading={loading}
          emptyIcon={ClipboardList}
          emptyTitle="No bookings yet"
          emptyDescription="Accept a vendor quote to create a booking."
        />
      ) : null}

      {activeTab === "quotes" ? (
        quotes.length === 0 ? (
          <EmptyState
            title="No quotes received yet"
            description="Once vendors respond to your enquiries, their itemized quotes will appear here."
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {quotes.map((quote) => {
              const actionable = ["QUOTE_SENT", "NEGOTIATION"].includes(quote.status);
              return (
                <div
                  key={quote._id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-base font-semibold text-slate-950">
                          {quote.vendorId?.businessName || "Vendor Quote"}
                        </h3>
                        <p className="text-xs text-slate-500">
                          {quote.enquiryId?.eventType || "Event"} •{" "}
                          {formatDate(quote.enquiryId?.eventDate)}
                        </p>
                      </div>
                      <StatusBadge status={quote.status} />
                    </div>

                    <ul className="mt-4 divide-y divide-slate-100 rounded-xl border border-slate-100 bg-slate-50/60 px-3 py-1">
                      {(quote.items || []).map((item, idx) => (
                        <li key={idx} className="flex items-center justify-between py-2 text-xs">
                          <span className="font-medium text-slate-700">{item.title}</span>
                          <span className="font-semibold text-slate-900">
                            {formatCurrency(item.price)}
                          </span>
                        </li>
                      ))}
                    </ul>

                    {quote.customerRequest ? (
                      <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
                        Your note: {quote.customerRequest}
                      </p>
                    ) : null}
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                    <div>
                      <p className="text-[11px] text-slate-400">Total Quotation</p>
                      <p className="text-base font-bold text-slate-950">
                        {formatCurrency(quote.totalAmount)}
                      </p>
                    </div>

                    {actionable ? (
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setNegotiateTarget(quote);
                            setNegotiateMsg("");
                          }}
                          className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          Negotiate
                        </button>
                        <button
                          type="button"
                          disabled={busyId === quote._id}
                          onClick={() => handleRejectQuote(quote._id)}
                          className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                        >
                          Reject
                        </button>
                        <button
                          type="button"
                          disabled={busyId === quote._id}
                          onClick={() => handleAcceptQuote(quote._id)}
                          className="rounded-lg bg-[var(--es-indigo)] px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[var(--es-indigo-hover)]"
                        >
                          Accept & Book
                        </button>
                      </div>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : null}

      {activeTab === "enquiries" ? (
        enquiries.length === 0 ? (
          <EmptyState
            title="No enquiries sent yet"
            description="Browse the vendor marketplace to submit your first event enquiry."
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {enquiries.map((enq) => (
              <div key={enq._id} className="rounded-2xl border border-slate-200 bg-white p-5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-semibold text-slate-900">
                      {enq.vendorId?.businessName || "Vendor"}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {enq.eventType} • {formatDate(enq.eventDate)} • {enq.guestCount} guests
                    </p>
                  </div>
                  <StatusBadge status={enq.status} />
                </div>
                <p className="mt-2 text-xs text-slate-600">
                  {enq.location?.address}, {enq.location?.city}, {enq.location?.state}
                </p>
                {Array.isArray(enq.serviceRequirements) && enq.serviceRequirements.length > 0 ? (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {enq.serviceRequirements.map((req) => (
                      <span
                        key={req}
                        className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] text-slate-700"
                      >
                        {req}
                      </span>
                    ))}
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        )
      ) : null}

      <Modal
        isOpen={Boolean(negotiateTarget)}
        onClose={() => setNegotiateTarget(null)}
        title="Negotiate Quote"
        subtitle="Send a counter-request or scope adjustment message to the vendor"
      >
        <form onSubmit={handleNegotiateSubmit} className="space-y-4">
          <textarea
            rows={3}
            required
            value={negotiateMsg}
            onChange={(e) => setNegotiateMsg(e.target.value)}
            placeholder="E.g., Could you include a drone highlight reel within ₹45,000?"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setNegotiateTarget(null)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[var(--es-indigo)] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[var(--es-indigo-hover)]"
            >
              Send Request
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        title="Cancel Booking"
        subtitle={cancelTarget?.vendorId?.businessName || ""}
      >
        <div className="space-y-4">
          <textarea
            rows={3}
            required
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            placeholder="Reason for cancellation (required)..."
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setCancelTarget(null)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
            >
              Keep Booking
            </button>
            <button
              type="button"
              disabled={!cancelReason.trim() || busyId === cancelTarget?._id}
              onClick={handleCancelBooking}
              className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
            >
              Confirm Cancellation
            </button>
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={Boolean(reviewTarget)}
        onClose={() => setReviewTarget(null)}
        title={`Review ${reviewTarget?.vendorId?.businessName || "Vendor"}`}
        subtitle="Share your experience after event completion"
      >
        <form onSubmit={handleSubmitReview} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700">Rating (1-5)</label>
            <select
              value={reviewForm.rating}
              onChange={(e) => setReviewForm((prev) => ({ ...prev, rating: Number(e.target.value) }))}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>
                  {n} Star{n > 1 ? "s" : ""}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Comment</label>
            <textarea
              rows={3}
              required
              value={reviewForm.comment}
              onChange={(e) => setReviewForm((prev) => ({ ...prev, comment: e.target.value }))}
              placeholder="Write about punctuality, quality, and professionalism..."
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setReviewTarget(null)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[var(--es-indigo)] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[var(--es-indigo-hover)]"
            >
              Submit Review
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
