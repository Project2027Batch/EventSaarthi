import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  CheckCircle2,
  ClipboardList,
  MessageSquare,
  PlayCircle,
  Send,
} from "lucide-react";
import DataTable from "../../components/common/DataTable";
import EmptyState from "../../components/common/EmptyState";
import ErrorState from "../../components/common/ErrorState";
import Modal from "../../components/common/Modal";
import StatusBadge from "../../components/common/StatusBadge";
import { vendorService } from "../../services/vendorService";
import { formatCurrency, formatDate, getApiErrorMessage } from "../../utils/formatters";

export default function VendorBookingsPage() {
  const [activeTab, setActiveTab] = useState("enquiries");
  const [enquiries, setEnquiries] = useState([]);
  const [quotes, setQuotes] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [feedback, setFeedback] = useState("");
  const [busyId, setBusyId] = useState(null);

  const [quoteModalTarget, setQuoteModalTarget] = useState(null); // { mode: 'create' | 'edit', record }
  const [quoteItems, setQuoteItems] = useState([{ title: "", description: "", price: "" }]);
  const [deliverablesText, setDeliverablesText] = useState("");
  const [validUntil, setValidUntil] = useState("");
  const [quoteError, setQuoteError] = useState("");

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [enqRes, quoteRes, bookRes] = await Promise.all([
        vendorService.getEnquiries(),
        vendorService.getQuotes(),
        vendorService.getBookings(),
      ]);
      setEnquiries(Array.isArray(enqRes) ? enqRes : []);
      setQuotes(Array.isArray(quoteRes) ? quoteRes : []);
      setBookings(Array.isArray(bookRes) ? bookRes : []);
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to load enquiries, quotes, and bookings."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const openCreateQuote = (enquiry) => {
    setQuoteModalTarget({ mode: "create", record: enquiry });
    setQuoteItems([{ title: `${enquiry.eventType || "Event"} Service`, description: "", price: "" }]);
    setDeliverablesText((enquiry.serviceRequirements || []).join(", "));
    const defaultExpiry = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);
    setValidUntil(defaultExpiry);
    setQuoteError("");
  };

  const openEditQuote = (quote) => {
    setQuoteModalTarget({ mode: "edit", record: quote });
    setQuoteItems(
      quote.items?.length
        ? quote.items.map((item) => ({
            title: item.title,
            description: item.description || "",
            price: String(item.price),
          }))
        : [{ title: "", description: "", price: "" }],
    );
    setDeliverablesText((quote.deliverables || []).join(", "));
    setValidUntil(quote.validUntil ? new Date(quote.validUntil).toISOString().slice(0, 10) : "");
    setQuoteError("");
  };

  const handleSubmitQuote = async (e) => {
    e.preventDefault();
    setQuoteError("");
    const parsedItems = quoteItems
      .filter((item) => item.title.trim() && Number(item.price) > 0)
      .map((item) => ({
        title: item.title.trim(),
        ...(item.description.trim() ? { description: item.description.trim() } : {}),
        price: Number(item.price),
      }));

    if (parsedItems.length === 0 || !validUntil) {
      setQuoteError("Add at least one priced item and a future validity date.");
      return;
    }

    const deliverables = deliverablesText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const expiryIso = new Date(`${validUntil}T23:59:59Z`).toISOString();
    setBusyId("quote-submit");
    try {
      if (quoteModalTarget.mode === "create") {
        await vendorService.sendQuote({
          enquiryId: quoteModalTarget.record._id,
          items: parsedItems,
          deliverables,
          validUntil: expiryIso,
        });
        setFeedback("Quotation sent to customer!");
      } else {
        await vendorService.updateQuote(quoteModalTarget.record._id, {
          items: parsedItems,
          deliverables,
          validUntil: expiryIso,
        });
        setFeedback("Updated quotation sent to customer!");
      }
      setQuoteModalTarget(null);
      setActiveTab("quotes");
      await loadAll();
    } catch (err) {
      setQuoteError(getApiErrorMessage(err, "Unable to send quotation."));
    } finally {
      setBusyId(null);
    }
  };

  const handleAdvanceStatus = async (bookingId, nextStatus) => {
    setBusyId(bookingId);
    setFeedback("");
    try {
      await vendorService.updateBookingStatus(bookingId, nextStatus);
      setFeedback(`Booking status updated to ${nextStatus}.`);
      await loadAll();
    } catch (err) {
      setError(getApiErrorMessage(err, `Failed to update booking to ${nextStatus}.`));
    } finally {
      setBusyId(null);
    }
  };

  const bookingColumns = [
    {
      key: "customer",
      label: "Customer",
      render: (row) => (
        <div>
          <p className="font-semibold text-slate-900">{row.customerId?.name || "Customer"}</p>
          <p className="text-xs text-slate-500">{row.customerId?.email || "--"}</p>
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
      label: "Total",
      render: (row) => (
        <span className="font-semibold text-slate-900">{formatCurrency(row.totalAmount)}</span>
      ),
    },
    {
      key: "status",
      label: "Stage",
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: "actions",
      label: "Actions",
      render: (row) => (
        <div className="flex flex-wrap items-center gap-1.5">
          <Link
            to="/dashboard/vendor/messages"
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <MessageSquare className="h-3.5 w-3.5" />
            Chat
          </Link>
          {row.status === "CONFIRMED" ? (
            <button
              type="button"
              disabled={busyId === row._id}
              onClick={() => handleAdvanceStatus(row._id, "IN_PROGRESS")}
              className="inline-flex items-center gap-1 rounded-md bg-indigo-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              <PlayCircle className="h-3.5 w-3.5" />
              Start Event
            </button>
          ) : null}
          {row.status === "IN_PROGRESS" ? (
            <button
              type="button"
              disabled={busyId === row._id}
              onClick={() => handleAdvanceStatus(row._id, "COMPLETED")}
              className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Mark Complete
            </button>
          ) : null}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Enquiries, Quotations & Bookings
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Respond to customer leads with itemized quotes, handle negotiations, and execute bookings.
        </p>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { key: "enquiries", label: `Enquiries (${enquiries.length})` },
          { key: "quotes", label: `Sent Quotes (${quotes.length})` },
          { key: "bookings", label: `Bookings (${bookings.length})` },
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

      {activeTab === "enquiries" ? (
        enquiries.length === 0 ? (
          <EmptyState
            title="No customer enquiries yet"
            description="Once your vendor profile is Verified, customer enquiries will appear here."
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {enquiries.map((enq) => (
              <div
                key={enq._id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-semibold text-slate-950">
                        {enq.customerId?.name || "Customer"} — {enq.eventType}
                      </h3>
                      <p className="text-xs text-slate-500">
                        {formatDate(enq.eventDate)} • {enq.guestCount} guests •{" "}
                        {enq.location?.city}
                      </p>
                    </div>
                    <StatusBadge status={enq.status} />
                  </div>
                  <p className="mt-2 text-xs text-slate-600">{enq.location?.address}</p>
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

                {enq.status !== "CLOSED" ? (
                  <div className="mt-4 flex justify-end border-t border-slate-100 pt-3">
                    <button
                      type="button"
                      onClick={() => openCreateQuote(enq)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--es-indigo)] px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[var(--es-indigo-hover)]"
                    >
                      <Send className="h-3.5 w-3.5" />
                      Send Quote
                    </button>
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        )
      ) : null}

      {activeTab === "quotes" ? (
        quotes.length === 0 ? (
          <EmptyState
            title="No quotes sent yet"
            description="Open an enquiry and send an itemized quotation to your customer."
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {quotes.map((quote) => (
              <div
                key={quote._id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-semibold text-slate-950">
                        {quote.customerId?.name || "Customer"}
                      </h3>
                      <p className="text-xs text-slate-500">
                        {quote.enquiryId?.eventType || "Event"} • Total{" "}
                        {formatCurrency(quote.totalAmount)}
                      </p>
                    </div>
                    <StatusBadge status={quote.status} />
                  </div>

                  {quote.customerRequest ? (
                    <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                      Customer negotiation note: {quote.customerRequest}
                    </div>
                  ) : null}
                </div>

                {["QUOTE_SENT", "NEGOTIATION"].includes(quote.status) ? (
                  <div className="mt-4 flex justify-end border-t border-slate-100 pt-3">
                    <button
                      type="button"
                      onClick={() => openEditQuote(quote)}
                      className="rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Revise Quote
                    </button>
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        )
      ) : null}

      {activeTab === "bookings" ? (
        <DataTable
          columns={bookingColumns}
          data={bookings}
          loading={loading}
          emptyIcon={ClipboardList}
          emptyTitle="No bookings yet"
          emptyDescription="Accepted customer quotes automatically create bookings here."
        />
      ) : null}

      <Modal
        isOpen={Boolean(quoteModalTarget)}
        onClose={() => setQuoteModalTarget(null)}
        title={quoteModalTarget?.mode === "edit" ? "Revise Quotation" : "Create Itemized Quotation"}
        subtitle="Set line-item pricing, deliverables, and quote expiration date"
        size="lg"
      >
        <form onSubmit={handleSubmitQuote} className="space-y-4">
          {quoteError ? (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {quoteError}
            </div>
          ) : null}

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-700">Quote Line Items</label>
              <button
                type="button"
                onClick={() =>
                  setQuoteItems((prev) => [...prev, { title: "", description: "", price: "" }])
                }
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
              >
                + Add Item
              </button>
            </div>
            {quoteItems.map((item, idx) => (
              <div key={idx} className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                <input
                  type="text"
                  required
                  placeholder="Item title"
                  value={item.title}
                  onChange={(e) =>
                    setQuoteItems((prev) =>
                      prev.map((r, i) => (i === idx ? { ...r, title: e.target.value } : r)),
                    )
                  }
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs sm:col-span-5"
                />
                <input
                  type="text"
                  placeholder="Description (optional)"
                  value={item.description}
                  onChange={(e) =>
                    setQuoteItems((prev) =>
                      prev.map((r, i) => (i === idx ? { ...r, description: e.target.value } : r)),
                    )
                  }
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs sm:col-span-4"
                />
                <input
                  type="number"
                  min="1"
                  required
                  placeholder="Price (INR)"
                  value={item.price}
                  onChange={(e) =>
                    setQuoteItems((prev) =>
                      prev.map((r, i) => (i === idx ? { ...r, price: e.target.value } : r)),
                    )
                  }
                  className="rounded-lg border border-slate-300 px-3 py-2 text-xs sm:col-span-3"
                />
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Deliverables (comma-separated)
              </label>
              <input
                type="text"
                value={deliverablesText}
                onChange={(e) => setDeliverablesText(e.target.value)}
                placeholder="Edited album, Drone footage"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Valid Until</label>
              <input
                type="date"
                required
                value={validUntil}
                onChange={(e) => setValidUntil(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setQuoteModalTarget(null)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busyId === "quote-submit"}
              className="rounded-lg bg-[var(--es-indigo)] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[var(--es-indigo-hover)] disabled:opacity-60"
            >
              {busyId === "quote-submit" ? "Sending..." : "Send Quotation"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
