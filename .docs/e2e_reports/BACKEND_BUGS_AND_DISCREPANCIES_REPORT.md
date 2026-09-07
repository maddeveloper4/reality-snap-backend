# Reality-Snap Backend: Comprehensive Bug & Architectural Discrepancies Report

**Date:** 2026-09-07  
**Target Codebase:** `Reality-Snap / server` (`feature/bugs`)  
**Scope:** Source Code, All 8 E2E Test Reports, Full System Audit Reports (`BACKEND_FULL_SYSTEM_AUDIT_REPORT.md`, PDF & HTML Master Reports)  
**Total Identified Issues:** 36 (22 Remediated Production Code Bugs & Security Vulnerabilities + 14 API Contract Discrepancies & Schema Gotchas)

---

## 1. Executive Summary

During the full-stack architecture review, security testing, and comprehensive End-to-End (E2E) lifecycle testing covering all 25 backend modules of Reality-Snap, a total of **36 critical bugs, security vulnerabilities, edge-case failures, schema discrepancies, and REST contract deviations** were identified and documented across the platform.

These issues are classified into two key operational categories:
1. **Part 1: Remediated Core Engine & Security Vulnerabilities (Issues 1 to 22)**: Critical vulnerabilities, payment bypasses, concurrency race conditions, GeoJSON query crashes, and IDOR flaws resolved on the backend.
2. **Part 2: API Contract Discrepancies, Architectural Deviations & Schema Gotchas (Issues 23 to 36)**: Discrepancies between expected REST conventions and actual server implementation discovered during the 250-test E2E lifecycle audit.

---

## 2. Master Bug & Issue Summary Table

