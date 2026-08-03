# Reality-Snap API Endpoint Reference Catalog

This document provides a comprehensive specification of all **21 REST API route modules** in the Reality-Snap backend.

---

## 📋 Global Request Standards

- **Base URL:** `http://localhost:5000/api/v1`
- **Content-Type:** `application/json`
- **Authentication Header:** `Authorization: Bearer <jwt_token>`
- **Global Error Schema:**
```json
{
  "success": false,
  "message": "Detailed error message string",
  "stack": "Stack trace (development environment only)"
}
```

---

## 🔐 1. Authentication (`/api/v1/auth`)

| Endpoint | Method | Auth Required | Allowed Roles | Description |
| :--- | :---: | :---: | :--- | :--- |
| `/auth/register` | `POST` | ❌ No | Public | Register new user account. |
| `/auth/login` | `POST` | ❌ No | Public | Authenticate user & issue JWT token. |
| `/auth/logout` | `POST` | 🔑 Yes | All | Clear authentication token cookie. |
| `/auth/me` | `GET` | 🔑 Yes | All | Get current logged-in user profile. |
| `/auth/forgot-password` | `POST` | ❌ No | Public | Send password reset link/OTP email. |
| `/auth/reset-password/:token` | `POST` | ❌ No | Public | Reset account password using token. |
| `/auth/update-password` | `PUT` | 🔑 Yes | All | Update user password. |

---

## 👤 2. User Management (`/api/v1/users`)

| Endpoint | Method | Auth Required | Allowed Roles | Description |
| :--- | :---: | :---: | :--- | :--- |
| `/users/profile` | `GET` | 🔑 Yes | All | Fetch user details and saved properties. |
| `/users/profile` | `PUT` | 🔑 Yes | All | Update profile details (name, phone, avatar). |
| `/users/saved-properties` | `GET` | 🔑 Yes | All | List user's saved/favorite properties. |
| `/users/saved-properties/:propertyId` | `POST` | 🔑 Yes | All | Save property to favorites list. |
| `/users/saved-properties/:propertyId` | `DELETE` | 🔑 Yes | All | Remove property from favorites list. |

---

## 🏡 3. Property Management (`/api/v1/properties`)

| Endpoint | Method | Auth Required | Allowed Roles | Description |
| :--- | :---: | :---: | :--- | :--- |
| `/properties` | `GET` | ❌ No | Public | Search & list properties with filter query params. |
| `/properties/:id` | `GET` | ❌ No | Public | Fetch detailed property record & increment view. |
| `/properties` | `POST` | 🔑 Yes | Agent, Owner, Builder, Admin | Create a new property listing. |
| `/properties/:id` | `PUT` | 🔑 Yes | Owner, Admin | Update existing property attributes. |
| `/properties/:id` | `DELETE` | 🔑 Yes | Owner, Admin | Soft delete or purge property record. |
| `/properties/:id/upgrade` | `POST` | 🔑 Yes | Owner, Admin | Upgrade listing tier (`featured` / `premium`). |
| `/properties/:id/report` | `POST` | 🔑 Yes | All | Report inappropriate listing to moderators. |

---

## 💼 4. Real Estate Agents (`/api/v1/agents`)

| Endpoint | Method | Auth Required | Allowed Roles | Description |
| :--- | :---: | :---: | :--- | :--- |
| `/agents` | `GET` | ❌ No | Public | Directory list of real estate agents. |
| `/agents/:id` | `GET` | ❌ No | Public | Detailed agent profile & active listings. |
| `/agents/register` | `POST` | 🔑 Yes | Agent | Submit agent license verification details. |
| `/agents/:id/review` | `POST` | 🔑 Yes | Buyer | Submit rating & review for an agent. |

---

## 🛠️ 5. Vendors & Services (`/api/v1/vendors`)

| Endpoint | Method | Auth Required | Allowed Roles | Description |
| :--- | :---: | :---: | :--- | :--- |
| `/vendors` | `GET` | ❌ No | Public | Directory of home service vendors (Decor, Legal). |
| `/vendors/:id` | `GET` | ❌ No | Public | Vendor profile, portfolio & ratings. |
| `/vendors` | `POST` | 🔑 Yes | Vendor | Create new vendor business profile. |

---

## 🏗️ 6. Real Estate Projects (`/api/v1/projects`)

| Endpoint | Method | Auth Required | Allowed Roles | Description |
| :--- | :---: | :---: | :--- | :--- |
| `/projects` | `GET` | ❌ No | Public | List multi-unit real estate project developments. |
| `/projects/:id` | `GET` | ❌ No | Public | Fetch project details, master plan & floor layouts. |
| `/projects` | `POST` | 🔑 Yes | Builder, Admin | Create a new real estate project. |

---

## 🧱 7. Builders & Developers (`/api/v1/builders`)

| Endpoint | Method | Auth Required | Allowed Roles | Description |
| :--- | :---: | :---: | :--- | :--- |
| `/builders` | `GET` | ❌ No | Public | List verified property developer profiles. |
| `/builders/:id` | `GET` | ❌ No | Public | Builder profile, track record & active projects. |
| `/builders` | `POST` | 🔑 Yes | Builder, Admin | Register developer profile. |

---

## 📰 8. Real Estate Magazine (`/api/v1/magazine`)

| Endpoint | Method | Auth Required | Allowed Roles | Description |
| :--- | :---: | :---: | :--- | :--- |
| `/magazine` | `GET` | ❌ No | Public | List real estate news, articles & market guides. |
| `/magazine/:slug` | `GET` | ❌ No | Public | Fetch specific article contents by slug. |
| `/magazine` | `POST` | 🔑 Yes | Content Manager, Admin | Publish new article. |

---

## 🔨 9. Property Auctions (`/api/v1/auctions`)

