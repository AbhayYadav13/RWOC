import api from "./index";

/**
 * Analytics API endpoints
 * Handles dashboard statistics and quiz analytics
 */
export const analyticsApi = {
  // Get global analytics overview (admin-level stats)
  getOverview: () => api.get("/admin/analytics"),

  // Get event-specific analytics
  getEventAnalytics: (eventSlug) => api.get(`/${eventSlug}/admin/analytics`),

  // Get detailed quiz analytics
  getQuizAnalytics: (eventSlug, quizId) =>
    api.get(`/${eventSlug}/analytics/quiz/${quizId}`),
};

export default analyticsApi;