| # | Issue ID | Issue Title | Affected Module(s) | Severity | Status | Root Cause & Impact Summary |
|:---:|:---|:---|:---|:---:|:---:|:---|
| **1** | RS-BUG-01 | Email Verification Plaintext vs Hash Mismatch | `auth` | 🔴 Critical | ✅ Resolved | Input OTP was compared in plaintext against SHA-256 hash in DB, causing all email verifications to fail. |
| **2** | RS-BUG-02 | Password Reset Allows Any OTP Type | `auth` | 🔴 Critical | ✅ Resolved | Missing `user.otp.type === 'password_reset'` validation permitted registration OTPs to reset passwords. |
| **3** | RS-BUG-03 | Payment Verification IDOR Subscription Hijacking | `payment` | 🔴 Critical | ✅ Resolved | `verifyPayment` did not check if the transaction belonged to the caller, allowing unauthorized tier activation. |
| **4** | RS-BUG-04 | Webhook Handler Hardcodes 'Gold' Tier & Monthly Cycle | `payment` | 🔴 Critical | ✅ Resolved | Webhooks lacked access to order metadata, always activating Gold monthly regardless of purchased plan. |
| **5** | RS-BUG-05 | Missing Express Raw Body Breaks Webhook HMAC Verification | `core`, `payment` | 🔴 Critical | ✅ Resolved | JSON body parser mutated payload buffer, causing gateway HMAC signature verification to fail. |
| **6** | RS-BUG-06 | Wildcard CORS Reflection with Credentials Enabled | `config`, `core` | 🔴 Critical | ✅ Resolved | `Access-Control-Allow-Origin: *` reflected origin while allowing cookies/credentials, violating CORS specs. |
| **7** | RS-BUG-07 | Arbitrary File Deletion IDOR on Untracked Files | `upload` | 🔴 Critical | ✅ Resolved | `deleteFile` allowed unauthenticated users to delete files directly from disk if not tracked in database. |
| **8** | RS-BUG-08 | MongoDB `$near` in `countDocuments()` Causes 500 Crash | `property`, `search` | 🟠 High | ✅ Resolved | MongoDB does not support `$near` in `countDocuments()`; crashed paginated geospatial property searches. |
| **9** | RS-BUG-09 | Brochure Generation Creates Corrupted PDF Files | `property`, `utils` | 🟠 High | ✅ Resolved | Missing byte length calculations and malformed `xref` table corrupted downloaded property brochures. |
| **10** | RS-BUG-10 | Auction Declares Winner Below Reserve Price | `auction` | 🟠 High | ✅ Resolved | Concluding auctions without checking `highestBid >= reservePrice` caused underpriced property sales. |
| **11** | RS-BUG-11 | Ad Impression & Click Counter Concurrency Race Condition | `ad` | 🟠 High | ✅ Resolved | Read-modify-write pattern caused dropped telemetry counts during concurrent banner clicks. |
| **12** | RS-BUG-12 | AI Recommendations Queries Non-Existent `bedrooms` Field | `ai` | 🟠 High | ✅ Resolved | AI query filtered on top-level `bedrooms` instead of Mongoose schema path `features.bedrooms`. |
| **13** | RS-BUG-13 | Review Reply IDOR Vulnerability for Projects | `review` | 🟠 High | ✅ Resolved | Missing builder ownership verification permitted any registered user to post official project replies. |
| **14** | RS-BUG-14 | Real-Time Chat WebSocket Event Never Dispatched | `chat`, `socket` | 🟡 Medium | ✅ Resolved | `emitChatMessage` was never called in chat controller, preventing real-time message receipt. |
| **15** | RS-BUG-15 | Background Subscription Demotes to Invalid Enum `'standard'` | `jobs` | 🟡 Medium | ✅ Resolved | Background expiry job demoted expired tiers to `'standard'` which violated the Mongoose enum (`'basic'`). |
| **16** | RS-BUG-16 | Outbound CRM Lead Webhooks Are Never Dispatched | `lead` | 🟡 Medium | ✅ Resolved | `dispatchLeadWebhook` function was implemented but never wired into lead creation or status transitions. |
| **17** | RS-BUG-17 | Free Marketplace Lead Purchase Bypasses Payment & Audit | `lead` | 🟡 Medium | ✅ Resolved | Marketplace purchases failed to record transaction audit metadata and benefit logs for paid agents. |
| **18** | RS-BUG-18 | Property Listing Quota Middleware Never Attached | `property` | 🟡 Medium | ✅ Resolved | `enforceListingQuota` was defined but omitted from `POST /properties` routes, allowing unlimited free listings. |
| **19** | RS-BUG-19 | Support Ticket ID Collision Under Concurrent Creation | `support` | 🟢 Low | ✅ Resolved | Date-only timestamp in ticket ID generator caused duplicate key errors under high concurrency. |
| **20** | RS-BUG-20 | Duplicate Subscription Expiry Logic in Listing Expiry Job | `jobs` | 🟢 Low | ✅ Resolved | `listing-expiry.job.ts` duplicated subscription expiration logic already handled by dedicated job. |
| **21** | RS-BUG-21 | Account Deletion Leaves Active JWT Refresh Sessions | `user`, `auth` | 🟢 Low | ✅ Resolved | Deleting user did not purge `Session` documents, allowing active refresh tokens to persist. |
| **22** | RS-BUG-22 | Unhandled Floating Promises in Payment Service | `payment` | 🟢 Low | ✅ Resolved | Unawaited background notifications caused unhandled promise rejections and Jest teardown warnings. |
| **23** | RS-E2E-OBS-01 | Duplicate Registration Returns 400 Instead of 409 Conflict | `auth` | 🔵 Informational | ℹ️ Documented | Existing user collision returns `400 Bad Request` (`Email already registered`) instead of HTTP `409 Conflict`. |
| **24** | RS-E2E-OBS-02 | Property Title Re-assignment Does Not Swap Owner ID | `property` | 🔵 Architecture | ℹ️ Documented | Status transitions to `'sold'` while preserving creator's ownership record for auditability. |
| **25** | RS-E2E-OBS-03 | KYC Model Name & Initial Status Contract Mismatch | `user`, `kyc` | 🔵 Contract Gotcha | ℹ️ Documented | Model name is `KYCSubmission` (not `KYC`). Initial state for new users is `'unsubmitted'` (not `'pending'`). |
| **26** | RS-E2E-OBS-04 | User Preferences Schema Is Boolean, Not Subdocument | `user` | 🔵 Schema Gotcha | ℹ️ Documented | `preferences.notifications` is stored as a `boolean`, rejecting nested object structures `{ email, push }`. |
| **27** | RS-E2E-OBS-05 | Admin User Catalogue Response Uses Nested Data Wrapper | `user`, `admin` | 🔵 Contract Gotcha | ℹ️ Documented | Payload returns `{ users: [...], pagination: {...} }` inside `res.body.data` rather than top-level pagination. |
| **28** | RS-E2E-OBS-06 | Project Floor Plans Require Exact Configuration Attributes | `project` | 🔵 Schema Gotcha | ℹ️ Documented | Project floor plans strictly require `configurationName` and `floorPlanImage` to prevent validation errors. |
| **29** | RS-E2E-OBS-07 | Auction Bid Submission Route Singular vs Plural Divergence | `auction` | 🔵 REST Deviation | ℹ️ Documented | Route is singular `POST /api/v1/auctions/:id/bid`; standard plural `/bids` yields an immediate `404 Not Found`. |
| **30** | RS-E2E-OBS-08 | Won Auction Item Identification Uses Custom Property | `auction` | 🔵 Contract Gotcha | ℹ️ Documented | Winning auctions return the auction ID as `auctionId` instead of the root document `_id`. |
| **31** | RS-E2E-OBS-09 | Escrow Settlement Nested Route Path Deviation | `auction`, `escrow` | 🔵 REST Deviation | ℹ️ Documented | Route is `/api/v1/auctions/:id/emd/settle/:regId`; conventional `/escrow/settle` does not exist. |
| **32** | RS-E2E-OBS-10 | Marketplace Lead Purchase Evaluates Subscription Before 404 | `lead` | 🔵 Order of Ops | ℹ️ Documented | `purchaseLead` checks caller's active subscription before querying lead existence; returns 403 instead of 404. |
| **33** | RS-E2E-OBS-11 | Lead Marketplace Purchase Strict Billing Cycle Prerequisite | `lead`, `payment` | 🔵 Contract Gotcha | ℹ️ Documented | Purchase requires `Subscription` document with explicit `billingCycle` (`'monthly'` or `'yearly'`). |
| **34** | RS-E2E-OBS-12 | Listing Upgrade Authorization Returns 404 Instead of 403 | `payment`, `property` | 🔵 REST Deviation | ℹ️ Documented | Upgrading another user's property returns `404` ("Property not found or unauthorized") rather than `403`. |
| **35** | RS-E2E-OBS-13 | Vendor Consultation Booking Schema Naming Divergence | `vendor` | 🔵 Schema Gotcha | ℹ️ Documented | Slot array is named `bookingSlots` on the `Vendor` document, rejecting keys like `slots` or `consultations`. |
| **36** | RS-E2E-OBS-14 | System Health Check Diagnosis Top-Level Response Envelope | `health` | 🔵 Contract Gotcha | ℹ️ Documented | `GET /api/v1/health` returns `{ status: 'healthy', database: { healthy: true } }` directly at the root. |

