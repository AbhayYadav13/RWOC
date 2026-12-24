# Live Quiz System (Round 2) - Complete Rebuild Task Breakdown

A comprehensive technical blueprint for rebuilding the real-time live quiz system from scratch, designed for 50+ concurrent users on GCP Cloud Run with horizontal scaling support.

---

## Executive Summary

| Aspect | Current State | Target State |
|--------|---------------|--------------|
| **WebSocket Library** | `go-socket.io` (outdated) | `gorilla/websocket` or `nhooyr/websocket` |
| **State Management** | In-memory timers + partial Redis | Full Redis state synchronization |
| **Scalability** | Single instance only | Horizontal scaling with Redis Pub/Sub |
| **Reconnection** | Basic, unreliable | Robust with session resumption |
| **Target Load** | ~10 users (failure at scale) | 50+ concurrent users |

---

## 1. Architecture Design

### 1.1 Recommended WebSocket Architecture

```mermaid
graph TB
    subgraph "Client Layer"
        A1[Admin Dashboard<br/>React + Socket.IO Client]
        A2[User Frontend<br/>Next.js + Socket.IO Client]
    end
    
    subgraph "GCP Cloud Run"
        B1[Instance 1<br/>Go WebSocket Server]
        B2[Instance 2<br/>Go WebSocket Server]
        B3[Instance N<br/>Go WebSocket Server]
    end
    
    subgraph "State Layer"
        C1[(Redis<br/>Quiz State + Pub/Sub)]
        C2[(MongoDB<br/>Persistent Data)]
    end
    
    A1 --> B1
    A2 --> B2
    B1 <--> C1
    B2 <--> C1
    B3 <--> C1
    B1 --> C2
    B2 --> C2
    B3 --> C2
    C1 -.->|Pub/Sub| B1
    C1 -.->|Pub/Sub| B2
    C1 -.->|Pub/Sub| B3
```

### 1.2 Key Architecture Decisions

| Decision | Recommendation | Rationale |
|----------|---------------|-----------|
| **WebSocket Library** | `gorilla/websocket` | Most stable, widely used, excellent Cloud Run compatibility |
| **Protocol** | Socket.IO-compatible or raw WebSocket | Socket.IO provides automatic fallback and reconnection |
| **State Sync** | Redis with Pub/Sub | Cloud Run instances are ephemeral; state must be centralized |
| **Timer Management** | Redis-based distributed timers | In-memory timers don't survive instance restarts |
| **Message Broadcasting** | Redis Pub/Sub channels | All instances receive broadcasts regardless of connection |

### 1.3 Connection Flow

```mermaid
sequenceDiagram
    participant Team as Team Client
    participant CR1 as Cloud Run Instance 1
    participant Redis as Redis
    participant CR2 as Cloud Run Instance 2
    participant Admin as Admin Client
    
    Team->>CR1: Connect (WebSocket)
    CR1->>Redis: Register connection + team state
    CR1->>Team: Connection ACK + quiz state
    
    Admin->>CR2: Start Quiz
    CR2->>Redis: Update quiz state + Publish event
    Redis-->>CR1: Quiz started event (Pub/Sub)
    CR1->>Team: quiz:started broadcast
    
    Team->>CR1: Submit answer
    CR1->>Redis: Save answer + Update leaderboard
    CR1->>Redis: Publish answer event
    Redis-->>CR2: Answer submitted (Pub/Sub)
    CR2->>Admin: team:answered broadcast
```

---

## 2. Backend Tasks

### 2.1 WebSocket Server Setup

#### 2.1.1 Core WebSocket Infrastructure
**Time Estimate: 4-6 hours**

| Task | Description | Priority |
|------|-------------|----------|
| Replace WebSocket library | Migrate from `go-socket.io` to `gorilla/websocket` | P0 |
| Create connection manager | Thread-safe connection registry with mutex locks | P0 |
| Implement heartbeat/ping-pong | Keep connections alive, detect dead connections | P0 |
| Setup namespace handling | Separate `/quiz2` namespace for quiz operations | P0 |
| CORS configuration | Allow Vercel origins securely | P1 |

**Code Example - Connection Manager:**
```go
package websocket

import (
    "sync"
    "github.com/gorilla/websocket"
)

type ConnectionManager struct {
    mu          sync.RWMutex
    connections map[string]*Client // socketID -> Client
    rooms       map[string]map[string]bool // roomName -> socketIDs
}

type Client struct {
    ID       string
    Conn     *websocket.Conn
    QuizID   string
    TeamID   string
    IsAdmin  bool
    Send     chan []byte
}

func (cm *ConnectionManager) AddToRoom(roomName, clientID string) {
    cm.mu.Lock()
    defer cm.mu.Unlock()
    if cm.rooms[roomName] == nil {
        cm.rooms[roomName] = make(map[string]bool)
    }
    cm.rooms[roomName][clientID] = true
}

func (cm *ConnectionManager) BroadcastToRoom(roomName string, msg []byte) {
    cm.mu.RLock()
    defer cm.mu.RUnlock()
    for clientID := range cm.rooms[roomName] {
        if client, ok := cm.connections[clientID]; ok {
            select {
            case client.Send <- msg:
            default:
                // Buffer full, client too slow
            }
        }
    }
}
```

#### 2.1.2 Message Protocol Design
**Time Estimate: 2-3 hours**

```go
type WSMessage struct {
    Event     string          `json:"event"`
    Data      json.RawMessage `json:"data"`
    RequestID string          `json:"requestId,omitempty"` // For request/response pattern
}

// Events taxonomy:
// - admin:* (admin actions)
// - team:* (team actions)
// - quiz:* (quiz state broadcasts)
// - question:* (question-related broadcasts)
// - leaderboard:* (leaderboard updates)
// - participants:* (connection status)
```

