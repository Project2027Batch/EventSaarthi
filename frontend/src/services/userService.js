import api from "./api";
import { cleanQueryParams, unwrapPayload } from "../utils/formatters";

export const userService = {
  async searchVendors(params = {}) {
    const response = await api.get("/vendors", {
      params: cleanQueryParams(params),
    });
    return unwrapPayload(response);
  },

  async compareVendors(vendorIds) {
    const response = await api.post("/vendors/compare", { vendorIds });
    return unwrapPayload(response);
  },

  async getVendorProfile(vendorId) {
    const response = await api.get(`/vendors/${vendorId}`);
    return unwrapPayload(response);
  },

  async getVendorReviews(vendorId, params = {}) {
    const response = await api.get(`/reviews/vendor/${vendorId}`, {
      params: cleanQueryParams(params),
    });
    return unwrapPayload(response);
  },

  async getCustomerProfile() {
    const response = await api.get("/users/profile");
    return unwrapPayload(response);
  },

  async updateCustomerProfile(payload) {
    const response = await api.patch("/users/profile", payload);
    return unwrapPayload(response);
  },

  async createEventPlan(payload) {
    const response = await api.post("/users/event-plans", payload);
    return unwrapPayload(response);
  },

  async deleteEventPlan(planId) {
    const response = await api.delete(`/users/event-plans/${planId}`);
    return unwrapPayload(response);
  },

  async getFavorites() {
    const response = await api.get("/users/favorites");
    return unwrapPayload(response);
  },

  async toggleFavorite(vendorId) {
    const response = await api.post(`/users/favorites/${vendorId}`);
    return unwrapPayload(response);
  },

  async createEnquiry(payload) {
    const response = await api.post("/enquiries", payload);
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

  async negotiateQuote(quoteId, message) {
    const response = await api.patch(`/quotes/${quoteId}`, {
      status: "NEGOTIATION",
      message,
    });
    return unwrapPayload(response);
  },

  async acceptQuote(quoteId) {
    const response = await api.post(`/quotes/${quoteId}/accept`);
    return unwrapPayload(response);
  },

  async rejectQuote(quoteId) {
    const response = await api.post(`/quotes/${quoteId}/reject`);
    return unwrapPayload(response);
  },

  async getBookings() {
    const response = await api.get("/bookings");
    return unwrapPayload(response);
  },

  async cancelBooking(bookingId, reason) {
    const response = await api.post(`/bookings/${bookingId}/cancel`, { reason });
    return unwrapPayload(response);
  },

  async createPaymentOrder(bookingId) {
    const response = await api.post("/payments/create", { bookingId });
    return unwrapPayload(response);
  },

  async verifyPayment(payload) {
    const response = await api.post("/payments/verify", payload);
    return unwrapPayload(response);
  },

  async submitReview(payload) {
    const response = await api.post("/reviews", payload);
    return unwrapPayload(response);
  },
};
