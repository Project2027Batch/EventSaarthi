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
      const list = Array.isArray(response)
        ? response
        : Array.isArray(response?.users)
          ? response.users
          : [];
      setUsers(list);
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
    try {
      await adminService.updateUserAccess(userId, patch);
      await loadUsers();
    } catch (err) {
      setError(getApiErrorMessage(err, "Unable to update user permissions."));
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
          <p className="text-xs text-slate-500">{row.email || "--"}</p>
        </div>
      ),
    },
    {
      key: "role",
      label: "Role",
      render: (row) => {
        const id = row._id || row.id;
        return (
          <select
            aria-label={`Role for ${row.email}`}
            disabled={busyId === id}
            value={row.role || USER_ROLES.USER}
            onChange={(e) => handleUpdateUser(id, { role: e.target.value })}
            className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-800 focus:border-indigo-600 focus:outline-none"
          >
            <option value={USER_ROLES.USER}>User</option>
            <option value={USER_ROLES.VENDOR}>Vendor</option>
            <option value={USER_ROLES.ADMIN}>Admin</option>
          </select>
        );
      },
    },
    {
      key: "city",
      label: "City",
      render: (row) => row.city || "--",
    },
    {
      key: "createdAt",
      label: "Joined",
      render: (row) => formatDate(row.createdAt),
    },
    {
      key: "status",
      label: "Account Status",
      render: (row) => <StatusBadge status={row.status || "Active"} />,
    },
    {
      key: "actions",
      label: "Access Control",
      render: (row) => {
        const id = row._id || row.id;
        const isSuspended = row.status === "Suspended";
        return isSuspended ? (
          <button
            type="button"
            disabled={busyId === id}
            onClick={() => handleUpdateUser(id, { status: "Active" })}
            className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} />
            Activate
          </button>
        ) : (
          <button
            type="button"
            disabled={busyId === id}
            onClick={() => handleUpdateUser(id, { status: "Suspended" })}
            className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
          >
            <Ban className="h-3.5 w-3.5" strokeWidth={1.75} />
            Suspend
          </button>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">User Directory</h1>
        <p className="mt-1 text-sm text-slate-500">
          Search registered platform accounts, manage role assignments, and enforce account status controls.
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
            placeholder="Search by name or email..."
            className="w-full rounded-lg border border-slate-300 py-2 pr-3 pl-9 text-sm focus:border-indigo-600 focus:outline-none"
          />
        </div>

        <select
          value={filters.role}
          onChange={(e) => setFilters((prev) => ({ ...prev, role: e.target.value, page: 1 }))}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
        >
          <option value="">All Roles</option>
          <option value={USER_ROLES.USER}>User</option>
          <option value={USER_ROLES.VENDOR}>Vendor</option>
          <option value={USER_ROLES.ADMIN}>Admin</option>
        </select>

        <select
          value={filters.status}
          onChange={(e) => setFilters((prev) => ({ ...prev, status: e.target.value, page: 1 }))}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
        >
          <option value="">All Statuses</option>
          <option value="Active">Active</option>
          <option value="Suspended">Suspended</option>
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
        emptyTitle="No users found"
        emptyDescription="Registered platform accounts matching your filters will appear here."
      />
    </div>
  );
}
