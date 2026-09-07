# Backend Property E2E Test Report.

## Test Environment

* **Backend framework**: Express 4.19.2 (Node.js 20.x, TypeScript 5.4.5)
* **Test framework**: Jest 30.4.2 & Supertest 7.2.2 with `ts-jest`
* **Database**: MongoDB 6.0 (via `mongodb-memory-server` / `TestMongoContainer` fallback, Mongoose 8.4.0)
* **Environment**: Local Test Runner (`testEnvironment: 'node'`)
* **Branch**: `feature/bugs`
* **Commit**: `276dc7b`

---

## Workflow Tested

```text
Register (Seller & Buyer)
  ↓
Login / Authenticate (Tokens & Refresh Cookies)
  ↓
Verify User Context (GET /api/v1/auth/me)
  ↓
Create Property Listing (Quota Checks & Persistence)
  ↓
Retrieve Property Detail (Populated Owner & Address)
  ↓
Search & Filter Catalogue (Guest vs Auth, Price, Locality, Pagination)
  ↓
Buyer Saves Listing to Wishlist
  ↓
Owner Updates Listing (Price & Specifications)
  ↓
Sale Workflow (Owner Transitions Status to 'sold')
  ↓
Buyer Receives Automatic Status Notification
  ↓
Verify Ownership & Final State (Catalogue Exclusions, Sold Endpoints)
  ↓
Listing Quota Re-allocation Verification
  ↓
Teardown & Authorization Checks (Owner Deletion)
```

---

## Test Results

