# 📊 Advertisement, Lead Marketplace & Monetization Flow Specification

This document details the lifecycle, system interaction, and event flows for platform advertising, impression beaconing, lead marketplace purchasing, and recurring subscription monetization.

---

## 🏛️ 1. Banner Advertisement Serving, Impression Beaconing & Click Tracking Flow

Advertisers (Agents, Builders, Vendors) create placement-targeted ad campaigns (`hero_banner`, `search_sidebar`, `mobile_interstitial`, `locality_top`). Active ads are cached in Redis to minimize database load, while impression beacons and clicks are recorded asynchronously.

```mermaid
sequenceDiagram
    autonumber
    actor Client as Frontend / Mobile App
    participant Server as Express REST API
    participant Cache as Redis Cache
    participant DB as MongoDB (Advertisement)

    Note over Client, DB: Banner Ad Display & Caching
    Client->>Server: GET /api/v1/ads/active?placement=hero_banner
    Server->>Cache: GET ad:active:hero_banner
    alt Cache Hit
        Cache-->>Server: Return cached active ads JSON
    else Cache Miss
        Server->>DB: Find active ads (status='active', startDate <= now <= endDate)
        DB-->>Server: Return active ads documents
        Server->>Cache: SETEX ad:active:hero_banner 120s JSON
    end
    Server-->>Client: 200 OK (Active Ads List)

    Note over Client, DB: Viewport Impression Tracking (Decoupled from Cache)
    Client->>Server: POST /api/v1/ads/:id/impression (or /ads/impressions/batch)
    Server->>DB: $inc impressions count by 1
    DB-->>Server: Updated impression metric
    Server-->>Client: 200 OK

    Note over Client, DB: Click Recording & Redirection
    Client->>Server: POST /api/v1/ads/:id/click
    Server->>DB: $inc clicks count by 1
    DB-->>Server: Updated Ad document
    Server-->>Client: 200 OK { targetUrl: "https://..." }
```

---

## 📈 2. Campaign Analytics & CTR Formula

- **Click-Through Rate (CTR)**:
  $$\text{CTR (\%)} = \left( \frac{\text{Total Clicks}}{\text{Total Impressions}} \right) \times 100$$
- **IDOR Protection**:
  - `GET /api/v1/ads/:id/analytics`, `PATCH /api/v1/ads/:id/status`, and `DELETE /api/v1/ads/:id` verify `ad.advertiser == userId` or `userRole === 'admin'`. Non-owners receive `403 Forbidden`.

---

## 🎯 3. Unassigned Lead Marketplace Unlock Flow

General property inquiries submitted without a specific agent are directed to the Lead Marketplace. Phone numbers and email addresses remain masked (`A*** J***`, `+91 9876XXXXXX`) until an agent purchases the lead.

```mermaid
sequenceDiagram
    autonumber
    actor Buyer as Buyer / User
    actor Agent as Real Estate Agent
    participant Server as Express REST API
    participant DB as MongoDB (Lead)
    participant Payment as Razorpay / Credits

    Buyer->>Server: POST /api/v1/leads (General Inquiry)
    Server->>DB: Save Lead (recipient=null, isMarketplace=true, maskedContact=true)
    
    Agent->>Server: GET /api/v1/leads/marketplace
    Server->>DB: Query unassigned leads
    DB-->>Server: Return masked leads list
    Server-->>Client: 200 OK (Masked Leads List)

    Agent->>Server: POST /api/v1/leads/marketplace/:id/purchase
    Server->>Payment: Verify lead credit balance / order
    Payment-->>Server: Payment Verified
    Server->>DB: Update lead (purchasedBy=agentId, unmaskContact=true)
    Server-->>Agent: 200 OK (Unmasked Contact: Phone & Email)
```

---

## 💳 4. Agent & Builder Subscription Monetization Flow

Agents and Builders upgrade to recurring subscription plans (`agent_pro`, `builder_unlimited`) to unlock higher listing limits, verified badges, and priority search ranking.

```mermaid
sequenceDiagram
    autonumber
    actor Agent as Agent / Builder
    participant Server as Express REST API
    participant Gateway as Razorpay Payment Gateway
    participant DB as MongoDB (Subscription & User)

    Agent->>Server: POST /api/v1/payments/create-order { planCode: "agent_pro" }
    Server->>Gateway: Create Order (Amount: ₹2999)
    Gateway-->>Server: Order Object (order_N12345)
    Server-->>Agent: 200 OK { orderId, keyId }

    Agent->>Gateway: Complete Checkout (Card/UPI)
    Gateway-->>Agent: Checkout Successful (payment_id, signature)

    Agent->>Server: POST /api/v1/payments/verify { orderId, paymentId, signature }
    Server->>Server: Calculate HMAC-SHA256 signature
    alt Signature Valid
        Server->>DB: Upsert Subscription document & update User (listingLimit=50, isVerified=true)
        Server-->>Agent: 200 OK (Subscription Activated)
    else Signature Invalid
        Server-->>Agent: 400 Bad Request (Invalid Payment Signature)
    end
```
