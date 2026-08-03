# Reality-Snap Security & RBAC Guide

This document defines the security architecture, authorization matrix, middleware configurations, and vulnerability defense standards implemented in the **Reality-Snap Backend API**.

---

## 🛡️ Role-Based Access Control (RBAC) Matrix

The system implements an **8-tier Role-Based Access Control (RBAC)** hierarchy guarded by the `protect` and `authorize(...roles)` middlewares (`src/middleware/auth.js`).

| Permission / Action | Buyer | Agent | Owner | Builder | Vendor | Content Manager | Moderator | Admin |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Browse & Search Listings** | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Save Favorite Listings** | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Submit Property Leads** | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Place Auction Bids** | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Post Agent/Builder Reviews**| ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ |
| **Create Property Listings** | ❌ | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ | ✅ |
| **Upgrade Listing Tiers** | ❌ | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ | ✅ |
| **Manage Multi-Unit Projects**| ❌ | ❌ | ❌ | ✅ | ❌ | ❌ | ❌ | ✅ |
| **Manage Vendor Services** | ❌ | ❌ | ❌ | ❌ | ✅ | ❌ | ❌ | ✅ |
| **Publish Magazine Articles** | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ | ❌ | ✅ |
| **Verify / Reject Listings** | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ | ✅ |
| **Manage Users & Assign Roles**| ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ |

---

## 🔒 Authentication & JWT Lifecycle

### Token Header Standard
Requests to protected endpoints must attach an HTTP Authorization header containing a valid Bearer token:
```http
Authorization: Bearer <jwt_access_token>
```
Alternatively, tokens are accepted from the HTTP-Only cookie `token` set during authentication.

### Token Verification Middleware (`src/middleware/auth.js`)
```javascript
// Protect Middleware Execution Order
1. Extract token from req.headers.authorization OR req.cookies.token
2. Verify token signature via jwt.verify(token, process.env.JWT_SECRET)
3. Fetch user from DB by payload ID: User.findById(decoded.id)
4. Check if user still exists & is active
5. Attach user object to req.user and proceed
```

---

## 🚧 Middleware & Threat Defense Configurations

```mermaid
flowchart TD
    Req[Incoming HTTP Request] --> Helmet[Helmet.js - Secure HTTP Headers]
    Helmet --> CORS[CORS - Origin Whitelisting]
    CORS --> RateLimit[Rate Limiters - IP & Account Throttling]
    RateLimit --> MongoSanitize[MongoSanitize - Anti NoSQL Injection]
    MongoSanitize --> HPP[HPP - Anti Parameter Pollution]
    HPP --> Controller[Route Handler]
```

### 1. Helmet HTTP Headers (`helmet()`)
Sets secure HTTP response headers to protect against Cross-Site Scripting (XSS), clickjacking, and MIME-type sniffing.

### 2. CORS Whitelisting (`cors()`)
Strictly restricts cross-origin resource sharing to origins specified in environment variables:
- `process.env.FRONTEND_URL`
- `process.env.ADMIN_URL`

### 3. NoSQL Injection Prevention (`express-mongo-sanitize`)
Strips prohibited characters (e.g. `$` and `.`) from user input payloads (`req.body`, `req.query`, `req.params`) to prevent MongoDB operator injection attacks.

### 4. HTTP Parameter Pollution (`hpp`)
Prevents HTTP Parameter Pollution attacks by ensuring array query parameter manipulation does not break router validation logic.

### 5. Dual-Layer Rate Limiting (`express-rate-limit`)

- **Global API Rate Limiter (`/api/`):**  
  Window: 15 minutes | Max Allowed: 200 requests per IP address.
- **Credential Protection Limiter (`/api/v1/auth/login`, `/register`, etc.):**  
  Window: 15 minutes | Max Failures Allowed: 10 failed attempts.  
  *Keying Strategy:* Keys combination of IP (IPv6 `/64` prefix collapsed) + target email to prevent single-attacker IP lockout across shared corporate NATs.

---

## 🚨 Vulnerability Remediation Guidelines

All code modifications must strictly adhere to the security remediations outlined in [`BACKEND_AUDIT_REPORT.md`](file:///d:/Workspace/MAD/Reality-Snap/server/BACKEND_AUDIT_REPORT.md):

1. **Strict Registration Role Whitelisting:**  
   Public registration (`POST /api/v1/auth/register`) must restrict role assignment to `['buyer', 'agent', 'owner', 'vendor', 'builder']`. Administrative roles (`admin`, `moderator`, `content_manager`) must require explicit admin approval.
2. **Server-Side Price Calculation:**  
   Order creation (`POST /api/v1/payments/create-order`) must compute amounts on the server side based on internal tier pricing maps rather than trusting client-supplied values.
3. **Razorpay Webhook HMAC Validation:**  
   Webhook verification must calculate HMAC SHA256 signatures against raw request body buffers (`express.raw({ type: 'application/json' })`) to prevent hash mismatches caused by JSON key re-ordering.
4. **ReDoS & Regular Expression Escaping:**  
   Dynamic regex searches across property filters must pass strings through `escapeRegExp(str)` before instantiating `new RegExp()` instances.
5. **Cryptographically Secure OTP Generation:**  
   Password reset and phone verification OTPs must be generated via `crypto.randomInt(100000, 1000000)` instead of `Math.random()`.
