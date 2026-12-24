package handlers

import (
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"net/http"
	"regexp"
	"strings"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/golang-jwt/jwt/v5"
	"github.com/vknow360/Rwoc_Backend/config"
	"github.com/vknow360/Rwoc_Backend/middleware"
	"github.com/vknow360/Rwoc_Backend/models"
	"github.com/vknow360/Rwoc_Backend/services"
	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/bson/primitive"
)

// universityEmailRegex validates MMMUT email format: 202XXXXXXX@mmmut.ac.in
var universityEmailRegex = regexp.MustCompile(`^202\d{7}@mmmut\.ac\.in$`)

// isValidUniversityEmail checks if email matches MMMUT format
func isValidUniversityEmail(email string) bool {
	return universityEmailRegex.MatchString(strings.ToLower(email))
}

func (h *TeamHandler) CreateTeam(w http.ResponseWriter, r *http.Request) {
	var team models.Team
	if err := json.NewDecoder(r.Body).Decode(&team); err != nil {
		respondError(w, http.StatusBadRequest, "Invalid request body")
		return
	}

	// Get eventId from context
	eventID, ok := middleware.GetEventIDFromContext(r.Context())
	if !ok {
		respondError(w, http.StatusBadRequest, "Event context not found")
		return
	}
	team.EventID = eventID

	ctx := r.Context()

	// Check if registration is still open
	event, err := models.GetEvent(ctx, eventID)
	if err != nil {
		respondError(w, http.StatusNotFound, "Event not found")
		return
	}
	if !event.CanRegister() {
		respondError(w, http.StatusForbidden, "Registration is closed for this event")
		return
	}

	// === VALIDATION 1: Email Format ===
	// Validate team leader email
	if !isValidUniversityEmail(team.TeamLeader.Email) {
		respondError(w, http.StatusBadRequest, "Please enter university email address")
		return
	}
	// Validate member emails
	for _, m := range team.Members {
		if m.Email != "" && !isValidUniversityEmail(m.Email) {
			respondError(w, http.StatusBadRequest, "Please enter university email address")
			return
		}
	}

	// === VALIDATION 2: Team Size Limit ===
	maxMembers := event.MaxMembersPerTeam
	if maxMembers <= 0 {
		maxMembers = 3 // Default to 3 if not set
	}
	totalMembers := 1 + len(team.Members) // Leader + members
	if totalMembers > maxMembers {
		respondError(w, http.StatusBadRequest, fmt.Sprintf("Team exceeds maximum of %d members", maxMembers))
		return
	}

	// === VALIDATION 3: Duplicate Member Check ===
	// Collect all emails (lowercase for case-insensitive comparison)
	emails := make([]string, 0, 1+len(team.Members))
	emails = append(emails, strings.ToLower(team.TeamLeader.Email))
	for _, m := range team.Members {
		if m.Email != "" {
			emails = append(emails, strings.ToLower(m.Email))
		}
	}
	// Single optimized query to check for existing emails in this event
	coll := config.GetCollection("teams")
	existingCount, err := coll.CountDocuments(ctx, bson.M{
		"eventId": eventID,
		"$or": []bson.M{
			{"teamLeader.email": bson.M{"$in": emails}},
			{"members.email": bson.M{"$in": emails}},
		},
	})
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to validate team members")
		return
	}
	if existingCount > 0 {
		respondError(w, http.StatusConflict, "One or more members are already registered with another team")
		return
	}

	passBytes := make([]byte, 4)
	rand.Read(passBytes)
	rawPassword := hex.EncodeToString(passBytes)

	hashedPassword, err := models.HashPassword(rawPassword)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to hash password")
		return
	}
	team.Password = hashedPassword

	teamID, err := models.GenerateTeamID(ctx, eventID, event.IDPrefix)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to generate team ID")
		return
	}
	team.TeamID = teamID
	team.ID = primitive.NewObjectID()
	team.CreatedAt = time.Now()
	team.UpdatedAt = time.Now()

	_, err = coll.InsertOne(ctx, team)
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to save team")
		return
	}

	// Initialize team for Round 1 (eligible to participate)
	models.InitializeTeamForEvent(ctx, eventID, team.ID)

	go services.SendTeamCredentials(event.Title, team.TeamLeader.Email, team.TeamLeader.Name, team.TeamName, team.TeamID, rawPassword)

	respondSuccess(w, http.StatusCreated, team, "Team created and credentials sent to leader email")
}

