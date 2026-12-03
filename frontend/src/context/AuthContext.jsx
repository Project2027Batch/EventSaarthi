import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import {
  ROLE_DASHBOARD_HOME,
  USER_ROLES,
  VENDOR_SPECIALIZATIONS,
} from "../constants/eventSaarthi";
import { TOKEN_STORAGE_KEY, USER_STORAGE_KEY } from "../services/api";
import { authService } from "../services/authService";

const DEV_ACCOUNTS_STORAGE_KEY = "eventsaarthi_dev_accounts";
const DEV_TOKEN_PREFIX = "dev-local-";
const AuthContext = createContext(null);

function readStoredUser() {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function readDevAccounts() {
  if (!import.meta.env.DEV) return [];
  try {
    const raw = localStorage.getItem(DEV_ACCOUNTS_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveDevAccount(account) {
  if (!import.meta.env.DEV) return;
  const existing = readDevAccounts().filter(
    (item) => item.email?.toLowerCase() !== account.email?.toLowerCase(),
  );
  localStorage.setItem(DEV_ACCOUNTS_STORAGE_KEY, JSON.stringify([account, ...existing]));
}

function isUnimplementedBackendError(error) {
  return (
    import.meta.env.DEV &&
    (error?.response?.status === 404 || error?.code === "ERR_NETWORK")
  );
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_STORAGE_KEY));
  const [user, setUser] = useState(() => readStoredUser());
  const [initializing, setInitializing] = useState(() => Boolean(localStorage.getItem(TOKEN_STORAGE_KEY)));

  const persistAuth = useCallback((nextToken, nextUser) => {
    if (nextToken) {
      localStorage.setItem(TOKEN_STORAGE_KEY, nextToken);
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }

    if (nextUser) {
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(nextUser));
    } else {
      localStorage.removeItem(USER_STORAGE_KEY);
    }

    setToken(nextToken || null);
    setUser(nextUser || null);
  }, []);

  const logout = useCallback(async () => {
    await authService.logout();
    persistAuth(null, null);
  }, [persistAuth]);

  const refreshUser = useCallback(async () => {
    const storedToken = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!storedToken) {
      setInitializing(false);
      return null;
    }

    if (import.meta.env.DEV && storedToken.startsWith(DEV_TOKEN_PREFIX)) {
      const storedUser = readStoredUser();
      if (storedUser) {
        setToken(storedToken);
        setUser(storedUser);
        setInitializing(false);
        return storedUser;
      }
    }

    try {
      const profile = await authService.getCurrentUser();
      const resolvedUser = profile?.user || profile;
      persistAuth(storedToken, resolvedUser);
      return resolvedUser;
    } catch (error) {
      if (isUnimplementedBackendError(error) && readStoredUser()) {
        const storedUser = readStoredUser();
        setUser(storedUser);
        return storedUser;
      }
      persistAuth(null, null);
      return null;
    } finally {
      setInitializing(false);
    }
  }, [persistAuth]);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  useEffect(() => {
    const handleUnauthorized = () => {
      persistAuth(null, null);
    };

    window.addEventListener("eventsaarthi:unauthorized", handleUnauthorized);
    return () => {
      window.removeEventListener("eventsaarthi:unauthorized", handleUnauthorized);
    };
  }, [persistAuth]);

  const login = useCallback(
    async (credentials) => {
      try {
        const payload = await authService.login(credentials);
        const nextToken = payload?.token || payload?.accessToken;
        const nextUser = payload?.user || payload;

        if (!nextToken || !nextUser) {
          throw new Error("Authentication response did not include a valid session token and user profile.");
        }

        persistAuth(nextToken, nextUser);
        return nextUser;
      } catch (error) {
        if (!isUnimplementedBackendError(error)) {
          throw error;
        }

        const matched = readDevAccounts().find(
          (item) =>
            item.email?.toLowerCase() === credentials.email?.toLowerCase() &&
            (!credentials.role || item.role === credentials.role),
        );

        if (matched && matched.password && matched.password !== credentials.password) {
          throw new Error("Incorrect password for this account.");
        }

        const fallbackRole = credentials.role || USER_ROLES.USER;
        const fallbackSpec =
          fallbackRole === USER_ROLES.VENDOR
            ? matched?.specialization || "photographer_videographer"
            : undefined;

        const devUser = matched
          ? {
              id: matched.id,
              name: matched.name,
              email: matched.email,
              phone: matched.phone,
              role: matched.role,
              businessName: matched.businessName,
              specialization: matched.specialization,
              vendorCategory: matched.vendorCategory,
            }
          : {
              id: `dev-${fallbackRole}-${Date.now()}`,
              name: credentials.email.split("@")[0],
              email: credentials.email,
              role: fallbackRole,
              businessName:
                fallbackRole === USER_ROLES.VENDOR ? "Studio Workspace" : undefined,
              specialization: fallbackSpec,
              vendorCategory: fallbackSpec,
            };

        const devToken = `${DEV_TOKEN_PREFIX}${fallbackRole}-${Date.now()}`;
        persistAuth(devToken, devUser);
        return devUser;
      }
    },
    [persistAuth],
  );

  const register = useCallback(
    async (formPayload) => {
      try {
        const payload = await authService.register(formPayload);
        const nextToken = payload?.token || payload?.accessToken;
        const nextUser = payload?.user || payload;

        if (nextToken && nextUser) {
          persistAuth(nextToken, nextUser);
        }

        return payload;
      } catch (error) {
        if (!isUnimplementedBackendError(error)) {
          throw error;
        }

        const validSpec =
          formPayload.role === USER_ROLES.VENDOR
            ? VENDOR_SPECIALIZATIONS[formPayload.specialization]
              ? formPayload.specialization
              : "photographer_videographer"
            : undefined;

        const devUser = {
          id: `dev-${formPayload.role}-${Date.now()}`,
          name: formPayload.name,
          email: formPayload.email,
          phone: formPayload.phone,
          role: formPayload.role,
          businessName: formPayload.businessName,
          specialization: validSpec,
          vendorCategory: validSpec,
        };

        saveDevAccount({ ...devUser, password: formPayload.password });
        const devToken = `${DEV_TOKEN_PREFIX}${formPayload.role}-${Date.now()}`;
        persistAuth(devToken, devUser);
        return { token: devToken, user: devUser };
      }
    },
    [persistAuth],
  );

  const isAuthenticated = Boolean(user && token);

  const value = useMemo(
    () => ({
      user,
      token,
      initializing,
      isAuthenticated,
      login,
      register,
      logout,
      refreshUser,
      updateLocalUser: (updated) => persistAuth(token, updated),
    }),
    [initializing, isAuthenticated, login, logout, persistAuth, refreshUser, register, token, user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside an AuthProvider");
  }
  return ctx;
}

export function ProtectedRoute({ allowedRoles }) {
  const { user, initializing, isAuthenticated } = useAuth();
  const location = useLocation();

  if (initializing) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-300 border-t-slate-900" />
          <p className="text-sm font-medium text-slate-600">Verifying session...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user?.role)) {
    const fallbackRoute = ROLE_DASHBOARD_HOME[user?.role] || "/";
    return <Navigate to={fallbackRoute} replace />;
  }

  return <Outlet />;
}

export function GuestOnlyRoute() {
  const { user, initializing, isAuthenticated } = useAuth();

  if (initializing) {
    return null;
  }

  if (isAuthenticated) {
    return <Navigate to={ROLE_DASHBOARD_HOME[user?.role] || "/"} replace />;
  }

  return <Outlet />;
}
