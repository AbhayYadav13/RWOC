//go:build ignore
// +build ignore

package main

import (
	"context"
	"fmt"
	"log"

	"github.com/vknow360/Rwoc_Backend/config"
	"go.mongodb.org/mongo-driver/bson"
	"go.mongodb.org/mongo-driver/bson/primitive"
)

func main() {
	config.Load()
	if err := config.ConnectDB(); err != nil {
		log.Fatal("DB connection failed:", err)
	}

	ctx := context.Background()

	// Get event
	eventColl := config.GetCollection("events")
	var event bson.M
	eventColl.FindOne(ctx, bson.M{"slug": "rwoc-2026"}).Decode(&event)
	eventID := event["_id"].(primitive.ObjectID)
	fmt.Printf("Event ID: %s\n\n", eventID.Hex())

	// Try the exact query the GetVisibleIssues does
	issueColl := config.GetCollection("issues")

	// Query 1: eventId only
	count1, _ := issueColl.CountDocuments(ctx, bson.M{"eventId": eventID})
	fmt.Printf("Issues with eventId match: %d\n", count1)

	// Query 2: eventId + isHidden: false
	count2, _ := issueColl.CountDocuments(ctx, bson.M{"eventId": eventID, "isHidden": false})
	fmt.Printf("Issues with eventId + isHidden=false: %d\n", count2)

	// Query 3: eventId + isHidden: nil or false
	count3, _ := issueColl.CountDocuments(ctx, bson.M{
		"eventId": eventID,
		"$or": []bson.M{
			{"isHidden": false},
			{"isHidden": bson.M{"$exists": false}},
		},
	})
	fmt.Printf("Issues with eventId + (isHidden=false OR not exists): %d\n", count3)

	// Print raw isHidden for first issue
	cursor, _ := issueColl.Find(ctx, bson.M{"eventId": eventID})
	defer cursor.Close(ctx)

	fmt.Println("\nRaw isHidden values:")
	for cursor.Next(ctx) {
		var issue bson.M
		cursor.Decode(&issue)
		fmt.Printf("  - %s: isHidden=%v (type: %T)\n", issue["title"], issue["isHidden"], issue["isHidden"])
	}
}
