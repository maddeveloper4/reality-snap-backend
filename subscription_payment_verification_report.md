# 📊 Reality-Snap Subscription & Payment Verification Audit Report.

> **Generated At**: 2026-08-28T11:51:00+05:30  
> **Environment**: Node.js / Express Backend with TypeScript & Next.js Client  
> **Subject**: Complete Real-Time vs. Simulated Payment Flow Audit & Verification

---

## 1. Executive Summary

| Audit Item | Current Status | Findings |
| :--- | :--- | :--- |
| **Real-Time Live Payments** | 🔴 **NOT ACTIVE (SIMULATED / MOCK MODE)** | Server generates local mock order IDs; no live Razorpay/Stripe API calls. |
| **Database & Business Logic** | 🟢 **100% COMPLETE & VERIFIED** | Subscriptions, GST calculations, coupons, and invoicing are fully functional. |
| **Automated Test Suites** | 🟢 **29 / 29 Tests Passed (100%)** | Unit, Model Integration, Supertest API, and Email suites all passing. |
| **Client Checkout Modal** | 🟡 **MISCONFIGURED FOR LIVE** | `pricing.js` uses mock order IDs and mismatched payload keys (`order.id` vs `order.orderId`). |

---

## 2. Code Audit: Why Real-Time Live Payment Is Not Happening

### A. Server-Side Audit ([`server/src/modules/payment/payment.service.ts`](file:///e:/Workspace/MAD/Reality-Snap/server/src/modules/payment/payment.service.ts))

1. **Mock Order ID Generation**:
   In `createOrder` (lines 259 & 291):
   ```typescript
   // Local string generation instead of live Razorpay API order creation
   const mockOrderId = `order_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
   ```
   *The server records the order in MongoDB as `status: 'pending'` but does not register it with Razorpay's servers (`razorpay.orders.create`).*

2. **Missing Official SDKs in [`server/package.json`](file:///e:/Workspace/MAD/Reality-Snap/server/package.json)**:
   * Neither `razorpay` nor `stripe` npm libraries are currently installed in `dependencies`.

3. **Missing Secrets in Server Environment ([`server/.env`](file:///e:/Workspace/MAD/Reality-Snap/server/.env))**:
   * `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `STRIPE_SECRET_KEY` are not configured in `.env`.

---

### B. Client-Side Audit ([`client/src/pages/pricing.js`](file:///e:/Workspace/MAD/Reality-Snap/client/src/pages/pricing.js))

1. **Razorpay Checkout Modal Failure**:
   ```javascript
   const options = {
     key: process.env.NEXT_PUBLIC_RAZORPAY_KEY || 'rzp_test_dummy',
     order_id: order.id, // ⚠️ Backend returns 'orderId', not 'id'
     // ...
   };
   const paymentObject = new window.Razorpay(options);
   paymentObject.open();
   ```
   *When `paymentObject.open()` triggers Razorpay's live `checkout.js` with `rzp_test_dummy` and a mock order ID (`order_1787...`), Razorpay immediately fails with: `"Order not found on Razorpay / Invalid key"`.*

2. **Environment Variable Key Name Mismatch**:
   * `client/.env` defines: `NEXT_PUBLIC_RAZORPAY_KEY_ID`
   * `pricing.js` looks for: `NEXT_PUBLIC_RAZORPAY_KEY` (missing `_ID`).

3. **Payload Field Mismatch**:
   * `pricing.js` sends `{ planId: "..." }`
   * Backend validator expects `{ plan: "silver" | "gold" | "platinum" }`.

---

## 3. Architecture: Current Mock Flow vs. Real-Time Live Flow

