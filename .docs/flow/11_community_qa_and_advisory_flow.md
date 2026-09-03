# 💬 Community Q&A, Developer Inquiries & Agent Advisory Flow

This document details the lifecycle, system interaction, official badge verification, email alerting, and upvoting workflows for the Builder & Agent Q&A platform.

---

## 🏛️ 1. Question Submission & Routing Workflow

Property seekers ask questions targeting a specific real estate developer or broker. The system validates target entity existence, persists the question, invalidates relevant cache namespaces, and triggers asynchronous in-app and email alerts to the developer or broker.

```mermaid
sequenceDiagram
    autonumber
    actor User as Property Seeker (Buyer/Tenant)
    participant API as Express API (/api/v1/qa)
    participant Cache as Redis Cache
    participant DB as MongoDB (Question, Builder, Agent)
    participant Notify as Notification & Email Service
    actor Recipient as Builder Owner / Agent

    User->>API: POST /api/v1/qa/questions { targetType: "builder", targetId, title, content, category }
    API->>DB: Verify Builder/Agent entity exists and load owner info
    alt Target Not Found
        DB-->>API: null
        API-->>User: 404 Not Found ("Builder not found")
    else Target Exists
        DB-->>API: Target entity document with owner details
        API->>DB: Create Question document (status: "open", answersCount: 0)
        API->>Cache: Invalidate "qa:list" and "qa:builder:<id>"
        API-->>User: 201 Created (Question created)
        par Asynchronous Alerts
            API->>Notify: Create in-app notification for Recipient
            API->>Notify: Dispatch branded HTML email (getNewQuestionReceivedEmail)
            Notify-->>Recipient: Email & Push Alert: "New question from Aarav Mehta"
        end
    end
```

---

## 🎖️ 2. Answering & Official Verification Badge Workflow

When an answer is submitted, the system checks whether the authenticated user is the target builder's verified account owner or the assigned real estate agent. If matched, the answer receives `isOfficial: true` and the question status automatically transitions from `open` to `answered`.

```mermaid
sequenceDiagram
    autonumber
    actor Responder as Builder / Agent / Community Member
    participant API as Express API (/api/v1/qa)
    participant DB as MongoDB (Question, Answer Subdocument)
    participant Cache as Redis Cache
    participant Notify as Notification & Email Service
    actor Asker as Question Author

    Responder->>API: POST /api/v1/qa/questions/:id/answers { content: "..." }
    API->>DB: Load Question & compare responder userId with target owner userId
    alt Responder == Target Owner / Agent
        Note over API: Assign isOfficial = true, authorRole = targetType
    else Responder == Community User
        Note over API: Assign isOfficial = false, authorRole = "user"
    end
    API->>DB: $push Answer into question.answers, set status = "answered", $inc answersCount
    API->>Cache: Invalidate "qa:list"
    API-->>Responder: 201 Created (Answer posted with official badge)
    par Asynchronous Alerts to Asker
        API->>Notify: Create in-app notification for Asker
        API->>Notify: Send branded email (getQuestionAnsweredEmail)
        Notify-->>Asker: "Official Answer received from Prestige Group"
    end
```

---

## ⭐ 3. Upvoting & Accepted Answer Settlement Flow

Community members and prospective buyers can upvote questions and answers. The original question author can mark the most accurate or helpful response as the accepted answer (`isAccepted: true`).

```mermaid
sequenceDiagram
    autonumber
    actor Asker as Question Author
    participant API as Express API (/api/v1/qa)
    participant DB as MongoDB (Question)
    participant Cache as Redis Cache

    Note over Asker, DB: Mark Accepted Answer
    Asker->>API: POST /api/v1/qa/questions/:id/answers/:answerId/accept
    API->>DB: Verify question.asker == userId
    alt Unauthorized
        API-->>Asker: 403 Forbidden ("Only author can accept answer")
    else Authorized
        API->>DB: Set isAccepted = true on chosen answerId, false on others
        API->>Cache: Invalidate "qa:list"
        API-->>Asker: 200 OK (Answer accepted)
    end

    Note over Asker, DB: Helpful Upvote Toggle
    Asker->>API: POST /api/v1/qa/questions/:id/helpful
    API->>DB: Check if userId in helpfulUsers array
    alt Already Voted
        API->>DB: $pull userId, $inc helpfulCount by -1
        API-->>Asker: 200 OK { hasVoted: false, helpfulCount }
    else First Vote
        API->>DB: $push userId, $inc helpfulCount by +1
        API-->>Asker: 200 OK { hasVoted: true, helpfulCount }
    end
```

---

## 📌 4. Builder & Agent FAQ Pinning Workflow

Developers and agents can curate frequently asked questions on their public directory page. Pinned questions are always sorted first in the Q&A list.

- **Endpoint**: `PATCH /api/v1/qa/questions/:id/pin`
- **Body**: `{ "isPinned": true }`
- **Security Check**: Only the target builder's owner, the target agent, or platform administrators can pin or unpin questions. Non-owners receive `403 Forbidden`.
