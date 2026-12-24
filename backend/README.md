# Events Backend

[![Build Status](https://img.shields.io/badge/build-passing-brightgreen)](#)
[![Go Version](https://img.shields.io/badge/go-1.24.0-00ADD8?logo=go)](https://golang.org)
[![License](https://img.shields.io/badge/license-MIT-blue)](#)

> Flexible and scalable event management platform, powering multi-event ecosystems like **Reso Winter of Code (RWoC'26)**.

## 📌 Project Overview

The **Events Backend** is a production-ready Go application designed to host various technical events, including hackathons, coding competitions, and quizzes. Originally built for the **MMMUT Reso club**, it has evolved into a general-purpose platform while remaining the core engine for events like **Reso Winter of Code (RWoC'26)**.

### 🏗️ Technology Stack

- **Languages**: [Golang v1.24.0](https://golang.org/) (High-performance concurrency)
- **Framework**: [Chi Router v5](https://github.com/go-chi/chi) (Lightweight and modular)
- **Databases**:
  - **Primary**: [MongoDB](https://www.mongodb.com/) (Flexible document storage)
  - **Caching**: [Redis](https://redis.io/) (Fast session management and leaderboard caching)
- **Deployment**: [GCP Cloud Run](https://cloud.google.com/run) (Serverless scalability)
- **Storage**: [Cloudinary](https://cloudinary.com/) (Media and asset management)
- **Real-time**: [Socket.io](https://socket.io/) (Live quiz synchronization)

---

## 🚀 Features & Services

### 1. Multi-Event Orchestration

- **Event-Agnostic Core**: Support for multiple concurrent events with unique configurations.
- **Slug-based Routing**: Multi-tenant architecture allowing unique slugs for every event (e.g., `/api/{eventSlug}`).

### 2. Live & Reusable Quiz Engine

- **Unified Quiz Logic**: Support for both static (time-bound) and live (synchronized) quizzes.
- **Cross-Event Usage**: Quizzes are part of the core platform and can be used in any hosted event.
- **Real-time Synchronization**: WebSocket-powered live quiz join and synchronized question delivery.

### 3. Reso Winter of Code (RWoC'26) Specials

- **Issue Resolution System**: A dedicated workflow for open-source contributions, allowing participants to request issues, withdraw, and submit PR links.
- **Writeup Submission**: Integrated system for submitting project documentation and technical writeups.
- **Admin Review**: Full-cycle PR and writeup review system with point awarding and audit logging.

### 4. Advanced Admin Control

- **RBAC (Role-Based Access Control)**: Support for `Admin` and `Super Admin` roles.
- **Audit Logging**: Comprehensive tracking of all administrative actions.
- **Runtime Toggles**: Dynamically enable/disable WebSockets or maintenance modes.

---

## 🏗️ System Architecture

The system is designed for high availability and low latency, utilizing a serverless architecture on Google Cloud Platform.

```mermaid
graph TD
    subgraph "Client Tier"
        Web["Web Application (React)"]
    end

    subgraph "Edge / Routing"
        LB["GCP Load Balancer / DNS"]
    end

    subgraph "Application Tier"
        API["Go Backend (Cloud Run)"]
        WS["WebSocket Server"]
    end

    subgraph "Data & External"
        Mongo[("MongoDB Atlas")]
        Redis[("Cloud Redis")]
        Cld["Cloudinary API"]
        Mail["SMTP Service"]
    end

    Web --> LB
    LB --> API
    API --> WS
    API <--> Mongo
    API <--> Redis
    API --> Cld
    API --> Mail
```

---

## 🛠️ Technical Documentation

### Prerequisites

- Go 1.24.0
- MongoDB instance (Local or Atlas)
- Redis server
- Cloudinary account for media assets

### ⚙️ Local Development Setup

1. **Clone the repository**

   ```bash
   git clone https://github.com/vknow360/Rwoc_Backend.git
   cd Rwoc_Backend
   ```

2. **Configure Environment Variables**
   Create a `.env` file based on `.env.example`:

   ```env
   PORT=5000
   MONGO_URI=mongodb://localhost:27017
   MONGO_DB=events
   REDIS_HOST=localhost
   REDIS_PORT=6379
   JWT_SECRET=your_secure_secret
   CORS_ORIGINS=*
   ```

3. **Install Dependencies**

   ```bash
   go mod download
   ```

4. **Run the Application**
   ```bash
   go run main.go
   ```

---

## 📂 Project Structure

```text
.
├── config/             # Configuration & DB connection logic
│   ├── config.go       # Environment variable parsing
│   ├── database.go     # MongoDB connection setup
│   └── redis.go        # Redis client & caching logic
├── handlers/           # HTTP controllers
│   ├── admin.go        # Admin management
│   ├── event.go        # Event configuration
│   ├── issue.go        # RWoC Issue management
│   ├── quiz.go         # Quiz participation
│   ├── submission.go   # RWoC Writeup submissions
│   └── team.go         # Team registration & profile
├── middleware/         # Auth & Event Slug interceptors
├── models/             # Data models & business logic
│   ├── event.go        # Global Event schema
│   ├── issue.go        # RWoC Issue schema
│   ├── team.go         # Participant Team schema
│   └── quiz.go         # Unified Quiz schema
├── repositories/       # Database abstraction layer
├── services/           # Business logic services
│   ├── email.go        # SMTP/Email notifications
│   ├── issue_service.go # Issue workflow logic
│   └── quiz_service.go  # Quiz scoring logic
├── websocket/          # Real-time synchronization
│   ├── server.go       # Socket.io server setup
│   └── timer.go        # Synchronized quiz timers
├── docs/               # Swagger/OpenAPI documentation
├── main.go             # Application entry point & router
└── Dockerfile          # Containerization (Go 1.24-alpine)
```

---

## 📖 API Documentation

- **Base URL**: `https://api.reso.mut.ac.in/api`
- **Auth Method**: Bearer Token (JWT)
- **Detailed Docs**: View the [Swagger YAML](docs/swagger.yaml) for full endpoint specifications.

---

## 🤝 Contributing

**MMMUT Reso Club** - _Empowering Innovation_
