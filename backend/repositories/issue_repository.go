package repositories

import (
	"context"
	"errors"
	"time"

	"github.com/vknow360/Rwoc_Backend/config"
	"github.com/vknow360/Rwoc_Backend/models"
	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/bson/primitive"
	"go.mongodb.org/mongo-driver/mongo"
	"go.mongodb.org/mongo-driver/mongo/options"
)

type IssueRepository interface {
	Create(ctx context.Context, issue *models.Issue) error
	FindByID(ctx context.Context, id primitive.ObjectID) (*models.Issue, error)
	FindByEvent(ctx context.Context, eventID primitive.ObjectID, includeHidden bool) ([]models.Issue, error)
	Update(ctx context.Context, id primitive.ObjectID, update bson.M) error
	Delete(ctx context.Context, id primitive.ObjectID) error
	RequestAssignment(ctx context.Context, issueID, teamID primitive.ObjectID, teamName string) error
	HasActiveAssignment(ctx context.Context, eventID, teamID primitive.ObjectID) (bool, error)
	ForceAssignment(ctx context.Context, issueID, teamID primitive.ObjectID, teamName string) error
}

type mongoIssueRepo struct {
	collection *mongo.Collection
}

func NewIssueRepository() IssueRepository {
	return &mongoIssueRepo{
		collection: config.GetCollection("issues"),
	}
}

func (r *mongoIssueRepo) Create(ctx context.Context, issue *models.Issue) error {
	_, err := r.collection.InsertOne(ctx, issue)
	return err
}

func (r *mongoIssueRepo) FindByID(ctx context.Context, id primitive.ObjectID) (*models.Issue, error) {
	var issue models.Issue
	err := r.collection.FindOne(ctx, bson.M{"_id": id}).Decode(&issue)
	return &issue, err
}

func (r *mongoIssueRepo) FindByEvent(ctx context.Context, eventID primitive.ObjectID, includeHidden bool) ([]models.Issue, error) {
	filter := bson.M{"eventId": eventID}
	if !includeHidden {
		filter["isHidden"] = false
	}
	opts := options.Find().SetSort(bson.D{{Key: "orderIndex", Value: 1}})
	cursor, err := r.collection.Find(ctx, filter, opts)
	if err != nil {
		return nil, err
	}
	defer cursor.Close(ctx)

	var issues []models.Issue
	err = cursor.All(ctx, &issues)
	return issues, err
}

func (r *mongoIssueRepo) Update(ctx context.Context, id primitive.ObjectID, update bson.M) error {
	// Pass update directly - caller is responsible for including operators like $set, $pull, etc.
	_, err := r.collection.UpdateOne(ctx, bson.M{"_id": id}, update)
	return err
}

func (r *mongoIssueRepo) Delete(ctx context.Context, id primitive.ObjectID) error {
	_, err := r.collection.DeleteOne(ctx, bson.M{"_id": id})
	return err
}

func (r *mongoIssueRepo) RequestAssignment(ctx context.Context, issueID, teamID primitive.ObjectID, teamName string) error {
	// Atomic update to prevent over-assignment
	// Count only active assignments (pending, working, submitted) - not rejected/approved
	activeStatuses := []models.AssignmentStatus{
		models.AssignmentPending,
		models.AssignmentWorking,
		models.AssignmentSubmitted,
	}

	filter := bson.M{
		"_id": issueID,
		// Check team not already in assignedTeams (in any status)
		"assignedTeams": bson.M{
			"$not": bson.M{"$elemMatch": bson.M{"teamId": teamID}},
		},
		// Count only active assignments and compare with maxAssignees
		"$expr": bson.M{
			"$lt": []interface{}{
				bson.M{
					"$size": bson.M{
						"$filter": bson.M{
							"input": bson.M{"$ifNull": []interface{}{"$assignedTeams", []interface{}{}}},
							"as":    "team",
							"cond":  bson.M{"$in": []interface{}{"$$team.status", activeStatuses}},
						},
					},
				},
				"$maxAssignees",
			},
		},
	}
	update := bson.M{
		"$push": bson.M{
			"assignedTeams": models.IssueAssignment{
				TeamID:     teamID,
				TeamName:   teamName,
				AssignedAt: time.Now(),
				Status:     models.AssignmentPending,
			},
		},
	}

	result, err := r.collection.UpdateOne(ctx, filter, update)
	if err != nil {
		return err
	}
	if result.ModifiedCount == 0 {
		return errors.New("issue is already fully assigned or team already exists")
	}
	return nil
}

func (r *mongoIssueRepo) ForceAssignment(ctx context.Context, issueID, teamID primitive.ObjectID, teamName string) error {
	// Force assignment bypasses limit check but prevents duplicates
	filter := bson.M{
		"_id": issueID,
		"assignedTeams": bson.M{
			"$not": bson.M{"$elemMatch": bson.M{"teamId": teamID}},
		},
	}
	update := bson.M{
		"$push": bson.M{
			"assignedTeams": models.IssueAssignment{
				TeamID:     teamID,
				TeamName:   teamName,
				AssignedAt: time.Now(),
				Status:     models.AssignmentPending,
			},
		},
	}

	result, err := r.collection.UpdateOne(ctx, filter, update)
	if err != nil {
		return err
	}
	if result.ModifiedCount == 0 {
		// Possibly already assigned
		return nil
	}
	return nil
}

func (r *mongoIssueRepo) HasActiveAssignment(ctx context.Context, eventID, teamID primitive.ObjectID) (bool, error) {
	filter := bson.M{
		"eventId": eventID,
		"assignedTeams": bson.M{
			"$elemMatch": bson.M{
				"teamId": teamID,
				"status": bson.M{"$nin": []models.AssignmentStatus{
					models.AssignmentWithdrawn,
					models.AssignmentEliminated,
					models.AssignmentApproved,
					models.AssignmentRejected,
				}},
			},
		},
	}
	count, err := r.collection.CountDocuments(ctx, filter)
	return count > 0, err
}
