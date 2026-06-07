# Campus Notification System Design

## Stage 1: REST API Design & Contract

### Base URL: `/api/v1`

### 1. Get All Notifications
**GET** `/notifications`

**Query Parameters:**
- `page` (integer, default: 1): Page number
- `limit` (integer, default: 10): Items per page
- `notification_type` (string, optional): Filter by `Event`, `Result`, or `Placement`
- `unread_only` (boolean, optional): Filter for unread notifications only

**Response (200 OK):**
```json
{
  "data": [
    {
      "id": "uuid",
      "student_id": "1001",
      "type": "Placement",
      "message": "Interview scheduled with Affordmed.",
      "is_read": false,
      "created_at": "2026-06-07T10:00:00Z"
    }
  ],
  "meta": {
    "current_page": 1,
    "total_pages": 5,
    "total_count": 45
  }
}
```

### 2. Mark Notification as Read
**PUT** `/notifications/{id}/read`

**Response (200 OK):**
```json
{
  "success": true,
  "message": "Notification marked as read"
}
```

### 3. Get Unread Count
**GET** `/notifications/unread/count`

**Response (200 OK):**
```json
{
  "count": 5
}
```

### Real-Time Delivery (WebSocket/SSE)
For real-time delivery, Server-Sent Events (SSE) or WebSockets can be used. Since notifications are mostly unidirectional (Server -> Client), SSE is a lighter and suitable alternative.
- **Endpoint:** `GET /notifications/stream`
- **Format:** `text/event-stream`

---

## Stage 2: Database Design

### Choice of Database
**PostgreSQL** is recommended due to:
1. **ACID Compliance**: Ensuring data integrity for critical notifications (like Placements).
2. **Advanced Indexing**: Support for BRIN, GIN, and partial indexes.
3. **JSONB Support**: For storing flexible notification metadata if needed.

### Schema

#### Table: `students`
- `id` (VARCHAR/UUID, Primary Key)
- `name` (VARCHAR)
- `email` (VARCHAR, Unique)

#### Table: `notifications`
- `id` (UUID, Primary Key)
- `student_id` (VARCHAR, Foreign Key to students)
- `type` (ENUM: 'Event', 'Result', 'Placement')
- `message` (TEXT)
- `is_read` (BOOLEAN, Default: false)
- `created_at` (TIMESTAMP, Default: NOW())

### SQL Queries

**1. Create Table:**
```sql
CREATE TYPE notif_type AS ENUM ('Event', 'Result', 'Placement');

CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id VARCHAR REFERENCES students(id),
    type notif_type NOT NULL,
    message TEXT NOT NULL,
    is_read BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

**2. Insert Notification:**
```sql
INSERT INTO notifications (student_id, type, message) 
VALUES ('1001', 'Event', 'Tech Talk at 5PM');
```

**3. Get Notifications for Student:**
```sql
SELECT * FROM notifications 
WHERE student_id = '1001' 
ORDER BY created_at DESC 
LIMIT 10 OFFSET 0;
```

---

## Stage 3: Query Optimization

### Analysis of the Slow Query
**Original Query:**
```sql
SELECT * FROM notifications
WHERE student_id = 1001 AND isRead = false
ORDER BY createdAt ASC;
```
**Why it is slow:**
1. **No Indexing:** Searching through 5,000,000 rows without an index results in a sequential scan (O(N) complexity).
2. **Sorting Overhead:** Sorting millions of unsorted rows in memory takes significant time.

### Solution
Create a composite index tailored for this query:
```sql
CREATE INDEX idx_student_unread_created 
ON notifications(student_id, is_read, created_at DESC);
```

### Why not index every column?
1. **Write Penalty:** Every `INSERT`/`UPDATE` requires updating all indexes, slowing down bulk insertions.
2. **Storage:** Indexes consume significant disk space.
3. **Planner Confusion:** Too many indexes can cause the query planner to make sub-optimal execution plans.

### Query for Placement Notifications in last 7 days:
```sql
SELECT * FROM notifications 
WHERE type = 'Placement' 
  AND created_at >= NOW() - INTERVAL '7 days';
