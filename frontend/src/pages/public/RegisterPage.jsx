import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  Eye,
  EyeOff,
  Lock,
  Mail,
  MapPin,
  Smartphone,
  Store,
  User,
} from "lucide-react";
import authCustomerImage from "../../assets/auth-register-customer.webp";
import authVendorImage from "../../assets/auth-register-vendor.webp";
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
  { key: USER_ROLES.VENDOR, label: "Vendor", icon: Store },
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

  const isVendor = role === USER_ROLES.VENDOR;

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

    if (isVendor) {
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

      if (isVendor && response?.accessToken) {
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

  const inputClass =
    "w-full rounded-lg border border-stone-200 bg-white py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-[#ad6d6d] focus:ring-2 focus:ring-[#ad6d6d]/15 focus:outline-none";

  return (
    <AuthSplitLayout
      panelImage={isVendor ? authVendorImage : authCustomerImage}
      panelTitle={isVendor ? "Grow your event business." : "Your dream event starts here."}
      panelSubtitle={
        isVendor
          ? "Register as a vendor to showcase services, get bookings, and manage workspaces."
          : "Create your Customer account to discover, compare, and book verified event vendors."
      }
      panelCaption={
        isVendor
          ? "Dedicated platform for Photographers, Caterers, Decorators, Venues, DJs & Artists."
          : "Unified event marketplace for hosts, planners, and families."
      }
    >
      <div className="mx-auto w-full max-w-md">
        <div className="flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-500 transition hover:text-stone-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
            Back
          </Link>
          <span className="text-[10px] font-semibold tracking-[0.2em] text-[#ad6d6d] uppercase lg:hidden">
            EventSaarthi
          </span>
        </div>

        <h1 className="mt-4 font-serif text-3xl font-bold tracking-tight text-stone-900">
          Create an account
        </h1>
        <p className="mt-1 text-sm text-stone-500">
          Choose Customer or Vendor to launch your dedicated workspace.
        </p>

        <div className="mt-4 grid grid-cols-2 gap-1.5 rounded-xl border border-stone-200 bg-stone-50/70 p-1">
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
                    : "text-stone-600 hover:text-stone-900"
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
          <div className={`grid grid-cols-1 gap-3.5 ${isVendor ? "sm:grid-cols-2" : ""}`}>
            <div>
              <label htmlFor="reg-name" className="block text-xs font-semibold text-stone-700">
                Full name
              </label>
              <div className="relative mt-1">
                <User
                  className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400"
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
                  className={`${inputClass} pr-3 pl-9`}
                />
              </div>
            </div>

            <div>
              <label htmlFor="reg-email" className="block text-xs font-semibold text-stone-700">
                Email
              </label>
              <div className="relative mt-1">
                <Mail
                  className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400"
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
                  placeholder="you@example.com"
                  className={`${inputClass} pr-3 pl-9`}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label htmlFor="reg-phone" className="block text-xs font-semibold text-stone-700">
                Phone
              </label>
              <div className="mt-1 flex items-center overflow-hidden rounded-lg border border-stone-200 bg-white focus-within:border-[#ad6d6d] focus-within:ring-2 focus-within:ring-[#ad6d6d]/15">
                <span className="border-r border-stone-200 bg-stone-50 px-2.5 py-2 text-xs font-semibold text-stone-600">
                  +91
                </span>
                <div className="relative flex-1">
                  <Smartphone
                    className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-stone-400"
                    strokeWidth={1.75}
                  />
                  <input
                    id="reg-phone"
                    name="phone"
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                    placeholder="10-digit mobile"
                    className="w-full bg-white py-2 pr-2.5 pl-8 text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div>
              <label htmlFor="reg-city" className="block text-xs font-semibold text-stone-700">
                City {isVendor ? "*" : "(Optional)"}
              </label>
              <div className="relative mt-1">
                <MapPin
                  className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400"
                  strokeWidth={1.75}
                />
                <input
                  id="reg-city"
                  name="city"
                  type="text"
                  required={isVendor}
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Delhi, Mumbai..."
                  className={`${inputClass} pr-3 pl-9`}
                />
              </div>
            </div>
          </div>

          {isVendor ? (
            <div className="space-y-3 rounded-xl border border-stone-200/90 bg-[#FAF8F5]/80 p-3.5">
              <p className="text-[11px] font-semibold tracking-wider text-stone-500 uppercase">
                Business Information
              </p>

              <div>
                <label
                  htmlFor="reg-business"
                  className="block text-xs font-semibold text-stone-700"
                >
                  Business Name *
                </label>
                <div className="relative mt-1">
                  <Store
                    className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400"
                    strokeWidth={1.75}
                  />
                  <input
                    id="reg-business"
                    name="businessName"
                    type="text"
                    required
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    placeholder="Studio / Business Name"
                    className={`${inputClass} pr-3 pl-9`}
                  />
                </div>
              </div>

              <div>
                <span className="block text-xs font-semibold text-stone-700">
                  Vendor Types (Select one or multiple) *
                </span>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {VENDOR_PROFESSION_LIST.map((prof) => {
                    const checked = professions.includes(prof.key);
                    return (
                      <label
                        key={prof.key}
                        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition select-none ${
                          checked
                            ? "border-[#ad6d6d] bg-[#FAF0F0] text-[#ad6d6d]"
                            : "border-stone-200 bg-white text-stone-700 hover:border-stone-300"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleProfession(prof.key)}
                          className="sr-only"
                        />
                        <span
                          aria-hidden="true"
                          className={`flex h-3.5 w-3.5 items-center justify-center rounded-[4px] border transition ${
                            checked
                              ? "border-[#ad6d6d] bg-[#ad6d6d] text-white"
                              : "border-stone-300 bg-white"
                          }`}
                        >
                          {checked ? <Check className="h-2.5 w-2.5" strokeWidth={2.5} /> : null}
                        </span>
                        <span>{prof.label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="reg-state"
                    className="block text-xs font-semibold text-stone-700"
                  >
                    State *
                  </label>
                  <input
                    id="reg-state"
                    name="vendorState"
                    type="text"
                    required
                    value={vendorState}
                    onChange={(e) => setVendorState(e.target.value)}
                    placeholder="Delhi"
                    className="mt-1 w-full rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-[#ad6d6d] focus:ring-2 focus:ring-[#ad6d6d]/15 focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="reg-address"
                    className="block text-xs font-semibold text-stone-700"
                  >
                    Address *
                  </label>
                  <div className="relative mt-1">
                    <Building2
                      className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-stone-400"
                      strokeWidth={1.75}
                    />
                    <input
                      id="reg-address"
                      name="vendorAddress"
                      type="text"
                      required
                      value={vendorAddress}
                      onChange={(e) => setVendorAddress(e.target.value)}
                      placeholder="Street / Sector"
                      className="w-full rounded-lg border border-stone-200 bg-white py-1.5 pr-3 pl-8 text-sm text-stone-900 placeholder:text-stone-400 focus:border-[#ad6d6d] focus:ring-2 focus:ring-[#ad6d6d]/15 focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label htmlFor="reg-password" className="block text-xs font-semibold text-stone-700">
                Password
              </label>
              <div className="relative mt-1">
                <Lock
                  className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400"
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
                  className={`${inputClass} pr-9 pl-9`}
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
                Confirm password
              </label>
              <div className="relative mt-1">
                <Lock
                  className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400"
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
                  placeholder="Repeat password"
                  className={`${inputClass} pr-9 pl-9`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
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

        <p className="mt-5 text-center text-xs text-stone-500">
          Already registered?{" "}
          <Link
            to={isVendor ? "/business-login" : "/login"}
            className="font-semibold text-stone-900 hover:text-[#ad6d6d] hover:underline"
          >
            {isVendor ? "Vendor Sign In" : "Sign in"}
          </Link>
        </p>
      </div>
    </AuthSplitLayout>
  );
}
