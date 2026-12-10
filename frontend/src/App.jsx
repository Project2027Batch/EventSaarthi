import { useEffect } from "react";
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation } from "react-router-dom";
import DashboardLayout from "./components/common/DashboardLayout";
import MessagesWorkspace from "./components/common/MessagesWorkspace";
import { USER_ROLES } from "./constants/eventSaarthi";
import { AuthProvider, GuestOnlyRoute, ProtectedRoute } from "./context/AuthContext";
import AdminOversightPage from "./pages/admin/AdminOversightPage";
import AdminOverviewPage from "./pages/admin/AdminOverviewPage";
import AdminPublicViewPage from "./pages/admin/AdminPublicViewPage";
import AdminUsersPage from "./pages/admin/AdminUsersPage";
import AdminVendorsPage from "./pages/admin/AdminVendorsPage";
import AboutPage from "./pages/public/AboutPage";
import ContactPage from "./pages/public/ContactPage";
import LandingPage from "./pages/public/LandingPage";
import LoginPage from "./pages/public/LoginPage";
import PrivacyPolicyPage from "./pages/public/PrivacyPolicyPage";
import PublicVendorPortfolioPage from "./pages/public/PublicVendorPortfolioPage";
import PublicVendorsPage from "./pages/public/PublicVendorsPage";
import RefundPolicyPage from "./pages/public/RefundPolicyPage";
import RegisterPage from "./pages/public/RegisterPage";
import UserBookingsPage from "./pages/user/UserBookingsPage";
import UserMarketplacePage from "./pages/user/UserMarketplacePage";
import UserOverviewPage from "./pages/user/UserOverviewPage";
import UserProfilePage from "./pages/user/UserProfilePage";
import VendorBookingsPage from "./pages/vendor/VendorBookingsPage";
import VendorCalendarVerificationPage from "./pages/vendor/VendorCalendarVerificationPage";
import VendorOverviewPage from "./pages/vendor/VendorOverviewPage";
import VendorPortfolioPage from "./pages/vendor/VendorPortfolioPage";
import VendorServicesPage from "./pages/vendor/VendorServicesPage";
import VendorWorkspacePage from "./pages/vendor/VendorWorkspacePage";

function ScrollToTop() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const id = hash.slice(1);
      const timer = setTimeout(() => {
        const target = document.getElementById(id);
        if (target) {
          target.scrollIntoView({ behavior: "smooth" });
        }
      }, 60);
      return () => clearTimeout(timer);
    }
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    return undefined;
  }, [pathname, hash]);

  return null;
}

function NotFoundView() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center">
      <p className="text-xs font-semibold tracking-wider text-indigo-600 uppercase">404</p>
      <h1 className="mt-2 text-2xl font-bold text-slate-900">Page not found</h1>
      <p className="mt-1 text-sm text-slate-500">
        The requested EventSaarthi route does not exist.
      </p>
      <Link
        to="/"
        className="mt-5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
      >
        Return Home
      </Link>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <AuthProvider>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/vendors" element={<PublicVendorsPage />} />
          <Route path="/vendors/:category" element={<PublicVendorsPage />} />
          <Route path="/vendor/:vendorId" element={<PublicVendorPortfolioPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
          <Route path="/refund-policy" element={<RefundPolicyPage />} />
          <Route path="/contact" element={<ContactPage />} />

          <Route element={<GuestOnlyRoute />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/business-login" element={<LoginPage />} />
            <Route path="/admin-login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
          </Route>

          <Route element={<ProtectedRoute allowedRoles={[USER_ROLES.USER]} />}>
            <Route path="/dashboard/user" element={<DashboardLayout />}>
              <Route index element={<UserOverviewPage />} />
              <Route path="marketplace" element={<UserMarketplacePage />} />
              <Route path="bookings" element={<UserBookingsPage />} />
              <Route path="messages" element={<MessagesWorkspace />} />
              <Route path="profile" element={<UserProfilePage />} />
            </Route>
          </Route>

          <Route element={<ProtectedRoute allowedRoles={[USER_ROLES.VENDOR]} />}>
            <Route path="/dashboard/vendor" element={<DashboardLayout />}>
              <Route index element={<VendorOverviewPage />} />
              <Route path="portfolio" element={<VendorPortfolioPage />} />
              <Route path="workspace" element={<VendorWorkspacePage />} />
              <Route path="services" element={<VendorServicesPage />} />
              <Route path="bookings" element={<VendorBookingsPage />} />
              <Route path="messages" element={<MessagesWorkspace />} />
              <Route path="calendar" element={<VendorCalendarVerificationPage />} />
            </Route>
          </Route>

          <Route element={<ProtectedRoute allowedRoles={[USER_ROLES.ADMIN]} />}>
            <Route path="/dashboard/admin" element={<DashboardLayout />}>
              <Route index element={<AdminOverviewPage />} />
              <Route path="vendors" element={<AdminVendorsPage />} />
              <Route path="users" element={<AdminUsersPage />} />
              <Route path="oversight" element={<AdminOversightPage />} />
              <Route path="public-view" element={<AdminPublicViewPage />} />
            </Route>
          </Route>

          <Route path="/dashboard" element={<Navigate to="/" replace />} />
          <Route path="*" element={<NotFoundView />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
