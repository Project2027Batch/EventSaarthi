import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { AlertCircle, ArrowRight, Briefcase, Eye, EyeOff, User } from "lucide-react";
import AuthSplitLayout from "../../components/common/AuthSplitLayout";
import { ROLE_DASHBOARD_HOME, USER_ROLES } from "../../constants/eventSaarthi";
import { useAuth } from "../../context/AuthContext";
import { getApiErrorMessage } from "../../utils/formatters";

const ROLE_OPTIONS = [
  { key: USER_ROLES.USER, label: "Customer", icon: User },
  { key: USER_ROLES.VENDOR, label: "Vendor", icon: Briefcase },
];

const REGISTER_HIGHLIGHTS = [
  "Discover verified Photographers, Caterers, Decorators, Venues, Makeup Artists, DJs & Transport.",
  "Send structured event enquiries, negotiate custom quotes, and pay securely.",
  "Vendors can enable multiple vendor types inside one unified workspace.",
];

export default function RegisterPage() {
  const [searchParams] = useSearchParams();
  const initialRole = ROLE_OPTIONS.some((r) => r.key === searchParams.get("role"))
    ? searchParams.get("role")
    : USER_ROLES.USER;

  const [role, setRole] = useState(initialRole);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const { register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorMessage("");

    if (!name.trim() || !email.trim() || !password) {
      setErrorMessage("Please complete all required fields.");
      return;
    }

    if (phone && phone.length !== 10) {
      setErrorMessage("Please enter a valid 10-digit phone number.");
      return;
    }

    if (password.length < 8) {
      setErrorMessage("Password must be at least 8 characters long.");
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage("Password and confirmation do not match.");
      return;
    }

    const payload = {
      role,
      name: name.trim(),
      email: email.trim().toLowerCase(),
      ...(phone ? { phone: `+91${phone}` } : {}),
      ...(city.trim() ? { city: city.trim() } : {}),
      password,
    };

    setSubmitting(true);
    try {
      const response = await register(payload);
      const createdUser = response?.user || response;
      const hasToken = Boolean(response?.accessToken);

      if (hasToken) {
        navigate(ROLE_DASHBOARD_HOME[createdUser?.role || role] || "/", { replace: true });
      } else {
        navigate(`/login?role=${role}`, { replace: true });
      }
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, "Unable to complete registration."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthSplitLayout
      panelTitle="Start planning events or offering your services."
      panelSubtitle="Create a Customer or Vendor account to unlock dedicated booking, quote, and multi-profession tools."
      highlights={REGISTER_HIGHLIGHTS}
    >
      <div className="mx-auto w-full max-w-md">
        <h1 className="text-2xl font-bold tracking-tight text-slate-950">
          Create an account
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Join EventSaarthi as a Customer or Vendor.
        </p>

        <div className="mt-6 grid grid-cols-2 gap-1.5 rounded-xl border border-slate-200 bg-slate-50 p-1">
          {ROLE_OPTIONS.map((option) => {
            const Icon = option.icon;
            const selected = role === option.key;
            return (
              <button
                key={option.key}
                type="button"
                onClick={() => setRole(option.key)}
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

        {role === USER_ROLES.VENDOR ? (
          <div className="mt-4 rounded-xl border border-indigo-200 bg-indigo-50/60 px-3.5 py-2.5 text-xs text-indigo-800">
            After registering, you will set up your Vendor Profile and can choose{" "}
            <span className="font-semibold">multiple vendor professions</span> (e.g., Photographer + Decorator + DJ) inside your dashboard.
          </div>
        ) : null}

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
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="reg-name" className="block text-xs font-medium text-slate-700">
                Full name
              </label>
              <input
                id="reg-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your name"
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="reg-email" className="block text-xs font-medium text-slate-700">
                Email
              </label>
              <input
                id="reg-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="reg-phone" className="block text-xs font-medium text-slate-700">
                Phone
              </label>
              <div className="mt-1.5 flex items-center overflow-hidden rounded-lg border border-slate-200 bg-white focus-within:border-slate-900 focus-within:ring-2 focus-within:ring-slate-900/10">
                <span className="border-r border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-medium text-slate-700 select-none">
                  +91
                </span>
                <input
                  id="reg-phone"
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                  placeholder="10-digit mobile"
                  className="w-full bg-white px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="reg-city" className="block text-xs font-medium text-slate-700">
                City (Optional)
              </label>
              <input
                id="reg-city"
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Delhi, Mumbai..."
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="reg-password" className="block text-xs font-medium text-slate-700">
                Password
              </label>
              <div className="relative mt-1.5">
                <input
                  id="reg-password"
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min. 8 characters"
                  className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pr-9 pl-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute inset-y-0 right-0 flex items-center px-2.5 text-slate-400 hover:text-slate-700"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="reg-confirm" className="block text-xs font-medium text-slate-700">
                Confirm password
              </label>
              <div className="relative mt-1.5">
                <input
                  id="reg-confirm"
                  type={showConfirmPassword ? "text" : "password"}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat password"
                  className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pr-9 pl-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  className="absolute inset-y-0 right-0 flex items-center px-2.5 text-slate-400 hover:text-slate-700"
                >
                  {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-950 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800 disabled:opacity-60"
          >
            {submitting ? "Creating account..." : "Create account"}
            <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-slate-500">
          Already have an account?{" "}
          <Link to="/login" className="font-semibold text-slate-900 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </AuthSplitLayout>
  );
}
