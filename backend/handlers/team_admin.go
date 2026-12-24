package handlers

import (
	"bytes"
	"crypto/rand"
	"encoding/csv"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"strings"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/vknow360/Rwoc_Backend/config"
	"github.com/vknow360/Rwoc_Backend/middleware"
	"github.com/vknow360/Rwoc_Backend/models"
	"github.com/vknow360/Rwoc_Backend/services"
	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/bson/primitive"
)

// ResetTeamPassword generates a new password for a team and sends it via email
func ResetTeamPassword(w http.ResponseWriter, r *http.Request) {
	id, err := primitive.ObjectIDFromHex(chi.URLParam(r, "id"))
	if err != nil {
		respondJSON(w, 400, map[string]interface{}{"success": false, "error": "Invalid ID"})
		return
	}

	// Get eventId from context
	eventID, ok := middleware.GetEventIDFromContext(r.Context())
	if !ok {
		respondJSON(w, 400, map[string]interface{}{"success": false, "error": "Event context not found"})
		return
	}

	ctx := r.Context()
	coll := config.GetCollection("teams")

	// Find team
	var team models.Team
	if err := coll.FindOne(ctx, bson.M{"_id": id, "eventId": eventID}).Decode(&team); err != nil {
		respondJSON(w, 404, map[string]interface{}{"success": false, "error": "Team not found in this event"})
		return
	}

	// Get event to get Title
	event, err := models.GetEvent(ctx, eventID)
	eventName := "Reso WOC Quiz"
	if err == nil && event.Title != "" {
		eventName = event.Title
	}

	// Generate new password
	passBytes := make([]byte, 4)
	rand.Read(passBytes)
	rawPassword := hex.EncodeToString(passBytes)

	hashedPassword, err := models.HashPassword(rawPassword)
	if err != nil {
		respondJSON(w, 500, map[string]interface{}{"success": false, "error": "Failed to hash password"})
		return
	}

	// Update password
	_, err = coll.UpdateOne(ctx,
		bson.M{"_id": id},
		bson.M{"$set": bson.M{"password": hashedPassword, "updatedAt": time.Now()}},
	)
	if err != nil {
		respondJSON(w, 500, map[string]interface{}{"success": false, "error": "Failed to update password"})
		return
	}

	// Send email with new password
	go services.SendTeamPasswordReset(eventName, team.TeamLeader.Email, team.TeamLeader.Name, team.TeamName, team.TeamID, rawPassword)

	// Log audit
	if claims := getAdminClaims(r); claims != nil {
		models.LogAudit(claims.AdminID, claims.Email, models.AuditActionUpdate, "team", id,
			bson.M{"action": "reset_password"}, r.RemoteAddr)
	}

	respondJSON(w, 200, map[string]interface{}{
		"success": true,
		"message": "Password reset successfully. New credentials sent to " + team.TeamLeader.Email,
	})
}

// ToggleTeamStatus enables or disables a team's login access
func ToggleTeamStatus(w http.ResponseWriter, r *http.Request) {
	id, err := primitive.ObjectIDFromHex(chi.URLParam(r, "id"))
	if err != nil {
		respondJSON(w, 400, map[string]interface{}{"success": false, "error": "Invalid ID"})
		return
	}

	var body struct {
		IsActive bool `json:"isActive"`
	}
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		respondJSON(w, 400, map[string]interface{}{"success": false, "error": "Invalid request body"})
		return
	}

	// Get eventId from context
	eventID, ok := middleware.GetEventIDFromContext(r.Context())
	if !ok {
		respondJSON(w, 400, map[string]interface{}{"success": false, "error": "Event context not found"})
		return
	}

	ctx := r.Context()
	coll := config.GetCollection("teams")

	result, err := coll.UpdateOne(ctx,
		bson.M{"_id": id, "eventId": eventID},
		bson.M{"$set": bson.M{"isActive": body.IsActive, "updatedAt": time.Now()}},
	)
	if err != nil || result.MatchedCount == 0 {
		respondJSON(w, 404, map[string]interface{}{"success": false, "error": "Team not found in this event"})
		return
	}

	// Log audit
	if claims := getAdminClaims(r); claims != nil {
		models.LogAudit(claims.AdminID, claims.Email, models.AuditActionUpdate, "team", id,
			bson.M{"isActive": body.IsActive}, r.RemoteAddr)
	}

	status := "disabled"
	if body.IsActive {
		status = "enabled"
	}
	respondJSON(w, 200, map[string]interface{}{
		"success": true,
		"message": fmt.Sprintf("Team %s successfully", status),
	})
}

