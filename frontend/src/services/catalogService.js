import api from "./api";
import { cleanQueryParams, unwrapPayload } from "../utils/formatters";

export const catalogService = {
  async getCategories() {
    const response = await api.get("/categories");
    return unwrapPayload(response);
  },

  async getServices(params = {}) {
    const response = await api.get("/services", { params: cleanQueryParams(params) });
    return unwrapPayload(response);
  },

  async createCategory(payload) {
    const response = await api.post("/categories", payload);
    return unwrapPayload(response);
  },

  async updateCategory(categoryId, payload) {
    const response = await api.patch(`/categories/${categoryId}`, payload);
    return unwrapPayload(response);
  },

  async deleteCategory(categoryId) {
    const response = await api.delete(`/categories/${categoryId}`);
    return unwrapPayload(response);
  },

  async createService(payload) {
    const response = await api.post("/services", payload);
    return unwrapPayload(response);
  },

  async updateService(serviceId, payload) {
    const response = await api.patch(`/services/${serviceId}`, payload);
    return unwrapPayload(response);
  },

  async deleteService(serviceId) {
    const response = await api.delete(`/services/${serviceId}`);
    return unwrapPayload(response);
  },
};