---

### 2.2 State Synchronization

#### 2.2.1 Redis State Schema (Redesigned)
**Time Estimate: 3-4 hours**

```
# Quiz State (JSON hash)
quiz:{quizId}:state → {
    "status": "live|paused|completed",
    "currentQuestionIndex": 2,
    "questionStartedAt": "2024-02-07T10:00:00Z",
    "autoAdvance": true,
    "totalQuestions": 10
}

# Question Timer (with TTL)
quiz:{quizId}:timer → "questionIndex:2:endTime:1707307200"
TTL: question.timeLimit + 5 seconds

# Connected Teams (Hash)
quiz:{quizId}:connections → {
    "teamId1": "instanceId:socketId:timestamp",
    "teamId2": "instanceId:socketId:timestamp"
}

# Answer Tracking (Bitmap per question)
quiz:{quizId}:q{index}:answered → bitmap (team hash → bit)

# Leaderboard (Sorted Set)
quiz:{quizId}:leaderboard → ZSET (teamId → score)

# Pub/Sub Channels
quiz:{quizId}:events → channel for cross-instance broadcasting
```

#### 2.2.2 Distributed Timer Implementation
**Time Estimate: 4-5 hours**

| Current Issue | Solution |
|---------------|----------|
| In-memory `time.AfterFunc` | Redis-based timer with TTL + Pub/Sub |
| Single instance timer | Any instance can detect timeout via Redis keyspace notifications |

**Code Example - Distributed Timer:**
```go
func (s *Server) SetQuestionTimer(ctx context.Context, quizID string, questionIndex int, timeLimit int) error {
    timerKey := fmt.Sprintf("quiz:%s:timer", quizID)
    endTime := time.Now().Add(time.Duration(timeLimit) * time.Second)
    
    timerData := fmt.Sprintf("%d:%d", questionIndex, endTime.Unix())
    
    // Set timer with TTL
    if err := s.redis.Set(ctx, timerKey, timerData, time.Duration(timeLimit+5)*time.Second).Err(); err != nil {
        return err
    }
    
    // Start local goroutine to check timer
    go s.watchTimer(ctx, quizID, questionIndex, endTime)
    return nil
}

func (s *Server) watchTimer(ctx context.Context, quizID string, expectedIndex int, endTime time.Time) {
    timer := time.NewTimer(time.Until(endTime))
    defer timer.Stop()
    
    select {
    case <-timer.C:
        // Verify we're still the leader for this timer
        timerKey := fmt.Sprintf("quiz:%s:timer", quizID)
        val, err := s.redis.Get(ctx, timerKey).Result()
        if err != nil || !strings.HasPrefix(val, fmt.Sprintf("%d:", expectedIndex)) {
            return // Timer was cleared or changed
        }
        
        // Execute timeout
        s.handleQuestionTimeout(ctx, quizID, expectedIndex)
    case <-ctx.Done():
        return
    }
}
```

#### 2.2.3 Redis Pub/Sub for Cross-Instance Broadcasting
**Time Estimate: 3-4 hours**

```go
func (s *Server) subscribeToQuizEvents(ctx context.Context) {
    pubsub := s.redis.Subscribe(ctx, "quiz:events")
    defer pubsub.Close()
    
    for msg := range pubsub.Channel() {
        var event struct {
            QuizID string          `json:"quizId"`
            Type   string          `json:"type"`
            Data   json.RawMessage `json:"data"`
        }
        if err := json.Unmarshal([]byte(msg.Payload), &event); err != nil {
            continue
        }
        
        // Broadcast to local connections
        roomName := "quiz2:" + event.QuizID
        s.connManager.BroadcastToRoom(roomName, msg.Payload)
    }
}

func (s *Server) publishEvent(ctx context.Context, quizID, eventType string, data interface{}) error {
    payload, _ := json.Marshal(map[string]interface{}{
        "quizId": quizID,
        "type":   eventType,
        "data":   data,
    })
    return s.redis.Publish(ctx, "quiz:events", payload).Err()
}
```

---

### 2.3 Quiz Logic & Event Handling

#### 2.3.1 Event Handler Registry
**Time Estimate: 6-8 hours**

