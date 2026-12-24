package models

import (
	"context"
	"errors"
	"fmt"
	"regexp"
	"strings"
	"time"

	"github.com/vknow360/Rwoc_Backend/config"
	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/bson/primitive"
	"go.mongodb.org/mongo-driver/mongo"
	"go.mongodb.org/mongo-driver/mongo/options"
)

// IssueDifficulty represents issue complexity level
type IssueDifficulty string

const (
	DifficultyLow      IssueDifficulty = "low"      // +1 / -1
	DifficultyModerate IssueDifficulty = "moderate" // +3 / -1
	DifficultyHigh     IssueDifficulty = "high"     // +5 / -1
)

// IssueStatus represents the current state of an issue
type IssueStatus string

const (
	IssueStatusOpen       IssueStatus = "open"        // Available for assignment
	IssueStatusAssigned   IssueStatus = "assigned"    // All 3 slots filled
	IssueStatusInProgress IssueStatus = "in_progress" // At least one PR submitted
	IssueStatusResolved   IssueStatus = "resolved"    // Successfully fixed
	IssueStatusClosed     IssueStatus = "closed"      // No longer available
)

// AssignmentStatus represents team's progress on an issue
type AssignmentStatus string

const (
	AssignmentPending    AssignmentStatus = "pending"    // Assigned, not started
	AssignmentWorking    AssignmentStatus = "working"    // In progress
	AssignmentSubmitted  AssignmentStatus = "submitted"  // PR submitted
	AssignmentApproved   AssignmentStatus = "approved"   // PR merged, points awarded
	AssignmentRejected   AssignmentStatus = "rejected"   // PR failed
	AssignmentWithdrawn  AssignmentStatus = "withdrawn"  // Team withdrew
	AssignmentEliminated AssignmentStatus = "eliminated" // Force removed by admin
)

// IssueAssignment tracks a team's work on an issue
type IssueAssignment struct {
	TeamID        primitive.ObjectID `bson:"teamId" json:"teamId"`
	TeamName      string             `bson:"teamName" json:"teamName"`
	AssignedAt    time.Time          `bson:"assignedAt" json:"assignedAt"`
	Status        AssignmentStatus   `bson:"status" json:"status"`
	PRUrl         string             `bson:"prUrl,omitempty" json:"prUrl,omitempty"`
	BranchName    string             `bson:"branchName,omitempty" json:"branchName,omitempty"`
	SubmittedAt   *time.Time         `bson:"submittedAt,omitempty" json:"submittedAt,omitempty"`
	ReviewedAt    *time.Time         `bson:"reviewedAt,omitempty" json:"reviewedAt,omitempty"`
	ReviewedBy    primitive.ObjectID `bson:"reviewedBy,omitempty" json:"reviewedBy,omitempty"`
	PointsAwarded int                `bson:"pointsAwarded,omitempty" json:"pointsAwarded,omitempty"`
	ReviewNotes   string             `bson:"reviewNotes,omitempty" json:"reviewNotes,omitempty"`
}

// Issue represents a problem/bug to be fixed by teams
type Issue struct {
	ID primitive.ObjectID `bson:"_id,omitempty" json:"_id,omitempty"`

	// Basic Info
	Title       string   `bson:"title" json:"title"`
	Description string   `bson:"description" json:"description"`
	Repository  string   `bson:"repository" json:"repository"`                 // e.g., "user/repo"
	IssueURL    string   `bson:"issueUrl,omitempty" json:"issueUrl,omitempty"` // GitHub issue link
	Labels      []string `bson:"labels,omitempty" json:"labels,omitempty"`     // e.g., ["frontend", "bug"]

	// Classification
	Difficulty IssueDifficulty `bson:"difficulty" json:"difficulty"`
	IsHidden   bool            `bson:"isHidden" json:"isHidden"` // Hidden bonus issues

	// Order & Event
	OrderIndex int                `bson:"orderIndex" json:"orderIndex"` // Predefined fix order
	EventID    primitive.ObjectID `bson:"eventId" json:"eventId"`

	// Status
	Status IssueStatus `bson:"status" json:"status"`

	// Assignment (max 3 teams)
	AssignedTeams []IssueAssignment    `bson:"assignedTeams" json:"assignedTeams"`
	MaxAssignees  int                  `bson:"maxAssignees" json:"maxAssignees"` // Default: 3
	WaitingList   []primitive.ObjectID `bson:"waitingList" json:"waitingList"`   // Queue for first-come-first-served

	// Points (calculated from difficulty, stored for flexibility)
	SuccessPoints int `bson:"successPoints" json:"successPoints"` // +1, +3, +5, or +10
	FailurePoints int `bson:"failurePoints" json:"failurePoints"` // -1 or -2

	// Timestamps
	CreatedAt time.Time `bson:"createdAt" json:"createdAt"`
	UpdatedAt time.Time `bson:"updatedAt" json:"updatedAt"`
}

