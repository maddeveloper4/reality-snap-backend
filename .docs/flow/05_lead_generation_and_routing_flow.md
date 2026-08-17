# 🎯 Lead Generation, Routing & Marketplace Flow

This document describes how property and project buyer inquiries are captured, rate-limited, assigned to listing owners / builders, and how general marketplace leads are monetized and unlocked via active paid subscriptions.

---

## 🔀 1. Lead Processing Pipeline Sequence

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
    else General Marketplace Lead
        API->>DB: Set isMarketplaceEligible = true, assignedTo = null
    end
    API->>DB: Create Lead Document (assignedTo: ownerId, status: 'new')
    opt Direct Assigned Lead
        API->>Notification: Trigger real-time Socket notification to assigned user
        Notification-->>API: Notification delivered to `user:ownerId`
        API->>Email: Send asynchronous Lead Notification Email to assigned user
        API->>SMS: Send Instant SMS Alert to assigned user (if phone provided)
    end
    API-->>Buyer: HTTP 201 Created ("Inquiry submitted successfully")
```

---

## 🛒 2. Lead Marketplace Unlock Sequence (Subscription Guarded)

```mermaid
sequenceDiagram
    autonumber
    actor Agent as Real Estate Agent / Builder
    participant API as Lead Controller & Service
    participant SubDB as MongoDB (Subscription)
    participant LeadDB as MongoDB (Lead)
    participant TxDB as MongoDB (Transaction)

    Agent->>API: GET /api/v1/leads/marketplace?city=Hyderabad
    API->>LeadDB: Query leads (isMarketplaceEligible=true, isPurchased=false)
    LeadDB-->>API: Leads array
    API->>API: Mask PII (phone: +91 98******10, email: jo***@***.com)
    API-->>Agent: 200 OK (Masked Marketplace Leads)

    Agent->>API: POST /api/v1/leads/marketplace/:id/purchase
    API->>SubDB: Verify active subscription (status='active', endDate > now)
    alt No Active Subscription
        SubDB-->>API: Null / Expired
        API-->>Agent: 403 Forbidden ("Active paid subscription required")
    else Active Subscription Verified
        SubDB-->>API: Active Subscription (Silver, Gold, or Platinum)
        API->>LeadDB: Atomically mark isPurchased=true, purchasedBy=agentId, assignedTo=agentId
        LeadDB-->>API: Updated Lead
        API->>TxDB: Record transaction audit (purpose='lead_purchase', status='success')
        API-->>Agent: 200 OK (Unmasked Contact: Name, Phone, Email)
    end
```

---

## 📋 3. Lead Routing & Ownership Model

1. **Property Inquiries (`input.property`)**:
   - Assigns `lead.assignedTo = property.owner`.
   - Auto-derives `city` and `locality` from property address.

2. **Project Inquiries (`input.project`)**:
   - Assigns `lead.assignedTo = project.builder.owner`.
   - Auto-derives `city` and `locality` from project address.

3. **Pipeline Management & IDOR Security**:
   - Only the assigned owner (`lead.assignedTo == userId`), the verified purchaser (`lead.purchasedBy == userId`), the inquirer (`lead.buyer == userId`), or an `admin` can view lead details, update pipeline status, or delete leads.
