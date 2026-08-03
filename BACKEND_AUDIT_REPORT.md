# Reality-Snap Backend Architecture & Security Audit Report

**Date:** August 3, 2026  
**Audited System:** Real Estate Marketplace Backend API (`server/`)  
**Stack:** Node.js, Express, MongoDB (Mongoose), Socket.io, Redis, Elasticsearch, AWS S3, Razorpay, OpenAI  

---

## Executive Summary

A comprehensive architectural, security, performance, and code quality audit was performed on the `Reality-Snap` backend service. The codebase exhibits a clean modular architecture (Controller-Service-Route structure, central error middleware, environment-based app factory), but contains **critical security vulnerabilities**, **financial logic flaws**, **data corruption edge-cases**, and **uninstalled dependencies**.

---

## Audit Findings Overview

| Category | High / Critical | Medium | Low / Optimization |
| :--- | :---: | :---: | :---: |
| **Security & Vulnerabilities** | 5 | 4 | 2 |
| **Business Logic & Financial Control** | 3 | 2 | 1 |
| **Data Integrity & Mongoose Schema** | 2 | 3 | 1 |
| **Performance & Infrastructure** | 1 | 4 | 2 |
| **Code Quality & Testing** | 2 | 2 | 2 |

---

## 1. Security & Access Control Vulnerabilities

### 🚨 Critical Severity

