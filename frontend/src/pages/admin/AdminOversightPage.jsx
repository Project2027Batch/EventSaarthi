import { useCallback, useEffect, useState } from "react";
import { Briefcase, ClipboardList, Flag, Gavel, ShieldAlert } from "lucide-react";
import DataTable from "../../components/common/DataTable";
import Modal from "../../components/common/Modal";
import StatusBadge from "../../components/common/StatusBadge";
import { BOOKING_STATUSES } from "../../constants/eventSaarthi";
import { adminService } from "../../services/adminService";
import { formatCurrency, formatDate, getApiErrorMessage } from "../../utils/formatters";

export default function AdminOversightPage() {
  const [activeTab, setActiveTab] = useState("bookings");
  const [bookings, setBookings] = useState([]);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [disputeTarget, setDisputeTarget] = useState(null);
  const [resolutionForm, setResolutionForm] = useState({ status: "Completed", note: "" });
  const [resolving, setResolving] = useState(false);

  const loadOversightData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (activeTab === "bookings") {
        const res = await adminService.getAllBookings();
        const list = Array.isArray(res) ? res : Array.isArray(res?.bookings) ? res.bookings : [];
        setBookings(list);
      } else {
        const res = await adminService.getAllServices();
        const list = Array.isArray(res) ? res : Array.isArray(res?.services) ? res.services : [];
        setServices(list);
      }
    } catch (err) {
      setError(getApiErrorMessage(err, `Unable to fetch platform ${activeTab} oversight data.`));
    } finally {
      setLoading(false);
    }
  }, [activeTab]);

  useEffect(() => {
    loadOversightData();
  }, [loadOversightData]);

  const handleResolveBooking = async (e) => {
    e.preventDefault();
    if (!disputeTarget) return;
    setResolving(true);
    try {
      await adminService.resolveBookingDispute(
        disputeTarget._id || disputeTarget.id,
        resolutionForm,
      );
      setDisputeTarget(null);
      setResolutionForm({ status: "Completed", note: "" });
      await loadOversightData();
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to apply booking resolution."));
    } finally {
      setResolving(false);
    }
  };

  const handleModerateService = async (service) => {
    const id = service._id || service.id;
    const nextFlagged = !service.isFlagged;
    try {
      await adminService.moderateService(id, {
        isFlagged: nextFlagged,
        status: nextFlagged ? "Flagged" : "Active",
      });
      await loadOversightData();
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to update service moderation state."));
    }
  };

  const bookingColumns = [
    {
      key: "parties",
      label: "Client & Vendor",
      render: (row) => (
        <div>
          <p className="font-semibold text-slate-900">
            {row.clientName || row.user?.name || "Client"}
          </p>
          <p className="text-xs text-slate-500">
            Vendor: {row.vendorName || row.vendor?.businessName || "--"}
          </p>
        </div>
      ),
    },
    {
      key: "service",
      label: "Package",
      render: (row) => row.serviceTitle || row.service?.title || "--",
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
      label: "Resolution",
      render: (row) => (
        <button
          type="button"
          onClick={() => {
            setDisputeTarget(row);
            setResolutionForm({ status: row.status || "Completed", note: "" });
          }}
          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          <Gavel className="h-3.5 w-3.5" strokeWidth={1.75} />
          Override / Resolve
        </button>
      ),
    },
  ];

  const serviceColumns = [
    {
      key: "title",
      label: "Service Package",
      render: (row) => (
        <div>
          <p className="font-semibold text-slate-900">{row.title}</p>
          <p className="text-xs text-slate-500">
            {row.vendorName || row.vendor?.businessName || "--"}
          </p>
        </div>
      ),
    },
    {
      key: "city",
      label: "City",
      render: (row) => row.city || "--",
    },
    {
      key: "price",
      label: "Listed Price",
      render: (row) => (
        <span className="font-semibold text-slate-900">{formatCurrency(row.price)}</span>
      ),
    },
    {
      key: "status",
      label: "Moderation State",
      render: (row) => (
        <StatusBadge status={row.isFlagged ? "Flagged" : row.isAvailable ? "Active" : "Paused"} />
      ),
    },
    {
      key: "actions",
      label: "Policy Action",
      render: (row) => (
        <button
          type="button"
          onClick={() => handleModerateService(row)}
          className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-semibold ${
            row.isFlagged
              ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
              : "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100"
          }`}
        >
          <Flag className="h-3.5 w-3.5" strokeWidth={1.75} />
          {row.isFlagged ? "Clear Flag" : "Flag Policy Violation"}
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Master Booking & Service Oversight
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Audit platform-wide booking transactions, resolve disputes, and flag policy violations.
        </p>
      </div>

      <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => setActiveTab("bookings")}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition ${
            activeTab === "bookings"
              ? "bg-slate-900 text-white"
              : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
          }`}
        >
          <ClipboardList className="h-3.5 w-3.5" strokeWidth={1.75} />
          All Platform Bookings
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("services")}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition ${
            activeTab === "services"
              ? "bg-slate-900 text-white"
              : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
          }`}
        >
          <Briefcase className="h-3.5 w-3.5" strokeWidth={1.75} />
          All Listed Services
        </button>
      </div>

      {activeTab === "bookings" ? (
        <DataTable
          columns={bookingColumns}
          data={bookings}
          loading={loading}
          error={error}
          onRetry={loadOversightData}
          emptyIcon={ShieldAlert}
          emptyTitle="No platform bookings recorded"
          emptyDescription="Bookings across all users and vendors will appear here once transactions occur."
        />
      ) : (
        <DataTable
          columns={serviceColumns}
          data={services}
          loading={loading}
          error={error}
          onRetry={loadOversightData}
          emptyIcon={Briefcase}
          emptyTitle="No vendor services listed"
          emptyDescription="Published vendor service packages will appear here for policy auditing."
        />
      )}

      <Modal
        isOpen={Boolean(disputeTarget)}
        onClose={() => setDisputeTarget(null)}
        title="Resolve Booking Dispute / Override Status"
        subtitle={`Booking Ref: ${disputeTarget?._id || disputeTarget?.id || "--"}`}
      >
        <form onSubmit={handleResolveBooking} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Target Booking Status
            </label>
            <select
              value={resolutionForm.status}
              onChange={(e) =>
                setResolutionForm((prev) => ({ ...prev, status: e.target.value }))
              }
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
            >
              {BOOKING_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Admin Resolution Notes
            </label>
            <textarea
              rows={3}
              required
              value={resolutionForm.note}
              onChange={(e) =>
                setResolutionForm((prev) => ({ ...prev, note: e.target.value }))
              }
              placeholder="Document the resolution decision for audit logs..."
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setDisputeTarget(null)}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={resolving}
              className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
            >
              {resolving ? "Applying..." : "Apply Resolution"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
