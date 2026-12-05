import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { ROLE_DASHBOARD_HOME } from "../constants/eventSaarthi";
import {
  clearStoredSession,
  REFRESH_TOKEN_STORAGE_KEY,
  TOKEN_STORAGE_KEY,
  USER_STORAGE_KEY,
} from "../services/api";
import { authService } from "../services/authService";

const AuthContext = createContext(null);

function readStoredUser() {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_STORAGE_KEY));
  const [user, setUser] = useState(() => readStoredUser());
  const [initializing, setInitializing] = useState(() =>
    Boolean(localStorage.getItem(TOKEN_STORAGE_KEY)),
  );

  const persistAuth = useCallback((nextAccessToken, nextRefreshToken, nextUser) => {
    if (nextAccessToken) {
      localStorage.setItem(TOKEN_STORAGE_KEY, nextAccessToken);
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }

    if (nextRefreshToken !== undefined) {
      if (nextRefreshToken) {
        localStorage.setItem(REFRESH_TOKEN_STORAGE_KEY, nextRefreshToken);
      } else {
        localStorage.removeItem(REFRESH_TOKEN_STORAGE_KEY);
      }
    }

    if (nextUser) {
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(nextUser));
    } else {
      localStorage.removeItem(USER_STORAGE_KEY);
    }

    setToken(nextAccessToken || null);
    setUser(nextUser || null);
  }, []);

  const logout = useCallback(async () => {
    await authService.logout();
    clearStoredSession();
    setToken(null);
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    const storedToken = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!storedToken) {
      setInitializing(false);
      return null;
    }

    try {
      const currentUser = await authService.getCurrentUser();
      const latestToken = localStorage.getItem(TOKEN_STORAGE_KEY);
      const latestRefresh = localStorage.getItem(REFRESH_TOKEN_STORAGE_KEY);
      persistAuth(latestToken, latestRefresh, currentUser);
      return currentUser;
    } catch {
      clearStoredSession();
      setToken(null);
      setUser(null);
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
      clearStoredSession();
      setToken(null);
      setUser(null);
    };

    window.addEventListener("eventsaarthi:unauthorized", handleUnauthorized);
    return () => {
      window.removeEventListener("eventsaarthi:unauthorized", handleUnauthorized);
    };
  }, []);

  const login = useCallback(
    async (credentials) => {
      const payload = await authService.login(credentials);
      const nextAccessToken = payload?.accessToken;
      const nextRefreshToken = payload?.refreshToken;
      const nextUser = payload?.user;

      if (!nextAccessToken || !nextUser) {
        throw new Error(
          "Authentication response did not include a valid session token and user profile.",
        );
      }

      persistAuth(nextAccessToken, nextRefreshToken, nextUser);
      return nextUser;
    },
    [persistAuth],
  );

  const register = useCallback(
    async (formPayload) => {
      const payload = await authService.register(formPayload);
      const nextAccessToken = payload?.accessToken;
      const nextRefreshToken = payload?.refreshToken;
      const nextUser = payload?.user;

      if (nextAccessToken && nextUser) {
        persistAuth(nextAccessToken, nextRefreshToken, nextUser);
      }

      return payload;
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
      updateLocalUser: (updated) => {
        const latestToken = localStorage.getItem(TOKEN_STORAGE_KEY);
        const latestRefresh = localStorage.getItem(REFRESH_TOKEN_STORAGE_KEY);
        persistAuth(latestToken, latestRefresh, updated);
      },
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
