# 🎯 Lead Generation & Routing Flow

This document describes how property and project buyer inquiries are captured, rate-limited, assigned to listing owners / builders, and processed through email/SMS notification pipelines.

---

## 🔀 Lead Processing Pipeline Sequence

```mermaid
sequenceDiagram
    autonumber
    actor Buyer
    participant RateLimiter as Lead Rate Limiter
    participant API as Lead Controller & Service
    participant DB as MongoDB (Lead / Property / Project)
    participant Notification as Notification & Gateway
    participant Email as SendGrid / Email Service
    participant SMS as Twilio / SMS Service

    Buyer->>RateLimiter: POST /api/v1/leads { property or project, name, email, phone, message }
    RateLimiter->>RateLimiter: Check IP threshold (<20 req / hour)
    RateLimiter-->>API: Pass request
    alt Inquiry on Property
        API->>DB: Query Property to resolve owner ID (Agent / Seller)
    else Inquiry on Project
        API->>DB: Query Project & populate Builder to resolve builder owner ID
    end
    API->>DB: Create Lead Document (assignedTo: ownerId, status: 'new')
    API->>Notification: Trigger real-time Socket notification to assigned user
    Notification-->>API: Notification delivered to `user:ownerId`
    API->>Email: Send asynchronous Lead Notification Email to assigned user
    API->>SMS: Send Instant SMS Alert to assigned user (if phone provided)
    API-->>Buyer: HTTP 201 Created ("Inquiry submitted successfully")
```

---

## 📋 Lead Routing Logic

1. **Property Inquiries (`input.property`)**:
   - The system retrieves the target `Property` document.
   - Assigns `lead.assignedTo = property.owner`.

2. **Project Inquiries (`input.project`)**:
   - The system retrieves the target `Project` document and populates its associated `Builder`.
   - Assigns `lead.assignedTo = project.builder.owner` (the registered user owning the developer profile).

3. **Pipeline Management**:
   - Only the assigned owner (`lead.assignedTo == userId`) or an `admin` can update the lead's pipeline status (`new` ➔ `contacted` ➔ `qualified` ➔ `converted` ➔ `lost`).
