import api from "./api";
import { cleanQueryParams, readOrEmptyOn404, unwrapPayload } from "../utils/formatters";

export const adminService = {
  async getAnalytics() {
    return readOrEmptyOn404(api.get("/admin/analytics"), {});
  },

  async getVendors(params = {}) {
    return readOrEmptyOn404(
      api.get("/admin/vendors", { params: cleanQueryParams(params) }),
      [],
    );
  },

  async moderateVendor(vendorId, status, reason = "") {
    const response = await api.patch(`/admin/vendors/${vendorId}/status`, {
      status,
      reason,
    });
    return unwrapPayload(response);
  },

  async getUsers(params = {}) {
    return readOrEmptyOn404(
      api.get("/admin/users", { params: cleanQueryParams(params) }),
      [],
    );
  },

  async updateUserAccess(userId, payload) {
    const response = await api.patch(`/admin/users/${userId}`, payload);
    return unwrapPayload(response);
  },

  async getAllBookings(params = {}) {
    return readOrEmptyOn404(
      api.get("/admin/bookings", { params: cleanQueryParams(params) }),
      [],
    );
  },

  async resolveBookingDispute(bookingId, payload) {
    const response = await api.patch(`/admin/bookings/${bookingId}/resolve`, payload);
    return unwrapPayload(response);
  },

  async getAllServices(params = {}) {
    return readOrEmptyOn404(
      api.get("/admin/services", { params: cleanQueryParams(params) }),
      [],
    );
  },

  async moderateService(serviceId, payload) {
    const response = await api.patch(`/admin/services/${serviceId}/moderate`, payload);
    return unwrapPayload(response);
  },
};
