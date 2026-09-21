# Reality Snap REST & WebSocket API Documentation

This directory contains complete technical documentation for all HTTP REST endpoints and Socket.io gateway events exposed by the Reality Snap backend server.

---

## 🌐 API Overview

- **Base URL**: `http://localhost:5001/api/v1` (Production: `https://api.realitysnap.com/api/v1`)
- **Protocol**: HTTP/1.1 & HTTPS (Socket.io over WSS)
- **Data Format**: `application/json`
- **Default Port**: `5001`

---

## 🔑 Authentication Scheme

The API utilizes a dual-token JWT authentication architecture:

1. **Access Token**: Short-lived JWT (15 minutes by default). Passed in `Authorization` header:
   ```http
   Authorization: Bearer <access_token>
   ```
2. **Refresh Token**: Long-lived JWT (7 days). Passed in request body `/api/v1/auth/refresh` or stored in an `HttpOnly`, `SameSite=Lax`, `Secure` cookie named `refreshToken`.
3. **Session Management**: Session tokens are indexed in MongoDB (`Session` model) and cached in Redis.

---

## 📬 Standard Response Format

All API endpoints return JSON conforming to the `ApiResponse<T>` contract:

### Success Response (`200 OK`, `201 Created`)
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Operation completed successfully",
  "data": { ... },
  "meta": {
    "page": 1,
    "limit": 10,
    "total": 45,
    "totalPages": 5
  }
}
```

### Error Response (`400`, `401`, `403`, `404`, `429`, `500`)
```json
{
  "success": false,
  "statusCode": 400,
  "message": "Validation error",
  "errors": [
    {
      "field": "email",
      "message": "Invalid email address format"
    }
  ]
}
```

---

## 🛡️ Security & Rate Limiting

- **Global Rate Limiter**: 100 requests per 15-minute window per IP.
- **Auth Endpoint Rate Limiter**: 15 attempts per 15-minute window.
- **OTP Rate Limiter**: 5 requests per 15-minute window.
- **Write Endpoint Rate Limiter**: 30 requests per minute.
- **Lead Endpoint Rate Limiter**: 20 requests per hour per IP.

---

## 📁 API Module Index

| # | Module | Route Prefix | Key Functionality | Documentation File |
|---|---|---|---|---|
| 01 | **Health** | `/health` | Health Check & System Diagnostics | [01_health_api.md](file:///e:/Workspace/MAD/Reality-Snap/server/.docs/api/01_health_api.md) |
| 02 | **Auth** | `/auth` | Login, Register, Refresh, Sessions, OTP, Passwords | [02_auth_api.md](file:///e:/Workspace/MAD/Reality-Snap/server/.docs/api/02_auth_api.md) |
| 03 | **User** | `/users` | Profile, Favorites, Addresses, Preferences, KYC | [03_user_api.md](file:///e:/Workspace/MAD/Reality-Snap/server/.docs/api/03_user_api.md) |
| 04 | **Property** | `/properties` | Full CRUD Listings, Map Bounding, Compare, Locality Stats | [04_property_api.md](file:///e:/Workspace/MAD/Reality-Snap/server/.docs/api/04_property_api.md) |
| 05 | **Builder** | `/builders` | Builder Catalog, Verification Badges | [05_builder_api.md](file:///e:/Workspace/MAD/Reality-Snap/server/.docs/api/05_builder_api.md) |
| 06 | **Project** | `/projects` | Real Estate Developments & Tower Floor Plans | [06_project_api.md](file:///e:/Workspace/MAD/Reality-Snap/server/.docs/api/06_project_api.md) |
| 07 | **Vendor** | `/vendors` | Service Vendor Directory & Ratings | [07_vendor_api.md](file:///e:/Workspace/MAD/Reality-Snap/server/.docs/api/07_vendor_api.md) |
| 08 | **Agent** | `/agents` | Agent Directory, Verification & Listings | [08_agent_api.md](file:///e:/Workspace/MAD/Reality-Snap/server/.docs/api/08_agent_api.md) |
| 09 | **Lead** | `/leads` | Property Inquiries, Lead Pipeline, Marketplace | [09_lead_api.md](file:///e:/Workspace/MAD/Reality-Snap/server/.docs/api/09_lead_api.md) |
| 10 | **Auction** | `/auctions` | Real-time Property Bidding & Registrations | [10_auction_api.md](file:///e:/Workspace/MAD/Reality-Snap/server/.docs/api/10_auction_api.md) |
| 11 | **Payment** | `/payments` | Gateway Orders, Subscriptions & Listing Upgrades | [11_payment_api.md](file:///e:/Workspace/MAD/Reality-Snap/server/.docs/api/11_payment_api.md) |
| 12 | **Review** | `/reviews` | Property/Agent Reviews & Ratings | [12_review_api.md](file:///e:/Workspace/MAD/Reality-Snap/server/.docs/api/12_review_api.md) |
| 13 | **Content** | `/content` | CMS Articles, Locality Suggestions | [13_content_api.md](file:///e:/Workspace/MAD/Reality-Snap/server/.docs/api/13_content_api.md) |
| 14 | **Notification** | `/notifications` | User In-App & FCM Push Notifications | [14_notification_api.md](file:///e:/Workspace/MAD/Reality-Snap/server/.docs/api/14_notification_api.md) |
| 15 | **Admin** | `/admin` | Entity CRUD (`/entities/:type`), Moderation Queue, KYC Verification, Audits | [15_admin_api.md](file:///e:/Workspace/MAD/Reality-Snap/server/.docs/api/15_admin_api.md) |
| 16 | **AI** | `/ai` | AI Valuation, Predictions, Staging & Recommendations | [16_ai_api.md](file:///e:/Workspace/MAD/Reality-Snap/server/.docs/api/16_ai_api.md) |
| 17 | **Search** | `/search` | Global Search, Autocomplete & Saved Searches | [17_search_api.md](file:///e:/Workspace/MAD/Reality-Snap/server/.docs/api/17_search_api.md) |
| 18 | **Analytics** | `/analytics` | Dashboard Performance & Analytics | [18_analytics_api.md](file:///e:/Workspace/MAD/Reality-Snap/server/.docs/api/18_analytics_api.md) |
| 19 | **Upload** | `/uploads` | File & Media Upload Services | [19_upload_api.md](file:///e:/Workspace/MAD/Reality-Snap/server/.docs/api/19_upload_api.md) |
| 20 | **Newsletter** | `/newsletter` | Email Subscriptions & Preferences | [20_newsletter_api.md](file:///e:/Workspace/MAD/Reality-Snap/server/.docs/api/20_newsletter_api.md) |
| 21 | **Support** | `/support` | Help Center Tickets & Complaints | [21_support_api.md](file:///e:/Workspace/MAD/Reality-Snap/server/.docs/api/21_support_api.md) |
| 22 | **Chat** | `/chat` | Chat Threads & HTTP Message History | [22_chat_api.md](file:///e:/Workspace/MAD/Reality-Snap/server/.docs/api/22_chat_api.md) |
| 23 | **WebSocket** | `Socket.io Gateway` | Real-time Chat, Auctions & Push Notifications | [23_websocket_api.md](file:///e:/Workspace/MAD/Reality-Snap/server/.docs/api/23_websocket_api.md) |
| 24 | **Ad & Monetization** | `/ads` | Banner Ads, Placement Slot Serving & Click Tracking | [24_ad_api.md](file:///e:/Workspace/MAD/Reality-Snap/server/.docs/api/24_ad_api.md) |
| 25 | **Backup & Disaster Recovery** | `/admin/backups` (alias `/backups`) | Database Snapshots, S3 Archives, Streaming Downloads & Point-in-time Restore | [25_backup_api.md](file:///e:/Workspace/MAD/Reality-Snap/server/.docs/api/25_backup_api.md) |
| 26 | **Q&A Community (Builder & Agent)** | `/qa` | Direct Builder/Agent Inquiries, Verified Answers, Helpful Upvotes & FAQs | [26_qa_api.md](file:///e:/Workspace/MAD/Reality-Snap/server/.docs/api/26_qa_api.md) |
| 27 | **Dynamic Roles & RBAC** | `/roles` (alias `/admin/roles`) | Custom Roles, Granular `<resource>:<action>` Permission Matrix & Staff Role Assignments | [27_role_api.md](file:///e:/Workspace/MAD/Reality-Snap/server/.docs/api/27_role_api.md) |

