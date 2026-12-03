import { NavLink } from "react-router-dom";
import {
  Briefcase,
  CalendarDays,
  ClipboardList,
  Layers,
  LayoutDashboard,
  ShieldAlert,
  UserCheck,
  UserCog,
  Users,
  X,
} from "lucide-react";
import {
  USER_ROLES,
  VENDOR_SPECIALIZATIONS,
} from "../../constants/eventSaarthi";
import { useAuth } from "../../context/AuthContext";
import UserAvatar from "./UserAvatar";

const VENDOR_WORKSPACE_LABELS = {
  photographer_videographer: "Portfolio & Shoots",
  birthday_party: "Themes & Setup",
  event_organizer: "Proposals & Tasks",
  event_guider: "Slots & Routing",
};

function buildNavItems(role, specializationKey) {
  if (role === USER_ROLES.USER) {
    return [
      { to: "/dashboard/user", label: "Overview", icon: LayoutDashboard, end: true },
      { to: "/dashboard/user/bookings", label: "My Bookings", icon: ClipboardList },
      { to: "/dashboard/user/profile", label: "Profile", icon: UserCog },
    ];
  }

  if (role === USER_ROLES.VENDOR) {
    return [
      { to: "/dashboard/vendor", label: "Overview", icon: LayoutDashboard, end: true },
      { to: "/dashboard/vendor/services", label: "Services", icon: Briefcase },
      { to: "/dashboard/vendor/bookings", label: "Bookings", icon: ClipboardList },
      {
        to: "/dashboard/vendor/workspace",
        label: VENDOR_WORKSPACE_LABELS[specializationKey] || "Workspace",
        icon: Layers,
      },
      { to: "/dashboard/vendor/calendar", label: "Availability", icon: CalendarDays },
    ];
  }

  if (role === USER_ROLES.ADMIN) {
    return [
      { to: "/dashboard/admin", label: "Analytics", icon: LayoutDashboard, end: true },
      { to: "/dashboard/admin/vendors", label: "Vendor Governance", icon: UserCheck },
      { to: "/dashboard/admin/users", label: "Users", icon: Users },
      { to: "/dashboard/admin/oversight", label: "Oversight", icon: ShieldAlert },
    ];
  }

  return [];
}

export default function Sidebar({ isOpen, onClose }) {
  const { user } = useAuth();
  const specializationKey = user?.specialization || user?.vendorCategory;
  const specMeta = specializationKey ? VENDOR_SPECIALIZATIONS[specializationKey] : null;
  const navItems = buildNavItems(user?.role, specializationKey);

  const navContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        {user?.role !== USER_ROLES.USER ? (
          <div className="mb-5 px-2.5">
            <p className="text-[11px] font-medium tracking-wider text-slate-400 uppercase">
              {user?.role || "Workspace"} Portal
            </p>
            {specMeta ? (
              <p className="mt-0.5 text-xs font-semibold text-slate-900">{specMeta.label}</p>
            ) : null}
          </div>
        ) : null}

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
                      ? "bg-slate-100 font-semibold text-slate-950"
                      : "font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      className={`h-4 w-4 shrink-0 ${isActive ? "text-slate-950" : "text-slate-400"}`}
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

      <div className="flex items-center gap-3 border-t border-slate-100 px-2 pt-4">
        <UserAvatar user={user} size="md" />
        <div className="min-w-0 text-xs">
          <p className="truncate font-semibold text-slate-900">
            {user?.businessName || user?.name || "EventSaarthi"}
          </p>
          <p className="truncate text-[11px] text-slate-400">
            {user?.email || "Signed in"}
          </p>
        </div>
      </div>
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
