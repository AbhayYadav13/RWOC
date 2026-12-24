//go:build ignore
// +build ignore

package main

import (
	"context"
	"fmt"
	"log"

	"github.com/vknow360/Rwoc_Backend/config"
	"go.mongodb.org/mongo-driver/bson"
)

func main() {
	config.Load()
	if err := config.ConnectDB(); err != nil {
		log.Fatal("DB connection failed:", err)
	}

	ctx := context.Background()

	// Check quizzes
	quizColl := config.GetCollection("quiz")
	quizCount, _ := quizColl.CountDocuments(ctx, bson.M{})
	fmt.Printf("=== Quizzes: %d ===\n", quizCount)

	if quizCount > 0 {
		cursor, _ := quizColl.Find(ctx, bson.M{})
		defer cursor.Close(ctx)
		for cursor.Next(ctx) {
			var quiz bson.M
			cursor.Decode(&quiz)
			fmt.Printf("  - %s (ID: %v)\n", quiz["title"], quiz["_id"])
		}
	}

	// Check issues
	issueColl := config.GetCollection("issues")
	issueCount, _ := issueColl.CountDocuments(ctx, bson.M{})
	fmt.Printf("\n=== Issues: %d ===\n", issueCount)

	if issueCount > 0 {
		cursor, _ := issueColl.Find(ctx, bson.M{})
		defer cursor.Close(ctx)
		for cursor.Next(ctx) {
			var issue bson.M
			cursor.Decode(&issue)
			fmt.Printf("  - %s (Status: %v)\n", issue["title"], issue["status"])
		}
	}

	// Check events
	eventColl := config.GetCollection("events")
	eventCount, _ := eventColl.CountDocuments(ctx, bson.M{})
	fmt.Printf("\n=== Events: %d ===\n", eventCount)

	if eventCount > 0 {
		cursor, _ := eventColl.Find(ctx, bson.M{})
		defer cursor.Close(ctx)
		for cursor.Next(ctx) {
			var event bson.M
			cursor.Decode(&event)
			fmt.Printf("  - %s (Slug: %v, Status: %v)\n", event["title"], event["slug"], event["status"])
		}
	}

	// Check teams
	teamColl := config.GetCollection("teams")
	teamCount, _ := teamColl.CountDocuments(ctx, bson.M{})
	fmt.Printf("\n=== Teams: %d ===\n", teamCount)
}