// IssueListItem is a lightweight issue for list views
type IssueListItem struct {
	ID                 primitive.ObjectID `bson:"_id" json:"_id"`
	Title              string             `bson:"title" json:"title"`
	Repository         string             `bson:"repository" json:"repository"`
	Difficulty         IssueDifficulty    `bson:"difficulty" json:"difficulty"`
	Status             IssueStatus        `bson:"status" json:"status"`
	OrderIndex         int                `bson:"orderIndex" json:"orderIndex"`
	SuccessPoints      int                `bson:"successPoints" json:"successPoints"`
	Labels             []string           `bson:"labels,omitempty" json:"labels,omitempty"`
	AssignedCount      int                `bson:"assignedCount" json:"assignedCount"`
	MaxAssignees       int                `bson:"maxAssignees" json:"maxAssignees"`
	WaitingCount       int                `bson:"waitingCount" json:"waitingCount"`
	AssignmentStatuses []AssignmentStatus `bson:"assignmentStatuses" json:"assignmentStatuses"`
	IsAssigned         bool               `bson:"isAssigned" json:"isAssigned"`
	IsWaiting          bool               `bson:"isWaiting" json:"isWaiting"`
}

// GetIssueCollectionName returns the collection name for issues
func GetIssueCollectionName() string {
	return "issues"
}

// NormalizeDifficulty converts aliases like "easy" and "medium" to standard keys
func NormalizeDifficulty(difficulty string) IssueDifficulty {
	d := strings.ToLower(difficulty)
	switch d {
	case "easy":
		return DifficultyLow
	case "medium":
		return DifficultyModerate
	case "hard":
		return DifficultyHigh
	case "low", "moderate", "high":
		return IssueDifficulty(d)
	default:
		// Attempt to match if it's a valid constant but differently cased
		if d == string(DifficultyLow) || d == string(DifficultyModerate) || d == string(DifficultyHigh) {
			return IssueDifficulty(d)
		}
		// Fallback to low
		return DifficultyLow
	}
}

// GetIssuePoints returns success/failure points based on difficulty tier:
func GetIssuePoints(difficulty IssueDifficulty, isHidden bool) (success, failure int) {
	if isHidden {
		return 10, -2
	}

	d := string(difficulty) // Already normalized by NormalizeDifficulty
	switch d {
	case "high":
		return 50, -1
	case "moderate":
		return 25, -1
	default:
		return 10, -1
	}
}

// GenerateBranchName creates the branch name format: IssueID_TeamName
func GenerateBranchName(issueID, teamName string) string {
	// Sanitize team name (remove spaces, special chars)
	safeName := regexp.MustCompile(`[^a-zA-Z0-9]+`).ReplaceAllString(teamName, "_")
	// Use first 8 chars of issue ID
	shortID := issueID
	if len(issueID) > 8 {
		shortID = issueID[:8]
	}
	return shortID + "_" + safeName
}

