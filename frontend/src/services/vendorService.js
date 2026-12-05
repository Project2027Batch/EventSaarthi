import api from "./api";
import { cleanQueryParams, unwrapPayload } from "../utils/formatters";

export const vendorService = {
  async getMyProfile() {
    const response = await api.get("/vendors/me");
    return unwrapPayload(response);
  },

  async getOverview() {
    const response = await api.get("/vendors/me/overview");
    return unwrapPayload(response);
  },

  async createProfile(payload) {
    const response = await api.post("/vendors", payload);
    return unwrapPayload(response);
  },

  async updateProfile(vendorId, payload) {
    const response = await api.patch(`/vendors/${vendorId}`, payload);
    return unwrapPayload(response);
  },

  async createPackage(vendorId, payload) {
    const response = await api.post(`/vendors/${vendorId}/packages`, payload);
    return unwrapPayload(response);
  },

  async updatePackage(vendorId, packageId, payload) {
    const response = await api.patch(`/vendors/${vendorId}/packages/${packageId}`, payload);
    return unwrapPayload(response);
  },

  async deletePackage(vendorId, packageId) {
    const response = await api.delete(`/vendors/${vendorId}/packages/${packageId}`);
    return unwrapPayload(response);
  },

  async getWorkspaces() {
    const response = await api.get("/workspaces/my-workspaces");
    return unwrapPayload(response);
  },

  async createWorkspace(payload) {
    const response = await api.post("/workspaces", payload);
    return unwrapPayload(response);
  },

  async updateWorkspace(workspaceId, payload) {
    const response = await api.patch(`/workspaces/${workspaceId}`, payload);
    return unwrapPayload(response);
  },

  async getEnquiries() {
    const response = await api.get("/enquiries");
    return unwrapPayload(response);
  },

  async getQuotes(params = {}) {
    const response = await api.get("/quotes", {
      params: cleanQueryParams(params),
    });
    return unwrapPayload(response);
  },

  async sendQuote(payload) {
    const response = await api.post("/quotes", payload);
    return unwrapPayload(response);
  },

  async updateQuote(quoteId, payload) {
    const response = await api.patch(`/quotes/${quoteId}`, payload);
    return unwrapPayload(response);
  },

  async getBookings() {
    const response = await api.get("/bookings");
    return unwrapPayload(response);
  },

  async updateBookingStatus(bookingId, status, cancellationReason) {
    const response = await api.patch(`/bookings/${bookingId}/status`, {
      status,
      ...(cancellationReason ? { cancellationReason } : {}),
    });
    return unwrapPayload(response);
  },
};
