package services

import (
	"bytes"
	"embed"
	"fmt"
	"html/template"
	"log"
	"time"

	"github.com/vknow360/Rwoc_Backend/config"
	"gopkg.in/gomail.v2"
)

//go:embed static/*.html
var emailTemplates embed.FS

type teamCredentialsTemplateData struct {
	EventName  string
	LeaderName string
	TeamName   string
	TeamID     string
	Password   string
	Year       int
}

func renderEmailTemplate(templateName string, data teamCredentialsTemplateData) (string, error) {
	tmpl, err := template.ParseFS(emailTemplates, "static/"+templateName)
	if err != nil {
		return "", err
	}

	var buf bytes.Buffer
	if err := tmpl.Execute(&buf, data); err != nil {
		return "", err
	}

	return buf.String(), nil
}

func formatEmailSubject(eventName, subject string) string {
	if eventName == "" {
		return subject
	}
	return fmt.Sprintf("[%s] %s", eventName, subject)
}

func sendEmailHTML(to, subject, html, fromName string) error {
	m := gomail.NewMessage()
	m.SetHeader("From", fmt.Sprintf("%s <%s>", fromName, config.AppConfig.EmailUser))
	m.SetHeader("To", to)
	m.SetHeader("Subject", subject)
	m.SetBody("text/html", html)

	d := gomail.NewDialer("smtp.gmail.com", 587, config.AppConfig.EmailUser, config.AppConfig.EmailPass)
	return d.DialAndSend(m)
}

func SendTeamCredentials(eventName, to, leaderName, teamName, teamID, password string) {
	if config.AppConfig.EmailUser == "" || config.AppConfig.EmailPass == "" {
		log.Println("[Email] Not configured, skipping")
		return
	}

	html, err := renderEmailTemplate("verification.html", teamCredentialsTemplateData{
		EventName:  eventName,
		LeaderName: leaderName,
		TeamName:   teamName,
		TeamID:     teamID,
		Password:   password,
		Year:       time.Now().Year(),
	})
	if err != nil {
		log.Printf("[Email] Failed to render template: %v", err)
		return
	}

	fromName := config.AppConfig.FromName
	if eventName != "" {
		fromName = eventName
	}

	subject := formatEmailSubject(eventName, "Registration Successful - Credentials")
	if err := sendEmailHTML(to, subject, html, fromName); err != nil {
		log.Printf("[Email] Failed to send: %v", err)
		return
	}
	log.Printf("[Email] Sent credentials for %s to %s", eventName, to)
}

func SendTeamPasswordReset(eventName, to, leaderName, teamName, teamID, password string) {
	if config.AppConfig.EmailUser == "" || config.AppConfig.EmailPass == "" {
		log.Println("[Email] Not configured, skipping")
		return
	}

	html, err := renderEmailTemplate("password.html", teamCredentialsTemplateData{
		EventName:  eventName,
		LeaderName: leaderName,
		TeamName:   teamName,
		TeamID:     teamID,
		Password:   password,
		Year:       time.Now().Year(),
	})
	if err != nil {
		log.Printf("[Email] Failed to render template: %v", err)
		return
	}

	fromName := config.AppConfig.FromName
	if eventName != "" {
		fromName = eventName
	}

	subject := formatEmailSubject(eventName, "Password Reset - New Credentials")
	if err := sendEmailHTML(to, subject, html, fromName); err != nil {
		log.Printf("[Email] Failed to send: %v", err)
		return
	}
	log.Printf("[Email] Sent password reset credentials for %s to %s", eventName, to)
}
