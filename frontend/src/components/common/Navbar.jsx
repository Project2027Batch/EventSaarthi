import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Bell, CheckCheck, Menu } from "lucide-react";
import { ROLE_DASHBOARD_HOME, USER_ROLES } from "../../constants/eventSaarthi";
import { useAuth } from "../../context/AuthContext";
import { communicationService } from "../../services/communicationService";
import { formatDateTime } from "../../utils/formatters";
import UserAvatar from "./UserAvatar";

const BRAND_LOGO_SRC = "/Eventshaarthi-logo2(1600%20x%20400%20px).svg";

export default function Navbar({ onToggleSidebar, isDashboard = false }) {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const [notifOpen, setNotifOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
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
    setAccountOpen(false);
    await logout();
    navigate("/login");
  };

  const dashboardHref = user?.role ? ROLE_DASHBOARD_HOME[user.role] || "/" : "/";
  const profileHref =
    user?.role === USER_ROLES.VENDOR
      ? "/dashboard/vendor/calendar"
      : user?.role === USER_ROLES.USER
        ? "/dashboard/user/profile"
        : dashboardHref;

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
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-white/90 transition hover:bg-white/15 hover:text-white lg:hidden"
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

          <div className="flex items-center gap-1.5">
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
              <div className="flex items-center gap-1.5">
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      setAccountOpen(false);
                      setNotifOpen((prev) => !prev);
                      if (!notifOpen) loadNotifications();
                    }}
                    aria-label="Notifications"
                    className="relative inline-flex h-9 w-9 items-center justify-center rounded-full text-white/90 transition hover:bg-white/15 hover:text-white"
                  >
                    <Bell className="h-4 w-4" strokeWidth={1.75} />
                    {unreadCount > 0 ? (
                      <span
                        aria-hidden="true"
                        className="absolute top-2 right-2 h-2 w-2 rounded-full bg-white"
                      />
                    ) : null}
                  </button>

                  {notifOpen ? (
                    <div className="absolute right-0 mt-2 w-72 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
                      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5">
                        <span className="text-xs font-semibold text-slate-900">Notifications</span>
                        {unreadCount > 0 ? (
                          <button
                            type="button"
                            onClick={handleMarkAllRead}
                            className="inline-flex items-center gap-1 text-[11px] font-medium text-[#8d5252] hover:underline"
                          >
                            <CheckCheck className="h-3.5 w-3.5" strokeWidth={1.75} />
                            Mark read
                          </button>
                        ) : null}
                      </div>
                      <div className="max-h-64 divide-y divide-slate-100 overflow-y-auto">
                        {notifications.length === 0 ? (
                          <p className="px-4 py-5 text-center text-xs text-slate-500">
                            No notifications
                          </p>
                        ) : (
                          notifications.map((item) => (
                            <div
                              key={item._id}
                              className={`px-4 py-2.5 text-xs ${item.isRead ? "bg-white" : "bg-[#faf4f4]"}`}
                            >
                              <p className="font-medium text-slate-900">{item.title}</p>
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

                <div className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      setNotifOpen(false);
                      setAccountOpen((prev) => !prev);
                    }}
                    aria-expanded={accountOpen}
                    aria-label="Account menu"
                    className="rounded-full p-0.5 ring-2 ring-white/35 transition hover:ring-white/80"
                  >
                    <UserAvatar user={user} size="sm" />
                  </button>

                  {accountOpen ? (
                    <div className="absolute right-0 mt-2 w-44 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
                      <div className="border-b border-slate-100 px-3.5 py-2.5">
                        <p className="truncate text-xs font-semibold text-slate-900">
                          {user?.name || user?.email || "Account"}
                        </p>
                      </div>

                      <div className="p-1 text-xs">
                        {!isDashboard ? (
                          <Link
                            to={dashboardHref}
                            onClick={() => setAccountOpen(false)}
                            className="block rounded-lg px-3 py-1.5 font-medium text-slate-700 transition hover:bg-slate-50 hover:text-slate-950"
                          >
                            Dashboard
                          </Link>
                        ) : null}
                        {user?.role !== USER_ROLES.ADMIN ? (
                          <Link
                            to={profileHref}
                            onClick={() => setAccountOpen(false)}
                            className="block rounded-lg px-3 py-1.5 font-medium text-slate-700 transition hover:bg-slate-50 hover:text-slate-950"
                          >
                            Profile
                          </Link>
                        ) : null}
                        <button
                          type="button"
                          onClick={handleLogout}
                          className="block w-full rounded-lg px-3 py-1.5 text-left font-medium text-rose-600 transition hover:bg-rose-50"
                        >
                          Sign out
                        </button>
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </header>
      <div className="h-16 shrink-0 bg-[#ad6d6d]" aria-hidden="true" />
    </>
  );
}
