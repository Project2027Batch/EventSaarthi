import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { AlertCircle, ArrowRight, Eye, EyeOff } from "lucide-react";
import AuthSplitLayout from "../../components/common/AuthSplitLayout";
import { ROLE_DASHBOARD_HOME } from "../../constants/eventSaarthi";
import { useAuth } from "../../context/AuthContext";
import { getApiErrorMessage } from "../../utils/formatters";

const LOGIN_HIGHLIGHTS = [
  "Single sign-in routes Customers, Multi-Type Vendors, and Platform Admin directly to their live dashboard.",
  "Create event plans, send enquiries, negotiate quotes, confirm payments, and chat in real time.",
  "Vendors operate multiple service professions and specialized workspaces from one studio.",
];

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorMessage("");

    if (!email.trim() || !password) {
      setErrorMessage("Please enter your email and password.");
      return;
    }

    setSubmitting(true);
    try {
      const signedInUser = await login({
        email: email.trim().toLowerCase(),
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
      panelTitle="One unified sign-in for Customers, Vendors, and Admin."
      panelSubtitle="Sign in with your registered EventSaarthi credentials and jump straight to your role dashboard."
      highlights={LOGIN_HIGHLIGHTS}
    >
      <div className="mx-auto w-full max-w-md">
        <h1 className="text-2xl font-bold tracking-tight text-[var(--es-navy)]">
          Sign in to EventSaarthi
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Your account role automatically routes you to the Customer, Vendor, or Admin dashboard.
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

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-xs font-medium text-slate-700">
              Email address
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[var(--es-indigo)] focus:ring-2 focus:ring-[var(--es-indigo)]/15 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="login-password" className="block text-xs font-medium text-slate-700">
              Password
            </label>
            <div className="relative mt-1.5">
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pr-10 pl-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[var(--es-indigo)] focus:ring-2 focus:ring-[var(--es-indigo)]/15 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 transition hover:text-slate-700"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" strokeWidth={1.75} />
                ) : (
                  <Eye className="h-4 w-4" strokeWidth={1.75} />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--es-indigo)] px-4 py-2.5 text-sm font-medium text-white shadow-xs transition hover:bg-[var(--es-indigo-hover)] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? "Signing in..." : "Sign in"}
            <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-slate-500">
          Don&apos;t have an account?{" "}
          <Link to="/register" className="font-semibold text-[var(--es-indigo)] hover:text-[var(--es-indigo-hover)] hover:underline">
            Register as Customer or Vendor
          </Link>
        </p>
      </div>
    </AuthSplitLayout>
  );
}
