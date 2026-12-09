import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { AlertCircle, ArrowLeft, Eye, EyeOff, Info, Lock, LogIn, Mail } from "lucide-react";
import authLoginImage from "../../assets/auth-login.webp";
import AuthSplitLayout from "../../components/common/AuthSplitLayout";
import { ROLE_DASHBOARD_HOME } from "../../constants/eventSaarthi";
import { useAuth } from "../../context/AuthContext";
import { getApiErrorMessage } from "../../utils/formatters";

const REMEMBERED_EMAIL_KEY = "eventsaarthi_remembered_email";

function GoogleGlyph() {
  return (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

export default function LoginPage() {
  const [email, setEmail] = useState(() => localStorage.getItem(REMEMBERED_EMAIL_KEY) || "");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(() =>
    Boolean(localStorage.getItem(REMEMBERED_EMAIL_KEY)),
  );
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [infoMessage, setInfoMessage] = useState("");

  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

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
      panelImage={authLoginImage}
      panelTitle="Find. Compare. Book."
      panelSubtitle="Unified authentication for Customers, Multi-Profession Vendors, and Platform Administrators."
    >
      <div className="mx-auto w-full max-w-md">
        <div className="flex items-center justify-between">
          <Link
            to="/vendors"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-500 transition hover:text-stone-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
            Back to Marketplace
          </Link>
          <span className="text-[10px] font-semibold tracking-[0.2em] text-[#ad6d6d] uppercase lg:hidden">
            EventSaarthi
          </span>
        </div>

        <h1 className="mt-5 font-serif text-3xl font-bold tracking-tight text-stone-900">
          Welcome Back
        </h1>
        <p className="mt-1.5 text-sm text-stone-500">
          Sign in to manage your events, quotes, bookings, or vendor workspace.
        </p>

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
                placeholder="you@example.com"
                className="w-full rounded-lg border border-stone-200 bg-white py-2.5 pr-3.5 pl-10 text-sm text-stone-900 placeholder:text-stone-400 focus:border-[#ad6d6d] focus:ring-2 focus:ring-[#ad6d6d]/15 focus:outline-none"
              />
            </div>
          </div>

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
                  "Self-service password reset is not configured in this environment. Please contact your platform administrator.",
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

        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-stone-200" />
          <span className="text-[11px] font-medium text-stone-400">or sign in with</span>
          <div className="h-px flex-1 bg-stone-200" />
        </div>

        <button
          type="button"
          onClick={() => {
            setErrorMessage("");
            setInfoMessage(
              "Google sign-in is not enabled in this local environment. Please sign in using your email and password.",
            );
          }}
          className="inline-flex w-full items-center justify-center gap-2.5 rounded-lg border border-stone-200 bg-white px-4 py-2.5 text-xs font-semibold text-stone-800 transition hover:bg-stone-50"
        >
          <GoogleGlyph />
          <span>Continue with Google</span>
        </button>

        <p className="mt-6 text-center text-xs text-stone-500">
          New to EventSaarthi?{" "}
          <Link to="/register" className="font-semibold text-stone-900 hover:text-[#ad6d6d] hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </AuthSplitLayout>
  );
}
