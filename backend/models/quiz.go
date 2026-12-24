package models

import (
	"context"
	"crypto/rand"
	"math/big"
	"time"

	"github.com/vknow360/Rwoc_Backend/config"
	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/bson/primitive"
	"go.mongodb.org/mongo-driver/mongo"
	"go.mongodb.org/mongo-driver/mongo/options"
)

// QuizMode defines the quiz type
type QuizMode string

const (
	QuizModeStatic QuizMode = "static"
	QuizModeLive   QuizMode = "live"
)

// QuizStatus defines the current state of a quiz
type QuizStatus string

const (
	QuizStatusDraft     QuizStatus = "draft"
	QuizStatusActive    QuizStatus = "active"    // For static quizzes (available to take)
	QuizStatusLive      QuizStatus = "live"      // For live quizzes (in progress)
	QuizStatusPaused    QuizStatus = "paused"    // Live quiz paused
	QuizStatusCompleted QuizStatus = "completed" // Quiz ended
)

// Option represents a quiz question option
type Option struct {
	Text  string `bson:"text" json:"text"`
	Image string `bson:"image,omitempty" json:"image,omitempty"`
}

// Question represents a quiz question (unified for both static and live)
type Question struct {
	ID                 primitive.ObjectID `bson:"_id,omitempty" json:"_id,omitempty"`
	QuestionText       string             `bson:"questionText" json:"questionText"`
	QuestionImage      string             `bson:"questionImage,omitempty" json:"questionImage,omitempty"`
	Options            []Option           `bson:"options" json:"options"`
	CorrectOptionIndex int                `bson:"correctOptionIndex" json:"correctOptionIndex,omitempty"`
	TimeLimit          int                `bson:"timeLimit,omitempty" json:"timeLimit,omitempty"`           // seconds, 0 = no limit (for static)
	Points             int                `bson:"points,omitempty" json:"points,omitempty"`                 // default 1 for static, configurable for live
	NegativePoints     int                `bson:"negativePoints,omitempty" json:"negativePoints,omitempty"` // default 0
}

// Quiz represents a unified quiz model (both static and live)
type Quiz struct {
 Category string `bson:"category,omitempty" json:"category,omitempty"`
	ID          primitive.ObjectID `bson:"_id,omitempty" json:"_id,omitempty"`
	EventID     primitive.ObjectID `bson:"eventId" json:"eventId"`
	RoundNumber int                `bson:"roundNumber,omitempty" json:"roundNumber,omitempty"` // Links to RoundConfig.RoundNumber
	Title       string             `bson:"title" json:"title"`
	Description string             `bson:"description,omitempty" json:"description,omitempty"`
	Questions   []Question         `bson:"questions" json:"questions,omitempty"`

	// Mode & Status
	Mode   QuizMode   `bson:"mode" json:"mode"`     // "static" or "live"
	Status QuizStatus `bson:"status" json:"status"` // "draft", "active", "live", "paused", "completed"

	// Live mode fields (ignored/empty for static)
	SessionCode                     string     `bson:"sessionCode,omitempty" json:"sessionCode,omitempty"`
	CurrentQuestionIndex            int        `bson:"currentQuestionIndex,omitempty" json:"currentQuestionIndex,omitempty"`
	QuestionStartedAt               *time.Time `bson:"questionStartedAt,omitempty" json:"questionStartedAt,omitempty"`
	AutoAdvance                     bool       `bson:"autoAdvance,omitempty" json:"autoAdvance,omitempty"`
	ShowLeaderboardBetweenQuestions bool       `bson:"showLeaderboardBetweenQuestions,omitempty" json:"showLeaderboardBetweenQuestions,omitempty"`
	AllowLateJoin                   bool       `bson:"allowLateJoin,omitempty" json:"allowLateJoin,omitempty"`
	ScheduledAt                     *time.Time `bson:"scheduledAt,omitempty" json:"scheduledAt,omitempty"`
	StartedAt                       *time.Time `bson:"startedAt,omitempty" json:"startedAt,omitempty"`
	EndedAt                         *time.Time `bson:"endedAt,omitempty" json:"endedAt,omitempty"`
	ResultsPublished                bool       `bson:"resultsPublished" json:"resultsPublished"`

	// Timestamps
	CreatedAt time.Time `bson:"createdAt" json:"createdAt"`
	UpdatedAt time.Time `bson:"updatedAt" json:"updatedAt"`
}

