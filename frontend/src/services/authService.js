import api from "./api";
import { unwrapPayload } from "../utils/formatters";

export const authService = {
  async login(credentials) {
    const response = await api.post("/auth/login", {
      email: credentials.email,
      password: credentials.password,
    });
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
    const response = await api.patch("/auth/me", payload);
    return unwrapPayload(response);
  },

  async logout() {
    try {
      await api.post("/auth/logout");
    } catch {
      // Clear local session regardless of server response.
    }
  },
};
