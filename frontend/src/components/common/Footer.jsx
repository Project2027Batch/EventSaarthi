import { Link } from "react-router-dom";
import { USER_ROLES, VENDOR_PROFESSION_LIST } from "../../constants/eventSaarthi";

const BRAND_LOGO_SRC = "/Eventshaarthi-logo2(1600%20x%20400%20px).svg";

export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="border-t border-[#9a5d5d] bg-[#ad6d6d] text-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
          <div className="md:col-span-4">
            <Link to="/" className="inline-block">
              <img
                src={BRAND_LOGO_SRC}
                alt="EventSaarthi"
                className="h-10 w-auto object-contain"
              />
            </Link>
            <p className="mt-3 max-w-xs text-xs leading-relaxed text-white/85">
              Verified photographers, caterers, decorators, venues, and event teams across India.
            </p>
            <div className="mt-5 flex flex-wrap gap-2.5">
              <Link
                to="/vendors"
                className="rounded-lg bg-white px-3.5 py-2 text-xs font-semibold text-slate-950 transition hover:bg-white/90"
              >
                Explore Vendors
              </Link>
              <Link
                to={`/register?role=${USER_ROLES.VENDOR}`}
                className="rounded-lg border border-white/45 px-3.5 py-2 text-xs font-medium text-white transition hover:bg-white/15"
              >
                Partner With Us
              </Link>
            </div>
          </div>

          <div className="md:col-span-3">
            <h3 className="text-xs font-semibold tracking-wider text-white uppercase">
              Services
            </h3>
            <ul className="mt-3 space-y-2 text-xs text-white/85">
              {VENDOR_PROFESSION_LIST.map((prof) => (
                <li key={prof.key}>
                  <Link
                    to={`/vendors?profession=${encodeURIComponent(prof.key)}`}
                    className="transition hover:text-white"
                  >
                    {prof.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-2">
            <h3 className="text-xs font-semibold tracking-wider text-white uppercase">
              Platform
            </h3>
            <ul className="mt-3 space-y-2 text-xs text-white/85">
              <li>
                <Link to="/#about" className="transition hover:text-white">
                  About
                </Link>
              </li>
              <li>
                <Link to="/#workflow" className="transition hover:text-white">
                  How It Works
                </Link>
              </li>
              <li>
                <Link to="/vendors" className="transition hover:text-white">
                  Marketplace
                </Link>
              </li>
              <li>
                <Link
                  to={`/register?role=${USER_ROLES.USER}`}
                  className="transition hover:text-white"
                >
                  Customer Sign Up
                </Link>
              </li>
              <li>
                <Link
                  to={`/register?role=${USER_ROLES.VENDOR}`}
                  className="transition hover:text-white"
                >
                  Vendor Sign Up
                </Link>
              </li>
              <li>
                <Link to="/login" className="transition hover:text-white">
                  Sign In
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3">
            <h3 className="text-xs font-semibold tracking-wider text-white uppercase">
              Contact
            </h3>
            <ul className="mt-3 space-y-2 text-xs text-white/85">
              <li>
                <a
                  href="mailto:eventshaarthi@gmail.com"
                  className="transition hover:text-white"
                >
                  eventshaarthi@gmail.com
                </a>
              </li>
              <li>
                <a href="tel:+917903063561" className="transition hover:text-white">
                  Call: +91 79030 63561
                </a>
              </li>
              <li>
                <a
                  href="https://wa.me/917903063561"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="transition hover:text-white"
                >
                  WhatsApp: +91 79030 63561
                </a>
              </li>
              <li className="pt-1 text-white/75">
                Support: Mon–Sat, 10 AM – 7 PM IST
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-white/20 pt-5 text-xs text-white/80 sm:flex-row sm:items-center sm:justify-between sm:pr-20">
          <p>&copy; {currentYear} EventSaarthi. All rights reserved.</p>
          <p className="text-white/75">Verified Vendors · Direct Quotes · Secure Booking</p>
        </div>
      </div>
    </footer>
  );
}
