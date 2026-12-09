import api from "./api";
import { unwrapPayload } from "../utils/formatters";

export const showcaseService = {
  async getPublicImages() {
    const response = await api.get("/showcase");
    return unwrapPayload(response);
  },

  async addImage(payload) {
    const response = await api.post("/showcase", payload);
    return unwrapPayload(response);
  },

  async updateImage(id, payload) {
    const response = await api.patch(`/showcase/${id}`, payload);
    return unwrapPayload(response);
  },

  async reorderImages(orderedIds) {
    const response = await api.patch("/showcase/reorder", { orderedIds });
    return unwrapPayload(response);
  },

  async deleteImage(id) {
    const response = await api.delete(`/showcase/${id}`);
    return unwrapPayload(response);
  },
};
