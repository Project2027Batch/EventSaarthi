import api from "./api";
import { unwrapPayload } from "../utils/formatters";

export const authService = {
  async login(credentials) {
    const response = await api.post("/auth/login", credentials);
    return unwrapPayload(response);
  },

  async register(payload) {
    const response = await api.post("/auth/register", payload);
    return unwrapPayload(response);
  },

  async getCurrentUser() {
    const response = await api.get("/auth/me");
    return unwrapPayload(response);
  },

  async updateProfile(payload) {
    const response = await api.put("/auth/profile", payload);
    return unwrapPayload(response);
  },

  async logout() {
    try {
      await api.post("/auth/logout");
    } catch {
      // Token invalidation still proceeds client-side even if server session endpoint is stateless.
    }
  },
};
