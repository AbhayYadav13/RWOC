package models

import (
	"context"
	"time"

	"github.com/vknow360/Rwoc_Backend/config"
	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/bson/primitive"
	"go.mongodb.org/mongo-driver/mongo"
	"go.mongodb.org/mongo-driver/mongo/options"
)

// SubmissionStatus represents the evaluation state
type SubmissionStatus string

const (
	SubmissionDraft     SubmissionStatus = "draft"     // Not yet submitted
	SubmissionPending   SubmissionStatus = "pending"   // Submitted, awaiting review
	SubmissionReviewing SubmissionStatus = "reviewing" // Under review
	SubmissionApproved  SubmissionStatus = "approved"  // Accepted
	SubmissionRejected  SubmissionStatus = "rejected"  // Rejected, can resubmit
)

// FileType represents the documentation format
type FileType string

const (
	FileTypePDF      FileType = "pdf"
	FileTypeMarkdown FileType = "markdown"
)

// Submission represents a Round 3 documentation submission
type Submission struct {
	ID      primitive.ObjectID `bson:"_id,omitempty" json:"_id,omitempty"`
	EventID primitive.ObjectID `bson:"eventId" json:"eventId"`
	TeamID  primitive.ObjectID `bson:"teamId" json:"teamId"`

	// Content
	Title    string   `bson:"title" json:"title"`
	FileURL  string   `bson:"fileUrl,omitempty" json:"fileUrl,omitempty"` // For PDF uploads
	FileType FileType `bson:"fileType" json:"fileType"`
	Content  string   `bson:"content,omitempty" json:"content,omitempty"` // For markdown

	// Issues Covered
	IssuesCovered []primitive.ObjectID `bson:"issuesCovered,omitempty" json:"issuesCovered,omitempty"`

	// Evaluation
	Status     SubmissionStatus   `bson:"status" json:"status"`
	Score      *int               `bson:"score,omitempty" json:"score,omitempty"` // 0-100
	Feedback   string             `bson:"feedback,omitempty" json:"feedback,omitempty"`
	ReviewedBy primitive.ObjectID `bson:"reviewedBy,omitempty" json:"reviewedBy,omitempty"`
	ReviewedAt *time.Time         `bson:"reviewedAt,omitempty" json:"reviewedAt,omitempty"`

	// Evaluation Criteria Scores (optional detailed scoring)
	Criteria *EvaluationCriteria `bson:"criteria,omitempty" json:"criteria,omitempty"`

	// Timestamps
	SubmittedAt *time.Time `bson:"submittedAt,omitempty" json:"submittedAt,omitempty"`
	CreatedAt   time.Time  `bson:"createdAt" json:"createdAt"`
	UpdatedAt   time.Time  `bson:"updatedAt" json:"updatedAt"`
}

// EvaluationCriteria tracks detailed scoring
type EvaluationCriteria struct {
	Clarity       int `bson:"clarity" json:"clarity"`             // 0-25: Clarity of explanation
	Technical     int `bson:"technical" json:"technical"`         // 0-25: Technical correctness
	Methodology   int `bson:"methodology" json:"methodology"`     // 0-25: Problem-solving methodology
	LearningGoals int `bson:"learningGoals" json:"learningGoals"` // 0-25: Learning outcomes and insights
}

// SubmissionWithTeam includes team info for display
type SubmissionWithTeam struct {
	Submission `bson:",inline"`
	Team       *Team `bson:"team,omitempty" json:"team,omitempty"`
}

// GetSubmissionCollectionName returns the collection name
func GetSubmissionCollectionName() string {
	return "submissions"
}

// CreateSubmission creates a new draft submission
func CreateSubmission(ctx context.Context, sub *Submission) error {
	coll := config.GetCollection(GetSubmissionCollectionName())

	sub.ID = primitive.NewObjectID()
	sub.Status = SubmissionDraft
	sub.CreatedAt = time.Now()
	sub.UpdatedAt = time.Now()

	_, err := coll.InsertOne(ctx, sub)
	return err
}

