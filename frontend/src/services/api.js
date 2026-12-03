import axios from "axios";

export const TOKEN_STORAGE_KEY = "eventsaarthi_auth_token";
export const USER_STORAGE_KEY = "eventsaarthi_auth_user";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "/api",
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error?.response?.status === 401) {
      const hasStoredToken = Boolean(localStorage.getItem(TOKEN_STORAGE_KEY));
      if (hasStoredToken) {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        localStorage.removeItem(USER_STORAGE_KEY);
        window.dispatchEvent(new CustomEvent("eventsaarthi:unauthorized"));
      }
    }
    return Promise.reject(error);
  },
);

export default api;