---

## 3. In-Depth Technical Breakdown of Bugs & Causes

### Part 1: Core Engine & Security Vulnerabilities (Resolved)

#### Bug 1: Email Verification Plaintext vs Hash Comparison
* **Affected Component:** `src/modules/auth/auth.service.ts`
* **Severity:** 🔴 Critical (P0)
* **Status:** ✅ Resolved
* **Cause & Technical Detail:** When an email verification OTP was generated, it was hashed using SHA-256 and stored in `user.otp.code`. However, `verifyEmail()` performed a direct string comparison: `if (user.otp.code !== otp)`, comparing the plaintext 6-digit input against the 64-character SHA-256 hash. This caused 100% of user email verifications to fail.
* **Remediation:** Input OTP is hashed with `hashToken(otp)` prior to comparison, with backwards-compatible fallback for legacy unhashed records.

#### Bug 2: Password Reset Allows Any OTP Type
* **Affected Component:** `src/modules/auth/auth.service.ts`
* **Severity:** 🔴 Critical (P0)
* **Status:** ✅ Resolved
* **Cause & Technical Detail:** In `resetPassword()`, the service validated that an OTP was present and unexpired, but omitted checking the `user.otp.type` field. An attacker who initiated an email verification or login OTP could use that token to reset the user's password.
* **Remediation:** Enforced strict purpose assertion: `if (user.otp.type !== 'password_reset') throw new AppError('Invalid or expired OTP code', 400);`.

