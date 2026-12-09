import api from "./api";
import { cleanQueryParams, unwrapPayload } from "../utils/formatters";

export const adminService = {
  async getAnalytics() {
    const response = await api.get("/admin/analytics");
    return unwrapPayload(response);
  },

  async getVendors(params = {}) {
    const response = await api.get("/admin/vendors", {
      params: cleanQueryParams(params),
    });
    return unwrapPayload(response);
  },

  async getPendingVendors() {
    const response = await api.get("/admin/vendors/pending");
    return unwrapPayload(response);
  },

  async verifyVendor(vendorId, verificationStatus, reason) {
    const response = await api.patch(`/admin/vendors/${vendorId}/verify`, {
      verificationStatus,
      ...(reason ? { reason } : {}),
    });
    return unwrapPayload(response);
  },

  async getUsers(params = {}) {
    const response = await api.get("/admin/users", {
      params: cleanQueryParams(params),
    });
    return unwrapPayload(response);
  },

  async updateUserAccess(userId, payload) {
    const response = await api.patch(`/admin/users/${userId}`, payload);
    return unwrapPayload(response);
  },

  async getAllBookings(params = {}) {
    const response = await api.get("/admin/bookings", {
      params: cleanQueryParams(params),
    });
    return unwrapPayload(response);
  },

  async getAllEnquiries(params = {}) {
    const response = await api.get("/admin/enquiries", {
      params: cleanQueryParams(params),
    });
    return unwrapPayload(response);
  },

  async updateBookingStatus(bookingId, status, cancellationReason) {
    const response = await api.patch(`/bookings/${bookingId}/status`, {
      status,
      ...(cancellationReason ? { cancellationReason } : {}),
    });
    return unwrapPayload(response);
  },

  async getAllPackages(params = {}) {
    const response = await api.get("/admin/packages", {
      params: cleanQueryParams(params),
    });
    return unwrapPayload(response);
  },

  async deletePackage(packageId) {
    const response = await api.delete(`/admin/packages/${packageId}`);
    return unwrapPayload(response);
  },

  async getAuditLogs(params = {}) {
    const response = await api.get("/admin/audit-logs", {
      params: cleanQueryParams(params),
    });
    return unwrapPayload(response);
  },

  async getCallbackRequests(params = {}) {
    const response = await api.get("/admin/callbacks", {
      params: cleanQueryParams(params),
    });
    return unwrapPayload(response);
  },

  async updateCallbackRequest(callbackId, payload) {
    const response = await api.patch(`/admin/callbacks/${callbackId}`, payload);
    return unwrapPayload(response);
  },
};
