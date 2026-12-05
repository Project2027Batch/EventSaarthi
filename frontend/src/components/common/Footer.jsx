import { Link } from "react-router-dom";
import { VENDOR_SPECIALIZATION_LIST } from "../../constants/eventSaarthi";
import logo from "../../assets/Logo.svg";

export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="border-t border-slate-900 bg-slate-950 text-slate-300">
      <div className="mx-auto max-w-7xl px-4 pt-14 pb-16 sm:px-6 sm:pb-12 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <Link to="/" className="inline-block">
              <img src={logo} alt="EventSaarthi" className="h-9 w-auto" />
            </Link>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-slate-400">
              Event discovery and vendor booking platform for hosts, photographers, planners, and coordinators.
            </p>
          </div>

          <div className="lg:col-span-2">
            <h3 className="text-xs font-semibold tracking-wider text-white uppercase">
              Explore
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
              <li>
                <a href="/#categories" className="transition hover:text-white">
                  Categories
                </a>
              </li>
              <li>
                <Link to="/vendors" className="transition hover:text-white">
                  Marketplace
                </Link>
              </li>
              <li>
                <a href="/#workflow" className="transition hover:text-white">
                  How it works
                </a>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-3">
            <h3 className="text-xs font-semibold tracking-wider text-white uppercase">
              Specializations
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
              {VENDOR_SPECIALIZATION_LIST.map((spec) => (
                <li key={spec.key}>
                  <Link
                    to={`/vendors/${encodeURIComponent(spec.key)}`}
                    className="transition hover:text-white"
                  >
                    {spec.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-3">
            <h3 className="text-xs font-semibold tracking-wider text-white uppercase">
              Get Started
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
              <li>
                <Link to="/register?role=user" className="transition hover:text-white">
                  Create host account
                </Link>
              </li>
              <li>
                <Link to="/register?role=vendor" className="transition hover:text-white">
                  Register as vendor
                </Link>
              </li>
              <li>
                <Link to="/login" className="transition hover:text-white">
                  Login
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-slate-800/80 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center">
          <p>&copy; {currentYear} EventSaarthi. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-5">
            <Link to="/vendors" className="transition hover:text-slate-300">
              Browse Vendors
            </Link>
            <Link to="/register?role=vendor" className="transition hover:text-slate-300">
              Partner With Us
            </Link>
            <Link to="/login" className="transition hover:text-slate-300">
              Login
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
