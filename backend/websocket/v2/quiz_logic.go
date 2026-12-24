package v2

import (
	"context"
	"log/slog"
	"time"

	"github.com/vknow360/Rwoc_Backend/config"
	"github.com/vknow360/Rwoc_Backend/models"
	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/bson/primitive"
	"go.mongodb.org/mongo-driver/mongo/options"
)

// EndLiveQuizV2 handles all cleanup and synchronization tasks when a live quiz ends
func EndLiveQuizV2(ctx context.Context, hub *Hub, quizID string, quizOID primitive.ObjectID) error {
	now := time.Now()
	quizColl := config.GetCollection(models.GetQuizCollectionName())
	resultColl := config.GetCollection(models.GetResultCollectionName())

	// 1. Mark quiz as completed
	_, err := quizColl.UpdateOne(ctx, bson.M{"_id": quizOID}, bson.M{
		"$set": bson.M{"status": models.QuizStatusCompleted, "endedAt": now},
	})
	if err != nil {
		slog.Error("[Quiz] Failed to update quiz status", "quizId", quizID, "error", err)
	}

	// 2. Calculate final rankings
	cursor, err := resultColl.Find(ctx, bson.M{"quizId": quizOID}, options.Find().SetSort(bson.D{
		{Key: "totalScore", Value: -1},
		{Key: "correctAnswers", Value: -1},
	}))
	if err == nil {
		var results []models.Result
		if err := cursor.All(ctx, &results); err == nil {
			// Update final ranks
			for i, r := range results {
				resultColl.UpdateOne(ctx, bson.M{"_id": r.ID}, bson.M{
					"$set": bson.M{"finalRank": i + 1},
				})
			}

			// Sync scores to event rounds
			var quiz models.Quiz
			if err := quizColl.FindOne(ctx, bson.M{"_id": quizOID}).Decode(&quiz); err == nil {
				roundNum := quiz.RoundNumber
				if roundNum == 0 {
					// Fallback: find round number from event config
					event, err := models.GetEvent(ctx, quiz.EventID)
					if err == nil {
						for _, r := range event.Rounds {
							if r.QuizID != nil && *r.QuizID == quizOID {
								roundNum = r.RoundNumber
								quizColl.UpdateOne(ctx, bson.M{"_id": quizOID}, bson.M{
									"$set": bson.M{"roundNumber": roundNum},
								})
								break
							}
						}
					}
				}

				if roundNum > 0 {
					slog.Info("[Quiz] Syncing scores to rounds", "quizId", quizID, "roundNumber", roundNum)
					for _, r := range results {
						if err := models.UpdateTeamRoundScore(ctx, quiz.EventID, r.TeamID, roundNum, float64(r.TotalScore)); err != nil {
							slog.Error("[Quiz] Failed to sync team score", "teamId", r.TeamID.Hex(), "error", err)
						}
					}
				}
			}
		}
		cursor.Close(ctx)
	}

	// 3. Get final leaderboard
	leaderboard, _ := models.GetLeaderboard(ctx, quizOID, 10)

	// 4. Broadcast quiz ended
	hub.PublishEvent(ctx, quizID, "quiz:ended", "all", map[string]interface{}{
		"message":     "Quiz has ended!",
		"leaderboard": leaderboard,
	})

	// 5. Clear client contexts to prevent stale state
	hub.ClearRoomContexts(quizID)

	slog.Info("[Quiz] Live quiz ended", "quizId", quizID)

	// 5. Schedule Redis cleanup
	go func() {
		time.Sleep(5 * time.Minute)
		cleanupCtx := context.Background()
		config.Quiz2Redis.CleanupQuiz(cleanupCtx, quizID)
		slog.Info("[Quiz] Cleaned up Redis", "quizId", quizID)
	}()

	return nil
}