#### Bug 3: Payment Verification IDOR Subscription Hijacking
* **Affected Component:** `src/modules/payment/payment.service.ts`
* **Severity:** 🔴 Critical (P0)
* **Status:** ✅ Resolved
* **Cause & Technical Detail:** Neither `verifyPayment` (Razorpay) nor `verifyStripePayment` checked whether the transaction record matched the currently authenticated `userId`. An attacker could pass another user's valid `orderId` and have the subscription activated on their own account.
* **Remediation:** Added ownership validation: `if (transaction.user && transaction.user.toString() !== userId) throw new AppError('Unauthorized access to transaction', 403);`.

#### Bug 4: Webhook Handler Hardcodes 'Gold' Tier & Monthly Cycle
* **Affected Component:** `src/modules/payment/payment.service.ts`, `transaction.model.ts`
* **Severity:** 🔴 Critical (P0)
* **Status:** ✅ Resolved
* **Cause & Technical Detail:** In the asynchronous payment webhook processor, the code hardcoded `plan: 'gold'` and `billingCycle: 'monthly'` upon order completion. If a customer bought a 'Platinum' yearly plan or paid for a listing upgrade, the webhook activated a Gold monthly subscription.
* **Remediation:** Added `metadata?: Record<string, any>` to `Transaction`, persisting `{ plan, billingCycle, propertyId, tier }` during order creation and dynamically activating the purchased service.

#### Bug 5: Missing Express Raw Body Breaks Webhook HMAC Verification
* **Affected Component:** `src/app.ts`
* **Severity:** 🔴 Critical (P0)
* **Status:** ✅ Resolved
* **Cause & Technical Detail:** Razorpay and Stripe webhook handlers calculate HMAC-SHA256 signatures against raw request byte buffers. Standard `express.json()` parses and alters the payload string, causing cryptographic signature verification to fail and rejecting valid gateway webhooks.
* **Remediation:** Configured a `verify` hook in `app.ts` to capture the unmodified payload buffer into `req.rawBody`.

#### Bug 6: Wildcard CORS with `credentials: true` Origin Reflection
* **Affected Component:** `src/config/cors.config.ts`
* **Severity:** 🔴 Critical (P0)
* **Status:** ✅ Resolved
* **Cause & Technical Detail:** When requests sent credentials (cookies/JWT headers), the CORS middleware returned `Access-Control-Allow-Origin: *` or dynamically reflected the request origin without validation. This allowed malicious third-party websites to execute authenticated cross-site requests.
* **Remediation:** Restricted allowed origins in production to configured `frontendUrl` and `adminUrl` domains.

#### Bug 7: Arbitrary File Deletion IDOR Bypass for Untracked Uploads
* **Affected Component:** `src/modules/upload/upload.service.ts`
* **Severity:** 🔴 Critical (P0)
* **Status:** ✅ Resolved
* **Cause & Technical Detail:** `deleteFile` received a file path or ID. If the file was not found in MongoDB's upload registry, it directly invoked `fs.unlinkSync(filePath)` without authenticating the user or verifying ownership, allowing arbitrary deletion of local system files.
* **Remediation:** Enforced mandatory authentication, verified owner matching, and restricted deletion of untracked files strictly to administrators.

#### Bug 8: MongoDB `$near` in `Property.countDocuments()` 500 Crash
* **Affected Component:** `src/modules/property/property.service.ts`
* **Severity:** 🟠 High (P1)
* **Status:** ✅ Resolved
* **Cause & Technical Detail:** Geospatial search constructed a query filter with `$near` and reused it for both `Property.find(filter)` and `Property.countDocuments(filter)`. MongoDB throws an unhandled exception when `$near` is passed to `countDocuments()`, causing a 500 Internal Server Error.
* **Remediation:** Cloned the query filter and replaced `$near` with `$geoWithin` and `$centerSphere` for count queries.

#### Bug 9: Brochure Generation Creates Corrupted PDF Files
* **Affected Component:** `src/utils/pdf.util.ts`, `property.service.ts`, `auction.service.ts`
* **Severity:** 🟠 High (P1)
* **Status:** ✅ Resolved
* **Cause & Technical Detail:** The PDF generator constructed PDF 1.4 streams using hardcoded byte offsets in the cross-reference (`xref`) table. When dynamic text lengths changed, the offsets became invalid, causing Adobe Acrobat and web browsers to report "Corrupted PDF file".
* **Remediation:** Developed `buildPdf14Document(lines)` to dynamically calculate exact UTF-8 byte lengths, object offsets, and standard 10-digit `xref` entries.

