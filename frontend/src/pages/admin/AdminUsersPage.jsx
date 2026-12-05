import { useCallback, useEffect, useState } from "react";
import { Ban, CheckCircle2, Search, Users } from "lucide-react";
import DataTable from "../../components/common/DataTable";
import StatusBadge from "../../components/common/StatusBadge";
import { USER_ROLES } from "../../constants/eventSaarthi";
import { adminService } from "../../services/adminService";
import { formatDate, getApiErrorMessage } from "../../utils/formatters";

export default function AdminUsersPage() {
  const [filters, setFilters] = useState({
    search: "",
    role: "",
    status: "",
    page: 1,
    limit: 15,
  });

  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await adminService.getUsers(filters);
      setUsers(Array.isArray(response?.users) ? response.users : []);
      setPagination(response?.pagination || null);
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to fetch user directory."));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleUpdateUser = async (userId, patch) => {
    setBusyId(userId);
    setError(null);
    try {
      await adminService.updateUserAccess(userId, patch);
      await loadUsers();
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to update user access."));
    } finally {
      setBusyId(null);
    }
  };

  const columns = [
    {
      key: "name",
      label: "User",
      render: (row) => (
        <div>
          <p className="font-semibold text-slate-900">{row.name || "Unnamed User"}</p>
          <p className="text-xs text-slate-500">{row.email}</p>
        </div>
      ),
    },
    {
      key: "role",
      label: "Role",
      render: (row) => (
        <select
          aria-label={`Role for ${row.email}`}
          disabled={busyId === row._id}
          value={row.role}
          onChange={(e) => handleUpdateUser(row._id, { role: e.target.value })}
          className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-800 focus:border-slate-900 focus:outline-none"
        >
          <option value={USER_ROLES.USER}>Customer</option>
          <option value={USER_ROLES.VENDOR}>Vendor</option>
          <option value={USER_ROLES.ADMIN}>Admin</option>
        </select>
      ),
    },
    {
      key: "linkedData",
      label: "Profile Data",
      render: (row) => {
        if (row.role === USER_ROLES.VENDOR) {
          return row.vendorProfile ? (
            <div className="text-xs">
              <p className="font-medium text-slate-800">{row.vendorProfile.businessName}</p>
              <p className="text-slate-500">
                {(row.vendorProfile.professions || []).join(", ")}
              </p>
            </div>
          ) : (
            <span className="text-xs text-slate-400">No vendor profile yet</span>
          );
        }
        if (row.role === USER_ROLES.USER) {
          const plans = row.customerProfile?.eventPlans?.length || 0;
          const favs = row.customerProfile?.favoriteVendors?.length || 0;
          return (
            <span className="text-xs text-slate-600">
              {plans} event plan{plans === 1 ? "" : "s"} • {favs} saved
            </span>
          );
        }
        return (
          <span className="text-xs text-slate-600">
            {row.adminProfile?.department || "Platform Governance"}
          </span>
        );
      },
    },
    {
      key: "createdAt",
      label: "Joined",
      render: (row) => formatDate(row.createdAt),
    },
    {
      key: "status",
      label: "Account Status",
      render: (row) => <StatusBadge status={row.isSuspended ? "Suspended" : "Active"} />,
    },
    {
      key: "actions",
      label: "Access Control",
      render: (row) =>
        row.isSuspended ? (
          <button
            type="button"
            disabled={busyId === row._id}
            onClick={() => handleUpdateUser(row._id, { isSuspended: false })}
            className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} />
            Activate
          </button>
        ) : (
          <button
            type="button"
            disabled={busyId === row._id}
            onClick={() => handleUpdateUser(row._id, { isSuspended: true })}
            className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
          >
            <Ban className="h-3.5 w-3.5" strokeWidth={1.75} />
            Suspend
          </button>
        ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          All Users & Access Control
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          View every dynamically registered Customer, Vendor, and Admin account with their live profile data.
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
            placeholder="Search name, email, or city..."
            className="w-full rounded-lg border border-slate-300 py-2 pr-3 pl-9 text-sm focus:border-slate-900 focus:outline-none"
          />
        </div>

        <select
          value={filters.role}
          onChange={(e) => setFilters((prev) => ({ ...prev, role: e.target.value, page: 1 }))}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
        >
          <option value="">All Roles</option>
          <option value={USER_ROLES.USER}>Customer</option>
          <option value={USER_ROLES.VENDOR}>Vendor</option>
          <option value={USER_ROLES.ADMIN}>Admin</option>
        </select>

        <select
          value={filters.status}
          onChange={(e) => setFilters((prev) => ({ ...prev, status: e.target.value, page: 1 }))}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
        >
          <option value="">All Statuses</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
        </select>
      </div>

      <DataTable
        columns={columns}
        data={users}
        loading={loading}
        error={error}
        onRetry={loadUsers}
        pagination={pagination}
        onPageChange={(page) => setFilters((prev) => ({ ...prev, page }))}
        emptyIcon={Users}
        emptyTitle="No matching users found"
        emptyDescription="Registered user accounts will appear here."
      />
    </div>
  );
}