// CreateIssue creates a new issue in the database
func CreateIssue(ctx context.Context, issue *Issue) error {
	coll := config.GetCollection(GetIssueCollectionName())

	issue.ID = primitive.NewObjectID()
	issue.Status = IssueStatusOpen
	issue.AssignedTeams = []IssueAssignment{}
	if issue.MaxAssignees == 0 {
		issue.MaxAssignees = 3
	}

	// Normalize difficulty at entry point
	issue.Difficulty = NormalizeDifficulty(string(issue.Difficulty))

	// Set points based on difficulty
	issue.SuccessPoints, issue.FailurePoints = GetIssuePoints(issue.Difficulty, issue.IsHidden)

	issue.CreatedAt = time.Now()
	issue.UpdatedAt = time.Now()

	_, err := coll.InsertOne(ctx, issue)
	return err
}

// GetIssue retrieves an issue by ID
func GetIssue(ctx context.Context, id primitive.ObjectID) (*Issue, error) {
	coll := config.GetCollection(GetIssueCollectionName())
	var issue Issue
	err := coll.FindOne(ctx, bson.M{"_id": id}).Decode(&issue)
	if err != nil {
		return nil, err
	}
	return &issue, nil
}

// GetVisibleIssues returns all non-hidden issues for an event
func GetVisibleIssues(ctx context.Context, eventID, teamID primitive.ObjectID) ([]IssueListItem, error) {
	coll := config.GetCollection(GetIssueCollectionName())

	// Debug logging
	fmt.Printf("[GetVisibleIssues] eventID=%s, teamID=%s\n", eventID.Hex(), teamID.Hex())

	pipeline := mongo.Pipeline{
		{{Key: "$match", Value: bson.M{"eventId": eventID, "isHidden": false}}},
		{{Key: "$sort", Value: bson.M{"orderIndex": 1}}},
		// Add defaults for potentially null arrays
		{{Key: "$addFields", Value: bson.M{
			"assignedTeams": bson.M{"$ifNull": []interface{}{"$assignedTeams", bson.A{}}},
			"waitingList":   bson.M{"$ifNull": []interface{}{"$waitingList", bson.A{}}},
		}}},
		{{Key: "$project", Value: bson.M{
			"_id":           1,
			"title":         1,
			"repository":    1,
			"difficulty":    1,
			"status":        1,
			"orderIndex":    1,
			"successPoints": 1,
			"labels":        1,
			"maxAssignees":  1,
			"assignedCount": bson.M{"$size": bson.M{
				"$filter": bson.M{
					"input": "$assignedTeams",
					"cond": bson.M{"$not": bson.M{
						"$in": []interface{}{
							"$$this.status",
							bson.A{"withdrawn", "eliminated"},
						},
					}},
				},
			}},
			"waitingCount": bson.M{"$size": "$waitingList"},
			"assignmentStatuses": bson.M{
				"$map": bson.M{
					"input": bson.M{
						"$filter": bson.M{
							"input": "$assignedTeams",
							"cond": bson.M{"$not": bson.M{
								"$in": []interface{}{
									"$$this.status",
									bson.A{"withdrawn", "eliminated"},
								},
							}},
						},
					},
					"as": "a",
					"in": "$$a.status",
				},
			},
			// Debug: Also output the raw assignedTeams for the first issue
			"debugTeamIds": bson.M{
				"$map": bson.M{
					"input": "$assignedTeams",
					"as":    "t",
					"in":    "$$t.teamId",
				},
			},
			"isAssigned": bson.M{
				"$gt": []interface{}{
					bson.M{"$size": bson.M{
						"$filter": bson.M{
							"input": "$assignedTeams",
							"as":    "item",
							"cond": bson.M{"$and": []interface{}{
								bson.M{"$eq": []interface{}{"$$item.teamId", teamID}},
								bson.M{"$not": bson.M{"$in": []interface{}{"$$item.status", bson.A{"withdrawn", "eliminated"}}}},
							}},
						},
					}},
					0,
				},
			},
			"isWaiting": bson.M{"$in": []interface{}{teamID, bson.M{"$ifNull": []interface{}{"$waitingList", bson.A{}}}}},
		}}},
	}

	cursor, err := coll.Aggregate(ctx, pipeline)
	if err != nil {
		return nil, err
	}
	defer cursor.Close(ctx)

	var issues []IssueListItem
	if err := cursor.All(ctx, &issues); err != nil {
		return nil, err
	}

	// Normalize difficulty for uniform rendering
	for i := range issues {
		issues[i].Difficulty = NormalizeDifficulty(string(issues[i].Difficulty))
	}

	return issues, nil
}

