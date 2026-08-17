# 🔐 Authentication & Role-Based Authorization Flow

This document details the dual-token JWT security model, session persistence, cookie storage policies, privilege escalation guards, and Role-Based Access Control (RBAC) enforcement.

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

### Public Registration Whitelist vs Admin Provisioning
- **Public Register Whitelist**: `['buyer', 'agent', 'owner', 'builder', 'vendor']`
- **Security Rule**: The role `'admin'` is strictly rejected on the public registration endpoint (`/api/v1/auth/register`) to prevent privilege escalation. Administrator accounts can only be provisioned through secure internal seeder scripts or super-admin protected routes.

```mermaid
graph TD
    UserReq[Incoming Request] --> AuthCheck{Is Authenticated?}
    AuthCheck -- No --> PublicCheck{Public Endpoint?}
    PublicCheck -- Yes --> PublicRoutes[Public Catalog: /properties, /projects, /builders, /health]
    PublicCheck -- No --> Reject401[HTTP 401 Unauthorized]
    
    AuthCheck -- Yes --> RoleCheck{Role & Ownership Evaluation}
    
    RoleCheck -- Authenticated User (Buyer/Owner/Agent/Builder) --> UserActions[Post/Edit Property, Manage My Listings, Inquire Lead, Bid on Auction]
    RoleCheck -- Vendor --> VendorActions[Manage Vendor Profile, Services & Quotes]
    RoleCheck -- Admin --> AdminActions[Admin Control: /admin/*, Entity CRUD, Moderation, User Bans, Audits]
    
    RoleCheck -- Unauthorized Access / Not Owner --> Reject403[HTTP 403 Forbidden]
```