#### Bug 10: Auction Declares Winner Below Reserve Price
* **Affected Component:** `src/modules/auction/auction.service.ts`, `src/jobs/auction-status.job.ts`
* **Severity:** 🟠 High (P1)
* **Status:** ✅ Resolved
* **Cause & Technical Detail:** When an auction expired or was manually completed, the system marked the highest bidder as the winner and transitioned the property to `'sold'`, even if the highest bid was below the seller's mandatory reserve price.
* **Remediation:** Added reserve price validation (`highestBid >= reservePrice`). If unmet, the auction closes with no winner and the property reverts to `'available'`.

#### Bug 11: Ad Impression & Click Counter Race Condition
* **Affected Component:** `src/modules/ad/ad.service.ts`
* **Severity:** 🟠 High (P1)
* **Status:** ✅ Resolved
* **Cause & Technical Detail:** `recordImpression` and `recordClick` fetched the ad document, incremented the count in JavaScript memory (`ad.impressions++`), and called `ad.save()`. High-concurrency traffic resulted in race conditions that overwrote and dropped counts.
* **Remediation:** Replaced read-modify-write patterns with atomic MongoDB `$inc` operations.

#### Bug 12: AI Recommendations Queries Non-Existent `bedrooms` Field
* **Affected Component:** `src/modules/ai/ai.service.ts`
* **Severity:** 🟠 High (P1)
* **Status:** ✅ Resolved
* **Cause & Technical Detail:** Natural language search extracted bedroom criteria and built a MongoDB query: `{ bedrooms: criteria.bedrooms }`. In the Mongoose schema, bedrooms are stored under `features.bedrooms`. Consequently, all bedroom-filtered AI recommendations returned zero results.
* **Remediation:** Updated query builder to target `features.bedrooms`.

#### Bug 13: Review Reply IDOR Vulnerability for Projects
* **Affected Component:** `src/modules/review/review.service.ts`
* **Severity:** 🟠 High (P1)
* **Status:** ✅ Resolved
* **Cause & Technical Detail:** When replying to reviews on `targetType: 'project'`, the service checked whether the user was the property owner, but omitted validating builder developer ownership on commercial projects. Any authenticated user could post official responses.
* **Remediation:** Added project existence check and validated `builderOwner === userId`.

#### Bug 14: Real-Time Chat WebSocket Event Never Dispatched
* **Affected Component:** `src/modules/chat/chat.service.ts`
* **Severity:** 🟡 Medium (P2)
* **Status:** ✅ Resolved
* **Cause & Technical Detail:** Chat messages were saved to MongoDB, but the WebSocket gateway event `emitChatMessage` was never invoked in `startConversation`, `sendMessage`, or `sendAttachmentMessage`. Users had to manually refresh the page to see incoming messages.
* **Remediation:** Wired `emitChatMessage` into all chat message creation flows.

#### Bug 15: Background Subscription Demotes to Invalid Enum `'standard'`
* **Affected Component:** `src/jobs/subscription-lifecycle.job.ts`
* **Severity:** 🟡 Medium (P2)
* **Status:** ✅ Resolved
* **Cause & Technical Detail:** When a user's subscription expired, the background job set `user.subscription.plan = 'standard'`. The Mongoose schema only allowed `['basic', 'gold', 'platinum']`, triggering validation failures on subsequent user updates.
* **Remediation:** Corrected demotion target to valid enum value `'basic'`.

#### Bug 16: Outbound CRM Lead Webhooks Are Never Dispatched
* **Affected Component:** `src/modules/lead/lead.service.ts`
* **Severity:** 🟡 Medium (P2)
* **Status:** ✅ Resolved
* **Cause & Technical Detail:** Outbound webhooks could be configured in the database, but `dispatchLeadWebhook` was never called within `createLead`, `updateLeadStatus`, or `purchaseLead`. External CRM integrations received zero notifications.
* **Remediation:** Connected webhook event dispatches (`lead.created`, `lead.status_updated`, `lead.purchased`) with HMAC signing.

#### Bug 17: Free Marketplace Lead Purchase Bypasses Payment & Audit
* **Affected Component:** `src/modules/lead/lead.service.ts`
* **Severity:** 🟡 Medium (P2)
* **Status:** ✅ Resolved
* **Cause & Technical Detail:** Agents with active subscriptions could unlock marketplace leads for free, but no transaction record was generated and no audit log was created, creating discrepancies in financial reconciliation.
* **Remediation:** Added automatic creation of an audit `Transaction` document with `purpose: 'lead_purchase'` and `amount: 0`.

