package tests

import (
	"testing"

	"github.com/joho/godotenv"
	"github.com/vknow360/Rwoc_Backend/config"
	"github.com/vknow360/Rwoc_Backend/services"
)

func TestSendTeamCredentials(t *testing.T) {
	godotenv.Load("../.env")
	// Load config
	config.Load()

	// Test with valid credentials
	services.SendTeamCredentials("Test Event", "[EMAIL_ADDRESS]", "John Doe", "Test Team", "TEST1234", "password123")

	// Test with invalid credentials
	//go services.SendTeamCredentials("Test Event", "[EMAIL_ADDRESS]", "Jane Doe", "Test Team 2", "TEST5678", "password456")
}
