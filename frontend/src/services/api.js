import axios from "axios";

export const TOKEN_STORAGE_KEY = "eventsaarthi_auth_token";
export const REFRESH_TOKEN_STORAGE_KEY = "eventsaarthi_refresh_token";
export const USER_STORAGE_KEY = "eventsaarthi_auth_user";

const baseURL = import.meta.env.VITE_API_BASE_URL || "/api/v1";

const api = axios.create({
  baseURL,
  timeout: 25000,
  headers: {
    "Content-Type": "application/json",
  },
});

const refreshClient = axios.create({
  baseURL,
  timeout: 25000,
  headers: {
    "Content-Type": "application/json",
  },
});

let refreshRequest = null;

export function clearStoredSession() {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
  localStorage.removeItem(REFRESH_TOKEN_STORAGE_KEY);
  localStorage.removeItem(USER_STORAGE_KEY);
}

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error?.config;
    const status = error?.response?.status;
    const method = (original?.method || "get").toLowerCase();
    const isIdempotent = method === "get" || method === "head";
    const isTransient =
      error?.code === "ECONNABORTED" ||
      error?.code === "ERR_NETWORK" ||
      status === 502 ||
      status === 503 ||
      status === 504;

    if (original && isIdempotent && isTransient && (original._retryCount || 0) < 2) {
      original._retryCount = (original._retryCount || 0) + 1;
      await new Promise((resolve) => setTimeout(resolve, 600 * original._retryCount));
      return api(original);
    }

    const storedRefreshToken = localStorage.getItem(REFRESH_TOKEN_STORAGE_KEY);

    if (
      status !== 401 ||
      !original ||
      original._retried ||
      /\/auth\/(login|register|refresh)$/.test(original.url || "") ||
      !storedRefreshToken
    ) {
      if (status === 401 && localStorage.getItem(TOKEN_STORAGE_KEY)) {
        clearStoredSession();
        window.dispatchEvent(new CustomEvent("eventsaarthi:unauthorized"));
      }
      return Promise.reject(error);
    }

    original._retried = true;
    try {
      if (!refreshRequest) {
        refreshRequest = refreshClient
          .post("/auth/refresh", { refreshToken: storedRefreshToken })
          .then(({ data }) => {
            const payload = data?.data;
            if (!payload?.accessToken || !payload?.refreshToken) {
              throw new Error("Invalid refresh response");
            }
            localStorage.setItem(TOKEN_STORAGE_KEY, payload.accessToken);
            localStorage.setItem(REFRESH_TOKEN_STORAGE_KEY, payload.refreshToken);
            if (payload.user) {
              localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(payload.user));
            }
            return payload.accessToken;
          })
          .finally(() => {
            refreshRequest = null;
          });
      }

      const nextAccessToken = await refreshRequest;
      original.headers = original.headers || {};
      original.headers.Authorization = `Bearer ${nextAccessToken}`;
      return api(original);
    } catch (refreshError) {
      clearStoredSession();
      window.dispatchEvent(new CustomEvent("eventsaarthi:unauthorized"));
      return Promise.reject(refreshError);
    }
  },
);

export default api;