// GetAllIssues returns all issues for admin (including hidden)
func GetAllIssues(ctx context.Context, eventID primitive.ObjectID) ([]Issue, error) {
	coll := config.GetCollection(GetIssueCollectionName())
	cursor, err := coll.Find(ctx, bson.M{"eventId": eventID}, options.Find().SetSort(bson.M{"orderIndex": 1}))
	if err != nil {
		return nil, err
	}
	defer cursor.Close(ctx)

	var issues []Issue
	if err := cursor.All(ctx, &issues); err != nil {
		return nil, err
	}

	// Normalize difficulty for uniform rendering
	for i := range issues {
		issues[i].Difficulty = NormalizeDifficulty(string(issues[i].Difficulty))
	}

	return issues, nil
}

// RequestIssueAssignment atomically assigns a team to an issue
func RequestIssueAssignment(ctx context.Context, issueID, teamID primitive.ObjectID) error {
	coll := config.GetCollection(GetIssueCollectionName())

	assignment := IssueAssignment{
		TeamID:     teamID,
		AssignedAt: time.Now(),
		Status:     AssignmentPending,
	}

	// Atomic update: only if team not already assigned
	// First check if already in assignedTeams (non-withdrawn)
	// Or already in waitingList
	result, err := coll.UpdateOne(ctx,
		bson.M{
			"_id":    issueID,
			"status": bson.M{"$in": []IssueStatus{IssueStatusOpen, IssueStatusAssigned}},
			// Block if team was ever assigned (including withdrawn) to prevent re-requests
			"assignedTeams.teamId": bson.M{"$ne": teamID},
			"waitingList":          bson.M{"$ne": teamID},
		},
		bson.M{
			"$set": bson.M{"updatedAt": time.Now()},
		},
	)

	if err != nil || result.MatchedCount == 0 {
		return errors.New("already assigned or in waiting list")
	}

	// Now try to assign directly if slot available
	result, err = coll.UpdateOne(ctx,
		bson.M{
			"_id": issueID,
			"$expr": bson.M{
				"$lt": []interface{}{
					bson.M{"$size": bson.M{
						"$filter": bson.M{
							"input": "$assignedTeams",
							"cond":  bson.M{"$ne": []interface{}{"$$this.status", AssignmentWithdrawn}},
						},
					}},
					"$maxAssignees",
				},
			},
		},
		bson.M{
			"$push": bson.M{"assignedTeams": assignment},
		},
	)

	if err == nil && result.ModifiedCount > 0 {
		// Assigned successfully
		go updateIssueStatusIfFull(context.Background(), issueID)
		return nil
	}

	// If no slot, add to waiting list
	_, err = coll.UpdateOne(ctx,
		bson.M{"_id": issueID},
		bson.M{"$push": bson.M{"waitingList": teamID}},
	)

	return err
}

// updateIssueStatusIfFull updates issue status to "assigned" if all slots filled
func updateIssueStatusIfFull(ctx context.Context, issueID primitive.ObjectID) {
	coll := config.GetCollection(GetIssueCollectionName())

	coll.UpdateOne(ctx,
		bson.M{
			"_id": issueID,
			"$expr": bson.M{
				"$gte": []interface{}{
					bson.M{"$size": bson.M{
						"$filter": bson.M{
							"input": "$assignedTeams",
							"cond":  bson.M{"$ne": []interface{}{"$$this.status", AssignmentWithdrawn}},
						},
					}},
					"$maxAssignees",
				},
			},
		},
		bson.M{"$set": bson.M{"status": IssueStatusAssigned}},
	)
}

