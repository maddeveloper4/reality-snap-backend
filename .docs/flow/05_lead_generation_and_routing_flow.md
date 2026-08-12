# 🎯 Lead Generation & Routing Flow

This document describes how property buyer inquiries are captured, rate-limited, assigned to listing agents, and processed through email/SMS notification pipelines.

---

## 🔀 Lead Processing Pipeline Sequence

```mermaid
sequenceDiagram
    autonumber
    actor Buyer
    participant RateLimiter as Lead Rate Limiter
    participant API as Lead Controller & Service
    participant DB as MongoDB (Lead Model)
    participant Notification as Notification & Gateway
    participant Email as SendGrid / Email Service
    participant SMS as Twilio / SMS Service

    Buyer->>RateLimiter: POST /api/v1/leads { propertyId, message }
    RateLimiter->>RateLimiter: Check IP threshold (<5 req / 10 min)
    RateLimiter-->>API: Pass request
    API->>DB: Query property to resolve assigned Agent/Builder ID
    API->>DB: Create Lead Document (status: 'new')
    API->>Notification: Trigger real-time Socket notification to Agent
    Notification-->>API: Notification delivered to `user:agentId`
    API->>Email: Send asynchronous Lead Notification Email to Agent
    API->>SMS: Send Instant SMS Alert to Agent (if enabled)
    API-->>Buyer: HTTP 201 Created ("Inquiry submitted successfully")
```
