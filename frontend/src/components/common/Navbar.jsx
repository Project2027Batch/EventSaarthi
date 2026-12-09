import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Menu } from "lucide-react";
import { ROLE_DASHBOARD_HOME, USER_ROLES } from "../../constants/eventSaarthi";
import { useAuth } from "../../context/AuthContext";
import UserAvatar from "./UserAvatar";

const BRAND_LOGO_SRC = "/Eventshaarthi-logo2(1600%20x%20400%20px).svg";

export default function Navbar({ onToggleSidebar, isDashboard = false }) {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const [accountOpen, setAccountOpen] = useState(false);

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

          <div className="flex items-center">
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
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setAccountOpen((prev) => !prev)}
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
            ) : null}
          </div>
        </div>
      </header>
      <div className="h-16 shrink-0 bg-[#ad6d6d]" aria-hidden="true" />
    </>
  );
}