// QuizListItem is a lightweight quiz representation for list views
type QuizListItem struct {
	ID            primitive.ObjectID `bson:"_id" json:"_id"`
	EventID       primitive.ObjectID `bson:"eventId" json:"eventId"`
	Title         string             `bson:"title" json:"title"`
	Description   string             `bson:"description,omitempty" json:"description,omitempty"`
	Mode          QuizMode           `bson:"mode" json:"mode"`
	Status        QuizStatus         `bson:"status" json:"status"`
	SessionCode   string             `bson:"sessionCode,omitempty" json:"sessionCode,omitempty"`
	ScheduledAt   *time.Time         `bson:"scheduledAt,omitempty" json:"scheduledAt,omitempty"`
	CreatedAt     time.Time          `bson:"createdAt" json:"createdAt"`
	QuestionCount int                `bson:"-" json:"questionCount"`
}

// GetCollectionName returns the collection name for quizzes
func GetQuizCollectionName() string {
	return "quiz"
}

// GenerateSessionCode generates a random 6-character alphanumeric code
func GenerateSessionCode() (string, error) {
	const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"
	code := make([]byte, 6)
	for i := range code {
		n, err := rand.Int(rand.Reader, big.NewInt(int64(len(chars))))
		if err != nil {
			return "", err
		}
		code[i] = chars[n.Int64()]
	}
	return string(code), nil
}

// IsSessionCodeUnique checks if a session code is unique
func IsSessionCodeUnique(ctx context.Context, code string) (bool, error) {
	coll := config.GetCollection(GetQuizCollectionName())
	count, err := coll.CountDocuments(ctx, bson.M{"sessionCode": code})
	return count == 0, err
}

// GetUniqueSessionCode generates a unique session code
func GetUniqueSessionCode(ctx context.Context) (string, error) {
	for i := 0; i < 10; i++ {
		code, err := GenerateSessionCode()
		if err != nil {
			return "", err
		}
		unique, err := IsSessionCodeUnique(ctx, code)
		if err != nil {
			return "", err
		}
		if unique {
			return code, nil
		}
	}
	return GenerateSessionCode()
}

// SetQuestionDefaults sets default values for questions based on quiz mode
func (q *Quiz) SetQuestionDefaults() {
	for i := range q.Questions {
		if q.Questions[i].ID.IsZero() {
			q.Questions[i].ID = primitive.NewObjectID()
		}
		if q.Mode == QuizModeStatic {
			// Static quiz defaults
			if q.Questions[i].Points == 0 {
				q.Questions[i].Points = 1
			}
			q.Questions[i].TimeLimit = 0 // No time limit for static
			q.Questions[i].NegativePoints = 0
		} else {
			// Live quiz defaults
			if q.Questions[i].TimeLimit == 0 {
				q.Questions[i].TimeLimit = 30
			}
			if q.Questions[i].Points == 0 {
				q.Questions[i].Points = 10
			}
		}
	}
}

// IsLive returns true if this is a live quiz
func (q *Quiz) IsLive() bool {
	return q.Mode == QuizModeLive
}

// IsStatic returns true if this is a static quiz
func (q *Quiz) IsStatic() bool {
	return q.Mode == QuizModeStatic
}

// CanBeEdited returns true if the quiz can be edited
func (q *Quiz) CanBeEdited() bool {
	return q.Status == QuizStatusDraft || q.Status == QuizStatusActive
}

// CanBeDeleted returns true if the quiz can be deleted
func (q *Quiz) CanBeDeleted() bool {
	return q.Status != QuizStatusLive
}

// EnsureQuizIndexes creates necessary indexes for quiz collection
func EnsureQuizIndexes(ctx context.Context) error {
	coll := config.GetCollection(GetQuizCollectionName())
	indexes := []mongo.IndexModel{
		{
			Keys: bson.D{{Key: "eventId", Value: 1}},
		},
		{
			Keys:    bson.D{{Key: "sessionCode", Value: 1}},
			Options: options.Index().SetUnique(true).SetSparse(true),
		},
		{
			Keys: bson.D{{Key: "status", Value: 1}},
		},
	}
	_, err := coll.Indexes().CreateMany(ctx, indexes)
	return err
}
