import { useCallback, useEffect, useState } from "react";
import { Ban, CheckCircle2, Eye, Search, UserCheck, XCircle } from "lucide-react";
import DataTable from "../../components/common/DataTable";
import Modal from "../../components/common/Modal";
import StatusBadge from "../../components/common/StatusBadge";
import {
  VENDOR_PROFESSION_LIST,
  VENDOR_VERIFICATION_STATUSES,
} from "../../constants/eventSaarthi";
import { adminService } from "../../services/adminService";
import { formatCurrency, formatDate, getApiErrorMessage } from "../../utils/formatters";

export default function AdminVendorsPage() {
  const [filters, setFilters] = useState({
    search: "",
    verificationStatus: "",
    profession: "",
    page: 1,
    limit: 15,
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
      setVendors(Array.isArray(response?.vendors) ? response.vendors : []);
      setPagination(response?.pagination || null);
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to fetch vendor directory."));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadVendors();
  }, [loadVendors]);

  const handleModerate = async (vendorId, verificationStatus) => {
    setModerating(true);
    setError(null);
    try {
      await adminService.verifyVendor(vendorId, verificationStatus, reasonNote.trim());
      setInspectVendor(null);
      setReasonNote("");
      await loadVendors();
    } catch (err) {
      setError(
        getApiErrorMessage(err, `Failed to update vendor status to ${verificationStatus}.`),
      );
    } finally {
      setModerating(false);
    }
  };

  const columns = [
    {
      key: "businessName",
      label: "Vendor & Owner",
      render: (row) => (
        <div>
          <p className="font-semibold text-slate-900">{row.businessName}</p>
          <p className="text-xs text-slate-500">
            {row.userId?.name || "--"} ({row.userId?.email || "--"})
          </p>
        </div>
      ),
    },
    {
      key: "professions",
      label: "Vendor Types",
      render: (row) => (
        <div className="flex flex-wrap gap-1">
          {(row.professions || []).map((prof) => (
            <span
              key={prof}
              className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
            >
              {prof}
            </span>
          ))}
        </div>
      ),
    },
    {
      key: "city",
      label: "City",
      render: (row) => row.location?.city || "--",
    },
    {
      key: "activity",
      label: "Workspaces / Pkgs",
      render: (row) => (
        <span className="text-xs text-slate-700">
          {row.workspaceCount ?? 0} ws • {row.packageCount ?? 0} pkgs
        </span>
      ),
    },
    {
      key: "verificationStatus",
      label: "Status",
      render: (row) => <StatusBadge status={row.verificationStatus} />,
    },
    {
      key: "actions",
      label: "Governance",
      render: (row) => (
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setInspectVendor(row);
              setReasonNote(row.verificationReason || "");
            }}
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Eye className="h-3.5 w-3.5" strokeWidth={1.75} />
            Inspect
          </button>
          {row.verificationStatus !== "Verified" ? (
            <button
              type="button"
              onClick={() => handleModerate(row._id, "Verified")}
              className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} />
              Verify
            </button>
          ) : null}
          {row.verificationStatus !== "Suspended" ? (
            <button
              type="button"
              onClick={() => handleModerate(row._id, "Suspended")}
              className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
            >
              <Ban className="h-3.5 w-3.5" strokeWidth={1.75} />
              Suspend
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
          All Vendors & Verification Control
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Inspect every vendor across all vendor types, active workspaces, published packages, documents, and verification state.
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
            placeholder="Search business, city, or owner..."
            className="w-full rounded-lg border border-slate-300 py-2 pr-3 pl-9 text-sm focus:border-slate-900 focus:outline-none"
          />
        </div>

        <select
          value={filters.verificationStatus}
          onChange={(e) =>
            setFilters((prev) => ({ ...prev, verificationStatus: e.target.value, page: 1 }))
          }
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
        >
          <option value="">All Verification States</option>
          {VENDOR_VERIFICATION_STATUSES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>

        <select
          value={filters.profession}
          onChange={(e) =>
            setFilters((prev) => ({ ...prev, profession: e.target.value, page: 1 }))
          }
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
        >
          <option value="">All Vendor Types</option>
          {VENDOR_PROFESSION_LIST.map((prof) => (
            <option key={prof.key} value={prof.key}>
              {prof.label}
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
        emptyTitle="No vendor records yet"
        emptyDescription="When vendors register and create profiles, every vendor type and detail will appear here."
      />

      <Modal
        isOpen={Boolean(inspectVendor)}
        onClose={() => setInspectVendor(null)}
        title={inspectVendor?.businessName || "Vendor Inspection"}
        subtitle={(inspectVendor?.professions || []).join(" • ")}
        size="xl"
      >
        <div className="space-y-4 text-sm">
          <div className="grid grid-cols-2 gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-3">
            <div>
              <p className="text-xs text-slate-500">Owner</p>
              <p className="font-semibold text-slate-900">
                {inspectVendor?.userId?.name || "--"} ({inspectVendor?.userId?.email || "--"})
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Status</p>
              <StatusBadge status={inspectVendor?.verificationStatus} />
            </div>
            <div>
              <p className="text-xs text-slate-500">Created</p>
              <p className="font-medium text-slate-900">{formatDate(inspectVendor?.createdAt)}</p>
            </div>
            <div className="col-span-2 sm:col-span-3">
              <p className="text-xs text-slate-500">Location</p>
              <p className="font-medium text-slate-900">
                {inspectVendor?.location?.address}, {inspectVendor?.location?.city},{" "}
                {inspectVendor?.location?.state}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 p-4">
              <p className="text-xs font-semibold text-slate-700">
                Active Workspaces ({inspectVendor?.workspaces?.length || 0})
              </p>
              {Array.isArray(inspectVendor?.workspaces) && inspectVendor.workspaces.length > 0 ? (
                <ul className="mt-2 space-y-1.5 text-xs text-slate-600">
                  {inspectVendor.workspaces.map((ws) => (
                    <li key={ws._id} className="rounded bg-slate-50 px-2.5 py-1.5">
                      <strong className="text-slate-900">{ws.professionType}</strong> —{" "}
                      {ws.isActive ? "Active" : "Paused"}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1 text-xs text-slate-400">No workspaces configured yet.</p>
              )}
            </div>

            <div className="rounded-xl border border-slate-200 p-4">
              <p className="text-xs font-semibold text-slate-700">
                Published Packages ({inspectVendor?.packages?.length || 0})
              </p>
              {Array.isArray(inspectVendor?.packages) && inspectVendor.packages.length > 0 ? (
                <ul className="mt-2 space-y-1.5 text-xs text-slate-600">
                  {inspectVendor.packages.map((pkg) => (
                    <li key={pkg._id} className="flex justify-between rounded bg-slate-50 px-2.5 py-1.5">
                      <span className="font-medium text-slate-900">{pkg.title}</span>
                      <span>{formatCurrency(pkg.price)}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1 text-xs text-slate-400">No packages published yet.</p>
              )}
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-slate-700">Submitted Documents</p>
            {Array.isArray(inspectVendor?.documents) && inspectVendor.documents.length > 0 ? (
              <ul className="mt-2 space-y-1.5">
                {inspectVendor.documents.map((doc, idx) => (
                  <li
                    key={idx}
                    className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-xs"
                  >
                    <span className="font-medium text-slate-700">{doc.type}</span>
                    <a
                      href={doc.url}
                      target="_blank"
                      rel="noreferrer"
                      className="font-semibold text-indigo-600 hover:underline"
                    >
                      Open Document
                    </a>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1 text-xs text-slate-500">No documents uploaded.</p>
            )}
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
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              disabled={moderating}
              onClick={() => handleModerate(inspectVendor._id, "Rejected")}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
            >
              <XCircle className="h-3.5 w-3.5" />
              Reject
            </button>
            <button
              type="button"
              disabled={moderating}
              onClick={() => handleModerate(inspectVendor._id, "Suspended")}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100"
            >
              <Ban className="h-3.5 w-3.5" />
              Suspend
            </button>
            <button
              type="button"
              disabled={moderating}
              onClick={() => handleModerate(inspectVendor._id, "Verified")}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Verify Vendor
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
