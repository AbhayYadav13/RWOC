import api from './api';

/**
 * Teams API endpoints (event-scoped)
 * Handles team registration, login, and dashboard operations
 */
export const teamsApi = {
  // Team login
  login: (eventSlug, credentials) =>
    api.post(`/${eventSlug}/teams/login`, credentials),

  // Team registration
  register: (eventSlug, teamData) =>
    api.post(`/${eventSlug}/teams/register`, teamData),

  // Get team dashboard
  getDashboard: eventSlug => api.get(`/${eventSlug}/team-dashboard`),

  // Update my team profile (team-auth)
  updateMyProfile: (eventSlug, data) =>
    api.put(`/${eventSlug}/team-dashboard`, data),

  // Get all teams (admin only)
  getAll: eventSlug => api.get(`/${eventSlug}/teams`),

  // Get team profile
  getProfile: (eventSlug, teamId) => api.get(`/${eventSlug}/teams/${teamId}`),

  // Update team profile
  updateProfile: (eventSlug, teamId, data) =>
    api.put(`/${eventSlug}/teams/${teamId}`, data),
};

export default teamsApi;