// GetSubmission retrieves a submission by ID
func GetSubmission(ctx context.Context, id primitive.ObjectID) (*Submission, error) {
	coll := config.GetCollection(GetSubmissionCollectionName())
	var sub Submission
	err := coll.FindOne(ctx, bson.M{"_id": id}).Decode(&sub)
	if err != nil {
		return nil, err
	}
	return &sub, nil
}

// GetTeamSubmission retrieves a team's submission for an event
func GetTeamSubmission(ctx context.Context, eventID, teamID primitive.ObjectID) (*Submission, error) {
	coll := config.GetCollection(GetSubmissionCollectionName())
	var sub Submission
	err := coll.FindOne(ctx, bson.M{"eventId": eventID, "teamId": teamID}).Decode(&sub)
	if err != nil {
		return nil, err
	}
	return &sub, nil
}

// UpdateSubmission updates a submission's content
func UpdateSubmission(ctx context.Context, id primitive.ObjectID, update bson.M) error {
	coll := config.GetCollection(GetSubmissionCollectionName())
	update["updatedAt"] = time.Now()
	_, err := coll.UpdateOne(ctx, bson.M{"_id": id}, bson.M{"$set": update})
	return err
}

// SubmitForReview marks a submission as pending review
func SubmitForReview(ctx context.Context, id primitive.ObjectID) error {
	coll := config.GetCollection(GetSubmissionCollectionName())
	now := time.Now()
	_, err := coll.UpdateOne(ctx,
		bson.M{"_id": id, "status": bson.M{"$in": []SubmissionStatus{SubmissionDraft, SubmissionRejected}}},
		bson.M{"$set": bson.M{
			"status":      SubmissionPending,
			"submittedAt": now,
			"updatedAt":   now,
		}},
	)
	return err
}

// ReviewSubmission evaluates a submission
func ReviewSubmission(ctx context.Context, id, reviewerID primitive.ObjectID, score int, feedback string, criteria *EvaluationCriteria) error {
	coll := config.GetCollection(GetSubmissionCollectionName())

	status := SubmissionApproved
	if score < 40 { // Threshold for rejection
		status = SubmissionRejected
	}

	now := time.Now()
	update := bson.M{
		"status":     status,
		"score":      score,
		"feedback":   feedback,
		"reviewedBy": reviewerID,
		"reviewedAt": now,
		"updatedAt":  now,
	}

	if criteria != nil {
		update["criteria"] = criteria
	}

	_, err := coll.UpdateOne(ctx, bson.M{"_id": id}, bson.M{"$set": update})
	if err == nil {
		// Sync score to round status
		if sub, err := GetSubmission(ctx, id); err == nil {
			UpdateTeamRoundScore(ctx, sub.EventID, sub.TeamID, 3, float64(score))
		}
	}
	return err
}

// GetAllSubmissions returns all submissions for an event (admin view)
func GetAllSubmissions(ctx context.Context, eventID primitive.ObjectID) ([]SubmissionWithTeam, error) {
	coll := config.GetCollection(GetSubmissionCollectionName())

	pipeline := mongo.Pipeline{
		{{Key: "$match", Value: bson.M{"eventId": eventID}}},
		{{Key: "$lookup", Value: bson.M{
			"from":         "teams",
			"localField":   "teamId",
			"foreignField": "_id",
			"as":           "team",
		}}},
		{{Key: "$unwind", Value: bson.M{"path": "$team", "preserveNullAndEmptyArrays": true}}},
		{{Key: "$sort", Value: bson.M{"submittedAt": -1}}},
	}

	cursor, err := coll.Aggregate(ctx, pipeline)
	if err != nil {
		return nil, err
	}
	defer cursor.Close(ctx)

	var submissions []SubmissionWithTeam
	if err := cursor.All(ctx, &submissions); err != nil {
		return nil, err
	}
	return submissions, nil
}

