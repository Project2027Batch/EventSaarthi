import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { AlertCircle, ArrowRight, Briefcase, Eye, EyeOff, User } from "lucide-react";
import AuthSplitLayout from "../../components/common/AuthSplitLayout";
import {
  ROLE_DASHBOARD_HOME,
  USER_ROLES,
  VENDOR_PROFESSION_LIST,
} from "../../constants/eventSaarthi";
import { useAuth } from "../../context/AuthContext";
import { vendorService } from "../../services/vendorService";
import { getApiErrorMessage } from "../../utils/formatters";

const ROLE_OPTIONS = [
  { key: USER_ROLES.USER, label: "Customer", icon: User },
  { key: USER_ROLES.VENDOR, label: "Vendor", icon: Briefcase },
];

const REGISTER_HIGHLIGHTS = [
  "Customers can organize event plans, search verified vendors, negotiate quotes, and pay securely.",
  "Vendors can choose one or multiple vendor types (Photographer, Caterer, Decorator, Venue, Makeup Artist, Transportation, DJ) at registration.",
  "All registered accounts and vendor profiles appear live in the platform governance dashboard.",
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

  const [businessName, setBusinessName] = useState("");
  const [professions, setProfessions] = useState(["Photographer"]);
  const [vendorState, setVendorState] = useState("");
  const [vendorAddress, setVendorAddress] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const { register } = useAuth();
  const navigate = useNavigate();

  const toggleProfession = (profKey) => {
    setProfessions((prev) => {
      if (prev.includes(profKey)) {
        return prev.length === 1 ? prev : prev.filter((item) => item !== profKey);
      }
      return [...prev, profKey];
    });
  };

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

    if (role === USER_ROLES.VENDOR) {
      if (!businessName.trim() || !city.trim() || !vendorState.trim() || !vendorAddress.trim()) {
        setErrorMessage(
          "Business name, city, state, and street address are required for vendors.",
        );
        return;
      }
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

      if (role === USER_ROLES.VENDOR && response?.accessToken) {
        await vendorService.createProfile({
          businessName: businessName.trim(),
          professions,
          location: {
            city: city.trim(),
            state: vendorState.trim(),
            address: vendorAddress.trim(),
            coordinates: {
              type: "Point",
              coordinates: [77.209, 28.6139],
            },
          },
        });
      }

      if (response?.accessToken) {
        navigate(ROLE_DASHBOARD_HOME[createdUser?.role || role] || "/", { replace: true });
      } else {
        navigate("/login", { replace: true });
      }
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, "Unable to complete registration."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthSplitLayout
      panelTitle="Create your Customer or Multi-Type Vendor account."
      panelSubtitle="Dynamic onboarding connected directly to MongoDB Atlas."
      highlights={REGISTER_HIGHLIGHTS}
    >
      <div className="mx-auto w-full max-w-md">
        <h1 className="text-2xl font-bold tracking-tight text-[var(--es-navy)]">
          Create an account
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Choose Customer or Vendor to launch your dedicated workspace.
        </p>

        <div className="mt-5 grid grid-cols-2 gap-1.5 rounded-xl border border-slate-200 bg-slate-50 p-1">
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
                    ? "bg-white text-[var(--es-indigo)] shadow-xs ring-1 ring-[var(--es-gold)]/50"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Icon className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>{option.label}</span>
              </button>
            );
          })}
        </div>

        {errorMessage ? (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs font-medium text-rose-700"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} />
            <span>{errorMessage}</span>
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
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
                placeholder="Your full name"
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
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
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label htmlFor="reg-phone" className="block text-xs font-medium text-slate-700">
                Phone
              </label>
              <div className="mt-1 flex items-center overflow-hidden rounded-lg border border-slate-200 bg-white">
                <span className="border-r border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-medium text-slate-700">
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
                  className="w-full bg-white px-2.5 py-2 text-sm text-slate-900 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="reg-city" className="block text-xs font-medium text-slate-700">
                City {role === USER_ROLES.VENDOR ? "*" : "(Optional)"}
              </label>
              <input
                id="reg-city"
                type="text"
                required={role === USER_ROLES.VENDOR}
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Delhi, Mumbai..."
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
              />
            </div>
          </div>

          {role === USER_ROLES.VENDOR ? (
            <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
              <div>
                <label htmlFor="reg-business" className="block text-xs font-semibold text-slate-700">
                  Business Name *
                </label>
                <input
                  id="reg-business"
                  type="text"
                  required
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder="Studio / Business Name"
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Vendor Types (Select one or multiple) *
                </label>
                <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                  {VENDOR_PROFESSION_LIST.map((prof) => {
                    const checked = professions.includes(prof.key);
                    return (
                      <label
                        key={prof.key}
                        className={`flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition ${
                          checked
                            ? "border-indigo-600 bg-indigo-50 text-indigo-900"
                            : "border-slate-200 bg-white text-slate-700"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleProfession(prof.key)}
                        />
                        <span>{prof.label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div>
                  <label htmlFor="reg-state" className="block text-xs font-medium text-slate-700">
                    State *
                  </label>
                  <input
                    id="reg-state"
                    type="text"
                    required
                    value={vendorState}
                    onChange={(e) => setVendorState(e.target.value)}
                    placeholder="Delhi"
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="reg-address" className="block text-xs font-medium text-slate-700">
                    Address *
                  </label>
                  <input
                    id="reg-address"
                    type="text"
                    required
                    value={vendorAddress}
                    onChange={(e) => setVendorAddress(e.target.value)}
                    placeholder="Street / Sector"
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                  />
                </div>
              </div>
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label htmlFor="reg-password" className="block text-xs font-medium text-slate-700">
                Password
              </label>
              <div className="relative mt-1">
                <input
                  id="reg-password"
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min. 8 chars"
                  className="w-full rounded-lg border border-slate-200 bg-white py-2 pr-9 pl-3 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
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
              <div className="relative mt-1">
                <input
                  id="reg-confirm"
                  type={showConfirmPassword ? "text" : "password"}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat password"
                  className="w-full rounded-lg border border-slate-200 bg-white py-2 pr-9 pl-3 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  className="absolute inset-y-0 right-0 flex items-center px-2.5 text-slate-400 hover:text-slate-700"
                >
                  {showConfirmPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--es-indigo)] px-4 py-2.5 text-sm font-medium text-white shadow-xs transition hover:bg-[var(--es-indigo-hover)] disabled:opacity-60"
          >
            {submitting ? "Creating account..." : "Create account"}
            <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-slate-500">
          Already registered?{" "}
          <Link to="/login" className="font-semibold text-[var(--es-indigo)] hover:text-[var(--es-indigo-hover)] hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </AuthSplitLayout>
  );
}