| Endpoint | Method | Auth Required | Allowed Roles | Description |
| :--- | :---: | :---: | :--- | :--- |
| `/auctions` | `GET` | ❌ No | Public | List active property bidding auctions. |
| `/auctions/:id` | `GET` | ❌ No | Public | Fetch auction details & live top bids. |
| `/auctions/:id/bid` | `POST` | 🔑 Yes | Buyer | Submit monetary bid for property auction. |

---

## 🛡️ 10. Administration (`/api/v1/admin`)

| Endpoint | Method | Auth Required | Allowed Roles | Description |
| :--- | :---: | :---: | :--- | :--- |
| `/admin/users` | `GET` | 🔑 Yes | Admin, Moderator | List all users with filtering. |
| `/admin/users/:id/role` | `PUT` | 🔑 Yes | Admin | Change user authorization role. |
| `/admin/properties/pending` | `GET` | 🔑 Yes | Admin, Moderator | List listings awaiting verification. |
| `/admin/properties/:id/verify` | `PUT` | 🔑 Yes | Admin, Moderator | Approve / Reject property listing. |
| `/admin/analytics` | `GET` | 🔑 Yes | Admin | System performance & revenue metrics. |

---

## 🤖 11. AI Services (`/api/v1/ai`)

| Endpoint | Method | Auth Required | Allowed Roles | Description |
| :--- | :---: | :---: | :--- | :--- |
| `/ai/valuation` | `POST` | 🔑 Yes | All | Calculate estimated market valuation. |
| `/ai/generate-description` | `POST` | 🔑 Yes | Agent, Owner | Generate AI property description. |
| `/ai/smart-search` | `POST` | ❌ No | Public | Natural language to MongoDB search filter. |

---

## 🔔 12. Notifications (`/api/v1/notifications`)

| Endpoint | Method | Auth Required | Allowed Roles | Description |
| :--- | :---: | :---: | :--- | :--- |
| `/notifications` | `GET` | 🔑 Yes | All | List user in-app notifications. |
| `/notifications/:id/read` | `PUT` | 🔑 Yes | All | Mark notification as read. |

---

## 💳 13. Payments & Orders (`/api/v1/payments`)

| Endpoint | Method | Auth Required | Allowed Roles | Description |
| :--- | :---: | :---: | :--- | :--- |
| `/payments/create-order` | `POST` | 🔑 Yes | All | Create Razorpay order ID. |
| `/payments/verify` | `POST` | 🔑 Yes | All | Verify Razorpay payment signature. |
| `/payments/webhook` | `POST` | ❌ No | Razorpay Gateway | Asynchronous Razorpay webhook listener. |

---

## 🔍 14. Global & Spatial Search (`/api/v1/search`)

| Endpoint | Method | Auth Required | Allowed Roles | Description |
| :--- | :---: | :---: | :--- | :--- |
| `/search` | `GET` | ❌ No | Public | Full-text & spatial radius search. |
| `/search/suggest` | `GET` | ❌ No | Public | Autocomplete location & project suggestions. |

---

## ☁️ 15. File Uploads (`/api/v1/uploads`)

| Endpoint | Method | Auth Required | Allowed Roles | Description |
| :--- | :---: | :---: | :--- | :--- |
| `/uploads/presigned-url` | `POST` | 🔑 Yes | All | Generate AWS S3 PUT presigned URL. |

---

## 📩 16. Property Leads (`/api/v1/leads`)

| Endpoint | Method | Auth Required | Allowed Roles | Description |
| :--- | :---: | :---: | :--- | :--- |
| `/leads` | `POST` | ❌ No | Public | Submit contact lead for a property listing. |
| `/leads/my-leads` | `GET` | 🔑 Yes | Agent, Owner, Builder | List leads submitted for user's properties. |

---

## ⭐ 17. Ratings & Reviews (`/api/v1/reviews`)

| Endpoint | Method | Auth Required | Allowed Roles | Description |
| :--- | :---: | :---: | :--- | :--- |
| `/reviews` | `POST` | 🔑 Yes | Buyer | Post review for property, agent or builder. |
| `/reviews/:targetId` | `GET` | ❌ No | Public | List reviews for specific target entity. |

---

## 👑 18. Subscriptions (`/api/v1/subscriptions`)

| Endpoint | Method | Auth Required | Allowed Roles | Description |
| :--- | :---: | :---: | :--- | :--- |
| `/subscriptions/current` | `GET` | 🔑 Yes | All | Fetch active subscription tier details. |
| `/subscriptions/plans` | `GET` | ❌ No | Public | List available platform pricing plans. |

---

## 🔖 19. Saved Searches (`/api/v1/saved-searches`)

| Endpoint | Method | Auth Required | Allowed Roles | Description |
| :--- | :---: | :---: | :--- | :--- |
| `/saved-searches` | `GET` | 🔑 Yes | All | List user's saved search filters. |
| `/saved-searches` | `POST` | 🔑 Yes | All | Save query parameters for property alerts. |

---

## ⚖️ 20. Property Comparisons (`/api/v1/comparisons`)

| Endpoint | Method | Auth Required | Allowed Roles | Description |
| :--- | :---: | :---: | :--- | :--- |
| `/comparisons` | `POST` | ❌ No | Public | Compare 2 to 4 properties side-by-side. |

---

## 📊 21. Market Analytics (`/api/v1/analytics`)

| Endpoint | Method | Auth Required | Allowed Roles | Description |
| :--- | :---: | :---: | :--- | :--- |
| `/analytics/market-trends` | `GET` | ❌ No | Public | Aggregate price-per-sqft locality trends. |
| `/analytics/property/:id` | `GET` | 🔑 Yes | Owner, Admin | View performance metrics (views, leads). |
