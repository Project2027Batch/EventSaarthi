import { useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { AlertCircle, ArrowRight, Briefcase, Eye, EyeOff, ShieldCheck, User } from "lucide-react";
import AuthSplitLayout from "../../components/common/AuthSplitLayout";
import { ROLE_DASHBOARD_HOME, USER_ROLES } from "../../constants/eventSaarthi";
import { useAuth } from "../../context/AuthContext";
import { getApiErrorMessage } from "../../utils/formatters";

const ROLE_OPTIONS = [
  { key: USER_ROLES.USER, label: "Customer", icon: User, hint: "customer@eventsaarthi.com" },
  { key: USER_ROLES.VENDOR, label: "Vendor", icon: Briefcase, hint: "vendor@eventsaarthi.com" },
  { key: USER_ROLES.ADMIN, label: "Admin", icon: ShieldCheck, hint: "admin@eventsaarthi.com" },
];

const LOGIN_HIGHLIGHTS = [
  "Single sign-in routes Customers, Multi-Type Vendors, and Admins straight to their live dashboard.",
  "Track enquiries, negotiate quotes, confirm Razorpay/mock payments, and chat in real time.",
  "Vendors can manage multiple service professions and specialized workspaces simultaneously.",
];

export default function LoginPage() {
  const [searchParams] = useSearchParams();
  const requestedRole = searchParams.get("role");
  const initialRole = ROLE_OPTIONS.some((r) => r.key === requestedRole)
    ? requestedRole
    : USER_ROLES.USER;

  const [selectedPortal, setSelectedPortal] = useState(initialRole);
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
      panelTitle="One unified sign-in for Customers, Vendors, and Admins."
      panelSubtitle="Sign in with your EventSaarthi account and you will be routed directly to your role dashboard."
      highlights={LOGIN_HIGHLIGHTS}
    >
      <div className="mx-auto w-full max-w-md">
        <h1 className="text-2xl font-bold tracking-tight text-slate-950">
          Login to EventSaarthi
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          All users log in here and go straight to their dashboard.
        </p>

        <div className="mt-6 grid grid-cols-3 gap-1.5 rounded-xl border border-slate-200 bg-slate-50 p-1">
          {ROLE_OPTIONS.map((option) => {
            const Icon = option.icon;
            const selected = selectedPortal === option.key;
            return (
              <button
                key={option.key}
                type="button"
                onClick={() => {
                  setSelectedPortal(option.key);
                  setEmail(option.hint);
                  setPassword("Password123!");
                }}
                className={`flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-medium transition ${
                  selected
                    ? "bg-white text-slate-950 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Icon className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>{option.label}</span>
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-[11px] text-slate-400">
          Tip: Click a role tab above to autofill seeded demo credentials (`Password123!`), or enter any registered account.
        </p>

        {errorMessage ? (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs font-medium text-rose-700"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} />
            <span>{errorMessage}</span>
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-xs font-medium text-slate-700">
              Email
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none"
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
                className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pr-10 pl-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none"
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
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-950 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? "Signing in..." : "Sign in"}
            <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-slate-500">
          New to EventSaarthi?{" "}
          <Link to="/register" className="font-semibold text-slate-900 hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </AuthSplitLayout>
  );
}