// GetPendingSubmissions returns submissions awaiting review
func GetPendingSubmissions(ctx context.Context, eventID primitive.ObjectID) ([]SubmissionWithTeam, error) {
	coll := config.GetCollection(GetSubmissionCollectionName())

	pipeline := mongo.Pipeline{
		{{Key: "$match", Value: bson.M{
			"eventId": eventID,
			"status":  bson.M{"$in": []SubmissionStatus{SubmissionPending, SubmissionReviewing}},
		}}},
		{{Key: "$lookup", Value: bson.M{
			"from":         "teams",
			"localField":   "teamId",
			"foreignField": "_id",
			"as":           "team",
		}}},
		{{Key: "$unwind", Value: bson.M{"path": "$team", "preserveNullAndEmptyArrays": true}}},
		{{Key: "$sort", Value: bson.M{"submittedAt": 1}}},
	}

	cursor, err := coll.Aggregate(ctx, pipeline)
	if err != nil {
		return nil, err
	}
	defer cursor.Close(ctx)

	var submissions []SubmissionWithTeam
	if err := cursor.All(ctx, &submissions); err != nil {
		return nil, err
	}
	return submissions, nil
}

// GetFinalRankings returns teams ranked by combined Round 2 + Round 3 scores
func GetFinalRankings(ctx context.Context, eventID primitive.ObjectID) ([]bson.M, error) {
	coll := config.GetCollection(GetSubmissionCollectionName())

	pipeline := mongo.Pipeline{
		{{Key: "$match", Value: bson.M{"eventId": eventID, "status": SubmissionApproved}}},
		{{Key: "$lookup", Value: bson.M{
			"from": "team_points",
			"let":  bson.M{"teamId": "$teamId", "eventId": "$eventId"},
			"pipeline": mongo.Pipeline{
				{{Key: "$match", Value: bson.M{
					"$expr": bson.M{
						"$and": []bson.M{
							{"$eq": []interface{}{"$teamId", "$$teamId"}},
							{"$eq": []interface{}{"$eventId", "$$eventId"}},
						},
					},
				}}},
			},
			"as": "points",
		}}},
		{{Key: "$unwind", Value: "$points"}},
		{{Key: "$lookup", Value: bson.M{
			"from":         "teams",
			"localField":   "teamId",
			"foreignField": "_id",
			"as":           "team",
		}}},
		{{Key: "$unwind", Value: "$team"}},
		{{Key: "$project", Value: bson.M{
			"teamId":              1,
			"teamName":            "$team.teamName",
			"collegeName":         "$team.collegeName",
			"round2Points":        "$points.totalPoints",
			"round3Score":         "$score",
			"combinedScore":       bson.M{"$add": []interface{}{"$points.totalPoints", "$score"}},
			"issuesResolved":      "$points.issuesResolved",
			"documentationStatus": "$status",
		}}},
		{{Key: "$sort", Value: bson.D{
			{Key: "combinedScore", Value: -1},
			{Key: "round2Points", Value: -1},
		}}},
	}

	cursor, err := coll.Aggregate(ctx, pipeline)
	if err != nil {
		return nil, err
	}
	defer cursor.Close(ctx)

	var rankings []bson.M
	if err := cursor.All(ctx, &rankings); err != nil {
		return nil, err
	}

	// Add rank numbers
	for i := range rankings {
		rankings[i]["rank"] = i + 1
	}

	return rankings, nil
}

// EnsureSubmissionIndexes creates necessary indexes
func EnsureSubmissionIndexes(ctx context.Context) error {
	coll := config.GetCollection(GetSubmissionCollectionName())

	indexes := []mongo.IndexModel{
		{
			Keys:    bson.D{{Key: "eventId", Value: 1}, {Key: "teamId", Value: 1}},
			Options: options.Index().SetUnique(true),
		},
		{Keys: bson.D{{Key: "eventId", Value: 1}, {Key: "status", Value: 1}}},
	}

	_, err := coll.Indexes().CreateMany(ctx, indexes)
	return err
}
