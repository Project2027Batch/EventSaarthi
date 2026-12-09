import api from "./api";
import { cleanQueryParams, unwrapPayload } from "../utils/formatters";

export const communicationService = {
  async getNotifications(params = {}) {
    const response = await api.get("/notifications", {
      params: cleanQueryParams(params),
    });
    return unwrapPayload(response);
  },

  async markNotificationRead(notificationId) {
    const response = await api.patch(`/notifications/${notificationId}/read`);
    return unwrapPayload(response);
  },

  async markAllNotificationsRead() {
    const response = await api.patch("/notifications/read-all");
    return unwrapPayload(response);
  },

  async getConversations() {
    const response = await api.get("/messages/conversations");
    return unwrapPayload(response);
  },

  async getMessages(conversationId, params = {}) {
    const response = await api.get(`/messages/${conversationId}/messages`, {
      params: cleanQueryParams(params),
    });
    return unwrapPayload(response);
  },

  async getMediaConfig() {
    const response = await api.get("/uploads/media-config");
    return unwrapPayload(response);
  },

  async uploadFile(file, folder = "vendors/portfolio") {
    const formData = new FormData();
    formData.append("file", file);
    if (folder) {
      formData.append("folder", folder);
    }
    const response = await api.post("/uploads", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return unwrapPayload(response);
  },

  async submitCallbackRequest(payload) {
    const response = await api.post("/callbacks", payload);
    return unwrapPayload(response);
  },
};
