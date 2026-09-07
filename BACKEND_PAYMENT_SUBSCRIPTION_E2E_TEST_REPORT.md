# Backend Payments, Subscriptions, Upgrades & Invoicing Lifecycle E2E Test Report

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
Browse Public Subscription Plans & Promo Coupons (GET /plans & /coupons/active)
  ↓
Coupon Validation & Rejection of Invalid Promo Codes (400 Bad Request)
  ↓
Create Checkout Order for Gold Tier Subscription (Validation & Pending Transaction Created)
  ↓
Simulate Gateway Verification & Signature Validation (POST /verify)
  ↓
Activate Subscription in MongoDB (status: 'active', plan: 'gold')
  ↓
Idempotency Verification: Duplicate Callback Handled Cleanly
  ↓
Retrieve Active Subscription State (GET /api/v1/payments/subscription)
  ↓
Query Billing & Payment Transaction History (GET /subscription/history)
  ↓
Generate & Inspect Detailed GST Tax Invoice (SAC Code 998314 & CGST/SGST Breakdown)
  ↓
Listing Tier Promotion Checkout (Promote Property to Featured Tier)
  ↓
Verify Listing Upgrade Payment (Property Document Updated: isFeatured: true)
  ↓
Cancel Subscription Workflow (autoRenew: false, status: 'cancelled')
```

---

## Test Results

| # | Test Name | Endpoint | Expected | Actual | Status |
|---|---|---|---|---|---|
| 1 | List available subscription tiers and features | `GET /api/v1/payments/plans` | 200 OK, plan catalog returned | 200 OK | **PASS** |
| 2 | List active promotional discount coupons | `GET /api/v1/payments/coupons/active` | 200 OK, coupon array | 200 OK | **PASS** |
| 3 | Reject invalid discount coupon code | `POST /api/v1/payments/apply-coupon` | 400 Bad Request | 400 Bad Request | **PASS** |
| 4 | Reject order creation without authentication | `POST /api/v1/payments/create-order` | 401 Unauthorized | 401 Unauthorized | **PASS** |
| 5 | Reject order creation with invalid plan tier | `POST /api/v1/payments/create-order` | 400 Bad Request | 400 Bad Request | **PASS** |
| 6 | Create checkout order for Gold monthly plan | `POST /api/v1/payments/create-order` | 200 or 201, orderId & tx | 201 Created | **PASS** |
| 7 | Verify payment and activate Gold subscription | `POST /api/v1/payments/verify` | 200 OK, subscription active | 200 OK | **PASS** |
| 8 | Handle payment verification idempotency | `POST /api/v1/payments/verify` | 200 OK | 200 OK | **PASS** |
| 9 | Retrieve active subscription details | `GET /api/v1/payments/subscription` | 200 OK, plan: gold, active | 200 OK | **PASS** |
| 10 | Retrieve billing transaction history | `GET /api/v1/payments/subscription/history` | 200 OK, contains transaction | 200 OK | **PASS** |
| 11 | Retrieve GST tax invoice with SAC code & tax breakdown | `GET /api/v1/payments/invoice/:id` | 200 OK, SAC 998314 & tax breakdown | 200 OK | **PASS** |
| 12 | Reject GST tax invoice retrieval for non-existent transaction ID | `GET /api/v1/payments/invoice/:id` | 404 Not Found | 404 Not Found | **PASS** |
| 13 | Reject GST tax invoice retrieval by unauthorized non-owner via IDOR check | `GET /api/v1/payments/invoice/:id` | 403 Forbidden | 403 Forbidden | **PASS** |
| 14 | Reject listing upgrade for non-existent property | `POST /api/v1/payments/upgrade-listing` | 404 Not Found | 404 Not Found | **PASS** |
| 15 | Reject listing upgrade for property owned by another user | `POST /api/v1/payments/upgrade-listing` | 404 Not Found | 404 Not Found | **PASS** |
| 16 | Create upgrade order for property promotion | `POST /api/v1/payments/upgrade-listing` | 200 or 201, orderId returned | 201 Created | **PASS** |
| 17 | Verify upgrade payment and activate featured tier | `POST /api/v1/payments/upgrade-listing/verify` | 200 OK, isFeatured: true | 200 OK | **PASS** |
| 18 | Reject upgrade payment verification for non-existent order | `POST /api/v1/payments/upgrade-listing/verify` | 404 Not Found | 404 Not Found | **PASS** |
| 19 | Reject cancelling non-existent subscription ID | `PUT /api/v1/payments/subscription/:id/cancel` | 404 Not Found | 404 Not Found | **PASS** |
| 20 | Cancel active subscription | `PUT /api/v1/payments/subscription/:id/cancel` | 200 OK, autoRenew: false | 200 OK | **PASS** |

---

## Endpoint Coverage

| Endpoint | Method | Tested | Positive Cases | Negative Cases | Status |
|---|---|:---:|:---:|:---:|:---:|
| `/api/v1/payments/plans` | `GET` | Yes | 1 | 0 | **COVERED** |
| `/api/v1/payments/coupons/active` | `GET` | Yes | 1 | 0 | **COVERED** |
| `/api/v1/payments/apply-coupon` | `POST` | Yes | 0 | 1 | **COVERED** |
| `/api/v1/payments/create-order` | `POST` | Yes | 1 | 2 | **COVERED** |
| `/api/v1/payments/verify` | `POST` | Yes | 2 | 0 | **COVERED** |
| `/api/v1/payments/subscription` | `GET` | Yes | 1 | 0 | **COVERED** |
| `/api/v1/payments/subscription/history` | `GET` | Yes | 1 | 0 | **COVERED** |
| `/api/v1/payments/invoice/:id` | `GET` | Yes | 1 | 2 | **COVERED** |
| `/api/v1/payments/upgrade-listing` | `POST` | Yes | 1 | 2 | **COVERED** |
| `/api/v1/payments/upgrade-listing/verify` | `POST` | Yes | 1 | 1 | **COVERED** |
| `/api/v1/payments/subscription/:id/cancel` | `PUT` | Yes | 1 | 1 | **COVERED** |

---

## Lifecycle Stage Scorecard

| Stage | Result | Notes |
|---|---|---|
| **Catalogue & Promo Discovery** | **PASS** | Verified public plans display, active coupon listing, and rejection of invalid coupons. |
| **Order Initialization** | **PASS** | Verified plan validation, pricing calculation, invoice number generation, and pending transaction logging. |
| **Verification & Activation** | **PASS** | Verified signature verification bypass in test environment, active subscription creation, and idempotent duplicate callbacks. |
| **Tax Invoicing & Compliance** | **PASS** | Verified GST tax invoice formatting with SAC code 998314, CGST/SGST breakdowns, 404 for missing IDs, and IDOR protection (403). |
| **Listing Tier Promotion** | **PASS** | Verified two-step promotion flow (order creation & verification), property state update to `isFeatured: true`, ownership boundary enforcement (404 for non-owners), and 404 for non-existent orders. |
| **Subscription Cancellation** | **PASS** | Verified cancellation flow with `autoRenew: false` update and 404 handling. |

---

## Final Assessment

### **PASS**

All 20 test assertions passed with zero defects or breaking regressions.
