# Reality Snap Backend Server — Comprehensive Bug Audit & Vulnerability Report

**Audit Date:** September 5, 2026  
**Target Codebase:** `e:\Workspace\MAD\Reality-Snap\server`  
**Architecture:** Node.js, Express, TypeScript, Mongoose (MongoDB), Redis, Socket.IO  
**Scope:** Complete static code analysis, security review, concurrency audit, business logic verification, and test execution analysis.

---

## 1. Executive Summary

A comprehensive code audit was conducted on the **Reality Snap Backend Server**. The audit evaluated all 25 modules, including Authentication, Payments, Property Listings, Auctions, Chat, WebSockets, AI Services, File Uploads, Lead Management, and Scheduled Jobs.

While the server features a modular hybrid-monolithic architecture with TypeScript types and Zod validation, the audit uncovered **22 significant bugs and architectural defects**, ranging from critical security vulnerabilities to silent payment webhook corruptions, database query crashes, and broken real-time communication.

### Vulnerability & Defect Breakdown

| Severity | Count | Primary Areas Impacted |
| :--- | :---: | :--- |
| 🔴 **Critical (P0)** | **6** | Auth Bypass, Payment IDOR, Webhook Corruption, Arbitrary File Deletion, CORS Reflection |
| 🟠 **High (P1)** | **7** | Geo Query Crash (`$near`), Corrupt PDF Streams, Auction Reserve Bypass, Concurrency Race Conditions |
| 🟡 **Medium (P2)** | **5** | Real-Time Chat Disconnect, Schema Enum Violations, Free Lead Exploitation, Dead Webhook Dispatch |
| 🟢 **Low / Quality (P3)** | **4** | Floating Promises, Autocomplete Unbounded Scans, Ticket ID Collisions, Orphaned Sessions |
| **Total Issues** | **22** | |

---

## 2. Bug Summary Matrix