```

---

## Stage 4: Performance Optimization

When fetching notifications on every page load overloads the database, implement these strategies:

### 1. Caching Layer (Redis)
- **Concept:** Cache the unread count and the first page of notifications for each active user.
- **Tradeoff:** Faster reads, but requires cache invalidation logic on writes (eventual consistency).

### 2. Read Replicas
- **Concept:** Route all `SELECT` queries to read-replica databases, reserving the primary DB for writes.
- **Tradeoff:** Slight replication lag means a user might briefly not see a notification they just received.

### 3. Connection Pooling
- **Concept:** Use PgBouncer to manage database connections instead of creating a new TCP connection per request.
- **Tradeoff:** Minimal downsides, standard best practice for Node/Postgres architectures.

---

## Stage 5: Bulk Notification Redesign

### Current Shortcomings
```python
function notify_all(student_ids: array, message: string):
    for student_id in student_ids:
        send_email(student_id, message) # calls Email API
        save_to_db(student_id, message) # DB insert
        push_to_app(student_id, message) 
```
**Shortcomings observed:**
1. **Synchronous Execution:** A slow Email API will block the entire loop. 50,000 users will take hours.
2. **Partial Failure:** If it fails at user 200, the loop breaks, and 49,800 users don't get the notification.
3. **No Retries:** Transient network errors drop the notification forever.

### Should DB save and Email happen together?
**No.** Saving to the database is the source of truth and should be fast. Email is a third-party I/O operation and is prone to latency and rate limits. They should be decoupled using an event queue.

### Revised Architecture (Message Queues)
Use a message broker like RabbitMQ or Kafka.

**Revised Pseudocode:**
```python
# Producer Service (Fast)
function notify_all(student_ids, message):
    # Batch insert to DB for extreme speed
    save_to_db_bulk(student_ids, message)
    
    # Push lightweight events to message queue
    for batch in chunk(student_ids, 500):
        MessageQueue.publish('send_emails', { batch, message })
        MessageQueue.publish('push_notifications', { batch, message })

# Consumer Service (Worker - runs asynchronously)
function process_email_queue(event):
    try:
        send_email_bulk(event.batch, event.message)
    except TransientError:
        MessageQueue.retry_later(event)
```

---

## Stage 6: Priority Mode Inbox

**Algorithm:**
To find the top 10 priority notifications dynamically without heavy sorting:
1. Define weights: `Placement = 3`, `Result = 2`, `Event = 1`
2. Define score formula: `Score = Weight / (1 + Hours_Since_Creation)`
3. Maintain a **Min-Heap (Priority Queue)** of size `N=10` in memory.
4. As notifications stream in or are read from the DB, compute the score.
5. If the heap has < 10 items, insert. If the new score > heap's minimum score, pop the minimum and insert the new one.

**Complexity:** `O(N * log k)` where `N` is total notifications and `k=10`. This is highly efficient.

```javascript
// Pseudo-implementation for Top 10 Priority
class PriorityInbox {
  constructor() {
    this.weights = { 'Placement': 3, 'Result': 2, 'Event': 1 };
  }

  calculateScore(notification) {
    const weight = this.weights[notification.type] || 0;
    const hoursOld = (Date.now() - new Date(notification.timestamp).getTime()) / 3600000;
    return weight / (1 + hoursOld);
  }

  getTop10(notifications) {
    // In JS, sort is fast enough for small arrays, but for large arrays 
    // a MinHeap implementation is better.
    const scored = notifications.map(n => ({
      ...n,
      score: this.calculateScore(n)
    }));
    
    return scored.sort((a, b) => b.score - a.score).slice(0, 10);
  }
}
```