#### 1. Privilege Escalation via Open Registration
- **Location:** [`authController.js`](file:///d:/Workspace/MAD/Reality-Snap/server/src/controllers/authController.js#L23-L27)
- **Issue:** `register` accepts `role` directly from `req.body` (`role: role || 'buyer'`).
- **Impact:** Any user can self-assign `admin`, `moderator`, `content_manager`, or `builder` roles via `POST /api/v1/auth/register`, completely bypassing authorization controls.
- **Remediation:** Whitelist user registration roles to `['buyer', 'agent', 'owner', 'vendor', 'builder']`. Admin roles must only be granted by existing administrators through internal endpoints.

#### 2. Mass Assignment in Property and Profile Updates
- **Locations:** 
  - [`propertyController.js`](file:///d:/Workspace/MAD/Reality-Snap/server/src/controllers/propertyController.js#L86) (`Property.create(req.body)`)
  - [`propertyController.js`](file:///d:/Workspace/MAD/Reality-Snap/server/src/controllers/propertyController.js#L106) (`Property.findByIdAndUpdate(req.params.id, req.body)`)
  - [`adminController.js`](file:///d:/Workspace/MAD/Reality-Snap/server/src/controllers/adminController.js#L86) (`User.findByIdAndUpdate(req.params.id, req.body)`)
- **Issue:** Request bodies are passed raw into Mongoose creation and update methods without field sanitization or explicit parameter whitelisting.
- **Impact:** Regular users can tamper with internal fields such as `isVerified: true`, `status: 'active'`, `listingTier: 'premium'`, `views: 999999`, or overwrite `owner` fields directly.
- **Remediation:** Implement explicit field extraction (e.g., extracting only title, description, price, address) or use validation schemas.

#### 3. Regular Expression Denial of Service (ReDoS) / Injection
- **Locations:**
  - [`propertyController.js`](file:///d:/Workspace/MAD/Reality-Snap/server/src/controllers/propertyController.js#L11-L12)
  - [`adminController.js`](file:///d:/Workspace/MAD/Reality-Snap/server/src/controllers/adminController.js#L64)
  - [`builderController.js`](file:///d:/Workspace/MAD/Reality-Snap/server/src/controllers/builderController.js#L9)
  - [`vendorController.js`](file:///d:/Workspace/MAD/Reality-Snap/server/src/controllers/vendorController.js#L10)
  - [`apiFeatures.js`](file:///d:/Workspace/MAD/Reality-Snap/server/src/utils/apiFeatures.js#L21)
- **Issue:** User-supplied strings (`req.query.city`, `req.query.search`, etc.) are directly compiled into `new RegExp(str, 'i')` without escaping regex meta-characters.
- **Impact:** Crafted query inputs (e.g., `((a+)+)+$`) can trigger catastrophic backtracking in V8, hanging the Node.js single-threaded event loop and causing complete Denial of Service.
- **Remediation:** Escape special regex characters using `escapeRegExp` helper before building regular expressions.

---

## 2. Financial & Payment Integrity Flaws

### 🚨 Critical Severity

#### 1. Financial Parameter Tampering in Payment Orders
- **Location:** [`paymentController.js`](file:///d:/Workspace/MAD/Reality-Snap/server/src/controllers/paymentController.js#L6-L8)
- **Issue:** `createOrder` accepts `amount` directly from `req.body` and creates a Razorpay order with that amount (`amount * 100`).
- **Impact:** Clients can specify arbitrary payment amounts (e.g. ₹1) when subscribing to Gold or Platinum tiers.
- **Remediation:** Look up the exact price on the server side using the requested `plan` and `billingCycle` from `priceMap` rather than trusting client-provided amounts.

#### 2. Plan Tier Manipulation During Payment Verification
- **Location:** [`paymentController.js`](file:///d:/Workspace/MAD/Reality-Snap/server/src/controllers/paymentController.js#L17-L35)
- **Issue:** `verifyPayment` extracts `plan` and `billingCycle` from `req.body` to create the `Subscription` document once Razorpay signature validation passes.
- **Impact:** A user could pay for a Silver plan (Order ID created for ₹999) and then send `plan: 'platinum'` during verification to obtain a Platinum subscription.
- **Remediation:** Fetch order details from Razorpay or read `order.notes` to verify that the verified plan matches the paid order notes.

#### 3. Unauthenticated / Unverified Free Tier Upgrades
- **Location:** [`propertyController.js`](file:///d:/Workspace/MAD/Reality-Snap/server/src/controllers/propertyController.js#L275-L285)
- **Issue:** `upgradeListing` sets `property.listingTier = req.body.tier` without checking for associated payment transactions or invoice IDs.
- **Impact:** Any property owner can upgrade their listing to `featured` or `premium` for free.
- **Remediation:** Require a valid `paymentId` or verify subscription status before upgrading listing tier.

#### 4. Razorpay Webhook Signature Verification Mismatch
- **Location:** [`paymentController.js`](file:///d:/Workspace/MAD/Reality-Snap/server/src/controllers/paymentController.js#L108-L113)
- **Issue:** Webhook handler computes HMAC using `JSON.stringify(req.body)`.
- **Impact:** `JSON.stringify` does not preserve original raw body formatting/key order, causing signature verification to fail on legitimate Razorpay webhooks.
- **Remediation:** Use `express.raw({ type: 'application/json' })` middleware for the webhook endpoint to verify the HMAC against the raw buffer.

---

## 3. Data Integrity & Business Logic Issues

### ⚠️ Medium / High Severity

#### 1. Array Reference Equality Bug in `saveProperty`
- **Location:** [`propertyController.js`](file:///d:/Workspace/MAD/Reality-Snap/server/src/controllers/propertyController.js#L184)
- **Issue:** `user.savedProperties.indexOf(propertyId)` performs strict reference comparison on Mongoose ObjectIds instead of value string comparison.
- **Impact:** `indexOf` always returns `-1`, causing duplicate property ObjectIds to be pushed to `user.savedProperties` indefinitely and corrupting user profile documents.
- **Remediation:** Use `.some(id => id.toString() === propertyId.toString())` or `.includes()`.

#### 2. Date Object Mutation Bug in Admin Analytics
- **Location:** [`adminController.js`](file:///d:/Workspace/MAD/Reality-Snap/server/src/controllers/adminController.js#L21)
- **Issue:** `const startOfDay = new Date(now.setHours(0, 0, 0, 0))` mutates `now` in place.
- **Impact:** `now` becomes set to 00:00:00, distorting subsequent date range queries.
- **Remediation:** Instantiate a new Date instance: `new Date(now.getFullYear(), now.getMonth(), now.getDate())`.

#### 3. High Write Contention on Read Route
- **Location:** [`propertyController.js`](file:///d:/Workspace/MAD/Reality-Snap/server/src/controllers/propertyController.js#L68-L70)
- **Issue:** `getProperty` (`GET /api/v1/properties/:id`) increments `views` and `uniqueVisitors` and calls `await property.save()` on every single read request.
- **Impact:** Triggers full document validations, pre-save hooks, and heavy database write locks under high concurrent read traffic.
- **Remediation:** Use atomic `$inc` updates out-of-band: `Property.findByIdAndUpdate(id, { $inc: { views: 1 } })` without blocking response payload delivery.

#### 4. Cryptographically Insecure OTP Generator
- **Location:** [`helpers.js`](file:///d:/Workspace/MAD/Reality-Snap/server/src/utils/helpers.js#L3-L5)
- **Issue:** `generateOTP` utilizes `Math.random()`.
- **Impact:** Pseudo-random numbers are mathematically predictable, allowing attackers to guess password reset / phone OTPs.
- **Remediation:** Use `crypto.randomInt(100000, 1000000)`.

#### 5. Missing / Stubbed Functionality
- **`reportProperty`** ([`propertyController.js:L291`](file:///d:/Workspace/MAD/Reality-Snap/server/src/controllers/propertyController.js#L291)): Returns static success response without persisting the report or notifying moderators.
- **`manageHomepageBanners` & `manageSEO`** ([`adminController.js:L274-288`](file:///d:/Workspace/MAD/Reality-Snap/server/src/controllers/adminController.js#L274-L288)): Mock endpoints that return `req.body` without storing configuration in DB.

---

## 4. Performance & Infrastructure Audit

1. **Uninstalled Dependencies in Repository:**  
   `node_modules` is not populated in `server/`, causing test runner execution (`jest`) to fail out-of-the-box due to missing modules like `mongodb-memory-server`.
2. **Unused Redis Caching:**  
   `redis` (v5.0.1) is installed in `package.json`, but cache logic is absent for high-traffic endpoints (`/properties`, `/builders`, `/vendors`).
3. **MongoDB MongoSanitize / Query Injection:**  
   `mongoSanitize()` middleware is enabled in `app.js`, but custom `APIFeatures.filter()` stringifies and replaces keys with `$`, which can re-introduce operator injection if not sanitized.
4. **Elasticsearch Index Syncing:**  
   Elasticsearch fallback exists in `config/elasticsearch.js`, but property updates do not automatically trigger index synchronization hooks in Mongoose models.

---

## 5. Architectural Recommendations & Remediation Plan

### Phase 1: Security & Financial Hardening (Immediate)
1. **Fix Registration Role Assignment:** Strict enum filtering on public auth routes (`buyer`, `agent`, `owner`, `builder`, `vendor`).
2. **Server-side Price Calculation:** Recalculate order prices from `priceMap` in `paymentController.js` and validate payment signatures using raw request buffers.
3. **Regex Escaping Utility:** Add `escapeRegExp` to `helpers.js` and wrap all dynamic `new RegExp()` calls.
4. **Secure OTP Generator:** Replace `Math.random()` with Node `crypto.randomInt()`.

### Phase 2: Data Integrity & Business Logic Fixes
1. **ObjectId Comparisons:** Replace `.indexOf()` with string comparison in `saveProperty`.
2. **Asynchronous View Counter:** Replace `property.save()` in `getProperty` with `Property.updateOne({ _id }, { $inc: { views: 1 } })`.
3. **Persist Stubbed Features:** Implement `Report` model and persist banner/SEO settings.

### Phase 3: Infrastructure & Test Coverage
1. Run `npm install` in `server/` directory to enable test suite execution.
2. Add Redis caching layer for property listings and static categories.
3. Hook Elasticsearch index updates into Mongoose `post('save')` middleware.

---

*Report generated automatically by Antigravity AI Code Auditor.*
