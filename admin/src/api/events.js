import api from "./index";

/**
 * Events API endpoints
 * Handles event CRUD operations
 */
export const eventsApi = {
  // Get all events (admin sees all, public sees published only)
  getAll: () => api.get("/events"),

  // Get single event by ID
  getById: (id) => api.get(`/events/${id}`),

  // Get event by slug (via event-scoped endpoint)
  getBySlug: (slug) => api.get(`/${slug}`),

  // Create new event
  create: (data) => api.post("/events", data),

  // Update event
  update: (id, data) => api.put(`/events/${id}`, data),

  // Delete event
  delete: (id) => api.delete(`/events/${id}`),

  // Update event status
  updateStatus: (eventSlug, status) =>
    api.put(`/${eventSlug}/status`, { status }),

  // Advance to next round
  advanceRound: (eventSlug) => api.post(`/${eventSlug}/advance-round`),

  // Copy event (without teams)
  copyEvent: (id, slug, idPrefix) => api.post(`/events/${id}/copy`, { slug, idPrefix }),

  // Copy event with teams
  copyEventWithTeams: (id, slug, idPrefix) =>
    api.post(`/events/${id}/copy-with-teams`, { slug, idPrefix }),

  // Copy teams from one event to another (supports selective copying via data.teamIds)
  copyTeamsToEvent: (sourceId, targetId, data) =>
    api.post(`/events/${sourceId}/copy-teams-to/${targetId}`, data),
};

export default eventsApi;