| # | Test Name | Endpoint | Expected | Actual | Status |
|---|---|---|---|---|---|
| 1 | Reject invalid email format during registration | `POST /api/v1/auth/register` | 400 Bad Request, validation error | 400 Bad Request | **PASS** |
| 2 | Reject password shorter than 6 characters | `POST /api/v1/auth/register` | 400 Bad Request, validation error | 400 Bad Request | **PASS** |
| 3 | Reject registration with missing required fields | `POST /api/v1/auth/register` | 400 Bad Request | 400 Bad Request | **PASS** |
| 4 | Register Seller (owner role) without sensitive hash leak | `POST /api/v1/auth/register` | 201 Created, tokens returned, no hash | 201 Created | **PASS** |
| 5 | Reject duplicate email registration | `POST /api/v1/auth/register` | 400 or 409 Conflict | 400 Bad Request | **PASS** |
| 6 | Register Buyer (buyer role) | `POST /api/v1/auth/register` | 201 Created, user object returned | 201 Created | **PASS** |
| 7 | Reject login with wrong password | `POST /api/v1/auth/login` | 401 Unauthorized | 401 Unauthorized | **PASS** |
| 8 | Reject login with non-existent email | `POST /api/v1/auth/login` | 401 Unauthorized | 401 Unauthorized | **PASS** |
| 9 | Authenticate Seller with valid credentials | `POST /api/v1/auth/login` | 200 OK, accessToken & refreshToken | 200 OK | **PASS** |
| 10 | Reject protected endpoint without auth header | `GET /api/v1/auth/me` | 401 Unauthorized | 401 Unauthorized | **PASS** |
| 11 | Reject protected endpoint with malformed token | `GET /api/v1/auth/me` | 401 Unauthorized | 401 Unauthorized | **PASS** |
| 12 | Verify authenticated Seller profile context | `GET /api/v1/auth/me` | 200 OK, matching ID, email, role: owner | 200 OK | **PASS** |
| 13 | Verify authenticated Buyer profile context | `GET /api/v1/auth/me` | 200 OK, matching ID, email, role: buyer | 200 OK | **PASS** |
| 14 | Reject property creation without auth | `POST /api/v1/properties` | 401 Unauthorized | 401 Unauthorized | **PASS** |
| 15 | Reject property creation with invalid payload | `POST /api/v1/properties` | 400 Bad Request | 400 Bad Request | **PASS** |
| 16 | Create property listing under seller ownership | `POST /api/v1/properties` | 201 Created, status: available, owner: sellerId | 201 Created | **PASS** |
| 17 | Enforce listing quota (max 2 active listings on free tier) | `POST /api/v1/properties` | 403 Forbidden on 3rd active listing | 403 Forbidden | **PASS** |
| 18 | Reject invalid ObjectId format on retrieval | `GET /api/v1/properties/:id` | 400 or 404 Not Found | 404 Not Found | **PASS** |
| 19 | Reject non-existent property ID | `GET /api/v1/properties/:id` | 404 Not Found | 404 Not Found | **PASS** |
| 20 | Retrieve property detail with populated owner details | `GET /api/v1/properties/:id` | 200 OK, populated owner (name, email) | 200 OK | **PASS** |
| 21 | List catalogue for guest and return `isSaved: false` | `GET /api/v1/properties` | 200 OK, array + pagination metadata | 200 OK | **PASS** |
| 22 | Filter catalogue by locality and propertyType | `GET /api/v1/properties` | 200 OK, filtered results containing property | 200 OK | **PASS** |
| 23 | Filter catalogue by minPrice and maxPrice range | `GET /api/v1/properties` | 200 OK, matched results | 200 OK | **PASS** |
| 24 | Retrieve seller listings via `my-listings` | `GET /api/v1/properties/my-listings` | 200 OK, contains created property | 200 OK | **PASS** |
| 25 | Buyer saves property to wishlist | `POST /api/v1/users/save-property/:id` | 200 OK, `isSaved: true` returned | 200 OK | **PASS** |
| 26 | Reject property update by unauthorized buyer | `PUT /api/v1/properties/:id` | 403 Forbidden | 403 Forbidden | **PASS** |
| 27 | Reject property update without token | `PUT /api/v1/properties/:id` | 401 Unauthorized | 401 Unauthorized | **PASS** |
| 28 | Allow owner to update property price & details | `PUT /api/v1/properties/:id` | 200 OK, values persisted in DB and GET | 200 OK | **PASS** |
| 29 | Reject status transition by unauthorized buyer | `PUT /api/v1/properties/:id/status` | 403 Forbidden | 403 Forbidden | **PASS** |
| 30 | Reject invalid status transition value | `PUT /api/v1/properties/:id/status` | 400 Bad Request | 400 Bad Request | **PASS** |
| 31 | Mark property as sold by owner | `PUT /api/v1/properties/:id/status` | 200 OK, status: sold | 200 OK | **PASS** |
| 32 | Trigger in-app notification to buyer who saved listing | `Notification.find` | Notification created for buyer | Created | **PASS** |
| 33 | Verify sold status in detail endpoint | `GET /api/v1/properties/:id` | 200 OK, status: sold | 200 OK | **PASS** |
| 34 | Verify sold listing appears in query filter | `GET /api/v1/properties?status=sold` | 200 OK, contains property with status: sold | 200 OK | **PASS** |
| 35 | Verify sold listing appears in convenience route | `GET /api/v1/properties/sold` | 200 OK, contains property with status: sold | 200 OK | **PASS** |
| 36 | Verify sold listing excluded from available search | `GET /api/v1/properties?status=available` | 200 OK, does not contain property | 200 OK | **PASS** |
| 37 | Verify listing quota recovery after property sold | `POST /api/v1/properties` | 201 Created (quota slot freed) | 201 Created | **PASS** |
| 38 | Reject deletion attempt by unauthorized buyer | `DELETE /api/v1/properties/:id` | 403 Forbidden | 403 Forbidden | **PASS** |
| 39 | Delete property listing by owner | `DELETE /api/v1/properties/:id` | 200 OK, removed from MongoDB | 200 OK | **PASS** |
| 40 | Reject property creation with negative price (-500) | `POST /api/v1/properties` | 400 Bad Request | 400 Bad Request | **PASS** |
| 41 | Reject property creation with zero price (0) | `POST /api/v1/properties` | 400 Bad Request | 400 Bad Request | **PASS** |
| 42 | Reject polygon coordinates with fewer than 4 points | `GET /api/v1/properties/search/polygon` | 400 Bad Request | 400 Bad Request | **PASS** |
| 43 | Reject property detail lookup with malformed non-ObjectId | `GET /api/v1/properties/:id` | 400 or 404 Not Found | 400 Bad Request | **PASS** |
| 44 | Inverted price filter returns zero results gracefully | `GET /api/v1/properties?minPrice=50000000&maxPrice=1000` | 200 OK (empty array) | 200 OK | **PASS** |
| 45 | Handle negative pagination page number fallback to page 1 | `GET /api/v1/properties?page=-1&limit=10` | 200 OK (page 1 fallback) | 200 OK | **PASS** |

---

## Endpoint Coverage

