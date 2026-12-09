import { Link, NavLink } from "react-router-dom";
import {
  Briefcase,
  CalendarDays,
  ClipboardList,
  Layers,
  LayoutDashboard,
  MessageSquare,
  ShieldAlert,
  Store,
  UserCheck,
  UserCog,
  Users,
  X,
} from "lucide-react";
import { ROLE_LABELS, USER_ROLES } from "../../constants/eventSaarthi";
import { useAuth } from "../../context/AuthContext";
import UserAvatar from "./UserAvatar";

function buildNavItems(role) {
  if (role === USER_ROLES.USER) {
    return [
      { to: "/dashboard/user", label: "Overview", icon: LayoutDashboard, end: true },
      { to: "/dashboard/user/marketplace", label: "Explore Vendors", icon: Store },
      { to: "/dashboard/user/bookings", label: "Enquiries & Bookings", icon: ClipboardList },
      { to: "/dashboard/user/messages", label: "Messages", icon: MessageSquare },
      { to: "/dashboard/user/profile", label: "Profile & Favorites", icon: UserCog },
    ];
  }

  if (role === USER_ROLES.VENDOR) {
    return [
      { to: "/dashboard/vendor", label: "Overview", icon: LayoutDashboard, end: true },
      { to: "/dashboard/vendor/workspace", label: "Multi-Type Workspaces", icon: Layers },
      { to: "/dashboard/vendor/services", label: "Packages & Services", icon: Briefcase },
      { to: "/dashboard/vendor/bookings", label: "Enquiries & Bookings", icon: ClipboardList },
      { to: "/dashboard/vendor/messages", label: "Messages", icon: MessageSquare },
      { to: "/dashboard/vendor/calendar", label: "Profile & Verification", icon: CalendarDays },
    ];
  }

  if (role === USER_ROLES.ADMIN) {
    return [
      { to: "/dashboard/admin", label: "Analytics", icon: LayoutDashboard, end: true },
      { to: "/dashboard/admin/vendors", label: "All Vendors", icon: UserCheck },
      { to: "/dashboard/admin/users", label: "All Users", icon: Users },
      { to: "/dashboard/admin/oversight", label: "Bookings & Catalog", icon: ShieldAlert },
    ];
  }

  return [];
}

export default function Sidebar({ isOpen, onClose }) {
  const { user } = useAuth();
  const navItems = buildNavItems(user?.role);

  const navContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        <div className="mb-5 px-2.5">
          <p className="text-[11px] font-medium tracking-wider text-slate-400 uppercase">
            {ROLE_LABELS[user?.role] || user?.role || "Workspace"} Portal
          </p>
          <p className="mt-0.5 text-xs font-semibold text-slate-900">
            {user?.role === USER_ROLES.ADMIN
              ? "Platform Governance"
              : user?.role === USER_ROLES.VENDOR
                ? "Multi-Profession Studio"
                : "Event Planning Hub"}
          </p>
        </div>

        <nav className="space-y-1" aria-label="Dashboard navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition ${
                    isActive
                      ? "bg-[#FAF0F0] font-semibold text-[#8d5252]"
                      : "font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      className={`h-4 w-4 shrink-0 ${isActive ? "text-[#ad6d6d]" : "text-slate-400"}`}
                      strokeWidth={1.75}
                    />
                    <span className="truncate">{item.label}</span>
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>

      <Link
        to={
          user?.role === USER_ROLES.ADMIN
            ? "/dashboard/admin"
            : user?.role === USER_ROLES.VENDOR
              ? "/dashboard/vendor/calendar"
              : "/dashboard/user/profile"
        }
        onClick={onClose}
        className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-2.5 transition hover:border-slate-200 hover:bg-slate-100/70"
      >
        <UserAvatar user={user} size="md" />
        <div className="min-w-0 text-xs">
          <p className="truncate font-semibold text-slate-900">
            {user?.name || "EventSaarthi"}
          </p>
          <p className="truncate text-[11px] text-slate-500">
            {user?.email || "Signed in"}
          </p>
        </div>
      </Link>
    </div>
  );

  return (
    <>
      <aside className="hidden w-64 shrink-0 border-r border-slate-200/80 bg-white lg:block">
        <div className="sticky top-16 h-[calc(100vh-4rem)] overflow-y-auto">
          {navContent}
        </div>
      </aside>

      {isOpen ? (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/35 backdrop-blur-[1px]"
            onClick={onClose}
          />
          <aside className="relative z-50 flex w-68 max-w-[85vw] flex-col border-r border-slate-200 bg-white shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-slate-200 px-4">
              <span className="text-sm font-semibold text-slate-900">Menu</span>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close navigation menu"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">{navContent}</div>
          </aside>
        </div>
      ) : null}
    </>
  );
}
