import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Store,
  User,
} from "lucide-react";
import authCustomerImage from "../../assets/auth-register-customer.webp";
import authVendorImage from "../../assets/auth-register-vendor.webp";
import AuthSplitLayout from "../../components/common/AuthSplitLayout";
import VendorCategoryPicker from "../../components/common/VendorCategoryPicker";
import { ROLE_DASHBOARD_HOME, USER_ROLES } from "../../constants/eventSaarthi";
import { useAuth } from "../../context/AuthContext";
import { getApiErrorMessage } from "../../utils/formatters";

const ROLE_OPTIONS = [
  { key: USER_ROLES.USER, label: "Customer", icon: User },
  { key: USER_ROLES.VENDOR, label: "Vendor", icon: Store },
];

export default function RegisterPage() {
  const [searchParams] = useSearchParams();
  const requestedRole = searchParams.get("role");
  const hasLockedRole = ROLE_OPTIONS.some((r) => r.key === requestedRole);
  const initialRole = hasLockedRole ? requestedRole : USER_ROLES.USER;

  const [role, setRole] = useState(initialRole);

  useEffect(() => {
    if (ROLE_OPTIONS.some((r) => r.key === requestedRole)) {
      setRole(requestedRole);
    }
  }, [requestedRole]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [vendorCategories, setVendorCategories] = useState(["Photographer"]);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const { register } = useAuth();
  const navigate = useNavigate();

  const isVendor = role === USER_ROLES.VENDOR;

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

    if (!name.trim() || !email.trim() || !password) {
      setErrorMessage("Please complete all required fields.");
      return;
    }

    if (isVendor && vendorCategories.length === 0) {
      setErrorMessage("Please select at least one vendor category.");
      return;
    }

    if (password.length < 8) {
      setErrorMessage("Password must be at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await register({
        role,
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
        ...(isVendor ? { vendorCategories } : {}),
      });
      const createdUser = response?.user || response;

      if (response?.accessToken) {
        navigate(ROLE_DASHBOARD_HOME[createdUser?.role || role] || "/", { replace: true });
      } else {
        navigate(isVendor ? "/business-login" : "/login", { replace: true });
      }
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, "Unable to complete registration."));
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    "w-full rounded-lg border border-stone-200 bg-white py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-[#ad6d6d] focus:ring-2 focus:ring-[#ad6d6d]/15 focus:outline-none";

  return (
    <AuthSplitLayout
      panelImage={isVendor ? authVendorImage : authCustomerImage}
      panelTitle={isVendor ? "Partner with EventSaarthi." : "Start planning seamlessly."}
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
            {isVendor ? "Business" : "Personal"}
          </span>
        </div>

        <h1 className="mt-6 font-serif text-3xl font-bold tracking-tight text-stone-900">
          {isVendor ? "Create business account" : "Create account"}
        </h1>

        {!hasLockedRole ? (
          <div className="mt-5 grid grid-cols-2 gap-1.5 rounded-xl border border-stone-200 bg-stone-50/80 p-1">
            {ROLE_OPTIONS.map((option) => {
              const Icon = option.icon;
              const selected = role === option.key;
              return (
                <button
                  key={option.key}
                  type="button"
                  onClick={() => setRole(option.key)}
                  className={`flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                    selected
                      ? "bg-[#ad6d6d] text-white shadow-xs"
                      : "text-stone-600 hover:bg-white hover:text-stone-900"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>{option.label}</span>
                </button>
              );
            })}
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

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="reg-name" className="block text-xs font-semibold text-stone-700">
              Full name
            </label>
            <div className="relative mt-1.5">
              <User
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-stone-400"
                strokeWidth={1.75}
              />
              <input
                id="reg-name"
                name="name"
                type="text"
                autoComplete="name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your full name"
                className={`${inputClass} pr-3.5 pl-10`}
              />
            </div>
          </div>

          <div>
            <label htmlFor="reg-email" className="block text-xs font-semibold text-stone-700">
              Email
            </label>
            <div className="relative mt-1.5">
              <Mail
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-stone-400"
                strokeWidth={1.75}
              />
              <input
                id="reg-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={isVendor ? "vendor@yourbusiness.com" : "you@example.com"}
                className={`${inputClass} pr-3.5 pl-10`}
              />
            </div>
          </div>

          {isVendor ? (
            <VendorCategoryPicker
              selectedCategories={vendorCategories}
              onToggle={toggleVendorCategory}
            />
          ) : null}

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label htmlFor="reg-password" className="block text-xs font-semibold text-stone-700">
                Password
              </label>
              <div className="relative mt-1.5">
                <Lock
                  className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-stone-400"
                  strokeWidth={1.75}
                />
                <input
                  id="reg-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min. 8 chars"
                  className={`${inputClass} pr-9 pl-10`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute inset-y-0 right-0 flex items-center px-2.5 text-stone-400 transition hover:text-stone-700"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" strokeWidth={1.75} />
                  ) : (
                    <Eye className="h-4 w-4" strokeWidth={1.75} />
                  )}
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="reg-confirm" className="block text-xs font-semibold text-stone-700">
                Confirm
              </label>
              <div className="relative mt-1.5">
                <Lock
                  className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-stone-400"
                  strokeWidth={1.75}
                />
                <input
                  id="reg-confirm"
                  name="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat"
                  className={`${inputClass} pr-9 pl-10`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  aria-label={
                    showConfirmPassword ? "Hide confirm password" : "Show confirm password"
                  }
                  className="absolute inset-y-0 right-0 flex items-center px-2.5 text-stone-400 transition hover:text-stone-700"
                >
                  {showConfirmPassword ? (
                    <EyeOff className="h-4 w-4" strokeWidth={1.75} />
                  ) : (
                    <Eye className="h-4 w-4" strokeWidth={1.75} />
                  )}
                </button>
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#ad6d6d] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#965858] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <span>{submitting ? "Creating account..." : "Create account"}</span>
            <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </form>

        <p className="mt-6 border-t border-stone-200 pt-5 text-center text-xs text-stone-500">
          Already have an account?{" "}
          <Link
            to={isVendor ? "/business-login" : "/login"}
            className="font-semibold text-[#8d5252] hover:underline"
          >
            Sign in
          </Link>
        </p>
      </div>
    </AuthSplitLayout>
  );
}