#### Bug 18: Property Listing Quota Middleware Never Attached
* **Affected Component:** `src/modules/property/property.routes.ts`
* **Severity:** 🟡 Medium (P2)
* **Status:** ✅ Resolved
* **Cause & Technical Detail:** Quota validation logic (`enforceListingQuota`) was fully implemented to restrict free-tier sellers to 2 active listings, but was never registered on the `POST /api/v1/properties` route. Free users could create unlimited property listings.
* **Remediation:** Added `enforceListingQuota()` middleware to the listing creation route.

#### Bug 19: Support Ticket ID Collision Under Concurrent Creation
* **Affected Component:** `src/modules/support/support.service.ts`
* **Severity:** 🟢 Low (P3)
* **Status:** ✅ Resolved
* **Cause & Technical Detail:** Ticket IDs were generated using formatted dates: `TCK-${Date.now()}`. Concurrent ticket creation within the same millisecond resulted in duplicate key collisions on the unique `ticketId` database index.
* **Remediation:** Added random entropy suffix: `TCK-${Date.now().toString(36).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`.

#### Bug 20: Duplicate Subscription Expiry Logic in Listing Expiry Job
* **Affected Component:** `src/jobs/listing-expiry.job.ts`
* **Severity:** 🟢 Low (P3)
* **Status:** ✅ Resolved
* **Cause & Technical Detail:** `listing-expiry.job.ts` contained copy-pasted code attempting to expire user subscriptions in addition to stale listings, causing duplicate database queries and race conditions with `subscription-lifecycle.job.ts`.
* **Remediation:** Removed redundant subscription logic from the listing expiry job.

#### Bug 21: Account Deletion Leaves Active JWT Refresh Sessions
* **Affected Component:** `src/modules/user/user.service.ts`
* **Severity:** 🟢 Low (P3)
* **Status:** ✅ Resolved
* **Cause & Technical Detail:** When a user called `deleteMyAccount()`, the user document was removed, but associated `Session` records remained in MongoDB. Valid refresh tokens could still query refresh endpoints until natural expiration.
* **Remediation:** Added `await Session.deleteMany({ userId: user._id })` during account deletion.

#### Bug 22: Unhandled Floating Promises in Payment Service
* **Affected Component:** `src/modules/payment/payment.service.ts`
* **Severity:** 🟢 Low (P3)
* **Status:** ✅ Resolved
* **Cause & Technical Detail:** Background email receipts and audit tasks were executed asynchronously without `await` or `.catch()`. In test environments, tests tore down database connections before promises settled, causing unhandled promise rejections.
* **Remediation:** Properly structured asynchronous execution and added error handling boundaries.

---

### Part 2: API Contract Discrepancies, Architectural Deviations & Schema Gotchas

#### Issue 23 (RS-E2E-OBS-01): Duplicate Registration Returns 400 Instead of 409 Conflict
* **Affected Endpoint:** `POST /api/v1/auth/register`
* **Status:** ℹ️ Handled & Documented
* **Root Cause & Impact:** Attempting to register an email that already exists triggers a check in `auth.service.ts` that throws `new AppError('Email already registered', 400)`. While standard REST conventions recommend HTTP `409 Conflict` for duplicate resource collisions, returning `400 Bad Request` is functional. Clients expecting `409` must handle `400`.

#### Issue 24 (RS-E2E-OBS-02): Property Title Re-assignment Does Not Swap Owner ID
* **Affected Endpoint:** `PUT /api/v1/properties/:id/status`
* **Status:** ℹ️ Handled & Documented Architecture
* **Root Cause & Impact:** When a property is sold to a buyer, `owner` remains set to the original seller rather than being overwritten with the buyer's ID. This is an intentional design choice in Reality-Snap: listing ownership represents the historical publisher/creator for auditing purposes, while the sale state is tracked via `status: 'sold'`.

