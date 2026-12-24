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

	// Check all events with slug rwoc-2026
	eventColl := config.GetCollection("events")
	cursor, _ := eventColl.Find(ctx, bson.M{"slug": "rwoc-2026"})
	defer cursor.Close(ctx)

	fmt.Println("=== Events with slug 'rwoc-2026' ===")
	for cursor.Next(ctx) {
		var event bson.M
		cursor.Decode(&event)
		fmt.Printf("ID: %v\n", event["_id"])
		fmt.Printf("Title: %v\n", event["title"])
		fmt.Printf("Status: %v\n\n", event["status"])
	}
}
