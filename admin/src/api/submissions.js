import api from "./index";

/**
 * Submissions API endpoints (event-scoped) - Round 3
 * Handles documentation submissions and reviews
 */
export const submissionsApi = {
  // Get all submissions for an event
  getAll: (eventSlug) => api.get(`/${eventSlug}/submissions`),

  // Get pending submissions (awaiting review)
  getPending: (eventSlug) => api.get(`/${eventSlug}/submissions/pending`),

  // Get single submission
  getById: (eventSlug, submissionId) =>
    api.get(`/${eventSlug}/submissions/${submissionId}`),

  // Review submission (admin)
  review: (eventSlug, submissionId, data) =>
    api.post(`/${eventSlug}/submissions/${submissionId}/review`, data),

  // Get final rankings
  getRankings: (eventSlug) => api.get(`/${eventSlug}/submissions/rankings`),

  // Toggle rankings publish status
  toggleRankingsPublish: (eventSlug, published) =>
    api.put(`/${eventSlug}/submissions/rankings/publish`, { published }),
};

export default submissionsApi;