#### Issue 25 (RS-E2E-OBS-03): KYC Model Name & Initial Status Contract Mismatch
* **Affected Endpoint:** `GET /api/v1/users/kyc/status`, `POST /api/v1/users/kyc`
* **Status:** ℹ️ Handled & Documented
* **Root Cause & Impact:** The Mongoose model is named `KYCSubmission` (in `src/modules/user/kyc.model.ts`), not `KYC`. Additionally, a newly registered user who has not submitted KYC documents has `status: 'unsubmitted'` rather than `'pending'` or `null`. Clients must anticipate `'unsubmitted'` as the initial state.

#### Issue 26 (RS-E2E-OBS-04): User Preferences Schema Is Boolean, Not Subdocument
* **Affected Endpoint:** `PUT /api/v1/users/preferences`
* **Status:** ℹ️ Handled & Documented
* **Root Cause & Impact:** In the `User` schema, `preferences.notifications` is defined as a `boolean` flag (`true`/`false`), not a nested object (e.g. `{ email: boolean, push: boolean, sms: boolean }`). Payloads sending an object cause Mongoose cast validation errors.

#### Issue 27 (RS-E2E-OBS-05): Admin User Catalogue Response Uses Nested Data Wrapper
* **Affected Endpoint:** `GET /api/v1/users`
* **Status:** ℹ️ Handled & Documented
* **Root Cause & Impact:** Standard endpoints return pagination at the root of `res.body`. The admin user endpoint nests pagination inside `res.body.data`: `{ users: [...], pagination: { total, page, limit, pages } }`. Client integration must deserialize from `res.body.data.pagination`.

#### Issue 28 (RS-E2E-OBS-06): Project Floor Plans Require Exact Configuration Attributes
* **Affected Endpoint:** `POST /api/v1/projects/:id/floor-plans`
* **Status:** ℹ️ Handled & Documented
* **Root Cause & Impact:** Adding a floor plan unit layout fails validation unless both `configurationName: string` and `floorPlanImage: string` are provided. Field names such as `name`, `unitType`, or `image` are rejected by schema validators.

#### Issue 29 (RS-E2E-OBS-07): Auction Bid Submission Route Singular vs Plural Divergence
* **Affected Endpoint:** `POST /api/v1/auctions/:id/bid`
* **Status:** ℹ️ Handled & Documented
* **Root Cause & Impact:** Standard REST resource collections typically use plural nouns (e.g. `/auctions/:id/bids`). Reality-Snap defines this route as singular `/api/v1/auctions/:id/bid`. Requests to `/bids` return `404 Not Found`.

#### Issue 30 (RS-E2E-OBS-08): Won Auction Item Identification Uses Custom Property
* **Affected Endpoint:** `GET /api/v1/auctions/won`
* **Status:** ℹ️ Handled & Documented
* **Root Cause & Impact:** When querying won auctions, the resulting documents identify the winning auction via `auctionId` instead of the standard root MongoDB `_id`. Frontend clients must map `item.auctionId` to navigate to auction details.

#### Issue 31 (RS-E2E-OBS-09): Escrow Settlement Nested Route Path Deviation
* **Affected Endpoint:** `POST /api/v1/auctions/:id/emd/settle/:regId`
* **Status:** ℹ️ Handled & Documented
* **Root Cause & Impact:** Escrow deposit settlement is routed under `/api/v1/auctions/:id/emd/settle/:registrationId` rather than a dedicated `/api/v1/escrow/settle` controller. Requests to generic escrow endpoints fail with `404 Not Found`.

#### Issue 32 (RS-E2E-OBS-10): Marketplace Lead Purchase Evaluates Subscription Before 404
* **Affected Endpoint:** `POST /api/v1/leads/marketplace/:id/purchase`
* **Status:** ℹ️ Handled & Documented Order of Operations
* **Root Cause & Impact:** `LeadService.purchaseLead` evaluates whether the caller has an active paid subscription before querying the database for the requested `leadId`. An unsubscribed user attempting to purchase a non-existent lead receives `403 Forbidden` instead of `404 Not Found`.

#### Issue 33 (RS-E2E-OBS-11): Lead Marketplace Purchase Strict Billing Cycle Prerequisite
* **Affected Endpoint:** `POST /api/v1/leads/marketplace/:id/purchase`
* **Status:** ℹ️ Handled & Documented
* **Root Cause & Impact:** A subscription record with `status: 'active'` is insufficient to unlock marketplace leads if `billingCycle` is undefined. The service strictly requires `billingCycle === 'monthly' || billingCycle === 'yearly'`, throwing `403 Forbidden` otherwise.