// WithdrawFromIssue allows a team to withdraw from an issue
func WithdrawFromIssue(ctx context.Context, issueID, teamID primitive.ObjectID) error {
	coll := config.GetCollection(GetIssueCollectionName())

	result, err := coll.UpdateOne(ctx,
		bson.M{
			"_id": issueID,
			"assignedTeams": bson.M{
				"$elemMatch": bson.M{
					"teamId": teamID,
					"status": bson.M{"$in": []AssignmentStatus{AssignmentPending, AssignmentWorking}},
				},
			},
		},
		bson.M{
			"$set": bson.M{
				"assignedTeams.$.status": AssignmentWithdrawn,
				"status":                 IssueStatusOpen,
				"updatedAt":              time.Now(),
			},
		},
	)

	if err != nil {
		return err
	}
	if result.MatchedCount == 0 {
		// Maybe they were in waiting list
		result, err = coll.UpdateOne(ctx,
			bson.M{"_id": issueID},
			bson.M{"$pull": bson.M{"waitingList": teamID}},
		)
		if err == nil && result.ModifiedCount > 0 {
			return nil
		}
		return errors.New("cannot withdraw: not assigned or in waiting list")
	}

	// If a slot was vacated, check waiting list
	go processWaitingList(context.Background(), issueID)

	return nil
}

// processWaitingList checks if any slot is available and assigns it to first team in queue
func processWaitingList(ctx context.Context, issueID primitive.ObjectID) {
	coll := config.GetCollection(GetIssueCollectionName())

	var issue Issue
	err := coll.FindOne(ctx, bson.M{"_id": issueID}).Decode(&issue)
	if err != nil || len(issue.WaitingList) == 0 {
		return
	}

	// Re-calculate active assignees (only count teams actually working on the issue)
	activeCount := 0
	for _, a := range issue.AssignedTeams {
		// Only count pending, working, and submitted as active (not rejected, approved, withdrawn)
		if a.Status == AssignmentPending || a.Status == AssignmentWorking || a.Status == AssignmentSubmitted {
			activeCount++
		}
	}

	if activeCount < issue.MaxAssignees {
		// Pop first team from waiting list
		nextTeamID := issue.WaitingList[0]

		// Fetch team name for the assignment
		teamName := ""
		teamColl := config.GetCollection("teams")
		var team struct {
			TeamName string `bson:"teamName"`
		}
		if err := teamColl.FindOne(ctx, bson.M{"_id": nextTeamID}).Decode(&team); err == nil {
			teamName = team.TeamName
		}

		assignment := IssueAssignment{
			TeamID:     nextTeamID,
			TeamName:   teamName,
			AssignedAt: time.Now(),
			Status:     AssignmentPending,
		}

		result, err := coll.UpdateOne(ctx,
			bson.M{
				"_id":         issueID,
				"waitingList": nextTeamID, // Ensure they are still there
			},
			bson.M{
				"$push": bson.M{"assignedTeams": assignment},
				"$set":  bson.M{"updatedAt": time.Now()},
				"$pull": bson.M{"waitingList": nextTeamID},
			},
		)

		if err == nil && result.ModifiedCount > 0 {
			// Recurse to fill more slots if needed
			processWaitingList(ctx, issueID)
		}
	}
}

