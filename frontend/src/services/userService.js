import api from "./api";
import { cleanQueryParams, readOrEmptyOn404, unwrapPayload } from "../utils/formatters";

export const userService = {
  async getServiceCategories() {
    return readOrEmptyOn404(api.get("/vendors/categories"), []);
  },

  async getEvents(params = {}) {
    return readOrEmptyOn404(
      api.get("/events", { params: cleanQueryParams(params) }),
      [],
    );
  },

  async createEvent(payload) {
    const response = await api.post("/events", payload);
    return unwrapPayload(response);
  },

  async updateEvent(eventId, payload) {
    const response = await api.put(`/events/${eventId}`, payload);
    return unwrapPayload(response);
  },

  async deleteEvent(eventId) {
    const response = await api.delete(`/events/${eventId}`);
    return unwrapPayload(response);
  },

  async searchVendors(params = {}) {
    return readOrEmptyOn404(
      api.get("/vendors", { params: cleanQueryParams(params) }),
      [],
    );
  },

  async getVendorProfile(vendorId) {
    const response = await api.get(`/vendors/${vendorId}`);
    return unwrapPayload(response);
  },

  async getMyBookings(params = {}) {
    return readOrEmptyOn404(
      api.get("/bookings", { params: cleanQueryParams(params) }),
      [],
    );
  },

  async createBooking(payload) {
    const response = await api.post("/bookings", payload);
    return unwrapPayload(response);
  },

  async cancelBooking(bookingId, reason = "") {
    const response = await api.patch(`/bookings/${bookingId}/cancel`, { reason });
    return unwrapPayload(response);
  },

  async getBookingInvoice(bookingId) {
    const response = await api.get(`/bookings/${bookingId}/invoice`);
    return unwrapPayload(response);
  },

  async getSavedVendors() {
    return readOrEmptyOn404(api.get("/vendors/saved"), []);
  },

  async saveVendor(vendorId) {
    const response = await api.post(`/vendors/${vendorId}/save`);
    return unwrapPayload(response);
  },

  async removeSavedVendor(vendorId) {
    const response = await api.delete(`/vendors/${vendorId}/save`);
    return unwrapPayload(response);
  },
};
