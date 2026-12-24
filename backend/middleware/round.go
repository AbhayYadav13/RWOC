package middleware

import (
	"fmt"
	"net/http"

	"github.com/vknow360/Rwoc_Backend/models"
)

// RequireRoundQualification ensures the team is qualified for the specified round
// and has not been eliminated from it. Admins skip this check.
func RequireRoundQualification(roundNumber int) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			// Skip check for admins
			if r.Context().Value(AdminClaimsKey) != nil {
				next.ServeHTTP(w, r)
				return
			}

			eventID, ok := GetEventIDFromContext(r.Context())
			if !ok {
				respondUnauthorized(w, "Event context not found")
				return
			}

			teamID, ok := GetTeamIDFromContext(r.Context())
			if !ok {
				respondUnauthorized(w, "Authentication required")
				return
			}

			// Check qualification from previous round
			if !models.IsTeamQualifiedForRound(r.Context(), eventID, teamID, roundNumber) {
				respondForbidden(w, fmt.Sprintf("Team is not qualified for Round %d. You must pass previous rounds to access this content.", roundNumber))
				return
			}

			// Check team is not eliminated from the current round
			if models.IsTeamEliminatedFromRound(r.Context(), eventID, teamID, roundNumber) {
				respondForbidden(w, fmt.Sprintf("Team has been eliminated from Round %d and cannot participate.", roundNumber))
				return
			}

			next.ServeHTTP(w, r)
		})
	}
}