// SubmitPR records a PR submission for an issue
func SubmitPR(ctx context.Context, issueID, teamID primitive.ObjectID, prURL, branchName string) error {
	coll := config.GetCollection(GetIssueCollectionName())
	now := time.Now()

	result, err := coll.UpdateOne(ctx,
		bson.M{
			"_id": issueID,
			"assignedTeams": bson.M{
				"$elemMatch": bson.M{
					"teamId": teamID,
					"status": bson.M{"$in": []AssignmentStatus{AssignmentPending, AssignmentWorking}},
				},
			},
		},
		bson.M{
			"$set": bson.M{
				"assignedTeams.$.status":      AssignmentSubmitted,
				"assignedTeams.$.prUrl":       prURL,
				"assignedTeams.$.branchName":  branchName,
				"assignedTeams.$.submittedAt": now,
				"status":                      IssueStatusInProgress,
				"updatedAt":                   now,
			},
		},
	)

	if err != nil {
		return err
	}
	if result.MatchedCount == 0 {
		return errors.New("cannot submit: not assigned or already submitted")
	}
	return nil
}

// ReviewPR processes a PR review and awards points
func ReviewPR(ctx context.Context, issueID, teamID, reviewerID primitive.ObjectID, approved bool, notes string) (int, error) {
	coll := config.GetCollection(GetIssueCollectionName())

	// Get the issue first to calculate points
	issue, err := GetIssue(ctx, issueID)
	if err != nil {
		return 0, err
	}

	var status AssignmentStatus
	var points int
	var update bson.M
	now := time.Now()

	if approved {
		// Calculate points based on resolution order
		// Identify how many teams are already approved
		approvedCount := 0
		for _, t := range issue.AssignedTeams {
			if t.Status == AssignmentApproved {
				approvedCount++
			}
		}

		// First approved gets full points, subsequent get fewer
		// deduction step = 1 point per previous approval
		points = issue.SuccessPoints - approvedCount
		if points < 1 {
			points = 1 // Minimum 1 point for a correct solution
		}

		// If approved, update status to approved and set details
		status = AssignmentApproved
		update = bson.M{
			"$set": bson.M{
				"assignedTeams.$.status":        status,
				"assignedTeams.$.reviewedAt":    now,
				"assignedTeams.$.reviewedBy":    reviewerID,
				"assignedTeams.$.pointsAwarded": points,
				"assignedTeams.$.reviewNotes":   notes,
				"updatedAt":                     now,
			},
		}
	} else {
		// If rejected, keep the team in assignedTeams with status 'rejected' (preserves history)
		// Negative points are handled by AwardPoints separately
		status = AssignmentRejected
		points = issue.FailurePoints
		update = bson.M{
			"$set": bson.M{
				"assignedTeams.$.status":        status,
				"assignedTeams.$.reviewedAt":    now,
				"assignedTeams.$.reviewedBy":    reviewerID,
				"assignedTeams.$.pointsAwarded": points,
				"assignedTeams.$.reviewNotes":   notes,
				"updatedAt":                     now,
			},
		}
	}

	// For both approved and rejected, we need to match the specific array element with submitted status
	filter := bson.M{
		"_id": issueID,
		"assignedTeams": bson.M{
			"$elemMatch": bson.M{
				"teamId": teamID,
				"status": AssignmentSubmitted,
			},
		},
	}

	result, err := coll.UpdateOne(ctx, filter, update)

	if err != nil {
		return 0, err
	}
	if result.MatchedCount == 0 {
		return 0, errors.New("cannot review: no pending submission found")
	}

	// Only mark as resolved when max approvals reached
	if approved {
		// Count total approved teams (need to fetch fresh issue data or calculate)
		// The current team just got approved, so approvedCount from before + 1
		totalApproved := 1 // Start with the one we just approved
		for _, t := range issue.AssignedTeams {
			if t.Status == AssignmentApproved {
				totalApproved++
			}
		}
		if totalApproved >= issue.MaxAssignees {
			coll.UpdateOne(ctx, bson.M{"_id": issueID}, bson.M{"$set": bson.M{"status": IssueStatusResolved}})
			// Only withdraw others when fully resolved
			go withdrawOthersOnFixed(context.Background(), issueID, teamID)
		}
	}

	return points, nil
}