func (h *TeamHandler) GetTeams(w http.ResponseWriter, r *http.Request) {
	// Get eventId from context
	eventID, ok := middleware.GetEventIDFromContext(r.Context())
	if !ok {
		respondError(w, http.StatusBadRequest, "Event context not found")
		return
	}

	coll := config.GetCollection("teams")
	cursor, err := coll.Find(r.Context(), bson.M{"eventId": eventID})
	if err != nil {
		respondError(w, http.StatusInternalServerError, "Failed to fetch teams")
		return
	}
	defer cursor.Close(r.Context())

	var teams []models.Team
	cursor.All(r.Context(), &teams)
	if teams == nil {
		teams = []models.Team{}
	}

	respondSuccess(w, http.StatusOK, teams, "")
}

func GetTeam(w http.ResponseWriter, r *http.Request) {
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

	coll := config.GetCollection("teams")
	var team models.Team
	err = coll.FindOne(r.Context(), bson.M{"_id": id, "eventId": eventID}).Decode(&team)
	if err != nil {
		respondJSON(w, 404, map[string]interface{}{"success": false, "error": "Team not found in this event"})
		return
	}

	respondJSON(w, 200, map[string]interface{}{"success": true, "data": team})
}

func UpdateTeam(w http.ResponseWriter, r *http.Request) {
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

	var update bson.M
	json.NewDecoder(r.Body).Decode(&update)
	update["updatedAt"] = time.Now()

	coll := config.GetCollection("teams")
	result, err := coll.UpdateOne(r.Context(), bson.M{"_id": id, "eventId": eventID}, bson.M{"$set": update})
	if err != nil || result.MatchedCount == 0 {
		respondJSON(w, 404, map[string]interface{}{"success": false, "error": "Team not found in this event"})
		return
	}

	var team models.Team
	coll.FindOne(r.Context(), bson.M{"_id": id}).Decode(&team)

	respondJSON(w, 200, map[string]interface{}{"success": true, "data": team})
}

func DeleteTeam(w http.ResponseWriter, r *http.Request) {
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

	coll := config.GetCollection("teams")
	result, err := coll.DeleteOne(r.Context(), bson.M{"_id": id, "eventId": eventID})
	if err != nil || result.DeletedCount == 0 {
		respondJSON(w, 404, map[string]interface{}{"success": false, "error": "Team not found in this event"})
		return
	}

	respondJSON(w, 200, map[string]interface{}{"success": true, "data": map[string]interface{}{}})
}

func (h *TeamHandler) LoginTeam(w http.ResponseWriter, r *http.Request) {
	var body struct {
		TeamID   string `json:"teamId"`
		Password string `json:"password"`
	}
	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		respondError(w, http.StatusBadRequest, "Invalid request body")
		return
	}

	if body.TeamID == "" || body.Password == "" {
		respondError(w, http.StatusBadRequest, "Please provide team ID and password")
		return
	}

	// Get eventId from context
	eventID, ok := middleware.GetEventIDFromContext(r.Context())
	if !ok {
		respondError(w, http.StatusBadRequest, "Event context not found")
		return
	}

	coll := config.GetCollection("teams")
	var team struct {
		models.Team `bson:",inline"`
		Password    string `bson:"password"`
	}
	err := coll.FindOne(r.Context(), bson.M{"teamId": body.TeamID, "eventId": eventID}).Decode(&team)
	if err != nil {
		respondError(w, http.StatusUnauthorized, "Invalid credentials")
		return
	}

	if !models.CheckPassword(body.Password, team.Password) {
		respondError(w, http.StatusUnauthorized, "Invalid credentials")
		return
	}

	claims := models.TeamClaims{
		TeamID:  team.ID,
		EventID: eventID,
		RegisteredClaims: jwt.RegisteredClaims{
			ExpiresAt: jwt.NewNumericDate(time.Now().Add(30 * 24 * time.Hour)),
			IssuedAt:  jwt.NewNumericDate(time.Now()),
			Subject:   team.ID.Hex(),
		},
	}

	token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	tokenString, _ := token.SignedString([]byte(config.AppConfig.JWTSecret))

	respondSuccess(w, http.StatusOK, map[string]interface{}{
		"token": tokenString,
		"team":  team.Team,
	}, "Login successful")
}
