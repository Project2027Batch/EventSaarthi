import { useCallback, useEffect, useState } from "react";
import { Check, ClipboardList, Eye, PlayCircle, X } from "lucide-react";
import DataTable from "../../components/common/DataTable";
import Modal from "../../components/common/Modal";
import StatusBadge from "../../components/common/StatusBadge";
import { BOOKING_STATUSES } from "../../constants/eventSaarthi";
import { vendorService } from "../../services/vendorService";
import { formatCurrency, formatDate, getApiErrorMessage } from "../../utils/formatters";

export default function VendorBookingsPage() {
  const [statusFilter, setStatusFilter] = useState("");
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [selectedBooking, setSelectedBooking] = useState(null);

  const loadRequests = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await vendorService.getBookingRequests({ status: statusFilter });
      const list = Array.isArray(response)
        ? response
        : Array.isArray(response?.bookings)
          ? response.bookings
          : [];
      setBookings(list);
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to fetch vendor booking pipeline."));
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  const handleRespond = async (bookingId, action) => {
    setBusyId(bookingId);
    try {
      await vendorService.respondToBooking(bookingId, action);
      await loadRequests();
    } catch (err) {
      setError(getApiErrorMessage(err, `Failed to ${action} booking.`));
    } finally {
      setBusyId(null);
    }
  };

  const handleAdvanceStatus = async (bookingId, nextStatus) => {
    setBusyId(bookingId);
    try {
      await vendorService.updateBookingStatus(bookingId, nextStatus);
      await loadRequests();
    } catch (err) {
      setError(getApiErrorMessage(err, `Failed to mark booking as ${nextStatus}.`));
    } finally {
      setBusyId(null);
    }
  };

  const columns = [
    {
      key: "client",
      label: "Client & Package",
      render: (row) => (
        <div>
          <p className="font-semibold text-slate-900">
            {row.clientName || row.user?.name || "Client"}
          </p>
          <p className="text-xs text-slate-500">
            {row.serviceTitle || row.service?.title || "--"}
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
      label: "Value",
      render: (row) => (
        <span className="font-semibold text-slate-900">
          {formatCurrency(row.totalAmount || row.price)}
        </span>
      ),
    },
    {
      key: "status",
      label: "Pipeline Stage",
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: "actions",
      label: "Actions",
      render: (row) => {
        const id = row._id || row.id;
        return (
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedBooking(row)}
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Eye className="h-3.5 w-3.5" strokeWidth={1.75} />
              Brief
            </button>

            {row.status === "Pending" ? (
              <>
                <button
                  type="button"
                  disabled={busyId === id}
                  onClick={() => handleRespond(id, "accept")}
                  className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  <Check className="h-3.5 w-3.5" strokeWidth={1.75} />
                  Accept
                </button>
                <button
                  type="button"
                  disabled={busyId === id}
                  onClick={() => handleRespond(id, "reject")}
                  className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                >
                  <X className="h-3.5 w-3.5" strokeWidth={1.75} />
                  Reject
                </button>
              </>
            ) : null}

            {row.status === "Confirmed" ? (
              <button
                type="button"
                disabled={busyId === id}
                onClick={() => handleAdvanceStatus(id, "In Progress")}
                className="inline-flex items-center gap-1 rounded-md bg-indigo-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                <PlayCircle className="h-3.5 w-3.5" strokeWidth={1.75} />
                Start Execution
              </button>
            ) : null}

            {row.status === "In Progress" ? (
              <button
                type="button"
                disabled={busyId === id}
                onClick={() => handleAdvanceStatus(id, "Completed")}
                className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-2.5 py-1 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
              >
                <Check className="h-3.5 w-3.5" strokeWidth={1.75} />
                Mark Completed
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
          Booking Requests & Order Pipeline
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Review client requirements, accept or decline incoming requests, and advance active event execution.
        </p>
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
          All Pipeline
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
        onRetry={loadRequests}
        emptyIcon={ClipboardList}
        emptyTitle="No booking orders in this view"
        emptyDescription="Incoming user booking requests matching the active filter will appear here."
      />

      <Modal
        isOpen={Boolean(selectedBooking)}
        onClose={() => setSelectedBooking(null)}
        title="Client Requirements Brief"
        subtitle={`Event Date: ${formatDate(selectedBooking?.eventDate)}`}
      >
        <div className="space-y-4 text-sm">
          <div className="grid grid-cols-2 gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div>
              <p className="text-xs text-slate-500">Client Name</p>
              <p className="font-semibold text-slate-900">
                {selectedBooking?.clientName || selectedBooking?.user?.name || "--"}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Guest Estimate</p>
              <p className="font-semibold text-slate-900">
                {selectedBooking?.guestCount || "--"}
              </p>
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-slate-700">Client Instructions</p>
            <p className="mt-1.5 rounded-xl border border-slate-200 bg-white p-3.5 text-sm leading-relaxed text-slate-700">
              {selectedBooking?.requirements || "No custom requirements provided."}
            </p>
          </div>
        </div>
      </Modal>
    </div>
  );
}
