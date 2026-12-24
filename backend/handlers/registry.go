package handlers

import (
	"github.com/vknow360/Rwoc_Backend/services"
)

type IssueHandler struct {
	service      services.IssueService
	cacheService *services.CacheService
}

func NewIssueHandler(service services.IssueService, cacheService *services.CacheService) *IssueHandler {
	return &IssueHandler{service: service, cacheService: cacheService}
}

type QuizHandler struct {
	service services.QuizService
}

func NewQuizHandler(service services.QuizService) *QuizHandler {
	return &QuizHandler{service: service}
}

type TeamHandler struct {
	// Add services as needed
}

func NewTeamHandler() *TeamHandler {
	return &TeamHandler{}
}

type EventHandler struct {
	// Add services as needed
}

func NewEventHandler() *EventHandler {
	return &EventHandler{}
}

type SubmissionHandler struct {
	// Add services as needed
}

func NewSubmissionHandler() *SubmissionHandler {
	return &SubmissionHandler{}
}
