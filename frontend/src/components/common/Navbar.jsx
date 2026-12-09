import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowUpRight, Bell, CheckCheck, LogOut, Menu } from "lucide-react";
import { ROLE_DASHBOARD_HOME, ROLE_LABELS, USER_ROLES } from "../../constants/eventSaarthi";
import { useAuth } from "../../context/AuthContext";
import { communicationService } from "../../services/communicationService";
import { formatDateTime } from "../../utils/formatters";
import UserAvatar from "./UserAvatar";

const BRAND_LOGO_SRC = "/Eventshaarthi-logo2(1600%20x%20400%20px).svg";

export default function Navbar({ onToggleSidebar, isDashboard = false }) {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const loadNotifications = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const data = await communicationService.getNotifications({ limit: 8 });
      setNotifications(Array.isArray(data?.notifications) ? data.notifications : []);
      setUnreadCount(Number(data?.unreadCount || 0));
    } catch {
      // Silently ignore transient notification fetch issues
    }
  }, [isAuthenticated]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const handleMarkAllRead = async () => {
    try {
      await communicationService.markAllNotificationsRead();
      setNotifications((prev) => prev.map((item) => ({ ...item, isRead: true })));
      setUnreadCount(0);
    } catch {
      // ignore
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const dashboardHref = user?.role ? ROLE_DASHBOARD_HOME[user.role] || "/" : "/";

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-30 h-16 bg-[#ad6d6d] shadow-[inset_0_-1px_0_rgba(255,255,255,0.15)]">
        <div
          className={`mx-auto flex h-full items-center justify-between gap-4 px-4 sm:px-6 lg:px-8 ${
            isDashboard ? "max-w-[1600px]" : "max-w-7xl"
          }`}
        >
        <div className="flex items-center gap-3">
          {isDashboard && onToggleSidebar ? (
            <button
              type="button"
              onClick={onToggleSidebar}
              aria-label="Toggle navigation menu"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/30 bg-white/10 text-white transition hover:bg-white/20 lg:hidden"
            >
              <Menu className="h-4 w-4" strokeWidth={1.75} />
            </button>
          ) : null}

          <Link to="/" className="flex shrink-0 items-center">
            <img
              src={BRAND_LOGO_SRC}
              alt="EventSaarthi"
              className="h-10 w-auto object-contain sm:h-11"
            />
          </Link>
        </div>

        {!isDashboard ? (
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-8 text-sm font-medium text-white/90 md:flex"
          >
            <a href="/#categories" className="transition hover:text-white">
              Categories
            </a>
            <Link to="/vendors" className="transition hover:text-white">
              Marketplace
            </Link>
            <a href="/#workflow" className="transition hover:text-white">
              How it works
            </a>
            <Link to="/#about" className="transition hover:text-white">
              About
            </Link>
          </nav>
        ) : null}

        <div className="flex items-center gap-2.5">
          {!isDashboard && !isAuthenticated ? (
            <div className="flex items-center gap-2.5">
              <Link
                to="/login"
                className="rounded-lg border border-white/45 px-4 py-2 text-sm font-medium text-white transition hover:bg-white/15"
              >
                Login
              </Link>
              <Link
                to="/business-login"
                className="rounded-lg bg-white px-4 py-2 text-sm font-medium text-slate-950 transition hover:bg-white/90"
              >
                Business Login
              </Link>
            </div>
          ) : null}

          {isAuthenticated ? (
            <div className="flex items-center gap-2.5">
              {!isDashboard ? (
                <Link
                  to={dashboardHref}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-2 text-xs font-medium text-slate-950 transition hover:bg-white/90"
                >
                  Open Dashboard
                  <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                </Link>
              ) : null}

              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen((prev) => !prev);
                    if (!notifOpen) loadNotifications();
                  }}
                  aria-label="Notifications"
                  className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/30 bg-white/10 text-white transition hover:bg-white/20"
                >
                  <Bell className="h-4 w-4" strokeWidth={1.75} />
                  {unreadCount > 0 ? (
                    <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-indigo-600 px-1 text-[10px] font-bold text-white">
                      {unreadCount > 9 ? "9+" : unreadCount}
                    </span>
                  ) : null}
                </button>

                {notifOpen ? (
                  <div className="absolute right-0 mt-2 w-80 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
                    <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                      <span className="text-xs font-semibold text-slate-900">Notifications</span>
                      {unreadCount > 0 ? (
                        <button
                          type="button"
                          onClick={handleMarkAllRead}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 hover:text-indigo-700"
                        >
                          <CheckCheck className="h-3.5 w-3.5" strokeWidth={1.75} />
                          Mark all read
                        </button>
                      ) : null}
                    </div>
                    <div className="max-h-72 divide-y divide-slate-100 overflow-y-auto">
                      {notifications.length === 0 ? (
                        <p className="px-4 py-6 text-center text-xs text-slate-500">
                          No notifications yet.
                        </p>
                      ) : (
                        notifications.map((item) => (
                          <div
                            key={item._id}
                            className={`px-4 py-3 text-xs ${item.isRead ? "bg-white" : "bg-indigo-50/40"}`}
                          >
                            <p className="font-semibold text-slate-900">{item.title}</p>
                            <p className="mt-0.5 text-slate-600">{item.message}</p>
                            <p className="mt-1 text-[10px] text-slate-400">
                              {formatDateTime(item.createdAt)}
                            </p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                ) : null}
              </div>

              <div className="hidden items-center gap-2 rounded-full border border-white/25 bg-white/10 py-1 pr-3 pl-1 sm:flex">
                <UserAvatar user={user} size="sm" />
                <span className="max-w-[140px] truncate text-xs font-medium text-white">
                  {user?.name || user?.email || "Account"}
                </span>
                {user?.role && user.role !== USER_ROLES.USER ? (
                  <span className="text-[11px] font-medium text-white/80">
                    {ROLE_LABELS[user.role] || user.role}
                  </span>
                ) : null}
              </div>

              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/30 bg-white/10 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-white/20"
              >
                <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span className="hidden sm:inline">Sign out</span>
              </button>
            </div>
          ) : null}
        </div>
        </div>
      </header>
      <div className="h-16 shrink-0 bg-[#ad6d6d]" aria-hidden="true" />
    </>
  );
}