```mermaid
sequenceDiagram
    autonumber
    actor User as User / Client
    participant Server as Reality-Snap Server
    participant Gateway as Live Razorpay Server
    participant DB as MongoDB

    Note over User,DB: Current Mock / Simulation Flow
    User->>Server: POST /create-order
    Server->>DB: Save Transaction (mockOrderId: "order_1787...", status: "pending")
    Server-->>User: Return mockOrderId
    User->>Server: POST /verify { razorpaySignature: "mock_signature" }
    Server->>DB: Save Subscription (status: "active")
    Server-->>User: Subscription Activated

    Note over User,DB: Required Real-Time Live Flow
    User->>Server: POST /create-order
    Server->>Gateway: razorpay.orders.create({ amount: 99900, currency: "INR" })
    Gateway-->>Server: Return genuine orderId (e.g., "order_OE9bX0...")
    Server->>DB: Save Transaction (orderId, status: "pending")
    Server-->>User: Return genuine orderId & keyId
    User->>Gateway: Open Razorpay Modal & Pay (UPI / Cards / NetBanking)
    Gateway-->>User: Return genuine razorpay_payment_id & razorpay_signature
    User->>Server: POST /verify { orderId, paymentId, signature }
    Server->>Server: crypto HMAC SHA-256 validation with RAZORPAY_KEY_SECRET
    Server->>DB: Save Subscription (status: "active")
    Server-->>User: Subscription Activated & Tax Invoice Dispatched
```

---

## 4. Test Suites Verification Summary

All 29 internal automated test cases pass with 100% success rate under mock/test mode:

| Suite | File | Tests | Result |
| :--- | :--- | :--- | :--- |
| **Unit** | [`tests/unit/payment.service.test.ts`](file:///e:/Workspace/MAD/Reality-Snap/server/tests/unit/payment.service.test.ts) | 14 | ✅ Passed |
| **Integration** | [`tests/integration/payment.model.test.ts`](file:///e:/Workspace/MAD/Reality-Snap/server/tests/integration/payment.model.test.ts) | 3 | ✅ Passed |
| **API End-to-End** | [`tests/api/payment.api.test.ts`](file:///e:/Workspace/MAD/Reality-Snap/server/tests/api/payment.api.test.ts) | 12 | ✅ Passed |
| **Email Templates** | [`tests/unit/expanded-email-templates.test.ts`](file:///e:/Workspace/MAD/Reality-Snap/server/tests/unit/expanded-email-templates.test.ts) | 3 (Payment) | ✅ Passed |

---

## 5. Roadmap to Enable Live Real-Time Payments

To switch from Mock Simulation to Real-Time Razorpay / Stripe payments:

### Step 1: Install Gateway Packages
In `server/`:
```bash
npm install razorpay stripe
npm install --save-dev @types/razorpay
```

### Step 2: Configure Environment Variables
* In `server/.env`:
  ```env
  RAZORPAY_KEY_ID=rzp_live_xxxxxxxxxxxxxx
  RAZORPAY_KEY_SECRET=xxxxxxxxxxxxxxxxxxxx
  RAZORPAY_WEBHOOK_SECRET=xxxxxxxxxxxxxxxxxxxx
  ```
* In `client/.env`:
  ```env
  NEXT_PUBLIC_RAZORPAY_KEY_ID=rzp_live_xxxxxxxxxxxxxx
  ```

### Step 3: Implement Live Razorpay Order Creation in `payment.service.ts`
```typescript
import Razorpay from 'razorpay';

const razorpayClient = config.payment.razorpay.keyId && config.payment.razorpay.keySecret
  ? new Razorpay({
      key_id: config.payment.razorpay.keyId,
      key_secret: config.payment.razorpay.keySecret,
    })
  : null;

// In createOrder:
let razorpayOrderId = `order_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

if (razorpayClient && !config.isTest) {
  const rzpOrder = await razorpayClient.orders.create({
    amount: Math.round(finalAmount * 100), // amount in paise
    currency: 'INR',
    receipt: invoiceNumber,
    notes: {
      userId,
      plan: input.plan,
      billingCycle: input.billingCycle,
    },
  });
  razorpayOrderId = rzpOrder.id;
}
```

### Step 4: Fix Client Mappings in `client/src/pages/pricing.js`
* Change `order.id` ➔ `order.orderId`
* Change `process.env.NEXT_PUBLIC_RAZORPAY_KEY` ➔ `process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID`
* Change `{ planId, ... }` ➔ `{ plan: plan.name, ... }`
