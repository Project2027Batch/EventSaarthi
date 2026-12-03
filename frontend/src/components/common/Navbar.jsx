import { Link, useNavigate } from "react-router-dom";
import { ArrowUpRight, LogOut, Menu } from "lucide-react";
import { ROLE_DASHBOARD_HOME } from "../../constants/eventSaarthi";
import { useAuth } from "../../context/AuthContext";
import UserAvatar from "./UserAvatar";

export default function Navbar({ onToggleSidebar, isDashboard = false }) {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const dashboardHref = user?.role ? ROLE_DASHBOARD_HOME[user.role] || "/" : "/";

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
      <div
        className={`mx-auto flex h-16 items-center justify-between gap-4 px-4 sm:px-6 lg:px-8 ${
          isDashboard ? "max-w-[1600px]" : "max-w-7xl"
        }`}
      >
        <div className="flex items-center gap-3">
          {isDashboard && onToggleSidebar ? (
            <button
              type="button"
              onClick={onToggleSidebar}
              aria-label="Toggle navigation menu"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-100 lg:hidden"
            >
              <Menu className="h-4 w-4" strokeWidth={1.75} />
            </button>
          ) : null}

          <Link to="/" className="flex items-center">
            <span className="text-lg font-bold tracking-tight text-slate-950">
              EventSaarthi
            </span>
          </Link>
        </div>

        {!isDashboard ? (
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-8 text-sm font-medium text-slate-600 md:flex"
          >
            <a href="/#categories" className="transition hover:text-slate-950">
              Categories
            </a>
            <Link to="/vendors" className="transition hover:text-slate-950">
              Marketplace
            </Link>
            <a href="/#workflow" className="transition hover:text-slate-950">
              How it works
            </a>
          </nav>
        ) : null}

        <div className="flex items-center gap-2.5">
          {!isDashboard && !isAuthenticated ? (
            <div className="flex items-center gap-2.5">
              <Link
                to="/login"
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-950"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="rounded-lg bg-slate-950 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800"
              >
                Register
              </Link>
            </div>
          ) : null}

          {isAuthenticated ? (
            <div className="flex items-center gap-2.5">
              {!isDashboard ? (
                <Link
                  to={dashboardHref}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-950 px-3.5 py-2 text-xs font-medium text-white transition hover:bg-slate-800"
                >
                  Open workspace
                  <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                </Link>
              ) : null}

              <div className="hidden items-center gap-2 rounded-full border border-slate-200 bg-slate-50/80 py-1 pr-3 pl-1 sm:flex">
                <UserAvatar user={user} size="sm" />
                <span className="max-w-[140px] truncate text-xs font-medium text-slate-800">
                  {user?.name || user?.businessName || user?.email || "Account"}
                </span>
                {user?.role && user.role !== "user" ? (
                  <span className="text-[11px] font-medium text-slate-400 capitalize">
                    {user.role}
                  </span>
                ) : null}
              </div>

              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-950"
              >
                <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span className="hidden sm:inline">Sign out</span>
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </header>
  );
}