| # | Bug Title | Affected File(s) | Severity | Category |
| :-: | :--- | :--- | :-: | :--- |
| **1** | Email Verification Always Fails Due to Plaintext vs SHA-256 Hash Comparison | [`src/modules/auth/auth.service.ts`](file:///e:/Workspace/MAD/Reality-Snap/server/src/modules/auth/auth.service.ts#L417) | 🔴 Critical | Auth / Security |
| **2** | Password Reset Allows Any OTP Type (Verification/Login OTP Reuse) | [`src/modules/auth/auth.service.ts`](file:///e:/Workspace/MAD/Reality-Snap/server/src/modules/auth/auth.service.ts#L286) | 🔴 Critical | Auth / Security |
| **3** | Payment Verification IDOR Allows Subscribing with Other Users' Orders | [`src/modules/payment/payment.service.ts`](file:///e:/Workspace/MAD/Reality-Snap/server/src/modules/payment/payment.service.ts#L385-L530) | 🔴 Critical | Payment / Security |
| **4** | Webhook Handler Hardcodes 'Gold' Tier & Monthly Cycle for All Payments | [`src/modules/payment/payment.service.ts`](file:///e:/Workspace/MAD/Reality-Snap/server/src/modules/payment/payment.service.ts#L933-L945) | 🔴 Critical | Business Logic |
| **5** | Missing Express Raw Body Causes Webhook HMAC Verification to Fail in Production | [`src/app.ts`](file:///e:/Workspace/MAD/Reality-Snap/server/src/app.ts#L22), [`src/modules/payment/payment.controller.ts`](file:///e:/Workspace/MAD/Reality-Snap/server/src/modules/payment/payment.controller.ts#L85) | 🔴 Critical | Webhooks / Security |
| **6** | Wildcard CORS with `credentials: true` Enables Arbitrary Origin Reflection | [`src/config/cors.config.ts`](file:///e:/Workspace/MAD/Reality-Snap/server/src/config/cors.config.ts#L8-L59) | 🔴 Critical | Security |
| **7** | Arbitrary File Deletion IDOR Bypass for Untracked Uploads | [`src/modules/upload/upload.service.ts`](file:///e:/Workspace/MAD/Reality-Snap/server/src/modules/upload/upload.service.ts#L255-L295) | 🔴 Critical | Storage / IDOR |
| **8** | MongoDB `$near` Inside `Property.countDocuments()` Throws Fatal Server Error | [`src/modules/property/property.service.ts`](file:///e:/Workspace/MAD/Reality-Snap/server/src/modules/property/property.service.ts#L346-L373) | 🟠 High | Database / Geo |
| **9** | Brochure Generation Creates Corrupted PDF Files Across Multiple Modules | [`src/modules/property/property.service.ts`](file:///e:/Workspace/MAD/Reality-Snap/server/src/modules/property/property.service.ts#L1187-L1199), [`src/modules/auction/auction.service.ts`](file:///e:/Workspace/MAD/Reality-Snap/server/src/modules/auction/auction.service.ts#L591-L603), [`src/modules/project/project.service.ts`](file:///e:/Workspace/MAD/Reality-Snap/server/src/modules/project/project.service.ts#L679-L691) | 🟠 High | File Generation |
| **10** | Auction Declares Winner and Sells Property Even When Reserve Price Is Not Met | [`src/modules/auction/auction.service.ts`](file:///e:/Workspace/MAD/Reality-Snap/server/src/modules/auction/auction.service.ts#L825-L838), [`src/jobs/auction-status.job.ts`](file:///e:/Workspace/MAD/Reality-Snap/server/src/jobs/auction-status.job.ts#L50-L70) | 🟠 High | Business Logic |
| **11** | Ad Click & Impression Counter Concurrency Race Condition | [`src/modules/ad/ad.service.ts`](file:///e:/Workspace/MAD/Reality-Snap/server/src/modules/ad/ad.service.ts#L177-L242) | 🟠 High | Concurrency |
| **12** | AI Recommendations Query Uses Non-Existent `bedrooms` Top-Level Field | [`src/modules/ai/ai.service.ts`](file:///e:/Workspace/MAD/Reality-Snap/server/src/modules/ai/ai.service.ts#L896) | 🟠 High | Query Logic |
| **13** | Review Replies Allow Any User to Reply When Developer Has No Assigned Owner | [`src/modules/review/review.service.ts`](file:///e:/Workspace/MAD/Reality-Snap/server/src/modules/review/review.service.ts#L229-L232) | 🟠 High | Authorization |
| **14** | Real-Time Chat WebSocket Event `emitChatMessage` Is Never Dispatched | [`src/socket/gateway.ts`](file:///e:/Workspace/MAD/Reality-Snap/server/src/socket/gateway.ts#L312), [`src/modules/chat/chat.service.ts`](file:///e:/Workspace/MAD/Reality-Snap/server/src/modules/chat/chat.service.ts#L183) | 🟡 Medium | WebSockets |
| **15** | Background Jobs Demote Properties to Non-Existent Schema Enum `'standard'` | [`src/jobs/subscription-lifecycle.job.ts`](file:///e:/Workspace/MAD/Reality-Snap/server/src/jobs/subscription-lifecycle.job.ts#L62), [`src/jobs/listing-expiry.job.ts`](file:///e:/Workspace/MAD/Reality-Snap/server/src/jobs/listing-expiry.job.ts#L66) | 🟡 Medium | Database / Schema |
| **16** | Outbound CRM Lead Webhooks Are Never Dispatched On Lifecycle Events | [`src/modules/lead/lead.service.ts`](file:///e:/Workspace/MAD/Reality-Snap/server/src/modules/lead/lead.service.ts#L579) | 🟡 Medium | Integration |
| **17** | Free Marketplace Lead Purchase Allows Subscribed Users to Bypass Payment | [`src/modules/lead/lead.service.ts`](file:///e:/Workspace/MAD/Reality-Snap/server/src/modules/lead/lead.service.ts#L398-L409) | 🟡 Medium | Business Logic |
| **18** | Property Listing Quota Middleware Is Never Enforced on `POST /properties` | [`src/modules/property/property.routes.ts`](file:///e:/Workspace/MAD/Reality-Snap/server/src/modules/property/property.routes.ts#L90-L96) | 🟡 Medium | Business Logic |
| **19** | Support Ticket ID Collision Crash Under Concurrent Traffic | [`src/modules/support/support.service.ts`](file:///e:/Workspace/MAD/Reality-Snap/server/src/modules/support/support.service.ts#L37-L40) | 🟢 Low | Concurrency |
| **20** | Duplicate Background Subscription Expiry Jobs Result in Double Notifications | [`src/jobs/index.ts`](file:///e:/Workspace/MAD/Reality-Snap/server/src/jobs/index.ts#L18-L20) | 🟢 Low | Background Jobs |
| **21** | Account Deletion Leaves Active JWT Refresh Sessions and Orphaned Records | [`src/modules/user/user.service.ts`](file:///e:/Workspace/MAD/Reality-Snap/server/src/modules/user/user.service.ts#L43-L49) | 🟢 Low | Data Lifecycle |
| **22** | Unhandled Floating Promises Lead to Jest Teardown Errors and Worker Leaks | [`src/modules/auction/auction.service.ts`](file:///e:/Workspace/MAD/Reality-Snap/server/src/modules/auction/auction.service.ts#L151), [`src/modules/payment/payment.service.ts`](file:///e:/Workspace/MAD/Reality-Snap/server/src/modules/payment/payment.service.ts#L446) | 🟢 Low | Stability / Testing |

---

## 3. Deep Dive into Critical Vulnerabilities (P0)

### Bug 1: Email Verification Always Fails Due to Plaintext vs SHA-256 Hash Comparison
* **File:** [`src/modules/auth/auth.service.ts`](file:///e:/Workspace/MAD/Reality-Snap/server/src/modules/auth/auth.service.ts#L415-L426)
* **Lines:** 417
* **Problem:** When an OTP is requested in `requestOtp`, the 6-digit code is hashed with SHA-256 via `hashToken(otpCode)` before being saved in `user.otp.code`. However, in `verifyEmail`, the code does not hash the incoming parameter:
  ```typescript
  // In auth.service.ts line 417:
  static async verifyEmail(userId: string, otp: string) {
    const user = await User.findById(userId);
    if (!user || !user.otp || user.otp.code !== otp || user.otp.expiresAt < new Date()) {
      throw new AppError('Invalid or expired OTP code', 400);
    }
    user.isEmailVerified = true;
    ...
  }
  ```
* **Impact:** `user.otp.code` is a 64-character SHA-256 hex string, while `otp` is a 6-digit string (e.g. `'481923'`). They will **never** match. Authenticated users can never verify their email addresses via this endpoint.
* **Remediation:**
  ```typescript
  const hashedInputOtp = hashToken(otp);
  if (!user || !user.otp || (user.otp.code !== hashedInputOtp && user.otp.code !== otp) || user.otp.expiresAt < new Date()) {
    throw new AppError('Invalid or expired OTP code', 400);
  }
  ```

---

### Bug 2: Password Reset Allows Any OTP Type (Verification/Login OTP Reuse)
* **File:** [`src/modules/auth/auth.service.ts`](file:///e:/Workspace/MAD/Reality-Snap/server/src/modules/auth/auth.service.ts#L280-L290)
* **Lines:** 283–290
* **Problem:** In `resetPassword`, the verification check validates only that `user.otp.code === hashedInputOtp`. It **does not** verify `user.otp.type === 'password_reset'`:
  ```typescript
  // In auth.service.ts line 286:
  if (
    !user ||
    !user.otp ||
    (user.otp.code !== hashedInputOtp && user.otp.code !== input.otp) ||
    user.otp.expiresAt < new Date()
  ) {
    throw new AppError('Invalid or expired OTP code', 400);
  }
  ```
* **Impact:** An attacker who triggers an email or phone verification OTP can use that same OTP to reset the user's password if the OTP code is intercepted or shared.
* **Remediation:** Add `user.otp.type !== 'password_reset'` to the validation check:
  ```typescript
  if (
    !user ||
    !user.otp ||
    user.otp.type !== 'password_reset' ||
    (user.otp.code !== hashedInputOtp && user.otp.code !== input.otp) ||
    user.otp.expiresAt < new Date()
  ) {
    throw new AppError('Invalid or expired OTP code', 400);
  }
  ```

---

### Bug 3: Payment Verification IDOR Allows Subscribing with Other Users' Orders
* **File:** [`src/modules/payment/payment.service.ts`](file:///e:/Workspace/MAD/Reality-Snap/server/src/modules/payment/payment.service.ts#L385-L442) & [`src/modules/payment/payment.service.ts`](file:///e:/Workspace/MAD/Reality-Snap/server/src/modules/payment/payment.service.ts#L477-L531)
* **Lines:** 386–390, 427, 478–482, 516
* **Problem:** In both `verifyPayment` (Razorpay) and `verifyStripePayment` (Stripe), the code looks up the transaction solely by `razorpayOrderId` or `stripePaymentIntentId`:
  ```typescript
  const transaction = await Transaction.findOne({ razorpayOrderId: input.razorpayOrderId });
  if (!transaction) {
    throw new AppError('Transaction order not found', 404);
  }
  ...
  // Line 427:
  const createdSubs = await Subscription.create([
    {
      user: new Types.ObjectId(userId), // <--- Uses req.user.id instead of transaction.user
      plan: input.plan,
      ...
    }
  ]);
  ```
* **Impact:** The service does not check if `transaction.user.toString() === userId`. A malicious user can take an `order_id` belonging to another user, submit `POST /api/v1/payments/verify`, and have the subscription activated on their own user account.
* **Remediation:** Ensure `transaction.user.toString() === userId` before processing, and bind the created subscription to `transaction.user`.

---

### Bug 4: Webhook Handler Hardcodes 'Gold' Tier & Monthly Cycle for All Payments
* **File:** [`src/modules/payment/payment.service.ts`](file:///e:/Workspace/MAD/Reality-Snap/server/src/modules/payment/payment.service.ts#L933-L945)
* **Lines:** 933–945
* **Problem:** In `handleWebhook`, when Razorpay captures a payment (`payment.captured` or `order.paid`), the code unconditionally creates or updates the subscription with hardcoded values:
  ```typescript
  await Subscription.findOneAndUpdate(
    { razorpayOrderId: orderId },
    {
      user: transaction.user,
      plan: 'gold',               // <--- Hardcoded!
      billingCycle: 'monthly',    // <--- Hardcoded!
      status: 'active',
      startDate,
      endDate,
    },
    { upsert: true, new: true, session }
  );
  ```
* **Impact:**
  1. A customer who paid for a **Platinum** yearly plan (₹49,999) gets downgraded to **Gold** monthly (expires in 30 days).
  2. A customer who paid for a **Silver** plan gets upgraded to **Gold**.
  3. If the payment was for `listing_upgrade` (`purpose: 'listing_upgrade'`), it creates a subscription instead of featuring the property listing!
* **Remediation:** Retrieve plan details, cycle, and purpose from `transaction.metadata` or `transaction.purpose`:
  ```typescript
  if (transaction.purpose === 'listing_upgrade') {
    await Property.updateOne({ _id: transaction.propertyId }, { $set: { isFeatured: true } });
  } else {
    await Subscription.findOneAndUpdate(
      { razorpayOrderId: orderId },
      {
        user: transaction.user,
        plan: transaction.plan || 'silver',
        billingCycle: transaction.billingCycle || 'monthly',
        status: 'active',
        startDate,
        endDate: transaction.billingCycle === 'yearly'
          ? new Date(startDate.setFullYear(startDate.getFullYear() + 1))
          : new Date(startDate.setMonth(startDate.getMonth() + 1)),
      },
      { upsert: true, new: true, session }
    );
  }
  ```

---

### Bug 5: Missing Express Raw Body Causes Webhook HMAC Verification to Fail in Production
* **File:** [`src/app.ts`](file:///e:/Workspace/MAD/Reality-Snap/server/src/app.ts#L22-L23), [`src/modules/payment/payment.controller.ts`](file:///e:/Workspace/MAD/Reality-Snap/server/src/modules/payment/payment.controller.ts#L85), [`src/config/razorpay.config.ts`](file:///e:/Workspace/MAD/Reality-Snap/server/src/config/razorpay.config.ts#L68)
* **Problem:**
  - `app.ts` parses JSON using `app.use(express.json({ limit: '10mb' }))` without capturing `req.rawBody`.
  - In `payment.controller.ts`, line 85: `const rawBody = (req as any).rawBody || req.body;`.
  - In `razorpay.config.ts`, line 68: `typeof rawBody === 'string' ? rawBody : JSON.stringify(rawBody)`.
* **Impact:** In production, `JSON.stringify(req.body)` alters whitespace, key ordering, and character formatting compared to the exact raw HTTP payload sent by Razorpay. Consequently, `crypto.timingSafeEqual` signature verification **always fails**, causing genuine payment webhook notifications to be rejected with a `400 Invalid Razorpay webhook signature`.
* **Remediation:** In `src/app.ts`, preserve the raw buffer during JSON parsing:
  ```typescript
  app.use(
    express.json({
      limit: '10mb',
      verify: (req: any, _res, buf) => {
        req.rawBody = buf.toString('utf8');
      },
    })
  );
  ```

---

### Bug 6: Wildcard CORS with `credentials: true` Enables Arbitrary Origin Reflection
* **File:** [`src/config/cors.config.ts`](file:///e:/Workspace/MAD/Reality-Snap/server/src/config/cors.config.ts#L7-L59)
* **Lines:** 8–12, 42–43, 61
* **Problem:** In `getAllowedOrigins()`:
  ```typescript
  if (!originSetting || originSetting === '*') {
    return true;
  }
  ```
  And `corsOptions` specifies `credentials: true`. Under the W3C CORS specification, when `origin` is a function returning `true` with `credentials: true`, Express's `cors` library sets `Access-Control-Allow-Origin: <Origin of Request>` and `Access-Control-Allow-Credentials: true`.
* **Impact:** Any arbitrary malicious domain can initiate cross-origin authenticated requests with cookies, enabling Cross-Site Script Inclusion / data exfiltration of private APIs.
* **Remediation:** In production, do not return `true`. Restrict origins to explicit domains:
  ```typescript
  if (!originSetting || originSetting === '*') {
    if (config.isProduction) {
      return [config.app.frontendUrl, config.app.adminUrl].filter(Boolean);
    }
    return true;
  }
  ```

---

### Bug 7: Arbitrary File Deletion IDOR Bypass for Untracked Uploads
* **File:** [`src/modules/upload/upload.service.ts`](file:///e:/Workspace/MAD/Reality-Snap/server/src/modules/upload/upload.service.ts#L254-L298)
* **Lines:** 259–266
* **Problem:**
  ```typescript
  const uploadRecord = await Upload.findOne({
    $or: [{ key }, { key: sanitizedKey }, { key: `${config.storage.uploadDir}/${sanitizedKey}` }],
  });

  if (uploadRecord && user) {
    const isOwner = user.id && uploadRecord.uploadedBy && uploadRecord.uploadedBy.toString() === user.id.toString();
    const isAdmin = user.role === 'admin';

    if (!isOwner && !isAdmin) {
      throw new AppError('Forbidden: You do not have permission to delete this file', 403);
    }
  }

  // Deletion proceeds if uploadRecord is null!
  const localPath = path.join(process.cwd(), config.storage.uploadDir, sanitizedKey);
  if (fs.existsSync(localPath)) {
    await fs.promises.unlink(localPath);
  }
  ```
* **Impact:** If a file is uploaded without an `Upload` database record (such as system images, legacy assets, brochures, or unindexed files), `uploadRecord` is `null`. The `if (uploadRecord && user)` block is skipped, allowing **any authenticated user to delete files from the local storage disk**.
* **Remediation:** If `uploadRecord` is not found, enforce that only `admin` users can delete:
  ```typescript
  if (!uploadRecord && user?.role !== 'admin') {
    throw new AppError('File record not found or permission denied', 403);
  }
  ```

---

## 4. Deep Dive into High Severity Bugs (P1)

### Bug 8: MongoDB `$near` Inside `Property.countDocuments()` Throws Fatal Server Error
* **File:** [`src/modules/property/property.service.ts`](file:///e:/Workspace/MAD/Reality-Snap/server/src/modules/property/property.service.ts#L346-L374)
* **Lines:** 346–357, 372
* **Problem:** In `getProperties`, when `nearLat` and `nearLng` query params are passed:
  ```typescript
  filter.location = {
    $near: {
      $geometry: { type: 'Point', coordinates: [query.nearLng, query.nearLat] },
      $maxDistance: radiusInMeters,
    },
  };
  ...
  const [properties, total, savedSet] = await Promise.all([
    Property.find(filter)...,
    Property.countDocuments(filter), // <--- CRASHES!
    ...
  ]);
  ```
* **Impact:** MongoDB strictly prohibits the `$near` operator inside `countDocuments()` commands. When a user searches properties with latitude and longitude, the API crashes with:
  `MongoServerError: $near queries are not allowed with countDocuments()`
* **Remediation:** Replace `$near` with `$geoWithin` and `$centerSphere` when calculating counts, or remove `$near` from the count query:
  ```typescript
  const countFilter = { ...filter };
  if (countFilter.location?.$near) {
    const coords = countFilter.location.$near.$geometry.coordinates;
    const radiusRadians = (query.radiusKm || 10) / 6378.1;
    countFilter.location = {
      $geoWithin: { $centerSphere: [coords, radiusRadians] },
    };
  }
  ```

---

### Bug 9: Brochure Generation Creates Corrupted PDF Files Across Modules
* **Files:**
  - [`src/modules/property/property.service.ts`](file:///e:/Workspace/MAD/Reality-Snap/server/src/modules/property/property.service.ts#L1187-L1199) (lines 1194–1198)
  - [`src/modules/auction/auction.service.ts`](file:///e:/Workspace/MAD/Reality-Snap/server/src/modules/auction/auction.service.ts#L591-L603) (lines 598–602)
  - [`src/modules/project/project.service.ts`](file:///e:/Workspace/MAD/Reality-Snap/server/src/modules/project/project.service.ts#L680-L691) (lines 686–690)
* **Problem:** In all three brochure generator functions, the PDF binary is constructed using hardcoded `xref` table byte offsets. For example, in `property.service.ts`:
  ```text
  xref
  0 6
  0000000000 65535 f 
  0000000009 00000 n 
  0000000058 00000 n 
  0000000115 00000 n 
  0000000234 00000 n 
  0000000350 00000 n   <--- Hardcoded!
  trailer
  << /Size 6 /Root 1 0 R >>
  startxref
  430                 <--- Hardcoded! Actual stream is 1500+ bytes!
  %%EOF
  ```
* **Impact:** Under ISO 32000-1 (PDF specification), the `startxref` offset and `xref` object offsets must match the exact byte position. Because the stream text varies by property, the offsets are wrong. PDF readers (Adobe Acrobat, Apple Preview, and modern browsers) display: `"The file is damaged and could not be opened"`.
* **Remediation:** Calculate exact byte offsets for each PDF object dynamically, or use a streaming PDF generation library (e.g. `pdfkit`).

---

### Bug 10: Auction Declares Winner and Sells Property Even When Reserve Price Is Not Met
* **Files:**
  - [`src/modules/auction/auction.service.ts`](file:///e:/Workspace/MAD/Reality-Snap/server/src/modules/auction/auction.service.ts#L825-L838) (lines 825–837)
  - [`src/jobs/auction-status.job.ts`](file:///e:/Workspace/MAD/Reality-Snap/server/src/jobs/auction-status.job.ts#L50-L70) (lines 50–70)
* **Problem:** Both manual completion and automated job completion check only if `highestBidder` exists:
  ```typescript
  if (auction.highestBidder) {
    auction.winnerId = auction.highestBidder;
    auction.winningBidAmount = auction.currentHighestBid;
  }
  ...
  await Property.updateOne(
    { _id: prop._id, status: 'in-auction' },
    { $set: { status: auction.winnerId ? 'sold' : 'available' } }
  );
  ```
* **Impact:** If `reservePrice` was ₹1,00,00,000, starting bid was ₹10,00,000, and the only bid placed was ₹10,50,000, the auction marks the bidder as the winner and updates the property status to `sold`—violating the legally binding reserve price protection of the seller.
* **Remediation:** Check if `reservePrice` was set and whether `currentHighestBid >= reservePrice`:
  ```typescript
  const isReserveMet = !auction.reservePrice || auction.currentHighestBid >= auction.reservePrice;
  if (auction.highestBidder && isReserveMet) {
    auction.winnerId = auction.highestBidder;
    auction.winningBidAmount = auction.currentHighestBid;
  }
  ```

---

### Bug 11: Ad Click & Impression Counter Concurrency Race Condition
* **File:** [`src/modules/ad/ad.service.ts`](file:///e:/Workspace/MAD/Reality-Snap/server/src/modules/ad/ad.service.ts#L177-L242)
* **Lines:** 177–181, 204–211, 233–240
* **Problem:** Click and impression tracking executes non-atomic read-modify-writes:
  ```typescript
  ad.clicks = (ad.clicks || 0) + 1;
  if (ad.budget?.costPerClick && ad.budget.costPerClick > 0) {
    ad.budget.spentAmount = (ad.budget.spentAmount || 0) + ad.budget.costPerClick;
  }
  await ad.save();
  ```
* **Impact:** Under high concurrency (e.g. ad campaigns served to thousands of simultaneous users), concurrent clicks overwrite each other's state in MongoDB. Significant numbers of clicks and CPC/CPM budget deductions are dropped.
* **Remediation:** Use atomic MongoDB `$inc` operations:
  ```typescript
  await Advertisement.updateOne(
    { _id: adId },
    {
      $inc: {
        clicks: 1,
        'budget.spentAmount': ad.budget?.costPerClick || 0,
      },
    }
  );
  ```

---

### Bug 12: AI Recommendations Query Uses Non-Existent `bedrooms` Top-Level Field
* **File:** [`src/modules/ai/ai.service.ts`](file:///e:/Workspace/MAD/Reality-Snap/server/src/modules/ai/ai.service.ts#L896)
* **Line:** 896
* **Problem:** In `getRecommendations`:
  ```typescript
  if (criteria.bedrooms) query.bedrooms = criteria.bedrooms;
  ```
* **Impact:** In `property.model.ts`, `bedrooms` is defined nested under `features.bedrooms`. The field `bedrooms` does not exist at the root of the document. Thus, passing any `bedrooms` filter to AI recommendations returns zero matches.
* **Remediation:**
  ```typescript
  if (criteria.bedrooms) query['features.bedrooms'] = criteria.bedrooms;
  ```

---

### Bug 13: Review Replies Allow Any User to Reply When Developer Has No Assigned Owner
* **File:** [`src/modules/review/review.service.ts`](file:///e:/Workspace/MAD/Reality-Snap/server/src/modules/review/review.service.ts#L228-L233)
* **Lines:** 229–232
* **Problem:** In `replyToReview`:
  ```typescript
  const project = await Project.findById(review.targetId).populate('builder');
  const builderOwner = (project?.builder as any)?.owner?.toString();
  if (builderOwner && builderOwner !== userId) {
    throw new AppError('Unauthorized: You can only reply to reviews on your own project developments', 403);
  }
  ```
* **Impact:** If `project.builder` does not have an `owner` set (common in seed data or scraped projects), `builderOwner` is `undefined`. The condition evaluates to `false`, allowing **any authenticated user** to post an official developer reply to reviews.
* **Remediation:** If `builderOwner` is missing or not equal to `userId`, reject the request:
  ```typescript
  if (!builderOwner || builderOwner !== userId) {
    throw new AppError('Unauthorized: You can only reply to reviews on your own project developments', 403);
  }
  ```

---

## 5. Medium Severity Bugs (P2)

### Bug 14: Real-Time Chat WebSocket Event `emitChatMessage` Is Never Dispatched
* **File:** [`src/socket/gateway.ts`](file:///e:/Workspace/MAD/Reality-Snap/server/src/socket/gateway.ts#L312-L316), [`src/modules/chat/chat.service.ts`](file:///e:/Workspace/MAD/Reality-Snap/server/src/modules/chat/chat.service.ts#L183-L316)
* **Problem:** `emitChatMessage` is defined in `gateway.ts`:
  ```typescript
  export const emitChatMessage = (conversationId: string, payload: any): void => {
    if (io) io.to(`chat:${conversationId}`).emit('chat:new_message', payload);
  };
  ```
  However, it is **never imported or called** in `ChatService.sendMessage` or `ChatService.sendAttachmentMessage`.
* **Impact:** Real-time chat over WebSockets does not function. Clients listening on `chat:new_message` receive zero events when a message is sent. Users only receive messages upon manually refreshing or polling the REST API.

---

### Bug 15: Background Jobs Demote Properties to Non-Existent Schema Enum `'standard'`
* **Files:**
  - [`src/jobs/subscription-lifecycle.job.ts`](file:///e:/Workspace/MAD/Reality-Snap/server/src/jobs/subscription-lifecycle.job.ts#L60-L63) (line 62)
  - [`src/jobs/listing-expiry.job.ts`](file:///e:/Workspace/MAD/Reality-Snap/server/src/jobs/listing-expiry.job.ts#L64-L67) (line 66)
* **Problem:**
  ```typescript
  await Property.updateMany(
    { owner: { $in: expiredUserIds }, listingTier: { $in: ['featured', 'premium'] } },
    { $set: { listingTier: 'standard', isFeatured: false } }
  );
  ```
  In `property.model.ts` (line 149), `listingTier` enum is: `['basic', 'featured', 'premium']`.
* **Impact:** Bypasses Mongoose validation via `updateMany` and writes `'standard'` to the database. When the property owner later attempts to edit the listing, `property.save()` fails validation with `ValidatorError: 'standard' is not a valid enum value for path 'listingTier'`.
* **Remediation:** Change `'standard'` to `'basic'`.

---

### Bug 16: Outbound CRM Lead Webhooks Are Never Dispatched On Lifecycle Events
* **File:** [`src/modules/lead/lead.service.ts`](file:///e:/Workspace/MAD/Reality-Snap/server/src/modules/lead/lead.service.ts#L579-L621)
* **Problem:** `LeadService.dispatchLeadWebhook` is implemented with HMAC SHA-256 signatures, but is **never invoked** anywhere in `createLead`, `updateLeadStatus`, or `purchaseLead`.
* **Impact:** The CRM webhook feature configured via `/api/v1/leads/webhooks` is dead code. External CRMs (HubSpot, Salesforce, custom webhooks) never receive lead creation or status events.

---

### Bug 17: Free Marketplace Lead Purchase Allows Subscribed Users to Bypass Payment
* **File:** [`src/modules/lead/lead.service.ts`](file:///e:/Workspace/MAD/Reality-Snap/server/src/modules/lead/lead.service.ts#L398-L409)
* **Problem:** In `purchaseLead`:
  ```typescript
  const amount = updatedLead.price || 0;
  const orderId = `lead_unlock_${updatedLead._id}_${Date.now()}`;
  await Transaction.create({
    user: new Types.ObjectId(userId),
    amount,
    currency: 'INR',
    razorpayOrderId: orderId,
    status: 'success', // <--- Creates fake successful transaction without payment!
    purpose: 'lead_purchase',
  });
  ```
* **Impact:** Any user with an active subscription can unlock marketplace leads without ever paying for them. The server registers a fake successful transaction without routing through Razorpay/Stripe.

---

### Bug 18: Property Listing Quota Middleware Is Never Enforced on `POST /properties`
* **File:** [`src/modules/property/property.routes.ts`](file:///e:/Workspace/MAD/Reality-Snap/server/src/modules/property/property.routes.ts#L90-L96)
* **Problem:** In `src/middlewares/subscription.middleware.ts`, `enforceListingQuota()` was created to enforce tier limits (Free: 2, Silver: 10, Gold: 50, Platinum: Unlimited). However, `property.routes.ts` defines:
  ```typescript
  router.post(
    '/',
    authenticate,
    writeRateLimiter,
    validateRequest({ body: createPropertySchema }),
    createPropertyController // <--- enforceListingQuota() is omitted!
  );
  ```
* **Impact:** Free-tier accounts can list unlimited properties without subscribing.
* **Remediation:** Add `enforceListingQuota()` to the route middleware stack.

---

## 6. Low Severity & Stability Findings (P3)

### Bug 19: Support Ticket ID Collision Crash Under Concurrent Traffic
* **File:** [`src/modules/support/support.service.ts`](file:///e:/Workspace/MAD/Reality-Snap/server/src/modules/support/support.service.ts#L37-L40)
* **Problem:** `generateTicketId` selects a random integer between 10,000 and 99,999 (`TCK-XXXXX`). In `support.model.ts`, `ticketId` has a `unique: true` index. Under the birthday paradox, collisions become likely within hundreds of tickets, causing `SupportTicket.create()` to crash with an unhandled MongoDB duplicate key error `E11000`.
* **Remediation:** Include a timestamp or random hex characters: `TCK-${Date.now().toString().slice(-6)}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`.

---

### Bug 20: Duplicate Background Subscription Expiry Jobs Result in Double Notifications
* **Files:** [`src/jobs/index.ts`](file:///e:/Workspace/MAD/Reality-Snap/server/src/jobs/index.ts#L18-L20), [`src/jobs/listing-expiry.job.ts`](file:///e:/Workspace/MAD/Reality-Snap/server/src/jobs/listing-expiry.job.ts#L30-L73), [`src/jobs/subscription-lifecycle.job.ts`](file:///e:/Workspace/MAD/Reality-Snap/server/src/jobs/subscription-lifecycle.job.ts#L19-L69)
* **Problem:** Both `listing-expiry.job.ts` (runs every 60 min) and `subscription-lifecycle.job.ts` (runs every 30 min) independently query expired subscriptions, update status, and send expiration emails.
* **Impact:** Users receive duplicate emails when their subscription expires, and redundant database operations execute on overlapping cycles.

---

### Bug 21: Account Deletion Leaves Active JWT Refresh Sessions and Orphaned Records
* **File:** [`src/modules/user/user.service.ts`](file:///e:/Workspace/MAD/Reality-Snap/server/src/modules/user/user.service.ts#L43-L49)
* **Problem:** `deleteMyAccount` only deletes the `User` document. It does not invoke `Session.deleteMany({ userId })`.
* **Impact:** An account that was deleted can still issue refresh token requests for up to 7 days if the client retains the refresh token cookie.

---

### Bug 22: Unhandled Floating Promises Lead to Jest Teardown Errors and Worker Leaks
* **Files:** Multiple files, e.g., [`src/modules/auction/auction.service.ts`](file:///e:/Workspace/MAD/Reality-Snap/server/src/modules/auction/auction.service.ts#L151-L169), [`src/modules/property/property.service.ts`](file:///e:/Workspace/MAD/Reality-Snap/server/src/modules/property/property.service.ts#L200-L218), [`src/modules/payment/payment.service.ts`](file:///e:/Workspace/MAD/Reality-Snap/server/src/modules/payment/payment.service.ts#L446-L469)
* **Problem:** Background tasks (such as sending emails and incrementing view counts) use unawaited promises (`User.findById(...).then(...)`).
* **Impact:** In automated testing (`npm test`), Jest tears down the Mongoose connection before these promises resolve, causing the test suite to fail with `ReferenceError: You are trying to require a file after the Jest environment has been torn down` (exit code 1).

---

## 7. Recommended Action Plan & Priority Matrix

| Phase | Action Item | Target Files |
| :--- | :--- | :--- |
| **Phase 1 (Immediate)** | Fix Email Verification hash check & reset password OTP type | `src/modules/auth/auth.service.ts` |
| **Phase 1 (Immediate)** | Fix Payment IDOR check & capture raw body in Express for webhooks | `src/modules/payment/payment.service.ts`, `src/app.ts` |
| **Phase 1 (Immediate)** | Correct Webhook Plan & Cycle assignment logic | `src/modules/payment/payment.service.ts` |
| **Phase 1 (Immediate)** | Sanitize CORS origin handling to prevent wildcard reflection with credentials | `src/config/cors.config.ts` |
| **Phase 2 (Day 1-2)** | Replace `$near` in `countDocuments` queries with `$geoWithin` / `$centerSphere` | `src/modules/property/property.service.ts` |
| **Phase 2 (Day 1-2)** | Fix Brochure PDF byte offset corruption | `property.service.ts`, `auction.service.ts`, `project.service.ts` |
| **Phase 2 (Day 1-2)** | Enforce Auction Reserve Price check before declaring winner | `auction.service.ts`, `auction-status.job.ts` |
| **Phase 2 (Day 1-2)** | Convert ad impression & click counters to atomic MongoDB `$inc` | `src/modules/ad/ad.service.ts` |
| **Phase 3 (Day 3-4)** | Connect `emitChatMessage` to `ChatService.sendMessage` | `src/modules/chat/chat.service.ts` |
| **Phase 3 (Day 3-4)** | Fix schema enum violation in background jobs (`'standard'` → `'basic'`) | `subscription-lifecycle.job.ts`, `listing-expiry.job.ts` |
| **Phase 3 (Day 3-4)** | Add `enforceListingQuota()` middleware to `POST /properties` | `src/modules/property/property.routes.ts` |
| **Phase 3 (Day 3-4)** | Clean up duplicate job logic between listing expiry and subscription lifecycle | `src/jobs/index.ts`, `listing-expiry.job.ts` |

---
*Report generated by Antigravity Agentic Audit Engine.*
