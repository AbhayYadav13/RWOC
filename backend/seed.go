//go:build ignore
// +build ignore

package main

import (
	"context"
	"fmt"
	"log"
	"time"

	"github.com/vknow360/Rwoc_Backend/config"
	"github.com/vknow360/Rwoc_Backend/models"
)

func main() {
	// Load config and connect to DB
	config.Load()
	if err := config.ConnectDB(); err != nil {
		log.Fatal("DB connection failed:", err)
	}

	ctx := context.Background()

	// 1. Create super admin
	fmt.Println("Creating super admin...")
	admin := &models.Admin{
		Email:    "admin@resowoc.com",
		Password: "admin123",
		Name:     "Super Admin",
		Role:     models.RoleSuperAdmin,
	}

	// Check if admin already exists
	existing, _ := models.FindAdminByEmail(ctx, admin.Email)
	if existing != nil {
		fmt.Println("Admin already exists, skipping...")
	} else {
		if err := models.CreateAdmin(ctx, admin); err != nil {
			log.Fatal("Failed to create admin:", err)
		}
		fmt.Println("Super admin created successfully!")
		fmt.Println("  Email:", admin.Email)
		fmt.Println("  Password: admin123")
	}

	// 2. Create event
	fmt.Println("\nCreating event...")
	regStart := time.Date(2026, 1, 1, 0, 0, 0, 0, time.UTC)
	regEnd := time.Date(2026, 3, 31, 23, 59, 59, 0, time.UTC)
	eventStart := time.Date(2026, 1, 15, 0, 0, 0, 0, time.UTC)
	eventEnd := time.Date(2026, 3, 31, 23, 59, 59, 0, time.UTC)

	event := &models.Event{
		Slug:        "rwoc-2026",
		Title:       "RWOC 2026",
		Description: "Reso Winter of Code 2026 - A competitive coding event for students",
		Status:      models.EventStatusRegistration,
		Rounds: []models.RoundConfig{
			{RoundNumber: 1, Type: "quiz", Name: "Round 1 - Quiz"},
			{RoundNumber: 2, Type: "issues", Name: "Round 2 - Issue Resolution"},
			{RoundNumber: 3, Type: "submission", Name: "Round 3 - Final Submission"},
		},
		CurrentRound:      1,
		RegistrationStart: &regStart,
		RegistrationEnd:   &regEnd,
		EventStart:        &eventStart,
		EventEnd:          &eventEnd,
	}

	// Check if event already exists
	existingEvent, _ := models.GetEventBySlug(ctx, event.Slug)
	if existingEvent != nil {
		fmt.Println("Event already exists, skipping...")
	} else {
		if err := models.CreateEvent(ctx, event); err != nil {
			log.Fatal("Failed to create event:", err)
		}
		fmt.Println("Event created successfully!")
		fmt.Println("  Title:", event.Title)
		fmt.Println("  Slug:", event.Slug)
	}

	fmt.Println("\nSeed completed!")
}