| Endpoint | Method | Tested | Positive Cases | Negative Cases | Status |
|---|---|:---:|:---:|:---:|:---:|
| `/api/v1/auth/register` | `POST` | Yes | 2 | 3 | **COVERED** |
| `/api/v1/auth/login` | `POST` | Yes | 1 | 2 | **COVERED** |
| `/api/v1/auth/me` | `GET` | Yes | 2 | 2 | **COVERED** |
| `/api/v1/properties` | `POST` | Yes | 2 | 5 | **COVERED** |
| `/api/v1/properties` | `GET` | Yes | 5 | 0 | **COVERED** |
| `/api/v1/properties/search/polygon` | `GET` | Yes | 0 | 1 | **COVERED** |
| `/api/v1/properties/my-listings` | `GET` | Yes | 1 | 0 | **COVERED** |
| `/api/v1/properties/:id` | `GET` | Yes | 2 | 3 | **COVERED** |
| `/api/v1/properties/:id` | `PUT` | Yes | 1 | 2 | **COVERED** |
| `/api/v1/properties/:id/status` | `PUT` | Yes | 1 | 2 | **COVERED** |
| `/api/v1/properties/sold` | `GET` | Yes | 1 | 0 | **COVERED** |
| `/api/v1/users/save-property/:id` | `POST` | Yes | 1 | 0 | **COVERED** |
| `/api/v1/properties/:id` | `DELETE` | Yes | 1 | 1 | **COVERED** |

---

## Property Lifecycle Result

| Stage | Result | Notes |
|---|---|---|
| **Registration** | **PASS** | Validated seller (owner) and buyer roles, duplicate protection, input validation, and password hash isolation. |
| **Authentication** | **PASS** | Validated JWT access and refresh token issuance, bad credential rejection, and missing/invalid token guards. |
| **User / Profile Verification** | **PASS** | Validated identity match between token payload, `req.user`, and MongoDB user document. |
| **Property Acquisition** | **PASS** | Verified listing creation, slug generation, owner linkage, boundary prices (zero, negative rejected), and free tier listing quota enforcement (2 active listings). |
| **Property Retrieval** | **PASS** | Verified complete listing schema, populated owner subdocuments (`name`, `email`), malformed non-ObjectId validation, and 404 handling. |
| **Property Search & Catalogue** | **PASS** | Verified multi-attribute filtering (locality, propertyType, price range, inverted ranges), unauthenticated guest views (`isSaved: false`), polygon geometry validation (<4 points rejected), and pagination bounds. |
| **Property Update** | **PASS** | Verified owner updates to title/price/specs with strict 403 Forbidden enforcement against unauthorized users. |
| **Property Sale** | **PASS** | Verified status transition to `'sold'`, strict owner authorization (403 for non-owners), status enum validation, and automated notifications to interested buyers. |
| **Ownership Verification** | **PASS** | Verified seller ownership is preserved and validated across all mutations (edit, sell, delete). |
| **Transaction Verification** | **PASS** | In Reality-Snap, listing status management (`sold`) drives the sales cycle, while the `Transaction` model is strictly scoped to subscription, tier upgrade, and lead purchases. Listing status correctly updates and dispatches non-blocking notifications. |
| **Final State Verification** | **PASS** | Verified that sold properties appear on `/sold` and `?status=sold`, disappear from `?status=available`, and free up listing quotas. |
| **Teardown & Deletion** | **PASS** | Verified 403 Forbidden on unauthorized deletion, and clean removal from MongoDB upon owner deletion. |

---

## Failed Tests

**None.** All 45 test assertions passed on the test run without requiring any production logic modifications.

---

## Bugs Discovered

| Issue ID | Severity | Category | Description / Observation | Status |
|---|---|---|---|---|
| RS-E2E-OBS-01 | 🔵 Low | Informational | Duplicate user registration returns `400 Bad Request` with message `Email already registered` rather than HTTP `409 Conflict`. Both are acceptable standard REST patterns. | Handled & Documented |
| RS-E2E-OBS-02 | 🔵 Low | Architecture Note | Peer-to-peer property title re-assignment is not represented as an automatic database buyer ownership swap; instead, the listing status transitions to `'sold'` while preserving the listing author's ownership record for auditing and archival. | Documented Architecture |

---

## Database Integrity

* **User Persisted Correctly**: Confirmed directly in MongoDB for both seller and buyer accounts.
* **Property Persisted Correctly**: Document created with correct GeoJSON coordinates, nested features, and owner `ObjectId`.
* **Ownership Persisted Correctly**: Owner reference (`owner`) mapped strictly to the seller's user `_id`.
* **Sale Persisted Correctly**: Property document status transitioned to `'sold'` directly in MongoDB.
* **Property Status Changed Correctly**: Excluded from active searches and verified in `/sold` listings.
* **Notifications Persisted Correctly**: In-app notification generated and confirmed in `notifications` collection for the buyer who saved the listing.
* **No Duplicate Records Created**: Listing queries confirm unique document existence.
* **No Orphan Records Created**: Complete teardown via owner `DELETE` removes the test listing cleanly.

---

## Final Assessment

### **PASS**

The backend implementation for the entire Property Lifecycle functions reliably and securely from registration through sale, state verification, and teardown. Authorization boundaries (401/403) and input validation guards (400) strictly protect against unauthorized mutations and malformed payloads without any regressions.
