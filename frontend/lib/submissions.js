import api from './api';

/**
 * Submissions API endpoints (event-scoped)
 * Handles submission creation and final rankings (Round 3)
 */
export const submissionsApi = {
  // Get team's submission
  getTeamSubmission: eventSlug => api.get(`/${eventSlug}/submissions/team`),

  // Get submission by ID
  getById: (eventSlug, id) => api.get(`/${eventSlug}/submissions/${id}`),

  // Create new submission
  create: (eventSlug, data) => api.post(`/${eventSlug}/submissions`, data),

  // Update submission
  update: (eventSlug, id, data) =>
    api.put(`/${eventSlug}/submissions/${id}`, data),

  // Submit for review
  submitForReview: (eventSlug, id) =>
    api.post(`/${eventSlug}/submissions/${id}/submit`),

  // Get final rankings
  getRankings: eventSlug => api.get(`/${eventSlug}/submissions/rankings`),

  // Admin: Get all submissions
  getAll: eventSlug => api.get(`/${eventSlug}/submissions`),

  // Admin: Get pending submissions
  getPending: eventSlug => api.get(`/${eventSlug}/submissions/pending`),

  // Admin: Review submission
  review: (eventSlug, id, data) =>
    api.post(`/${eventSlug}/submissions/${id}/review`, data),

  // Admin: Toggle rankings publish
  toggleRankingsPublish: eventSlug =>
    api.put(`/${eventSlug}/submissions/rankings/publish`),
};

export default submissionsApi;
