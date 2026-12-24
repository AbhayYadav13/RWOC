import api from "./index";

/**
 * Admin API endpoints
 * Handles authentication and admin management
 */
export const adminApi = {
  // Authentication
  login: (email, password) => api.post("/admin/login", { email, password }),

  // Current admin profile
  getMe: () => api.get("/admin/me"),

  updateMe: (data) => api.put("/admin/me", data),

  // Audit logs
  getAuditLogs: (page = 1, limit = 20) =>
    api.get("/admin/audit", { params: { page, limit } }),

  // Analytics
  getAnalyticsOverview: () => api.get("/admin/analytics"),

  // WebSocket management
  getWebSocketStatus: () => api.get("/admin/websocket/status"),

  setWebSocketStatus: (enabled) =>
    api.put("/admin/websocket/status", { enabled }),

  // Super admin only - Admin management
  registerAdmin: (data) => api.post("/admin/register", data),

  listAdmins: () => api.get("/admin/list"),

  updateAdmin: (id, data) => api.put(`/admin/${id}`, data),

  deleteAdmin: (id) => api.delete(`/admin/${id}`),
};

export default adminApi;
