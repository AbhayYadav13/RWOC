import api from "./index";

/**
 * Issues API endpoints (event-scoped) - Round 2
 * Handles issue management and PR reviews
 */
export const issuesApi = {
  // Get all issues for an event
  getAll: (eventSlug) => api.get(`/${eventSlug}/issues`),

  // Get single issue
  getById: (eventSlug, issueId) => api.get(`/${eventSlug}/issues/${issueId}`),

  // Create new issue
  create: (eventSlug, data) => api.post(`/${eventSlug}/issues`, data),

  // Update issue
  update: (eventSlug, issueId, data) =>
    api.put(`/${eventSlug}/issues/${issueId}`, data),

  // Delete issue (may not be implemented in backend)
  delete: (eventSlug, issueId) => api.delete(`/${eventSlug}/issues/${issueId}`),

  // Bulk create issues
  bulkCreate: (eventSlug, issues) =>
    api.post(`/${eventSlug}/issues/bulk`, { issues }),

  // Review PR submission
  reviewPR: (eventSlug, issueId, data) =>
    api.post(`/${eventSlug}/issues/${issueId}/review`, data),

  // Admin submit PR on behalf of a team
  adminSubmitPR: (eventSlug, issueId, data) =>
    api.post(`/${eventSlug}/issues/${issueId}/admin-submit-pr`, data),

  // Get Round 2 leaderboard
  getLeaderboard: (eventSlug) => api.get(`/${eventSlug}/leaderboard`),

  // Toggle leaderboard publish status
  toggleLeaderboardPublish: (eventSlug, published) =>
    api.put(`/${eventSlug}/leaderboard/publish`, { published }),

  // Adjust team points manually
  adjustPoints: (eventSlug, data) =>
    api.post(`/${eventSlug}/adjust-points`, data),
};

export default issuesApi;
