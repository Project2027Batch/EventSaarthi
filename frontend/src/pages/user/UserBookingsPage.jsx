import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ClipboardList, FileText, XCircle } from "lucide-react";
import DataTable from "../../components/common/DataTable";
import Modal from "../../components/common/Modal";
import StatusBadge from "../../components/common/StatusBadge";
import { BOOKING_STATUSES } from "../../constants/eventSaarthi";
import { userService } from "../../services/userService";
import { formatCurrency, formatDate, getApiErrorMessage } from "../../utils/formatters";

export default function UserBookingsPage() {
  const [statusFilter, setStatusFilter] = useState("");
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [invoiceBooking, setInvoiceBooking] = useState(null);
  const [invoiceData, setInvoiceData] = useState(null);
  const [invoiceLoading, setInvoiceLoading] = useState(false);

  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelling, setCancelling] = useState(false);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await userService.getMyBookings({ status: statusFilter });
      const list = Array.isArray(response)
        ? response
        : Array.isArray(response?.bookings)
          ? response.bookings
          : [];
      setBookings(list);
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to fetch bookings."));
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const handleOpenInvoice = async (booking) => {
    setInvoiceBooking(booking);
    setInvoiceData(null);
    setInvoiceLoading(true);
    try {
      const data = await userService.getBookingInvoice(booking._id || booking.id);
      setInvoiceData(data?.invoice || data);
    } catch {
      setInvoiceData(booking);
    } finally {
      setInvoiceLoading(false);
    }
  };

  const handleCancelBooking = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await userService.cancelBooking(cancelTarget._id || cancelTarget.id, cancelReason);
      setCancelTarget(null);
      setCancelReason("");
      await loadBookings();
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to cancel booking."));
    } finally {
      setCancelling(false);
    }
  };

  const columns = [
    {
      key: "service",
      label: "Service & Vendor",
      render: (row) => (
        <div>
          <p className="font-semibold text-slate-900">
            {row.serviceTitle || row.service?.title || "Booked Service"}
          </p>
          <p className="text-xs text-slate-500">
            {row.vendorName || row.vendor?.businessName || "--"}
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
      key: "amount",
      label: "Amount",
      render: (row) => (
        <span className="font-semibold text-slate-900">
          {formatCurrency(row.totalAmount || row.price)}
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
        const canCancel = ["Pending", "Confirmed"].includes(row.status);
        return (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleOpenInvoice(row)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <FileText className="h-3.5 w-3.5" strokeWidth={1.75} />
              Receipt
            </button>
            {canCancel ? (
              <button
                type="button"
                onClick={() => setCancelTarget(row)}
                className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100"
              >
                <XCircle className="h-3.5 w-3.5" strokeWidth={1.75} />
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
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            My Bookings & Status Tracker
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Monitor booking lifecycle states, review itemized receipts, and manage cancellations.
          </p>
        </div>

        <Link
          to="/dashboard/user/marketplace"
          className="inline-flex items-center justify-center rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
        >
          Book Another Service
        </Link>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setStatusFilter("")}
          className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
            statusFilter === ""
              ? "border-slate-900 bg-slate-900 text-white"
              : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
          }`}
        >
          All States
        </button>
        {BOOKING_STATUSES.map((status) => (
          <button
            key={status}
            type="button"
            onClick={() => setStatusFilter(status)}
            className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
              statusFilter === status
                ? "border-slate-900 bg-slate-900 text-white"
                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            {status}
          </button>
        ))}
      </div>

      <DataTable
        columns={columns}
        data={bookings}
        loading={loading}
        error={error}
        onRetry={loadBookings}
        emptyIcon={ClipboardList}
        emptyTitle="No bookings found yet"
        emptyDescription="When you request a vendor package from the marketplace, its booking record will appear here."
        emptyAction={
          <Link
            to="/dashboard/user/marketplace"
            className="rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            Browse Marketplace
          </Link>
        }
      />

      <Modal
        isOpen={Boolean(invoiceBooking)}
        onClose={() => setInvoiceBooking(null)}
        title="Booking Receipt & Summary"
        subtitle={`Reference ID: ${invoiceBooking?._id || invoiceBooking?.id || "--"}`}
      >
        {invoiceLoading ? (
          <p className="py-6 text-center text-sm text-slate-500">Loading receipt details...</p>
        ) : (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div>
                <p className="text-xs text-slate-500">Vendor</p>
                <p className="font-semibold text-slate-900">
                  {invoiceData?.vendorName ||
                    invoiceData?.vendor?.businessName ||
                    invoiceBooking?.vendorName ||
                    "--"}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Status</p>
                <StatusBadge status={invoiceData?.status || invoiceBooking?.status} />
              </div>
              <div>
                <p className="text-xs text-slate-500">Service Package</p>
                <p className="font-medium text-slate-900">
                  {invoiceData?.serviceTitle ||
                    invoiceData?.service?.title ||
                    invoiceBooking?.serviceTitle ||
                    "--"}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Event Date</p>
                <p className="font-medium text-slate-900">
                  {formatDate(invoiceData?.eventDate || invoiceBooking?.eventDate)}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-slate-200 pt-4">
              <span className="font-semibold text-slate-700">Total Amount</span>
              <span className="text-lg font-bold text-slate-900">
                {formatCurrency(
                  invoiceData?.totalAmount ||
                    invoiceData?.price ||
                    invoiceBooking?.totalAmount ||
                    invoiceBooking?.price,
                )}
              </span>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        isOpen={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        title="Cancel Booking Request"
        subtitle="Provide a cancellation note for the assigned vendor."
      >
        <div className="space-y-4">
          <textarea
            rows={3}
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            placeholder="Reason for cancellation (optional)..."
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setCancelTarget(null)}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700"
            >
              Keep Booking
            </button>
            <button
              type="button"
              disabled={cancelling}
              onClick={handleCancelBooking}
              className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
            >
              {cancelling ? "Cancelling..." : "Confirm Cancellation"}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
