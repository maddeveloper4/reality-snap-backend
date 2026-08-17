# 🔐 Authentication & Role-Based Authorization Flow

This document details the dual-token JWT security model, session persistence, cookie storage policies, and Role-Based Access Control (RBAC) enforcement.

---

## 🔑 Dual-Token Rotation Sequence

```mermaid
sequenceDiagram
    autonumber
    actor Client
    participant API as Server (/api/v1/auth)
    participant SessionDB as Session Store (MongoDB)
    participant Redis as Redis Cache

    Note over Client,API: Login Sequence
    Client->>API: POST /login { email, password }
    API->>API: Verify Bcrypt password hash
    API->>SessionDB: Create Session Document
    API->>Redis: Cache active user session token
    API-->>Client: HTTP 200 OK + Body: { accessToken } + Cookie: refreshToken (HttpOnly, Secure)

    Note over Client,API: Token Expiration & Refresh Sequence
    Client->>API: GET /api/v1/properties/my-listings (Header: Bearer ExpiredToken)
    API-->>Client: HTTP 401 Unauthorized (TokenExpiredError)
    Client->>API: POST /api/v1/auth/refresh (Cookie: refreshToken)
    API->>API: Verify refreshToken signature & check revocation list
    API-->>Client: HTTP 200 OK + Body: { accessToken: newJwtToken }
    Client->>API: Retry GET /api/v1/properties/my-listings (Header: Bearer newJwtToken)
    API-->>Client: HTTP 200 OK
```

---

## 🛡️ Role-Based Access Control Matrix

```mermaid
graph TD
    UserReq[Incoming Request] --> AuthCheck{Is Authenticated?}
    AuthCheck -- No --> Reject401[HTTP 401 Unauthorized]
    AuthCheck -- Yes --> RoleCheck{User Role Allowed?}
    
    RoleCheck -- Guest/Public --> PublicRoutes[Public Endpoints: /properties, /health, /content]
    RoleCheck -- Buyer --> BuyerRoutes[Buyer Actions: Save property, Submit Lead, Place Auction Bid]
    RoleCheck -- Agent/Builder --> SellerRoutes[Seller Actions: Create/Update Listings, View Lead Pipeline]
    RoleCheck -- Admin --> AdminRoutes[Admin Endpoints: /admin/*, Moderation, User Bans, Audits]
    
    RoleCheck -- Insufficient Permission --> Reject403[HTTP 403 Forbidden]
```
