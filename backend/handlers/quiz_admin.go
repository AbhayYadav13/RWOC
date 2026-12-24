package handlers

import (
	"encoding/json"
	"net/http"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/vknow360/Rwoc_Backend/config"
	"github.com/vknow360/Rwoc_Backend/middleware"
	"github.com/vknow360/Rwoc_Backend/models"
	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/bson/primitive"
)

// DuplicateQuiz creates a copy of an existing quiz
func DuplicateQuiz(w http.ResponseWriter, r *http.Request) {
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
	coll := config.GetCollection(models.GetQuizCollectionName())

	var original models.Quiz
	if err := coll.FindOne(ctx, bson.M{"_id": id, "eventId": eventID}).Decode(&original); err != nil {
		respondJSON(w, 404, map[string]interface{}{"success": false, "error": "Quiz not found in this event"})
		return
	}

	// Create duplicate
	now := time.Now()
	duplicate := original
	duplicate.ID = primitive.NewObjectID()
	duplicate.Title = "Copy of " + original.Title
	duplicate.Status = models.QuizStatusDraft
	duplicate.CreatedAt = now
	duplicate.UpdatedAt = now

	// Reset live quiz fields
	if duplicate.Mode == models.QuizModeLive {
		sessionCode, _ := models.GetUniqueSessionCode(ctx)
		duplicate.SessionCode = sessionCode
		duplicate.CurrentQuestionIndex = -1
		duplicate.QuestionStartedAt = nil
		duplicate.StartedAt = nil
		duplicate.EndedAt = nil
	}

	// Generate new question IDs
	for i := range duplicate.Questions {
		duplicate.Questions[i].ID = primitive.NewObjectID()
	}

	_, err = coll.InsertOne(ctx, duplicate)
	if err != nil {
		respondJSON(w, 500, map[string]interface{}{"success": false, "error": "Failed to create duplicate"})
		return
	}

	// Log audit
	if claims := getAdminClaims(r); claims != nil {
		models.LogAudit(claims.AdminID, claims.Email, models.AuditActionCreate, "quiz", duplicate.ID,
			bson.M{"action": "duplicate", "originalId": id}, r.RemoteAddr)
	}

	respondJSON(w, 201, map[string]interface{}{
		"success": true,
		"message": "Quiz duplicated successfully",
		"data":    duplicate,
	})
}

// ExportQuiz exports a quiz as JSON
func ExportQuiz(w http.ResponseWriter, r *http.Request) {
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
	coll := config.GetCollection(models.GetQuizCollectionName())

	var quiz models.Quiz
	if err := coll.FindOne(ctx, bson.M{"_id": id, "eventId": eventID}).Decode(&quiz); err != nil {
		respondJSON(w, 404, map[string]interface{}{"success": false, "error": "Quiz not found in this event"})
		return
	}

	// Create exportable structure (without internal IDs)
	export := map[string]interface{}{
		"title":       quiz.Title,
		"description": quiz.Description,
		"mode":        quiz.Mode,
		"questions":   quiz.Questions,
		"settings": map[string]interface{}{
			"autoAdvance":                     quiz.AutoAdvance,
			"showLeaderboardBetweenQuestions": quiz.ShowLeaderboardBetweenQuestions,
			"allowLateJoin":                   quiz.AllowLateJoin,
		},
		"exportedAt": time.Now(),
	}

	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Content-Disposition", "attachment; filename=quiz_"+quiz.ID.Hex()+".json")
	json.NewEncoder(w).Encode(export)
}

// ImportQuiz imports a quiz from JSON
func ImportQuiz(w http.ResponseWriter, r *http.Request) {
	var body struct {
		Title       string            `json:"title"`
		Description string            `json:"description"`
		Mode        models.QuizMode   `json:"mode"`
		Questions   []models.Question `json:"questions"`
		Settings    struct {
			AutoAdvance                     bool `json:"autoAdvance"`
			ShowLeaderboardBetweenQuestions bool `json:"showLeaderboardBetweenQuestions"`
			AllowLateJoin                   bool `json:"allowLateJoin"`
		} `json:"settings"`
	}

	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		respondJSON(w, 400, map[string]interface{}{"success": false, "error": "Invalid JSON: " + err.Error()})
		return
	}

	if body.Title == "" {
		respondJSON(w, 400, map[string]interface{}{"success": false, "error": "Title is required"})
		return
	}

	if len(body.Questions) == 0 {
		respondJSON(w, 400, map[string]interface{}{"success": false, "error": "At least one question is required"})
		return
	}

	// Get eventId from context
	eventID, ok := middleware.GetEventIDFromContext(r.Context())
	if !ok {
		respondJSON(w, 400, map[string]interface{}{"success": false, "error": "Event context not found"})
		return
	}

	// Default mode
	if body.Mode == "" {
		body.Mode = models.QuizModeStatic
	}

	ctx := r.Context()
	now := time.Now()

	quiz := models.Quiz{
		ID:                              primitive.NewObjectID(),
		EventID:                         eventID,
		Title:                           body.Title,
		Description:                     body.Description,
		Mode:                            body.Mode,
		Questions:                       body.Questions,
		Status:                          models.QuizStatusDraft,
		AutoAdvance:                     body.Settings.AutoAdvance,
		ShowLeaderboardBetweenQuestions: body.Settings.ShowLeaderboardBetweenQuestions,
		AllowLateJoin:                   body.Settings.AllowLateJoin,
		CurrentQuestionIndex:            -1,
		CreatedAt:                       now,
		UpdatedAt:                       now,
	}

	// Generate session code for live quizzes
	if body.Mode == models.QuizModeLive {
		sessionCode, _ := models.GetUniqueSessionCode(ctx)
		quiz.SessionCode = sessionCode
	} else {
		quiz.Status = models.QuizStatusActive
	}

	// Generate new question IDs
	for i := range quiz.Questions {
		quiz.Questions[i].ID = primitive.NewObjectID()
	}
	quiz.SetQuestionDefaults()

	coll := config.GetCollection(models.GetQuizCollectionName())
	_, err := coll.InsertOne(ctx, quiz)
	if err != nil {
		respondJSON(w, 500, map[string]interface{}{"success": false, "error": "Failed to import quiz"})
		return
	}

	// If this is a static quiz linked to a round, activate that round
	if quiz.Status == models.QuizStatusActive && quiz.RoundNumber > 0 {
		models.SetCurrentRound(ctx, eventID, quiz.RoundNumber)
	}

	// Log audit
	if claims := getAdminClaims(r); claims != nil {
		models.LogAudit(claims.AdminID, claims.Email, models.AuditActionCreate, "quiz", quiz.ID,
			bson.M{"action": "import", "title": body.Title}, r.RemoteAddr)
	}

	respondJSON(w, 201, map[string]interface{}{
		"success": true,
		"message": "Quiz imported successfully",
		"data":    quiz,
	})
}