#### Issue 34 (RS-E2E-OBS-12): Listing Upgrade Authorization Returns 404 Instead of 403
* **Affected Endpoint:** `POST /api/v1/payments/upgrade-listing`
* **Status:** ℹ️ Handled & Documented REST Deviation
* **Root Cause & Impact:** When a user attempts to upgrade or promote a property listing owned by another user, the query `Property.findOne({ _id: propertyId, owner: userId })` returns null. The service throws `new AppError('Property not found or unauthorized to promote', 404)` instead of standard `403 Forbidden`.

#### Issue 35 (RS-E2E-OBS-13): Vendor Consultation Booking Schema Naming Divergence
* **Affected Endpoint:** `POST /api/v1/vendors/:id/slots`, `POST /api/v1/vendors/:id/book-slot`
* **Status:** ℹ️ Handled & Documented
* **Root Cause & Impact:** On the `Vendor` Mongoose document, the consultation calendar array is named `bookingSlots`. API consumers sending payloads with `slots` or `consultations` encounter silent drops or schema rejection.

#### Issue 36 (RS-E2E-OBS-14): System Health Check Diagnosis Top-Level Response Envelope
* **Affected Endpoint:** `GET /api/v1/health`
* **Status:** ℹ️ Handled & Documented
* **Root Cause & Impact:** Most API routes wrap response payloads inside `{ success: true, data: { ... } }`. The health check route (`GET /api/v1/health`) bypasses this envelope and returns top-level diagnostics (`{ status: 'healthy', database: { healthy: true, status: 'connected' }, uptime, timestamp }`) for standard load-balancer and container probe compatibility.

---

## 4. Verification & Testing Evidence

All 36 issues and architectural contracts documented in this report have been verified across the test automation suite:
* **22 Remediated Production Bugs**: Verified by unit test suites (`tests/unit/pdf.util.test.ts`, `payment.service.test.ts`, `upload.service.test.ts`, `ad.service.test.ts`) and static TypeScript checks (`0` compiler errors).
* **14 API Contract Discrepancies & Gotchas**: Verified by **250 / 250 passing tests** across the 8 E2E lifecycle test suites without altering backend production logic:
  1. [`BACKEND_PROPERTY_E2E_TEST_REPORT.md`](file:///e:/Workspace/MAD/Reality-Snap/server/BACKEND_PROPERTY_E2E_TEST_REPORT.md) (45 tests)
  2. [`BACKEND_AUTH_USER_E2E_TEST_REPORT.md`](file:///e:/Workspace/MAD/Reality-Snap/server/BACKEND_AUTH_USER_E2E_TEST_REPORT.md) (29 tests)
  3. [`BACKEND_BUILDER_PROJECT_E2E_TEST_REPORT.md`](file:///e:/Workspace/MAD/Reality-Snap/server/BACKEND_BUILDER_PROJECT_E2E_TEST_REPORT.md) (26 tests)
  4. [`BACKEND_AUCTION_E2E_TEST_REPORT.md`](file:///e:/Workspace/MAD/Reality-Snap/server/BACKEND_AUCTION_E2E_TEST_REPORT.md) (23 tests)
  5. [`BACKEND_LEAD_CRM_E2E_TEST_REPORT.md`](file:///e:/Workspace/MAD/Reality-Snap/server/BACKEND_LEAD_CRM_E2E_TEST_REPORT.md) (26 tests)
  6. [`BACKEND_PAYMENT_SUBSCRIPTION_E2E_TEST_REPORT.md`](file:///e:/Workspace/MAD/Reality-Snap/server/BACKEND_PAYMENT_SUBSCRIPTION_E2E_TEST_REPORT.md) (20 tests)
  7. [`BACKEND_ENGAGEMENT_SUPPORT_E2E_TEST_REPORT.md`](file:///e:/Workspace/MAD/Reality-Snap/server/BACKEND_ENGAGEMENT_SUPPORT_E2E_TEST_REPORT.md) (39 tests)
  8. [`BACKEND_ADMIN_VENDOR_E2E_TEST_REPORT.md`](file:///e:/Workspace/MAD/Reality-Snap/server/BACKEND_ADMIN_VENDOR_E2E_TEST_REPORT.md) (42 tests)

---
*Report generated and consolidated from Reality-Snap E2E Testing & Audit artifacts.*
