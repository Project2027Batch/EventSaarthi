import api from "./api";
import { cleanQueryParams, readOrEmptyOn404, unwrapPayload } from "../utils/formatters";

export const vendorService = {
  async getOverview() {
    return readOrEmptyOn404(api.get("/vendors/me/overview"), {});
  },

  async getServices() {
    return readOrEmptyOn404(api.get("/vendors/me/services"), []);
  },

  async createService(payload) {
    const response = await api.post("/vendors/me/services", payload);
    return unwrapPayload(response);
  },

  async updateService(serviceId, payload) {
    const response = await api.put(`/vendors/me/services/${serviceId}`, payload);
    return unwrapPayload(response);
  },

  async toggleServiceAvailability(serviceId, isAvailable) {
    const response = await api.patch(`/vendors/me/services/${serviceId}/availability`, {
      isAvailable,
    });
    return unwrapPayload(response);
  },

  async deleteService(serviceId) {
    const response = await api.delete(`/vendors/me/services/${serviceId}`);
    return unwrapPayload(response);
  },

  async getBookingRequests(params = {}) {
    return readOrEmptyOn404(
      api.get("/bookings/vendor", { params: cleanQueryParams(params) }),
      [],
    );
  },

  async respondToBooking(bookingId, action, note = "") {
    const response = await api.patch(`/bookings/${bookingId}/respond`, {
      action,
      note,
    });
    return unwrapPayload(response);
  },

  async updateBookingStatus(bookingId, status, note = "") {
    const response = await api.patch(`/bookings/${bookingId}/status`, {
      status,
      note,
    });
    return unwrapPayload(response);
  },

  async getAvailability() {
    return readOrEmptyOn404(api.get("/vendors/me/availability"), []);
  },

  async blockDate(payload) {
    const response = await api.post("/vendors/me/availability", payload);
    return unwrapPayload(response);
  },

  async unblockDate(blockId) {
    const response = await api.delete(`/vendors/me/availability/${blockId}`);
    return unwrapPayload(response);
  },

  async getVerificationStatus() {
    return readOrEmptyOn404(api.get("/vendors/me/verification"), null);
  },

  async submitVerification(payload) {
    const response = await api.post("/vendors/me/verification", payload);
    return unwrapPayload(response);
  },

  async getWorkspaceItems(workspaceType) {
    return readOrEmptyOn404(
      api.get("/vendors/me/workspace", {
        params: cleanQueryParams({ type: workspaceType }),
      }),
      [],
    );
  },

  async createWorkspaceItem(payload) {
    const response = await api.post("/vendors/me/workspace", payload);
    return unwrapPayload(response);
  },

  async updateWorkspaceItem(itemId, payload) {
    const response = await api.put(`/vendors/me/workspace/${itemId}`, payload);
    return unwrapPayload(response);
  },

  async deleteWorkspaceItem(itemId) {
    const response = await api.delete(`/vendors/me/workspace/${itemId}`);
    return unwrapPayload(response);
  },
};
