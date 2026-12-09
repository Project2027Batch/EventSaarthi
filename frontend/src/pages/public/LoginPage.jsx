import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { AlertCircle, ArrowLeft, Eye, EyeOff, Info, Lock, LogIn, Mail } from "lucide-react";
import authLoginImage from "../../assets/auth-login.webp";
import authVendorImage from "../../assets/auth-register-vendor.webp";
import AuthSplitLayout from "../../components/common/AuthSplitLayout";
import VendorCategoryPicker from "../../components/common/VendorCategoryPicker";
import { ROLE_DASHBOARD_HOME, USER_ROLES } from "../../constants/eventSaarthi";
import { useAuth } from "../../context/AuthContext";
import { getApiErrorMessage } from "../../utils/formatters";

const REMEMBERED_EMAIL_KEY = "eventsaarthi_remembered_email";

export default function LoginPage() {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { login } = useAuth();

  const isAdminPortal =
    location.pathname === "/admin-login" || searchParams.get("portal") === "admin";
  const isBusinessPortal =
    !isAdminPortal &&
    (location.pathname === "/business-login" || searchParams.get("portal") === "business");

  const registerHref = isBusinessPortal
    ? `/register?role=${USER_ROLES.VENDOR}`
    : `/register?role=${USER_ROLES.USER}`;

  const [email, setEmail] = useState(() => localStorage.getItem(REMEMBERED_EMAIL_KEY) || "");
  const [password, setPassword] = useState("");
  const [vendorCategories, setVendorCategories] = useState([]);
  const [rememberMe, setRememberMe] = useState(() =>
    Boolean(localStorage.getItem(REMEMBERED_EMAIL_KEY)),
  );
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [infoMessage, setInfoMessage] = useState("");

  useEffect(() => {
    setErrorMessage("");
    setInfoMessage("");
    if (isAdminPortal) {
      setEmail("admin@eventsaarthi.com");
    } else {
      setEmail(localStorage.getItem(REMEMBERED_EMAIL_KEY) || "");
    }
  }, [isAdminPortal]);

  const toggleVendorCategory = (categoryKey) => {
    setVendorCategories((prev) =>
      prev.includes(categoryKey)
        ? prev.filter((item) => item !== categoryKey)
        : [...prev, categoryKey],
    );
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorMessage("");
    setInfoMessage("");

    if (!email.trim() || !password) {
      setErrorMessage("Please enter your email and password.");
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (rememberMe) {
      localStorage.setItem(REMEMBERED_EMAIL_KEY, normalizedEmail);
    } else {
      localStorage.removeItem(REMEMBERED_EMAIL_KEY);
    }

    setSubmitting(true);
    try {
      const signedInUser = await login({
        email: normalizedEmail,
        password,
        ...(isBusinessPortal && vendorCategories.length > 0 ? { vendorCategories } : {}),
      });

      const dashboardPath = ROLE_DASHBOARD_HOME[signedInUser?.role] || "/";
      const fromPath = location.state?.from?.pathname;
      const redirectTarget =
        fromPath && fromPath.startsWith(dashboardPath) ? fromPath : dashboardPath;
      navigate(redirectTarget, { replace: true });
    } catch (error) {
      setErrorMessage(
        getApiErrorMessage(error, "Invalid credentials or account access restricted."),
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthSplitLayout
      panelImage={isBusinessPortal ? authVendorImage : authLoginImage}
      panelTitle={
        isAdminPortal
          ? "Admin Console."
          : isBusinessPortal
            ? "Partner Workspace."
            : "Welcome back."
      }
    >
      <div className="mx-auto w-full max-w-sm">
        <div className="flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-500 transition hover:text-stone-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
            Back
          </Link>
          <span className="text-[11px] font-semibold tracking-wider text-[#ad6d6d] uppercase">
            {isAdminPortal ? "Admin" : isBusinessPortal ? "Business" : "Personal"}
          </span>
        </div>

        <h1 className="mt-6 font-serif text-3xl font-bold tracking-tight text-stone-900">
          {isAdminPortal ? "Admin Login" : isBusinessPortal ? "Business Login" : "Sign in"}
        </h1>

        {!isAdminPortal ? (
          <div className="mt-5 grid grid-cols-2 gap-1.5 rounded-xl border border-stone-200 bg-stone-50/80 p-1">
            <span className="rounded-lg bg-[#ad6d6d] px-3 py-2 text-center text-xs font-semibold text-white shadow-xs">
              Sign in
            </span>
            <Link
              to={registerHref}
              className="rounded-lg px-3 py-2 text-center text-xs font-semibold text-stone-600 transition hover:bg-white hover:text-stone-950"
            >
              Create account
            </Link>
          </div>
        ) : null}

        {errorMessage ? (
          <div
            role="alert"
            className="mt-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs font-medium text-rose-700"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} />
            <span>{errorMessage}</span>
          </div>
        ) : null}

        {infoMessage ? (
          <div
            role="status"
            className="mt-5 flex items-start gap-2.5 rounded-xl border border-stone-200 bg-[#FAF8F5] px-3.5 py-3 text-xs font-medium text-stone-700"
          >
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#ad6d6d]" strokeWidth={1.75} />
            <span>{infoMessage}</span>
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-xs font-semibold text-stone-700">
              Email Address
            </label>
            <div className="relative mt-1.5">
              <Mail
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-stone-400"
                strokeWidth={1.75}
              />
              <input
                id="login-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={
                  isAdminPortal
                    ? "admin@eventsaarthi.com"
                    : isBusinessPortal
                      ? "vendor@yourbusiness.com"
                      : "you@example.com"
                }
                className="w-full rounded-lg border border-stone-200 bg-white py-2.5 pr-3.5 pl-10 text-sm text-stone-900 placeholder:text-stone-400 focus:border-[#ad6d6d] focus:ring-2 focus:ring-[#ad6d6d]/15 focus:outline-none"
              />
            </div>
          </div>

          {isBusinessPortal ? (
            <VendorCategoryPicker
              selectedCategories={vendorCategories}
              onToggle={toggleVendorCategory}
              hint="Optional"
            />
          ) : null}

          <div>
            <label htmlFor="login-password" className="block text-xs font-semibold text-stone-700">
              Password
            </label>
            <div className="relative mt-1.5">
              <Lock
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-stone-400"
                strokeWidth={1.75}
              />
              <input
                id="login-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full rounded-lg border border-stone-200 bg-white py-2.5 pr-10 pl-10 text-sm text-stone-900 placeholder:text-stone-400 focus:border-[#ad6d6d] focus:ring-2 focus:ring-[#ad6d6d]/15 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute inset-y-0 right-0 flex items-center px-3 text-stone-400 transition hover:text-stone-700"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" strokeWidth={1.75} />
                ) : (
                  <Eye className="h-4 w-4" strokeWidth={1.75} />
                )}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs">
            <label className="inline-flex cursor-pointer items-center gap-2 text-stone-600">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-stone-300 accent-[#ad6d6d]"
              />
              <span>Remember me</span>
            </label>

            <button
              type="button"
              onClick={() => {
                setErrorMessage("");
                setInfoMessage(
                  "Contact support at eventshaarthi@gmail.com or +91 79030 63561 for password assistance.",
                );
              }}
              className="font-medium text-stone-600 transition hover:text-[#ad6d6d]"
            >
              Forgot password?
            </button>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#ad6d6d] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#965858] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <LogIn className="h-4 w-4" strokeWidth={1.75} />
            <span>{submitting ? "Signing in..." : "Sign In"}</span>
          </button>
        </form>

        <div className="mt-6 flex items-center justify-center gap-4 border-t border-stone-200 pt-5 text-xs text-stone-500">
          {!isAdminPortal && !isBusinessPortal ? (
            <>
              <Link to="/business-login" className="font-semibold text-[#8d5252] hover:underline">
                Business Login →
              </Link>
              <span className="text-stone-300">·</span>
              <Link to="/admin-login" className="font-semibold text-[#8d5252] hover:underline">
                Admin Login →
              </Link>
            </>
          ) : isBusinessPortal ? (
            <>
              <Link to="/login" className="font-semibold text-[#8d5252] hover:underline">
                Customer Login →
              </Link>
              <span className="text-stone-300">·</span>
              <Link to="/admin-login" className="font-semibold text-[#8d5252] hover:underline">
                Admin Login →
              </Link>
            </>
          ) : (
            <>
              <Link to="/login" className="font-semibold text-[#8d5252] hover:underline">
                Customer Login →
              </Link>
              <span className="text-stone-300">·</span>
              <Link to="/business-login" className="font-semibold text-[#8d5252] hover:underline">
                Business Login →
              </Link>
            </>
          )}
        </div>
      </div>
    </AuthSplitLayout>
  );
}