// ExportTeams exports all teams for an event as CSV
func ExportTeams(w http.ResponseWriter, r *http.Request) {
	// Get eventId from context
	eventID, ok := middleware.GetEventIDFromContext(r.Context())
	if !ok {
		respondJSON(w, 400, map[string]interface{}{"success": false, "error": "Event context not found"})
		return
	}

	ctx := r.Context()
	coll := config.GetCollection("teams")

	cursor, err := coll.Find(ctx, bson.M{"eventId": eventID})
	if err != nil {
		respondJSON(w, 500, map[string]interface{}{"success": false, "error": "Failed to fetch teams"})
		return
	}
	defer cursor.Close(ctx)

	var teams []models.Team
	if err := cursor.All(ctx, &teams); err != nil {
		respondJSON(w, 500, map[string]interface{}{"success": false, "error": "Failed to decode teams"})
		return
	}

	// Create CSV
	var buf bytes.Buffer
	writer := csv.NewWriter(&buf)

	// Header
	writer.Write([]string{"TeamID", "TeamName", "CollegeName", "LeaderName", "LeaderEmail", "LeaderPhone", "IsActive", "CreatedAt"})

	// Rows
	for _, t := range teams {
		writer.Write([]string{
			t.TeamID,
			t.TeamName,
			t.CollegeName,
			t.TeamLeader.Name,
			t.TeamLeader.Email,
			t.TeamLeader.PhoneNumber,
			fmt.Sprintf("%t", t.IsActive),
			t.CreatedAt.Format(time.RFC3339),
		})
	}
	writer.Flush()

	w.Header().Set("Content-Type", "text/csv")
	w.Header().Set("Content-Disposition", "attachment; filename=teams_export.csv")
	w.Write(buf.Bytes())
}

// BulkImportTeams imports teams from CSV
func BulkImportTeams(w http.ResponseWriter, r *http.Request) {
	// Parse multipart form (max 10MB)
	if err := r.ParseMultipartForm(10 << 20); err != nil {
		respondJSON(w, 400, map[string]interface{}{"success": false, "error": "Failed to parse form"})
		return
	}

	file, _, err := r.FormFile("file")
	if err != nil {
		respondJSON(w, 400, map[string]interface{}{"success": false, "error": "File is required"})
		return
	}
	defer file.Close()

	// Read CSV
	reader := csv.NewReader(file)
	records, err := reader.ReadAll()
	if err != nil {
		respondJSON(w, 400, map[string]interface{}{"success": false, "error": "Failed to parse CSV"})
		return
	}

	if len(records) < 2 {
		respondJSON(w, 400, map[string]interface{}{"success": false, "error": "CSV must have header and at least one data row"})
		return
	}

	// Get eventId from context
	eventID, ok := middleware.GetEventIDFromContext(r.Context())
	if !ok {
		respondJSON(w, 400, map[string]interface{}{"success": false, "error": "Event context not found"})
		return
	}

	ctx := r.Context()
	coll := config.GetCollection("teams")

	// Get event to get IDPrefix and Title
	event, err := models.GetEvent(ctx, eventID)
	prefix := "RWOC"
	eventName := "Reso WOC Quiz"
	if err == nil {
		if event.IDPrefix != "" {
			prefix = event.IDPrefix
		}
		if event.Title != "" {
			eventName = event.Title
		}
	}

	created := 0
	failed := 0
	var errors []string

	// Skip header row
	for i, row := range records[1:] {
		if len(row) < 6 {
			errors = append(errors, fmt.Sprintf("Row %d: insufficient columns", i+2))
			failed++
			continue
		}

		teamName := strings.TrimSpace(row[0])
		collegeName := strings.TrimSpace(row[1])
		leaderName := strings.TrimSpace(row[2])
		leaderEmail := strings.TrimSpace(row[3])
		leaderPhone := strings.TrimSpace(row[4])
		leaderBranch := ""
		if len(row) > 5 {
			leaderBranch = strings.TrimSpace(row[5])
		}

		if teamName == "" || leaderEmail == "" {
			errors = append(errors, fmt.Sprintf("Row %d: team name and leader email required", i+2))
			failed++
			continue
		}

		// Generate password
		passBytes := make([]byte, 4)
		rand.Read(passBytes)
		rawPassword := hex.EncodeToString(passBytes)
		hashedPassword, _ := models.HashPassword(rawPassword)

		// Generate team ID
		teamID, _ := models.GenerateTeamID(ctx, eventID, prefix)

		team := models.Team{
			ID:          primitive.NewObjectID(),
			EventID:     eventID,
			TeamName:    teamName,
			CollegeName: collegeName,
			TeamLeader: models.TeamLeader{
				Name:        leaderName,
				Email:       leaderEmail,
				PhoneNumber: leaderPhone,
				Branch:      leaderBranch,
			},
			TeamID:    teamID,
			Password:  hashedPassword,
			IsActive:  true,
			CreatedAt: time.Now(),
			UpdatedAt: time.Now(),
		}

		_, err := coll.InsertOne(ctx, team)
		if err != nil {
			errors = append(errors, fmt.Sprintf("Row %d: %s", i+2, err.Error()))
			failed++
			continue
		}

		// Send credentials
		go services.SendTeamCredentials(eventName, leaderEmail, leaderName, teamName, teamID, rawPassword)
		created++
	}

	respondJSON(w, 200, map[string]interface{}{
		"success": true,
		"created": created,
		"failed":  failed,
		"errors":  errors,
	})
}

