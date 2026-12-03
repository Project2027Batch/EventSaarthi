import { useCallback, useEffect, useState } from "react";
import { Ban, CheckCircle2, Eye, Search, UserCheck, XCircle } from "lucide-react";
import DataTable from "../../components/common/DataTable";
import Modal from "../../components/common/Modal";
import StatusBadge from "../../components/common/StatusBadge";
import {
  VENDOR_SPECIALIZATIONS,
  VENDOR_SPECIALIZATION_LIST,
} from "../../constants/eventSaarthi";
import { adminService } from "../../services/adminService";
import { formatDate, getApiErrorMessage } from "../../utils/formatters";

export default function AdminVendorsPage() {
  const [filters, setFilters] = useState({
    search: "",
    status: "",
    specialization: "",
    page: 1,
  });
  const [vendors, setVendors] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [inspectVendor, setInspectVendor] = useState(null);
  const [reasonNote, setReasonNote] = useState("");
  const [moderating, setModerating] = useState(false);

  const loadVendors = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await adminService.getVendors(filters);
      const list = Array.isArray(response)
        ? response
        : Array.isArray(response?.vendors)
          ? response.vendors
          : [];
      setVendors(list);
      setPagination(response?.pagination || null);
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to fetch vendor verification queue."));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadVendors();
  }, [loadVendors]);

  const handleModerate = async (vendorId, status) => {
    setModerating(true);
    try {
      await adminService.moderateVendor(vendorId, status, reasonNote.trim());
      setInspectVendor(null);
      setReasonNote("");
      await loadVendors();
    } catch (err) {
      setError(getApiErrorMessage(err, `Failed to update vendor status to ${status}.`));
    } finally {
      setModerating(false);
    }
  };

  const columns = [
    {
      key: "businessName",
      label: "Vendor & Contact",
      render: (row) => (
        <div>
          <p className="font-semibold text-slate-900">
            {row.businessName || row.name || "Vendor Account"}
          </p>
          <p className="text-xs text-slate-500">{row.email || "--"}</p>
        </div>
      ),
    },
    {
      key: "specialization",
      label: "Specialization",
      render: (row) => {
        const key = row.specialization || row.vendorCategory;
        return VENDOR_SPECIALIZATIONS[key]?.label || key || "--";
      },
    },
    {
      key: "city",
      label: "City",
      render: (row) => row.city || "--",
    },
    {
      key: "createdAt",
      label: "Registered",
      render: (row) => formatDate(row.createdAt),
    },
    {
      key: "status",
      label: "Verification",
      render: (row) => <StatusBadge status={row.status || row.verificationStatus || "Pending"} />,
    },
    {
      key: "actions",
      label: "Governance",
      render: (row) => {
        const id = row._id || row.id;
        return (
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setInspectVendor(row);
                setReasonNote("");
              }}
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Eye className="h-3.5 w-3.5" strokeWidth={1.75} />
              Inspect
            </button>
            <button
              type="button"
              onClick={() => handleModerate(id, "Approved")}
              className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} />
              Approve
            </button>
            <button
              type="button"
              onClick={() => handleModerate(id, "Suspended")}
              className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
            >
              <Ban className="h-3.5 w-3.5" strokeWidth={1.75} />
              Suspend
            </button>
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Vendor Governance & Verification
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Audit incoming vendor registrations, inspect specialization documents, and approve or suspend accounts.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-3">
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400"
            strokeWidth={1.75}
          />
          <input
            type="text"
            value={filters.search}
            onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value, page: 1 }))}
            placeholder="Search vendor name or email..."
            className="w-full rounded-lg border border-slate-300 py-2 pr-3 pl-9 text-sm focus:border-indigo-600 focus:outline-none"
          />
        </div>

        <select
          value={filters.status}
          onChange={(e) => setFilters((prev) => ({ ...prev, status: e.target.value, page: 1 }))}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
        >
          <option value="">All Verification States</option>
          <option value="Pending">Pending</option>
          <option value="Approved">Approved</option>
          <option value="Suspended">Suspended</option>
          <option value="Rejected">Rejected</option>
        </select>

        <select
          value={filters.specialization}
          onChange={(e) =>
            setFilters((prev) => ({ ...prev, specialization: e.target.value, page: 1 }))
          }
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
        >
          <option value="">All Specializations</option>
          {VENDOR_SPECIALIZATION_LIST.map((spec) => (
            <option key={spec.key} value={spec.key}>
              {spec.label}
            </option>
          ))}
        </select>
      </div>

      <DataTable
        columns={columns}
        data={vendors}
        loading={loading}
        error={error}
        onRetry={loadVendors}
        pagination={pagination}
        onPageChange={(page) => setFilters((prev) => ({ ...prev, page }))}
        emptyIcon={UserCheck}
        emptyTitle="No vendor records match your filter"
        emptyDescription="Vendor registrations requiring governance review will appear here once submitted."
      />

      <Modal
        isOpen={Boolean(inspectVendor)}
        onClose={() => setInspectVendor(null)}
        title={inspectVendor?.businessName || inspectVendor?.name || "Vendor Verification Review"}
        subtitle={
          VENDOR_SPECIALIZATIONS[
            inspectVendor?.specialization || inspectVendor?.vendorCategory
          ]?.label || "Vendor Details"
        }
      >
        <div className="space-y-4 text-sm">
          <div className="grid grid-cols-2 gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div>
              <p className="text-xs text-slate-500">Contact Name</p>
              <p className="font-semibold text-slate-900">{inspectVendor?.name || "--"}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Status</p>
              <StatusBadge
                status={inspectVendor?.status || inspectVendor?.verificationStatus || "Pending"}
              />
            </div>
            <div>
              <p className="text-xs text-slate-500">Registration Number</p>
              <p className="font-medium text-slate-900">
                {inspectVendor?.verification?.registrationNumber || "Not submitted"}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Document Link</p>
              {inspectVendor?.verification?.documentUrl ? (
                <a
                  href={inspectVendor.verification.documentUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="font-medium text-indigo-600 hover:underline"
                >
                  Open Compliance Doc
                </a>
              ) : (
                <span className="text-slate-500">Not submitted</span>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Governance / Review Note
            </label>
            <textarea
              rows={2}
              value={reasonNote}
              onChange={(e) => setReasonNote(e.target.value)}
              placeholder="Optional note for approval, suspension, or rejection..."
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              disabled={moderating}
              onClick={() => handleModerate(inspectVendor._id || inspectVendor.id, "Rejected")}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-60"
            >
              <XCircle className="h-3.5 w-3.5" strokeWidth={1.75} />
              Reject
            </button>
            <button
              type="button"
              disabled={moderating}
              onClick={() => handleModerate(inspectVendor._id || inspectVendor.id, "Suspended")}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100 disabled:opacity-60"
            >
              <Ban className="h-3.5 w-3.5" strokeWidth={1.75} />
              Suspend
            </button>
            <button
              type="button"
              disabled={moderating}
              onClick={() => handleModerate(inspectVendor._id || inspectVendor.id, "Approved")}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} />
              Approve Vendor
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
