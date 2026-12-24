import api from "./api";

/**
 * Issues API endpoints (event-scoped)
 * Handles issue listing, assignment, and PR submission (Round 2)
 */
export const issuesApi = {
  // Get list of issues for event
  getAll: (eventSlug) => api.get(`/${eventSlug}/issues`),

  // Get single issue by ID
  getById: (eventSlug, id) => api.get(`/${eventSlug}/issues/${id}`),

  // Request assignment to an issue
  request: (eventSlug, issueId) =>
    api.post(`/${eventSlug}/issues/${issueId}/request`),

  // Withdraw from an issue
  withdraw: (eventSlug, issueId) =>
    api.post(`/${eventSlug}/issues/${issueId}/withdraw`),

  // Submit PR for an issue
  submitPR: (eventSlug, issueId, data) =>
    api.post(`/${eventSlug}/issues/${issueId}/submit-pr`, data),

  // Get Round 2 leaderboard
  getLeaderboard: (eventSlug, round) =>
    api.get(`/${eventSlug}/leaderboard${round ? `?round=${round}` : ""}`),

  // Admin: Create issue
  create: (eventSlug, data) => api.post(`/${eventSlug}/issues`, data),

  // Admin: Update issue
  update: (eventSlug, issueId, data) =>
    api.put(`/${eventSlug}/issues/${issueId}`, data),

  // Admin: Delete issue
  delete: (eventSlug, issueId) => api.delete(`/${eventSlug}/issues/${issueId}`),

  // Admin: Bulk create issues
  bulkCreate: (eventSlug, issues) =>
    api.post(`/${eventSlug}/issues/bulk`, { issues }),

  // Admin: Review PR
  reviewPR: (eventSlug, issueId, data) =>
    api.post(`/${eventSlug}/issues/${issueId}/review`, data),

  // Admin: Submit PR on behalf of team
  adminSubmitPR: (eventSlug, issueId, data) =>
    api.post(`/${eventSlug}/issues/${issueId}/admin-submit-pr`, data),

  // Admin: Adjust team points
  adjustPoints: (eventSlug, data) =>
    api.post(`/${eventSlug}/adjust-points`, data),

  // Admin: Toggle leaderboard publish
  toggleLeaderboardPublish: (eventSlug) =>
    api.put(`/${eventSlug}/leaderboard/publish`),
};

export default issuesApi;
