import { useCallback, useEffect, useState } from "react";
import { ClipboardList, FileText, Gavel, Mail, PhoneCall, Plus, ShieldAlert, Trash2 } from "lucide-react";
import DataTable from "../../components/common/DataTable";
import Modal from "../../components/common/Modal";
import StatusBadge from "../../components/common/StatusBadge";
import { adminService } from "../../services/adminService";
import { catalogService } from "../../services/catalogService";
import { formatCurrency, formatDate, formatDateTime, getApiErrorMessage } from "../../utils/formatters";

const ADMIN_BOOKING_TRANSITIONS = {
  PAYMENT_PENDING: ["CANCELLED"],
  CONFIRMED: ["IN_PROGRESS", "CANCELLATION_REQUESTED"],
  IN_PROGRESS: ["COMPLETED", "CANCELLATION_REQUESTED"],
  CANCELLATION_REQUESTED: ["CANCELLED", "REFUND_PENDING"],
  CANCELLED: ["REFUND_PENDING"],
};

export default function AdminOversightPage() {
  const [activeTab, setActiveTab] = useState("bookings");
  const [bookings, setBookings] = useState([]);
  const [enquiries, setEnquiries] = useState([]);
  const [callbacks, setCallbacks] = useState([]);
  const [packages, setPackages] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [categories, setCategories] = useState([]);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [disputeTarget, setDisputeTarget] = useState(null);
  const [nextStatus, setNextStatus] = useState("");
  const [cancelReason, setCancelReason] = useState("");
  const [resolving, setResolving] = useState(false);

  const [newCategory, setNewCategory] = useState({ name: "", slug: "", description: "" });
  const [newService, setNewService] = useState({ name: "", slug: "", categoryId: "" });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (activeTab === "bookings") {
        const res = await adminService.getAllBookings();
        setBookings(Array.isArray(res?.bookings) ? res.bookings : []);
      } else if (activeTab === "enquiries") {
        const res = await adminService.getAllEnquiries();
        setEnquiries(Array.isArray(res?.enquiries) ? res.enquiries : []);
      } else if (activeTab === "callbacks") {
        const res = await adminService.getCallbackRequests();
        setCallbacks(Array.isArray(res?.callbacks) ? res.callbacks : []);
      } else if (activeTab === "packages") {
        const res = await adminService.getAllPackages();
        setPackages(Array.isArray(res?.packages) ? res.packages : []);
      } else if (activeTab === "audit") {
        const res = await adminService.getAuditLogs();
        setAuditLogs(Array.isArray(res?.logs) ? res.logs : []);
      } else {
        const [cats, svcs] = await Promise.all([
          catalogService.getCategories(),
          catalogService.getServices(),
        ]);
        const catList = Array.isArray(cats) ? cats : [];
        setCategories(catList);
        setServices(Array.isArray(svcs) ? svcs : []);
        if (catList[0] && !newService.categoryId) {
          setNewService((prev) => ({ ...prev, categoryId: catList[0]._id }));
        }
      }
    } catch (err) {
      setError(getApiErrorMessage(err, `Unable to fetch ${activeTab} oversight data.`));
    } finally {
      setLoading(false);
    }
  }, [activeTab, newService.categoryId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleUpdateBookingStatus = async (e) => {
    e.preventDefault();
    if (!disputeTarget || !nextStatus) return;
    setResolving(true);
    try {
      await adminService.updateBookingStatus(
        disputeTarget._id,
        nextStatus,
        cancelReason.trim() || undefined,
      );
      setDisputeTarget(null);
      setNextStatus("");
      setCancelReason("");
      await loadData();
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to update booking status."));
    } finally {
      setResolving(false);
    }
  };

  const handleDeletePackage = async (packageId) => {
    try {
      await adminService.deletePackage(packageId);
      await loadData();
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to remove package."));
    }
  };

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    if (!newCategory.name.trim() || !newCategory.slug.trim()) return;
    try {
      await catalogService.createCategory({
        name: newCategory.name.trim(),
        slug: newCategory.slug.trim().toLowerCase(),
        ...(newCategory.description.trim()
          ? { description: newCategory.description.trim() }
          : {}),
      });
      setNewCategory({ name: "", slug: "", description: "" });
      await loadData();
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to create category."));
    }
  };

  const handleCreateService = async (e) => {
    e.preventDefault();
    if (!newService.name.trim() || !newService.slug.trim() || !newService.categoryId) return;
    try {
      await catalogService.createService({
        name: newService.name.trim(),
        slug: newService.slug.trim().toLowerCase(),
        categoryId: newService.categoryId,
      });
      setNewService((prev) => ({ ...prev, name: "", slug: "" }));
      await loadData();
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to create service."));
    }
  };

  const bookingColumns = [
    {
      key: "parties",
      label: "Customer & Vendor",
      render: (row) => (
        <div>
          <p className="font-semibold text-slate-900">{row.customerId?.name || "Customer"}</p>
          <p className="text-xs text-slate-500">
            Vendor: {row.vendorId?.businessName || "--"}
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
      label: "Control",
      render: (row) => {
        const allowed = ADMIN_BOOKING_TRANSITIONS[row.status] || [];
        return allowed.length > 0 ? (
          <button
            type="button"
            onClick={() => {
              setDisputeTarget(row);
              setNextStatus(allowed[0]);
              setCancelReason("");
            }}
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Gavel className="h-3.5 w-3.5" />
            Manage Status
          </button>
        ) : (
          <span className="text-xs text-slate-400">Finalized</span>
        );
      },
    },
  ];

  const packageColumns = [
    {
      key: "title",
      label: "Package",
      render: (row) => (
        <div>
          <p className="font-semibold text-slate-900">{row.title}</p>
          <p className="text-xs text-slate-500">{row.serviceId?.name || "--"}</p>
        </div>
      ),
    },
    {
      key: "vendor",
      label: "Vendor",
      render: (row) => (
        <div>
          <p className="font-medium text-slate-800">{row.vendorId?.businessName || "--"}</p>
          <p className="text-xs text-slate-500">{row.vendorId?.location?.city || "--"}</p>
        </div>
      ),
    },
    {
      key: "price",
      label: "Price",
      render: (row) => formatCurrency(row.price),
    },
    {
      key: "actions",
      label: "Moderation",
      render: (row) => (
        <button
          type="button"
          onClick={() => handleDeletePackage(row._id)}
          className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Remove
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Bookings, Packages & Catalog Oversight
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Monitor platform bookings, moderate vendor packages, and manage marketplace categories and services.
        </p>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { key: "bookings", label: "All Bookings", icon: ClipboardList },
          { key: "enquiries", label: "All Enquiries", icon: Mail },
          { key: "callbacks", label: "Call Requests", icon: PhoneCall },
          { key: "packages", label: "Vendor Packages", icon: ShieldAlert },
          { key: "catalog", label: "Categories & Services", icon: Plus },
          { key: "audit", label: "Admin Audit Logs", icon: FileText },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition ${
                activeTab === tab.key
                  ? "bg-slate-950 text-white"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {activeTab === "bookings" ? (
        <DataTable
          columns={bookingColumns}
          data={bookings}
          loading={loading}
          error={error}
          onRetry={loadData}
          emptyIcon={ClipboardList}
          emptyTitle="No platform bookings yet"
          emptyDescription="Bookings will appear here as customers accept vendor quotes."
        />
      ) : null}

      {activeTab === "enquiries" ? (
        <DataTable
          columns={[
            {
              key: "customer",
              label: "Customer",
              render: (row) => (
                <div>
                  <p className="font-semibold text-slate-900">{row.customerId?.name || "--"}</p>
                  <p className="text-xs text-slate-500">{row.customerId?.email || "--"}</p>
                </div>
              ),
            },
            {
              key: "vendor",
              label: "Vendor",
              render: (row) => (
                <div>
                  <p className="font-medium text-slate-900">{row.vendorId?.businessName || "--"}</p>
                  <p className="text-xs text-slate-500">
                    {(row.vendorId?.professions || []).join(", ")}
                  </p>
                </div>
              ),
            },
            {
              key: "eventType",
              label: "Event & Date",
              render: (row) => `${row.eventType} • ${formatDate(row.eventDate)}`,
            },
            {
              key: "status",
              label: "Status",
              render: (row) => <StatusBadge status={row.status} />,
            },
          ]}
          data={enquiries}
          loading={loading}
          error={error}
          onRetry={loadData}
          emptyIcon={Mail}
          emptyTitle="No customer enquiries yet"
          emptyDescription="Enquiries submitted by customers to vendors will appear here."
        />
      ) : null}

      {activeTab === "callbacks" ? (
        <DataTable
          columns={[
            {
              key: "caller",
              label: "Caller",
              render: (row) => (
                <div>
                  <p className="font-semibold text-slate-900">{row.name}</p>
                  <p className="text-xs text-slate-500">{row.phone}</p>
                </div>
              ),
            },
            {
              key: "event",
              label: "Event & City",
              render: (row) => (
                <div>
                  <p className="font-medium text-slate-800">{row.eventType || "Event"}</p>
                  <p className="text-xs text-slate-500">{row.city || "--"}</p>
                </div>
              ),
            },
            {
              key: "preferredTime",
              label: "Preferred Time",
              render: (row) => (
                <div className="text-xs text-slate-600">
                  <p>{row.preferredTime || "Anytime"}</p>
                  {row.notes ? <p className="mt-0.5 text-slate-400">{row.notes}</p> : null}
                </div>
              ),
            },
            {
              key: "status",
              label: "Status",
              render: (row) => <StatusBadge status={row.status} />,
            },
            {
              key: "actions",
              label: "Update",
              render: (row) => (
                <select
                  value={row.status}
                  onChange={async (e) => {
                    try {
                      await adminService.updateCallbackRequest(row._id, {
                        status: e.target.value,
                      });
                      await loadData();
                    } catch (err) {
                      setError(getApiErrorMessage(err, "Unable to update call request status."));
                    }
                  }}
                  className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-800"
                >
                  <option value="PENDING">PENDING</option>
                  <option value="CONTACTED">CONTACTED</option>
                  <option value="COMPLETED">COMPLETED</option>
                  <option value="CLOSED">CLOSED</option>
                </select>
              ),
            },
          ]}
          data={callbacks}
          loading={loading}
          error={error}
          onRetry={loadData}
          emptyIcon={PhoneCall}
          emptyTitle="No call requests yet"
          emptyDescription="Visitor and customer callback requests submitted from the right-side popup appear here."
        />
      ) : null}

      {activeTab === "packages" ? (
        <DataTable
          columns={packageColumns}
          data={packages}
          loading={loading}
          error={error}
          onRetry={loadData}
          emptyIcon={ShieldAlert}
          emptyTitle="No vendor packages found"
          emptyDescription="Vendor packages will appear here for moderation."
        />
      ) : null}

      {activeTab === "catalog" ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="text-base font-semibold text-slate-900">
              Categories ({categories.length})
            </h2>
            <form onSubmit={handleCreateCategory} className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <input
                type="text"
                required
                placeholder="Category name"
                value={newCategory.name}
                onChange={(e) => setNewCategory((p) => ({ ...p, name: e.target.value }))}
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
              <input
                type="text"
                required
                placeholder="slug (e.g. lighting)"
                value={newCategory.slug}
                onChange={(e) => setNewCategory((p) => ({ ...p, slug: e.target.value }))}
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
              <button
                type="submit"
                className="rounded-lg bg-slate-950 px-3 py-2 text-xs font-semibold text-white"
              >
                Add Category
              </button>
            </form>
            <ul className="divide-y divide-slate-100 text-xs">
              {categories.map((cat) => (
                <li key={cat._id} className="flex items-center justify-between py-2">
                  <span>
                    <strong>{cat.name}</strong> ({cat.slug})
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="text-base font-semibold text-slate-900">
              Services ({services.length})
            </h2>
            <form onSubmit={handleCreateService} className="grid grid-cols-1 gap-2 sm:grid-cols-4">
              <select
                value={newService.categoryId}
                onChange={(e) => setNewService((p) => ({ ...p, categoryId: e.target.value }))}
                className="rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
              >
                {categories.map((cat) => (
                  <option key={cat._id} value={cat._id}>
                    {cat.name}
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                placeholder="Service name"
                value={newService.name}
                onChange={(e) => setNewService((p) => ({ ...p, name: e.target.value }))}
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
              <input
                type="text"
                required
                placeholder="slug"
                value={newService.slug}
                onChange={(e) => setNewService((p) => ({ ...p, slug: e.target.value }))}
                className="rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
              <button
                type="submit"
                className="rounded-lg bg-slate-950 px-3 py-2 text-xs font-semibold text-white"
              >
                Add Service
              </button>
            </form>
            <ul className="max-h-72 divide-y divide-slate-100 overflow-y-auto text-xs">
              {services.map((svc) => (
                <li key={svc._id} className="flex items-center justify-between py-2">
                  <span>
                    <strong>{svc.name}</strong> • {svc.categoryId?.name || "--"}
                  </span>
                  <span className="text-slate-400">{svc.slug}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : null}

      {activeTab === "audit" ? (
        <DataTable
          columns={[
            {
              key: "action",
              label: "Action",
              render: (row) => (
                <span className="font-semibold text-slate-900">{row.action}</span>
              ),
            },
            {
              key: "admin",
              label: "Admin",
              render: (row) => row.adminUserId?.email || "--",
            },
            {
              key: "targetType",
              label: "Target",
              render: (row) => `${row.targetType} (${row.targetId})`,
            },
            {
              key: "createdAt",
              label: "Timestamp",
              render: (row) => formatDateTime(row.createdAt),
            },
          ]}
          data={auditLogs}
          loading={loading}
          error={error}
          onRetry={loadData}
          emptyIcon={FileText}
          emptyTitle="No governance audit logs yet"
          emptyDescription="Admin actions on vendors, users, and packages are logged here."
        />
      ) : null}

      <Modal
        isOpen={Boolean(disputeTarget)}
        onClose={() => setDisputeTarget(null)}
        title="Admin Booking Transition"
        subtitle={
          disputeTarget
            ? `${disputeTarget.customerId?.name || "Customer"} ↔ ${disputeTarget.vendorId?.businessName || "Vendor"}`
            : ""
        }
      >
        <form onSubmit={handleUpdateBookingStatus} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700">Next Status</label>
            <select
              value={nextStatus}
              onChange={(e) => setNextStatus(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              {(ADMIN_BOOKING_TRANSITIONS[disputeTarget?.status] || []).map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
          {nextStatus === "CANCELLATION_REQUESTED" ? (
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Cancellation Reason (Required)
              </label>
              <textarea
                rows={2}
                required
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          ) : null}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setDisputeTarget(null)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={resolving}
              className="rounded-lg bg-slate-950 px-4 py-2 text-xs font-semibold text-white"
            >
              {resolving ? "Updating..." : "Apply Status"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