// ImportTeamsJSON imports teams from JSON array
func ImportTeamsJSON(w http.ResponseWriter, r *http.Request) {
	var teams []struct {
		TeamName    string `json:"teamName"`
		CollegeName string `json:"collegeName"`
		TeamLeader  struct {
			Name        string `json:"name"`
			Email       string `json:"email"`
			PhoneNumber string `json:"phoneNumber"`
			Branch      string `json:"branch"`
		} `json:"teamLeader"`
		Members []models.Member `json:"members"`
	}

	body, err := io.ReadAll(r.Body)
	if err != nil {
		respondJSON(w, 400, map[string]interface{}{"success": false, "error": "Failed to read body"})
		return
	}

	if err := json.Unmarshal(body, &teams); err != nil {
		respondJSON(w, 400, map[string]interface{}{"success": false, "error": "Invalid JSON format"})
		return
	}

	// Get eventId from context
	eventID, ok := middleware.GetEventIDFromContext(r.Context())
	if !ok {
		respondJSON(w, 400, map[string]interface{}{"success": false, "error": "Event context not found"})
		return
	}

	ctx := r.Context()
	coll := config.GetCollection("teams")

	// Get event to get IDPrefix and Title
	event, err := models.GetEvent(ctx, eventID)
	prefix := "RWOC"
	eventName := "Reso WOC Quiz"
	if err == nil {
		if event.IDPrefix != "" {
			prefix = event.IDPrefix
		}
		if event.Title != "" {
			eventName = event.Title
		}
	}

	created := 0
	var createdTeams []map[string]string

	for _, t := range teams {
		passBytes := make([]byte, 4)
		rand.Read(passBytes)
		rawPassword := hex.EncodeToString(passBytes)
		hashedPassword, _ := models.HashPassword(rawPassword)
		teamID, _ := models.GenerateTeamID(ctx, eventID, prefix)

		team := models.Team{
			ID:          primitive.NewObjectID(),
			EventID:     eventID,
			TeamName:    t.TeamName,
			CollegeName: t.CollegeName,
			TeamLeader: models.TeamLeader{
				Name:        t.TeamLeader.Name,
				Email:       t.TeamLeader.Email,
				PhoneNumber: t.TeamLeader.PhoneNumber,
				Branch:      t.TeamLeader.Branch,
			},
			Members:   t.Members,
			TeamID:    teamID,
			Password:  hashedPassword,
			IsActive:  true,
			CreatedAt: time.Now(),
			UpdatedAt: time.Now(),
		}

		_, err := coll.InsertOne(ctx, team)
		if err != nil {
			continue
		}

		go services.SendTeamCredentials(eventName, t.TeamLeader.Email, t.TeamLeader.Name, t.TeamName, teamID, rawPassword)
		createdTeams = append(createdTeams, map[string]string{
			"teamId":   teamID,
			"teamName": t.TeamName,
		})
		created++
	}

	respondJSON(w, 200, map[string]interface{}{
		"success": true,
		"created": created,
		"teams":   createdTeams,
	})
}

// Helper to get admin claims from context
func getAdminClaims(r *http.Request) *models.AdminClaims {
	claims, ok := r.Context().Value("adminClaims").(*models.AdminClaims)
	if !ok {
		return nil
	}
	return claims
}