| Event | Handler | Description |
|-------|---------|-------------|
| `admin:join` | `handleAdminJoin` | Admin joins quiz control room |
| `admin:startQuiz` | [handleStartQuiz](file:///r:/rwoc/admin/src/components/Quiz2Admin.jsx#485-503) | Initialize quiz, broadcast start |
| `admin:nextQuestion` | [handleNextQuestion](file:///r:/rwoc/admin/src/components/Quiz2Admin.jsx#504-524) | Push next question to all teams |
| `admin:pauseQuiz` | [handlePauseQuiz](file:///r:/rwoc/admin/src/components/Quiz2Admin.jsx#525-538) | Pause timer, notify teams |
| `admin:resumeQuiz` | [handleResumeQuiz](file:///r:/rwoc/admin/src/components/Quiz2Admin.jsx#539-552) | Resume timer, notify teams |
| `admin:endQuiz` | [handleEndQuiz](file:///r:/rwoc/admin/src/components/Quiz2Admin.jsx#553-568) | End quiz, calculate rankings |
| `admin:forceSubmit` | [handleForceSubmit](file:///r:/rwoc/admin/src/components/Quiz2Admin.jsx#608-618) | Force question timeout |
| `admin:showLeaderboard` | [handleShowLeaderboard](file:///r:/rwoc/admin/src/components/Quiz2Admin.jsx#597-607) | Broadcast leaderboard to all |
| `team:join` | `handleTeamJoin` | Team connects, get quiz state |
| `team:submitAnswer` | `handleSubmitAnswer` | Process answer, update score |
| `leaderboard:get` | `handleGetLeaderboard` | Request current leaderboard |

#### 2.3.2 Answer Processing Pipeline
**Time Estimate: 4-5 hours**

```go
func (s *Server) handleSubmitAnswer(ctx context.Context, client *Client, data AnswerData) Response {
    // 1. Validate quiz is live
    state, err := s.getQuizState(ctx, client.QuizID)
    if err != nil || state.Status != "live" {
        return ErrorResponse("Quiz is not active")
    }
    
    // 2. Validate question index
    if data.QuestionIndex != state.CurrentQuestionIndex {
        return ErrorResponse("Invalid question")
    }
    
    // 3. Check for duplicate submission (atomic Redis operation)
    isNew, err := s.markAnswerSubmitted(ctx, client.QuizID, client.TeamID, data.QuestionIndex)
    if !isNew {
        return ErrorResponse("Answer already submitted")
    }
    
    // 4. Validate timing (allow 1 second grace period)
    elapsed := time.Since(state.QuestionStartedAt).Milliseconds()
    timeLimit := int64(state.Questions[data.QuestionIndex].TimeLimit) * 1000
    if elapsed > timeLimit+1000 {
        return ErrorResponse("Time expired")
    }
    
    // 5. Calculate score
    question := state.Questions[data.QuestionIndex]
    isCorrect := data.SelectedOption == question.CorrectOptionIndex
    points := 0
    if isCorrect {
        points = question.Points
    } else if data.SelectedOption != -1 && question.NegativePoints > 0 {
        points = -question.NegativePoints
    }
    
    // 6. Update MongoDB (async)
    go s.saveAnswerToMongoDB(ctx, client.QuizID, client.TeamID, data, points, elapsed)
    
    // 7. Update Redis leaderboard (sync for immediate response)
    newScore := s.updateLeaderboard(ctx, client.QuizID, client.TeamID, points)
    
    // 8. Notify admin via Pub/Sub
    s.publishEvent(ctx, client.QuizID, "team:answered", map[string]interface{}{
        "teamId":        client.TeamID,
        "teamName":      client.TeamName,
        "questionIndex": data.QuestionIndex,
        "isCorrect":     isCorrect,
        "responseTime":  elapsed,
    })
    
    return SuccessResponse(map[string]interface{}{
        "isCorrect":     isCorrect,
        "pointsEarned":  points,
        "newTotalScore": newScore,
    })
}
```

---

### 2.4 Broadcasting Mechanisms

#### 2.4.1 Broadcast Types
**Time Estimate: 2-3 hours**

| Type | Target | Use Case |
|------|--------|----------|
| Room broadcast | All clients in quiz room | Question push, timer updates |
| Admin-only broadcast | Admin room | Team join/leave, answer notifications |
| Direct message | Specific client | Acknowledgments, errors |
| Global broadcast | All connected clients | System maintenance |

#### 2.4.2 Message Batching for Performance
```go
type MessageBatcher struct {
    mu       sync.Mutex
    pending  map[string][]WSMessage // roomName -> pending messages
    interval time.Duration
}

func (b *MessageBatcher) Add(roomName string, msg WSMessage) {
    b.mu.Lock()
    defer b.mu.Unlock()
    b.pending[roomName] = append(b.pending[roomName], msg)
}

func (b *MessageBatcher) Flush() {
    b.mu.Lock()
    toSend := b.pending
    b.pending = make(map[string][]WSMessage)
    b.mu.Unlock()
    
    for room, messages := range toSend {
        if len(messages) == 1 {
            cm.BroadcastToRoom(room, messages[0])
        } else {
            cm.BroadcastToRoom(room, WSMessage{
                Event: "batch",
                Data:  messages,
            })
        }
    }
}
```

---

### 2.5 Error Handling & Fallback Strategies

#### 2.5.1 Error Taxonomy
**Time Estimate: 3-4 hours**

| Error Type | Strategy | Example |
|------------|----------|---------|
| Connection lost | Auto-reconnect with backoff | Network hiccup |
| Redis unavailable | Graceful degradation to single-instance | Redis restart |
| Invalid message | Reject with error response | Malformed JSON |
| Authorization failure | Disconnect with reason | Expired token |
| Rate limiting | Throttle + notify | Spam protection |

#### 2.5.2 Graceful Degradation
```go
func (s *Server) broadcastSafe(ctx context.Context, quizID, event string, data interface{}) {
    // Try Redis Pub/Sub first (for multi-instance)
    if s.redis != nil {
        if err := s.publishEvent(ctx, quizID, event, data); err != nil {
            slog.Warn("Redis publish failed, falling back to local", "error", err)
        } else {
            return // Successfully published
        }
    }
    
    // Fallback: local broadcast only
    roomName := "quiz2:" + quizID
    msg, _ := json.Marshal(WSMessage{Event: event, Data: data})
    s.connManager.BroadcastToRoom(roomName, msg)
}
```

---

### 2.6 Database Schema

#### 2.6.1 MongoDB Collections (Existing - Minor Updates)

**Quiz Collection:**
```javascript
{
  _id: ObjectId,
  title: String,
  description: String,
  eventId: ObjectId,
  mode: "static" | "live",
  status: "draft" | "active" | "live" | "paused" | "completed",
  questions: [{
    questionText: String,
    questionImage: String,
    options: [{ text: String, image: String }],
    correctOptionIndex: Number,
    timeLimit: Number,  // seconds
    points: Number,
    negativePoints: Number
  }],
  currentQuestionIndex: Number,  // -1 before start
  questionStartedAt: Date,
  scheduledAt: Date,
  startedAt: Date,
  endedAt: Date,
  autoAdvance: Boolean,
  sessionCode: String,  // For joining by code
  roundNumber: Number
}
```

**Result Collection:**
```javascript
{
  _id: ObjectId,
  quizId: ObjectId,
  teamId: ObjectId,
  totalScore: Number,
  correctAnswers: Number,
  wrongAnswers: Number,
  unanswered: Number,
  answers: [{
    questionIndex: Number,
    selectedOption: Number,
    isCorrect: Boolean,
    pointsEarned: Number,
    answeredAt: Date,
    responseTime: Number  // milliseconds
  }],
  isConnected: Boolean,
  socketId: String,
  joinedAt: Date,
  lastSeen: Date,
  finalRank: Number  // Set at quiz end
}
```

---

### 2.7 Testing Strategy

#### 2.7.1 Unit Tests
**Time Estimate: 4-5 hours**

| Test Suite | Coverage |
|------------|----------|
| Connection Manager | Add/remove clients, room operations |
| Message Serialization | JSON encoding/decoding |
| Score Calculation | Points, negative marking |
| Timer Logic | Start, clear, timeout detection |

#### 2.7.2 Integration Tests
**Time Estimate: 6-8 hours**

```go
func TestConcurrentAnswerSubmission(t *testing.T) {
    // Setup test server with Redis
    server := setupTestServer(t)
    defer server.Close()
    
    // Create 50 concurrent clients
    var wg sync.WaitGroup
    results := make(chan error, 50)
    
    for i := 0; i < 50; i++ {
        wg.Add(1)
        go func(teamNum int) {
            defer wg.Done()
            client := connectClient(t, server.URL, fmt.Sprintf("team-%d", teamNum))
            defer client.Close()
            
            // Submit answer
            err := client.Emit("team:submitAnswer", map[string]interface{}{
                "questionIndex":  0,
                "selectedOption": 1,
            })
            results <- err
        }(i)
    }
    
    wg.Wait()
    close(results)
    
    // Verify all submissions recorded
    count := countAnswers(t, quizID, 0)
    assert.Equal(t, 50, count)
}
```

#### 2.7.3 Load Testing
**Time Estimate: 2-3 hours**

```bash
# Using k6 for WebSocket load testing
k6 run --vus 100 --duration 5m scripts/websocket_load_test.js
```

---

## 3. Frontend Tasks (Next.js User Frontend)

### 3.1 WebSocket Client Implementation
**Time Estimate: 4-5 hours**

#### 3.1.1 Socket Manager Hook

```typescript
// lib/useQuizSocket.ts
import { useEffect, useRef, useCallback, useState } from 'react';
import { io, Socket } from 'socket.io-client';

interface QuizSocketState {
  connected: boolean;
  connecting: boolean;
  error: string | null;
  reconnectAttempts: number;
}

export function useQuizSocket(quizId: string, teamId: string) {
  const socketRef = useRef<Socket | null>(null);
  const [state, setState] = useState<QuizSocketState>({
    connected: false,
    connecting: true,
    error: null,
    reconnectAttempts: 0,
  });

  useEffect(() => {
    const socket = io(process.env.NEXT_PUBLIC_WS_URL!, {
      path: '/socket.io',
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
    });

    socketRef.current = socket;

    // Connection events
    socket.on('connect', () => {
      setState(s => ({ ...s, connected: true, connecting: false, error: null }));
      socket.emit('team:join', { quizId, teamId });
    });

    socket.on('disconnect', (reason) => {
      setState(s => ({ ...s, connected: false, error: reason }));
    });

    socket.on('connect_error', (error) => {
      setState(s => ({
        ...s,
        connecting: false,
        error: error.message,
        reconnectAttempts: s.reconnectAttempts + 1,
      }));
    });

    return () => {
      socket.disconnect();
    };
  }, [quizId, teamId]);

  const emit = useCallback((event: string, data: any) => {
    return new Promise((resolve, reject) => {
      socketRef.current?.emit(event, data, (response: any) => {
        if (response.success) {
          resolve(response);
        } else {
          reject(new Error(response.error));
        }
      });
    });
  }, []);

  return { socket: socketRef.current, ...state, emit };
}
```

### 3.2 Connection Management
**Time Estimate: 3-4 hours**

#### 3.2.1 Reconnection with State Recovery

```typescript
// components/QuizConnectionManager.tsx
export function QuizConnectionManager({ quizId, teamId, children }) {
  const { socket, connected, connecting, error, reconnectAttempts } = useQuizSocket(quizId, teamId);
  const [quizState, setQuizState] = useState(null);
  const [lastSyncTime, setLastSyncTime] = useState(Date.now());

  useEffect(() => {
    if (!socket) return;

    // On reconnection, request current state
    socket.on('connect', () => {
      socket.emit('team:join', { quizId, teamId }, (response) => {
        if (response.success) {
          setQuizState(response.quizState);
          setLastSyncTime(Date.now());
        }
      });
    });

    // Quiz state updates
    socket.on('quiz:started', (data) => {
      setQuizState(prev => ({ ...prev, status: 'live', ...data }));
    });

    socket.on('question:new', (data) => {
      setQuizState(prev => ({
        ...prev,
        currentQuestion: data,
        currentQuestionIndex: data.index,
      }));
    });

    socket.on('quiz:ended', (data) => {
      setQuizState(prev => ({ ...prev, status: 'completed', ...data }));
    });

  }, [socket, quizId, teamId]);

  // Show connection status overlay
  if (!connected && reconnectAttempts > 0) {
    return (
      <ConnectionLostOverlay 
        attempts={reconnectAttempts} 
        error={error}
        onRetry={() => socket?.connect()}
      />
    );
  }

  if (connecting) {
    return <LoadingScreen message="Connecting to quiz..." />;
  }

  return (
    <QuizContext.Provider value={{ socket, quizState, emit }}>
      {children}
    </QuizContext.Provider>
  );
}
```

### 3.3 Real-time UI Updates
**Time Estimate: 4-5 hours**

#### 3.3.1 Question Display Component

```tsx
// components/QuestionDisplay.tsx
export function QuestionDisplay() {
  const { quizState, emit } = useQuizContext();
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [result, setResult] = useState<AnswerResult | null>(null);
  const [timeLeft, setTimeLeft] = useState(0);

  const question = quizState?.currentQuestion;

  // Timer synchronization
  useEffect(() => {
    if (!question) return;
    
    setTimeLeft(question.remainingTime || question.timeLimit);
    setSelectedOption(null);
    setSubmitted(question.hasAnswered || false);
    setResult(null);

    const interval = setInterval(() => {
      setTimeLeft(t => Math.max(0, t - 1));
    }, 1000);

    return () => clearInterval(interval);
  }, [question?.index]);

  const handleSubmit = async () => {
    if (selectedOption === null || submitted) return;

    setSubmitted(true);
    try {
      const response = await emit('team:submitAnswer', {
        questionIndex: question.index,
        selectedOption,
      });
      setResult(response);
    } catch (error) {
      toast.error(error.message);
      setSubmitted(false);
    }
  };

  if (!question) {
    return <WaitingScreen status={quizState?.status} />;
  }

  return (
    <motion.div className="quiz-question" layout>
      <TimerBar timeLeft={timeLeft} total={question.timeLimit} />
      
      <h2 className="question-text">{question.questionText}</h2>
      {question.questionImage && (
        <img src={question.questionImage} alt="Question" />
      )}

      <div className="options-grid">
        {question.options.map((option, index) => (
          <OptionButton
            key={index}
            option={option}
            selected={selectedOption === index}
            disabled={submitted || timeLeft === 0}
            onClick={() => setSelectedOption(index)}
            showResult={result !== null}
            isCorrect={result?.correctOption === index}
          />
        ))}
      </div>

      <Button
        onClick={handleSubmit}
        disabled={selectedOption === null || submitted || timeLeft === 0}
      >
        {submitted ? 'Submitted' : 'Submit Answer'}
      </Button>

      {result && (
        <AnswerFeedback
          isCorrect={result.isCorrect}
          points={result.pointsEarned}
          newScore={result.newTotalScore}
        />
      )}
    </motion.div>
  );
}
```

### 3.4 Error Handling & User Feedback
**Time Estimate: 3-4 hours**

```tsx
// components/ConnectionStatus.tsx
export function ConnectionStatus() {
  const { connected, reconnectAttempts, error } = useQuizContext();

  if (connected) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: -50 }}
      animate={{ opacity: 1, y: 0 }}
      className="fixed top-0 inset-x-0 bg-yellow-500 text-black p-2 text-center z-50"
    >
      <div className="flex items-center justify-center gap-2">
        <Loader2 className="animate-spin" />
        <span>
          {reconnectAttempts === 0
            ? 'Connecting...'
            : `Reconnecting (attempt ${reconnectAttempts}/10)...`}
        </span>
      </div>
      {error && <p className="text-sm mt-1">Error: {error}</p>}
    </motion.div>
  );
}
```

### 3.5 Offline/Connection Loss Handling
**Time Estimate: 2-3 hours**

```tsx
// hooks/useNetworkStatus.ts
export function useNetworkStatus() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return isOnline;
}

// Usage in quiz page
function QuizPage() {
  const isOnline = useNetworkStatus();
  
  if (!isOnline) {
    return (
      <OfflineScreen 
        message="You appear to be offline. Please check your internet connection."
      />
    );
  }
  
  return <Quiz />;
}
```

---

## 4. Admin Dashboard Tasks (React)

### 4.1 Admin Socket Implementation
**Time Estimate: 3-4 hours**

```jsx
// hooks/useAdminQuizSocket.js
import { useEffect, useRef, useState, useCallback } from 'react';
import { io } from 'socket.io-client';

export function useAdminQuizSocket(quizId) {
  const socketRef = useRef(null);
  const [connected, setConnected] = useState(false);
  const [participants, setParticipants] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [quizState, setQuizState] = useState(null);
  const [recentAnswers, setRecentAnswers] = useState([]);

  useEffect(() => {
    const socket = io(import.meta.env.VITE_WS_URL, {
      path: '/socket.io',
      transports: ['websocket', 'polling'],
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      setConnected(true);
      socket.emit('admin:join', { quizId }, (response) => {
        if (response.success) {
          setQuizState(response.quiz);
          setParticipants(response.connectedTeams || []);
        }
      });
    });

    socket.on('disconnect', () => setConnected(false));

    // Team events
    socket.on('team:joined', (team) => {
      setParticipants(prev => [...prev, team]);
    });

    socket.on('team:disconnected', (team) => {
      setParticipants(prev => prev.filter(t => t.teamId !== team.teamId));
    });

    socket.on('team:answered', (answer) => {
      setRecentAnswers(prev => [answer, ...prev.slice(0, 49)]);
    });

    // Quiz events
    socket.on('participants:count', ({ count }) => {
      // Update count in UI
    });

    socket.on('question:timeout', ({ questionIndex }) => {
      setQuizState(prev => ({ 
        ...prev, 
        questionTimedOut: questionIndex 
      }));
    });

    return () => socket.disconnect();
  }, [quizId]);

  // Admin control functions
  const startQuiz = useCallback(() => {
    return new Promise((resolve, reject) => {
      socketRef.current?.emit('admin:startQuiz', {}, (response) => {
        response.success ? resolve(response) : reject(response.error);
      });
    });
  }, []);

  const nextQuestion = useCallback(() => {
    return new Promise((resolve, reject) => {
      socketRef.current?.emit('admin:nextQuestion', {}, (response) => {
        response.success ? resolve(response) : reject(response.error);
      });
    });
  }, []);

  const pauseQuiz = useCallback(() => {
    return socketRef.current?.emit('admin:pauseQuiz', {});
  }, []);

  const resumeQuiz = useCallback(() => {
    return socketRef.current?.emit('admin:resumeQuiz', {});
  }, []);

  const endQuiz = useCallback(() => {
    return socketRef.current?.emit('admin:endQuiz', {});
  }, []);

  const showLeaderboard = useCallback(() => {
    return socketRef.current?.emit('admin:showLeaderboard', {});
  }, []);

  const refreshLeaderboard = useCallback(() => {
    return new Promise((resolve) => {
      socketRef.current?.emit('admin:getLeaderboard', {}, (response) => {
        if (response.success) {
          setLeaderboard(response.leaderboard);
        }
        resolve(response);
      });
    });
  }, []);

  return {
    connected,
    quizState,
    participants,
    leaderboard,
    recentAnswers,
    startQuiz,
    nextQuestion,
    pauseQuiz,
    resumeQuiz,
    endQuiz,
    showLeaderboard,
    refreshLeaderboard,
  };
}
```

### 4.2 Admin Control Panel
**Time Estimate: 4-5 hours**

```jsx
// components/QuizControlPanel.jsx
export function QuizControlPanel({ quizId }) {
  const {
    connected,
    quizState,
    participants,
    startQuiz,
    nextQuestion,
    pauseQuiz,
    resumeQuiz,
    endQuiz,
    showLeaderboard,
  } = useAdminQuizSocket(quizId);

  const [loading, setLoading] = useState({});

  const handleAction = async (action, actionName) => {
    setLoading(prev => ({ ...prev, [actionName]: true }));
    try {
      await action();
    } catch (error) {
      toast.error(error);
    } finally {
      setLoading(prev => ({ ...prev, [actionName]: false }));
    }
  };

  const status = quizState?.status || 'draft';
  const currentQ = quizState?.currentQuestionIndex ?? -1;
  const totalQ = quizState?.questions?.length || 0;

  return (
    <div className="control-panel">
      {/* Connection Status */}
      <div className={`status-badge ${connected ? 'connected' : 'disconnected'}`}>
        {connected ? <Wifi /> : <WifiOff />}
        {connected ? 'Connected' : 'Disconnected'}
      </div>

      {/* Participant Count */}
      <div className="participants-badge">
        <Users size={16} />
        {participants.length} Teams Connected
      </div>

      {/* Quiz Status */}
      <div className="quiz-status">
        <span>Status: {status}</span>
        {currentQ >= 0 && <span>Question: {currentQ + 1} / {totalQ}</span>}
      </div>

      {/* Control Buttons */}
      <div className="control-buttons">
        {status === 'draft' && (
          <Button onClick={() => handleAction(startQuiz, 'start')}>
            <Play /> Start Quiz
          </Button>
        )}

        {status === 'live' && (
          <>
            <Button onClick={() => handleAction(nextQuestion, 'next')}>
              <SkipForward /> Next Question
            </Button>
            <Button onClick={() => handleAction(pauseQuiz, 'pause')}>
              <Pause /> Pause
            </Button>
            <Button onClick={() => handleAction(showLeaderboard, 'leaderboard')}>
              <BarChart /> Show Leaderboard
            </Button>
          </>
        )}

        {status === 'paused' && (
          <Button onClick={() => handleAction(resumeQuiz, 'resume')}>
            <Play /> Resume
          </Button>
        )}

        {(status === 'live' || status === 'paused') && (
          <Button variant="danger" onClick={() => handleAction(endQuiz, 'end')}>
            <Square /> End Quiz
          </Button>
        )}
      </div>
    </div>
  );
}
```

---

## 5. Infrastructure & DevOps

### 5.1 GCP Cloud Run Configuration
**Time Estimate: 2-3 hours**

```yaml
# cloud-run-service.yaml
apiVersion: serving.knative.dev/v1
kind: Service
metadata:
  name: rwoc-backend
spec:
  template:
    metadata:
      annotations:
        # Enable session affinity for WebSocket
        run.googleapis.com/sessionAffinity: "true"
        # Allow 60s startup time
        run.googleapis.com/startup-cpu-boost: "true"
        # Keep instance warm
        run.googleapis.com/cpu-throttling: "false"
    spec:
      containerConcurrency: 100  # Concurrent requests per instance
      timeoutSeconds: 300  # Max request duration (5 min)
      containers:
        - image: gcr.io/project/rwoc-backend:latest
          ports:
            - containerPort: 8080
          env:
            - name: REDIS_HOST
              valueFrom:
                secretKeyRef:
                  name: redis-config
                  key: host
            - name: WEBSOCKET_ENABLED
              value: "true"
          resources:
            limits:
              cpu: "2"
              memory: "1Gi"
          startupProbe:
            httpGet:
              path: /health
              port: 8080
            initialDelaySeconds: 5
            periodSeconds: 10
            failureThreshold: 3
          livenessProbe:
            httpGet:
              path: /health
              port: 8080
            periodSeconds: 30
```

### 5.2 Environment Variables
```bash
# Backend (.env)
MONGODB_URI=mongodb+srv://...
REDIS_HOST=redis-host.com
REDIS_PORT=6379
REDIS_PASSWORD=****
REDIS_DISABLED=false

WEBSOCKET_ENABLED=true
PORT=8080
JWT_SECRET=****

# Frontend (.env.local)
NEXT_PUBLIC_API_URL=https://api.example.com
NEXT_PUBLIC_WS_URL=https://api.example.com

# Admin (.env)
VITE_API_URL=https://api.example.com
VITE_WS_URL=https://api.example.com
```

### 5.3 Monitoring & Logging
**Time Estimate: 2-3 hours**

```go
// middleware/logging.go
func WebSocketLoggingMiddleware(next http.Handler) http.Handler {
    return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
        // Track connection metrics
        labels := prometheus.Labels{
            "path": r.URL.Path,
        }
        
        activeConnections.With(labels).Inc()
        defer activeConnections.With(labels).Dec()
        
        // Structured logging
        slog.Info("WebSocket connection",
            "remote_addr", r.RemoteAddr,
            "user_agent", r.UserAgent(),
            "quiz_id", r.URL.Query().Get("quizId"),
        )
        
        next.ServeHTTP(w, r)
    })
}
```

### 5.4 Load Testing Script
**Time Estimate: 2-3 hours**

```javascript
// k6/websocket_load_test.js
import ws from 'k6/ws';
import { check, sleep } from 'k6';

export const options = {
  stages: [
    { duration: '30s', target: 20 },  // Ramp up
    { duration: '1m', target: 50 },   // Stay at 50
    { duration: '30s', target: 100 }, // Peak load
    { duration: '30s', target: 0 },   // Ramp down
  ],
  thresholds: {
    ws_connecting: ['p(95)<3000'],     // 95% connect under 3s
    ws_msgs_received: ['count>1000'],  // Receive at least 1000 messages
  },
};

export default function () {
  const quizId = '65abc123...';
  const teamId = `team-${__VU}-${Date.now()}`;
  
  const url = `wss://api.example.com/socket.io/?transport=websocket`;
  
  const res = ws.connect(url, null, function (socket) {
    socket.on('open', function () {
      // Join quiz
      socket.send(JSON.stringify({
        type: 2, // Socket.IO event type
        data: ['team:join', { quizId, teamId }],
      }));
    });
    
    socket.on('message', function (msg) {
      // Handle incoming messages
      const data = JSON.parse(msg);
      if (data[1] === 'question:new') {
        // Submit answer after random delay
        sleep(Math.random() * 5);
        socket.send(JSON.stringify({
          type: 2,
          data: ['team:submitAnswer', { 
            questionIndex: data[2].index, 
            selectedOption: Math.floor(Math.random() * 4) 
          }],
        }));
      }
    });
    
    socket.on('close', function () {
      console.log('Connection closed');
    });
    
    socket.on('error', function (e) {
      console.error('WebSocket error:', e);
    });
    
    // Keep connection alive for quiz duration
    sleep(300); // 5 minutes
  });
  
  check(res, { 'Connected successfully': (r) => r && r.status === 101 });
}
```

---

## 6. Task Prioritization

### Phase 1: MVP (Minimum Viable Implementation)
**Target: 3-4 days**

| Task | Priority | Time | Dependencies |
|------|----------|------|--------------|
| Replace WebSocket library | P0 | 4h | None |
| Basic connection manager | P0 | 3h | WebSocket lib |
| Redis Pub/Sub for broadcasting | P0 | 4h | None |
| Distributed timer (Redis) | P0 | 5h | Redis |
| `team:join` handler | P0 | 2h | Connection manager |
| `team:submitAnswer` handler | P0 | 3h | `team:join` |
| `admin:join` handler | P0 | 2h | Connection manager |
| `admin:startQuiz` handler | P0 | 2h | `admin:join` |
| `admin:nextQuestion` handler | P0 | 3h | Timer |
| Frontend Socket.IO connection | P0 | 4h | Backend ready |
| Question display + submit | P0 | 4h | Socket connection |
| Admin control panel (basic) | P0 | 4h | Backend ready |

### Phase 2: Enhancement
**Target: 2-3 days**

| Task | Priority | Time | Dependencies |
|------|----------|------|--------------|
| Reconnection with state recovery | P1 | 4h | Phase 1 |
| Leaderboard broadcasting | P1 | 3h | Phase 1 |
| Message batching | P1 | 3h | Phase 1 |
| Answer validation improvements | P1 | 2h | Phase 1 |
| Timer sync improvements | P1 | 3h | Phase 1 |
| Admin pause/resume | P1 | 2h | Phase 1 |
| Connection status UI | P1 | 2h | Phase 1 |
| Load testing setup | P1 | 3h | Phase 1 |

### Phase 3: Polish
**Target: 1-2 days**

| Task | Priority | Time | Dependencies |
|------|----------|------|--------------|
| Graceful degradation (Redis down) | P2 | 3h | Phase 2 |
| Error handling polish | P2 | 3h | Phase 2 |
| Rate limiting | P2 | 2h | Phase 2 |
| Monitoring dashboards | P2 | 3h | Phase 2 |
| Documentation | P2 | 3h | Phase 2 |
| Edge case handling | P2 | 4h | Phase 2 |

---

## 7. Potential Pitfalls & Solutions

### 7.1 WebSockets on Cloud Run

| Issue | Impact | Solution |
|-------|--------|----------|
| **Connection termination at 60s** | Connections dropped | Implement heartbeat every 30s |
| **Cold starts** | Initial connections slow | Enable min-instances=1 for quiz periods |
| **Instance scaling** | State lost between instances | All state in Redis, not memory |
| **Request timeout (300s)** | Long quizzes fail | Use session affinity annotation |

### 7.2 Vercel Hosting Considerations

| Issue | Impact | Solution |
|-------|--------|----------|
| **No WebSocket server** | Can't host Socket.IO server | Client-only; server on Cloud Run |
| **Serverless function limits** | API routes timeout | Use Cloud Run for all API |
| **Edge runtime restrictions** | Some packages fail | Use Node.js runtime |

### 7.3 Cold Start Mitigation

```yaml
# Minimum instances during quiz hours
annotations:
  autoscaling.knative.dev/minScale: "1"
  autoscaling.knative.dev/maxScale: "10"
```

```go
// Health check endpoint that warms up connections
func (s *Server) healthHandler(w http.ResponseWriter, r *http.Request) {
    ctx := r.Context()
    
    // Check Redis connection
    if err := s.redis.Ping(ctx).Err(); err != nil {
        http.Error(w, "Redis unhealthy", 503)
        return
    }
    
    // Check MongoDB connection
    if err := s.mongo.Ping(ctx, nil); err != nil {
        http.Error(w, "MongoDB unhealthy", 503)
        return
    }
    
    w.WriteHeader(200)
    w.Write([]byte("OK"))
}
```

### 7.4 Connection Timeout Handling

```go
const (
    pingInterval = 25 * time.Second
    pongTimeout  = 10 * time.Second
)

func (c *Client) readPump() {
    c.conn.SetReadDeadline(time.Now().Add(pingInterval + pongTimeout))
    c.conn.SetPongHandler(func(string) error {
        c.conn.SetReadDeadline(time.Now().Add(pingInterval + pongTimeout))
        return nil
    })
    
    for {
        _, message, err := c.conn.ReadMessage()
        if err != nil {
            if websocket.IsUnexpectedCloseError(err, websocket.CloseGoingAway) {
                slog.Error("Unexpected close", "error", err)
            }
            break
        }
        c.handleMessage(message)
    }
}

func (c *Client) writePump() {
    ticker := time.NewTicker(pingInterval)
    defer ticker.Stop()
    
    for {
        select {
        case message := <-c.send:
            if err := c.conn.WriteMessage(websocket.TextMessage, message); err != nil {
                return
            }
        case <-ticker.C:
            if err := c.conn.WriteMessage(websocket.PingMessage, nil); err != nil {
                return
            }
        }
    }
}
```

---

## 8. Recommended Libraries

### Backend (Go)
| Package | Purpose | Link |
|---------|---------|------|
| `gorilla/websocket` | WebSocket server | github.com/gorilla/websocket |
| `redis/go-redis/v9` | Redis client | github.com/redis/go-redis/v9 |
| `go-chi/chi/v5` | HTTP router | github.com/go-chi/chi/v5 |
| `uber-go/zap` | Structured logging | go.uber.org/zap |

### Frontend (Next.js)
| Package | Purpose |
|---------|---------|
| `socket.io-client` | WebSocket client with fallbacks |
| `framer-motion` | Animations |
| `zustand` | State management |
| `react-hot-toast` | Notifications |

### Admin (React)
| Package | Purpose |
|---------|---------|
| `socket.io-client` | WebSocket client |
| `lucide-react` | Icons |
| `react-query` | Data fetching/caching |

---

## Verification Plan

### Automated Tests

1. **Backend Unit Tests**
   ```bash
   cd r:\rwoc\backend
   go test ./websocket/... -v
   ```

2. **Backend Integration Tests (require Redis)**
   ```bash
   cd r:\rwoc\backend
   go test ./websocket/... -tags=integration -v
   ```

3. **Load Testing**
   ```bash
   k6 run scripts/websocket_load_test.js --vus 50 --duration 2m
   ```

### Manual Verification

1. **Single User Flow**
   - Open admin dashboard, create a live quiz
   - Open user frontend in incognito, join the quiz
   - Admin starts quiz, verify user sees questions
   - Submit answer, verify score updates
   - Admin ends quiz, verify results display

2. **Multi-User Stress Test**
   - Open 10+ browser tabs as different teams
   - All join the same quiz simultaneously
   - Verify all receive questions at the same time
   - Submit answers from all tabs, verify no duplicates
   - Check leaderboard accuracy

3. **Reconnection Test**
   - Join a live quiz
   - Disconnect network for 5 seconds
   - Reconnect and verify state is recovered
   - Verify can continue answering questions

---

## Summary

| Phase | Duration | Deliverable |
|-------|----------|-------------|
| **Phase 1 (MVP)** | 3-4 days | Working live quiz with 50+ users |
| **Phase 2 (Enhancement)** | 2-3 days | Robust reconnection, leaderboard |
| **Phase 3 (Polish)** | 1-2 days | Error handling, monitoring |
| **Total** | ~7-9 days | Production-ready live quiz system |

> [!IMPORTANT]
> The key architectural change is moving from in-memory state to Redis-based state management with Pub/Sub for cross-instance communication. This is essential for Cloud Run's stateless, horizontally-scalable environment.