// withdrawOthersOnFixed removes other teams when the issue is fixed
// It excludes ALL approved teams, not just the triggering winner
func withdrawOthersOnFixed(ctx context.Context, issueID, triggeringTeamID primitive.ObjectID) {
	coll := config.GetCollection(GetIssueCollectionName())

	// First, get the issue to find ALL approved teams
	var issue Issue
	if err := coll.FindOne(ctx, bson.M{"_id": issueID}).Decode(&issue); err != nil {
		return
	}

	// Collect all approved team IDs
	approvedTeamIDs := make([]primitive.ObjectID, 0)
	for _, a := range issue.AssignedTeams {
		if a.Status == AssignmentApproved {
			approvedTeamIDs = append(approvedTeamIDs, a.TeamID)
		}
	}

	// Withdraw all teams that are NOT approved (pending, working, submitted)
	coll.UpdateMany(ctx,
		bson.M{
			"_id": issueID,
			"assignedTeams": bson.M{
				"$elemMatch": bson.M{
					"teamId": bson.M{"$nin": approvedTeamIDs},
					"status": bson.M{"$in": []AssignmentStatus{AssignmentPending, AssignmentWorking, AssignmentSubmitted}},
				},
			},
		},
		bson.M{
			"$set": bson.M{"assignedTeams.$[elem].status": AssignmentWithdrawn},
		},
		options.Update().SetArrayFilters(options.ArrayFilters{
			Filters: []interface{}{bson.M{"elem.teamId": bson.M{"$nin": approvedTeamIDs}, "elem.status": bson.M{"$in": []AssignmentStatus{AssignmentPending, AssignmentWorking, AssignmentSubmitted}}}},
		}),
	)
}

// EliminateTeamFromIssue removes a team from an issue and triggers waiting list
func EliminateTeamFromIssue(ctx context.Context, issueID, teamID primitive.ObjectID) error {
	coll := config.GetCollection(GetIssueCollectionName())

	result, err := coll.UpdateOne(ctx,
		bson.M{
			"_id":                  issueID,
			"assignedTeams.teamId": teamID,
		},
		bson.M{
			"$set": bson.M{
				"assignedTeams.$.status": AssignmentEliminated,
				"updatedAt":              time.Now(),
			},
		},
	)

	if err != nil {
		return err
	}
	if result.MatchedCount == 0 {
		return errors.New("team not assigned to this issue")
	}

	// Trigger next from waiting list
	go processWaitingList(context.Background(), issueID)

	return nil
}

// GetTeamIssues returns all issues assigned to a team
func GetTeamIssues(ctx context.Context, eventID, teamID primitive.ObjectID) ([]Issue, error) {
	coll := config.GetCollection(GetIssueCollectionName())

	cursor, err := coll.Find(ctx, bson.M{
		"eventId": eventID,
		"assignedTeams": bson.M{
			"$elemMatch": bson.M{
				"teamId": teamID,
				"status": bson.M{"$ne": AssignmentWithdrawn},
			},
		},
	}, options.Find().SetSort(bson.M{"orderIndex": 1}))

	if err != nil {
		return nil, err
	}
	defer cursor.Close(ctx)

	var issues []Issue
	if err := cursor.All(ctx, &issues); err != nil {
		return nil, err
	}
	return issues, nil
}

// EnsureIssueIndexes creates necessary indexes
func EnsureIssueIndexes(ctx context.Context) error {
	coll := config.GetCollection(GetIssueCollectionName())

	indexes := []mongo.IndexModel{
		{Keys: bson.D{{Key: "eventId", Value: 1}, {Key: "orderIndex", Value: 1}}},
		{Keys: bson.D{{Key: "eventId", Value: 1}, {Key: "isHidden", Value: 1}}},
		{Keys: bson.D{{Key: "assignedTeams.teamId", Value: 1}}},
		{Keys: bson.D{{Key: "status", Value: 1}}},
		// Compound index for filtered issue queries (visible issues with status)
		{Keys: bson.D{{Key: "eventId", Value: 1}, {Key: "isHidden", Value: 1}, {Key: "status", Value: 1}}},
	}

	_, err := coll.Indexes().CreateMany(ctx, indexes)
	return err
}
