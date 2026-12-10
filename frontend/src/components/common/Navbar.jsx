import { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { ROLE_DASHBOARD_HOME, USER_ROLES } from "../../constants/eventSaarthi";
import { useAuth } from "../../context/AuthContext";
import eventshaarthiLogo from "../../assets/eventshaarthi-logo.svg";
import UserAvatar from "./UserAvatar";

const PUBLIC_NAV_LINKS = [
  { label: "Categories", to: "/#categories", isHash: true },
  { label: "Marketplace", to: "/vendors" },
  { label: "How It Works", to: "/#workflow", isHash: true },
  { label: "About", to: "/about" },
  { label: "Privacy Policy", to: "/privacy-policy" },
  { label: "Refund Policy", to: "/refund-policy" },
  { label: "Contact", to: "/contact" },
];

export default function Navbar({ onToggleSidebar, isDashboard = false }) {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname, hash } = useLocation();
  const [accountOpen, setAccountOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    setMobileMenuOpen(false);
    setAccountOpen(false);
  }, [pathname, hash]);

  const handleLogout = async () => {
    setAccountOpen(false);
    setMobileMenuOpen(false);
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
          className={`mx-auto flex h-full items-center justify-between gap-2 px-3 sm:gap-3 sm:px-6 lg:px-8 ${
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

            <Link
              to="/"
              onClick={() => setMobileMenuOpen(false)}
              className="flex shrink-0 items-center"
            >
              <img
                src={eventshaarthiLogo}
                alt="EventSaarthi"
                className="h-7 w-auto object-contain sm:h-9 lg:h-11"
              />
            </Link>
          </div>

          {!isDashboard ? (
            <nav
              aria-label="Primary navigation"
              className="hidden items-center gap-5 text-sm font-medium whitespace-nowrap text-white/90 lg:flex xl:gap-6"
            >
              {PUBLIC_NAV_LINKS.map((item) =>
                item.isHash ? (
                  <Link key={item.label} to={item.to} className="transition hover:text-white">
                    {item.label}
                  </Link>
                ) : (
                  <NavLink
                    key={item.label}
                    to={item.to}
                    className={({ isActive }) =>
                      `transition hover:text-white ${
                        isActive ? "font-semibold text-white underline underline-offset-4" : ""
                      }`
                    }
                  >
                    {item.label}
                  </NavLink>
                ),
              )}
            </nav>
          ) : null}

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {!isDashboard && !isAuthenticated ? (
              <div className="flex items-center gap-1.5 sm:gap-2.5">
                <Link
                  to="/login"
                  className="rounded-lg border border-white/45 px-2.5 py-1.5 text-[11px] font-medium whitespace-nowrap text-white transition hover:bg-white/15 sm:px-4 sm:py-2 sm:text-sm"
                >
                  Login
                </Link>
                <Link
                  to="/business-login"
                  className="rounded-lg bg-white px-2.5 py-1.5 text-[11px] font-medium whitespace-nowrap text-slate-950 transition hover:bg-white/90 sm:px-4 sm:py-2 sm:text-sm"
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

            {!isDashboard ? (
              <button
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                aria-expanded={mobileMenuOpen}
                aria-label="Toggle site navigation"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/30 text-white transition hover:bg-white/15 lg:hidden"
              >
                {mobileMenuOpen ? (
                  <X className="h-4 w-4" strokeWidth={1.75} />
                ) : (
                  <Menu className="h-4 w-4" strokeWidth={1.75} />
                )}
              </button>
            ) : null}
          </div>
        </div>
      </header>

      {!isDashboard && mobileMenuOpen ? (
        <div className="fixed inset-x-0 top-16 z-20 border-t border-white/15 bg-[#ad6d6d] px-4 py-4 shadow-lg lg:hidden">
          <nav aria-label="Mobile navigation" className="mx-auto flex max-w-7xl flex-col gap-1">
            {PUBLIC_NAV_LINKS.map((item) =>
              item.isHash ? (
                <Link
                  key={item.label}
                  to={item.to}
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-white/90 transition hover:bg-white/15 hover:text-white"
                >
                  {item.label}
                </Link>
              ) : (
                <NavLink
                  key={item.label}
                  to={item.to}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    `rounded-lg px-3 py-2 text-sm font-medium transition hover:bg-white/15 hover:text-white ${
                      isActive ? "bg-white/20 font-semibold text-white" : "text-white/90"
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ),
            )}
          </nav>
        </div>
      ) : null}

      <div className="h-16 shrink-0 bg-[#ad6d6d]" aria-hidden="true" />
    </>
  );
}
