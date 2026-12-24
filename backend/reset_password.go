//go:build ignore
// +build ignore

package main

import (
	"context"
	"fmt"
	"log"

	"github.com/vknow360/Rwoc_Backend/config"
	"github.com/vknow360/Rwoc_Backend/models"
	"go.mongodb.org/mongo-driver/bson"
)

func main() {
	config.Load()
	if err := config.ConnectDB(); err != nil {
		log.Fatal("DB connection failed:", err)
	}

	ctx := context.Background()

	// Find Pranshul's admin account
	admin, err := models.FindAdminByEmail(ctx, "pranshul@reso.com")
	if err != nil {
		log.Fatal("Admin not found:", err)
	}

	// Hash new password
	newPassword := "pranshul123"
	hashedPassword, err := models.HashAdminPassword(newPassword)
	if err != nil {
		log.Fatal("Failed to hash password:", err)
	}

	// Update password
	coll := config.GetCollection("admins")
	_, err = coll.UpdateOne(ctx, bson.M{"_id": admin.ID}, bson.M{"$set": bson.M{"password": hashedPassword}})
	if err != nil {
		log.Fatal("Failed to update password:", err)
	}

	fmt.Println("Password reset successfully!")
	fmt.Println("Email: pranshul@reso.com")
	fmt.Println("New Password: pranshul123")
}
