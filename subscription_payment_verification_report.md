# 📊 Reality-Snap Subscription & Payment Verification Audit Report

> **Generated At**: 2026-08-28T12:22:30+05:30  
> **Environment**: Node.js / Express Backend with TypeScript & Next.js Client  
> **Subject**: Complete Real-Time vs. Simulated Payment Flow Audit & Verification Across Client & Server

---

## 1. Executive Summary & Audit Verdict

| Audit Item | Current Status | Findings & Operational Impact |
| :--- | :---: | :--- |
| **Real-Time Live Payment Flow** | 🔴 **NOT ACTIVE / BLOCKED ON CLIENT** | Real-time live money processing cannot complete end-to-end because the client checkout modal initializes with dummy/undefined keys (`rzp_test_dummy`), causing Razorpay's CDN checkout to reject the transaction. |
| **Server Payment & Invoicing Engine** | 🟢 **100% READY & HARDENED** | Dual gateway integration (`razorpay` `^2.9.8` & `stripe` `^22.6.0`), HMAC-SHA256 signature verification, 18% GST tax calculation (SAC 998314), SendGrid automated tax invoice emails, and backward-compatible Zod validation are fully active. |
| **Automated Test Suites** | 🟢 **27 / 27 Tests Passed (100%)** | 100% pass rate across unit (`tests/unit/payment.service.test.ts`) and Supertest API (`tests/api/payment.api.test.ts`) test suites. |
| **Client Checkout Configuration** | 🔴 **MISCONFIGURED FOR LIVE GATEWAY** | `pricing.js` and `subscription.js` reference `NEXT_PUBLIC_RAZORPAY_KEY` which is unset in `client/.env` (where `NEXT_PUBLIC_RAZORPAY_KEY_ID=rzp_test_your_key_id` placeholder is defined). |

---

## 2. In-Depth Flow Audit: Client vs. Server

### A. What Happens When a User Clicks "Subscribe Now"

```mermaid
sequenceDiagram
    autonumber
    actor User as User / Browser
    participant Client as Next.js Client (pricing.js)
    participant Server as Reality-Snap API Server
    participant Razorpay as Live Razorpay Gateway (checkout.js)
    participant DB as MongoDB

    Note over User,DB: Current Execution Flow
    User->>Client: 1. Click "Subscribe Now" (e.g. Silver Plan)
    Client->>Server: 2. POST /api/v1/payments/create-order { planId: "silver", billingCycle: "monthly" }
    Server->>Server: 3. Preprocesses payload (planId -> plan), computes ₹999 + 18% GST
    Server->>DB: 4. Saves Transaction (orderId: "order_...", status: "pending")
    Server-->>Client: 5. Returns { orderId: "order_...", id: "order_...", keyId: "rzp_test_...", amount: 999 }
    Client->>Client: 6. Reads key from process.env.NEXT_PUBLIC_RAZORPAY_KEY (undefined) -> Fallback: "rzp_test_dummy"
    Client->>Razorpay: 7. new window.Razorpay({ key: "rzp_test_dummy", order_id: "order_..." })
    Razorpay-->>User: 8. 🔴 FAILS: "Authentication failed / Invalid Key ID"
```

---

### B. Client-Side Code Audit

#### 1. Missing Key in [`client/src/pages/pricing.js`](file:///e:/Workspace/MAD/Reality-Snap/client/src/pages/pricing.js#L68-L75)
* **Code in `pricing.js`**:
  ```javascript
  const options = {
    key: process.env.NEXT_PUBLIC_RAZORPAY_KEY || 'rzp_test_dummy',
    amount: order.amount,
    currency: order.currency,
    name: 'Reality Snap',
    description: `Subscription to ${plan.name} Plan`,
    order_id: order.id,
    // ...
  };
  const paymentObject = new window.Razorpay(options);
  paymentObject.open();
  ```
* **Failure Cause**:
  1. `client/.env` defines `NEXT_PUBLIC_RAZORPAY_KEY_ID=rzp_test_your_key_id` (note the `_ID` suffix and dummy value).
  2. `pricing.js` reads `NEXT_PUBLIC_RAZORPAY_KEY` (missing `_ID`), so it falls back to `'rzp_test_dummy'`.
  3. When `paymentObject.open()` executes, Razorpay's live CDN script checks the key against Razorpay's API and aborts with `"Authentication failed: Invalid key ID"`.

#### 2. Key Undefined in [`client/src/pages/dashboard/subscription.js`](file:///e:/Workspace/MAD/Reality-Snap/client/src/pages/dashboard/subscription.js#L65-L77)
* **Code in `subscription.js`**:
  ```javascript
  const options = {
    key: process.env.NEXT_PUBLIC_RAZORPAY_KEY, // ⚠️ Evaluates to undefined
    amount: data.data.amount,
    currency: 'INR',
    name: 'Real Estate Marketplace',
    order_id: data.data.orderId,
    // ...
  };
  const rzp = new window.Razorpay(options);
  rzp.open();
  ```
* **Failure Cause**: `key` is `undefined`, completely preventing the Razorpay modal from opening.

---

### C. Server-Side Code Audit

#### 1. Gateway Client Initialization ([`server/src/config/razorpay.config.ts`](file:///e:/Workspace/MAD/Reality-Snap/server/src/config/razorpay.config.ts))
* The server has the official `razorpay` SDK installed (`^2.9.8`) and instantiates a live client when valid credentials are provided in `server/.env`:
  ```env
  RAZORPAY_KEY_ID=rzp_test_SgTgIrRTm5fJjb
  RAZORPAY_KEY_SECRET=lCz5zofwIkC0sLGLdmN2C4R6
  RAZORPAY_WEBHOOK_SECRET=test
  ```

#### 2. Order Creation & Paise Calculation ([`server/src/modules/payment/payment.service.ts`](file:///e:/Workspace/MAD/Reality-Snap/server/src/modules/payment/payment.service.ts#L324-L375))
* When valid keys are configured and `!config.isTest`, the server creates genuine orders on Razorpay's API:
  ```typescript
  const rzpOrder = await razorpay.orders.create({
    amount: Math.round(finalAmount * 100), // amount in paise (e.g. 99900)
    currency: 'INR',
    receipt: invoiceNumber,
    notes: {
      userId,
      plan: input.plan,
      billingCycle: input.billingCycle,
    },
  });
  ```
* Returns both `orderId`, `id` (compatibility alias), and `keyId`:
  ```typescript
  return {
    gateway: 'razorpay',
    keyId: config.payment.razorpay.keyId || 'rzp_test_dummy',
    orderId: razorpayOrderId,
    id: razorpayOrderId,
    amount: finalAmount,
    currency: 'INR',
    plan: input.plan,
    billingCycle: input.billingCycle,
    discountAmount,
    appliedCoupon,
    invoiceNumber,
  };
  ```

#### 3. Cryptographic Signature Verification ([`server/src/modules/payment/payment.service.ts`](file:///e:/Workspace/MAD/Reality-Snap/server/src/modules/payment/payment.service.ts#L391-L403))
* Validates live Razorpay HMAC SHA-256 signatures:
  ```typescript
  const generatedSignature = crypto
    .createHmac('sha256', config.payment.razorpay.keySecret)
    .update(`${input.razorpayOrderId}|${input.razorpayPaymentId}`)
    .digest('hex');

  if (generatedSignature !== input.razorpaySignature) {
    transaction.status = 'failed';
    await transaction.save();
    throw new AppError('Invalid Razorpay signature', 400);
  }
  ```
* Updates `Transaction` status to `'success'`, activates `Subscription`, and automatically generates & sends a GST tax invoice email via SendGrid.

---

## 3. Automated Test Verification Results

The complete payment and subscription suite was executed and verified:

```bash
npx jest tests/unit/payment.service.test.ts tests/api/payment.api.test.ts
```

### Result: **27 / 27 Passed (100%)**

| Test Suite | File | Tests Passed | Status |
| :--- | :--- | :---: | :---: |
| **Payment Unit Suite** | [`tests/unit/payment.service.test.ts`](file:///e:/Workspace/MAD/Reality-Snap/server/tests/unit/payment.service.test.ts) | 14 / 14 | 🟢 Passed |
| **Payment API Suite** | [`tests/api/payment.api.test.ts`](file:///e:/Workspace/MAD/Reality-Snap/server/tests/api/payment.api.test.ts) | 13 / 13 | 🟢 Passed |
| **Total** | | **27 / 27** | 🟢 **100% Passed** |

---

## 4. Summary Matrix: Component Readiness

| Component | Layer | Real-Time Live Status | Notes |
| :--- | :--- | :---: | :--- |
| **Plan Pricing & GST Engine** | Server | 🟢 **Ready** | 18% GST SAC 998314 split (CGST+SGST/IGST) verified. |
| **Discount Coupon Engine** | Server | 🟢 **Ready** | Flat & percentage coupons (`REALITY50`, etc.) verified. |
| **Gateway Order Creation** | Server | 🟢 **Ready** | Real paise calculation & live SDK calls implemented. |
| **HMAC Signature Verification** | Server | 🟢 **Ready** | Cryptographic SHA-256 signature validation active. |
| **Subscription & Idempotency** | Server | 🟢 **Ready** | Prevents duplicate charges & double activation. |
| **Tax Invoicing & SendGrid** | Server | 🟢 **Ready** | PDF invoice generator + email dispatch operational. |
| **Client Checkout Modal** | Client | 🔴 **Blocked** | Uses fallback dummy key (`rzp_test_dummy`), causing gateway rejection. |
| **Client Environment Config** | Client | 🔴 **Blocked** | `NEXT_PUBLIC_RAZORPAY_KEY` not configured in `client/.env`. |

---

## 5. Required Actions to Enable Live Payments

To achieve 100% operational real-time payments end-to-end:

### Action 1: Update [`client/.env`](file:///e:/Workspace/MAD/Reality-Snap/client/.env)
```env
NEXT_PUBLIC_RAZORPAY_KEY_ID=rzp_test_SgTgIrRTm5fJjb
NEXT_PUBLIC_RAZORPAY_KEY=rzp_test_SgTgIrRTm5fJjb
```

### Action 2: Update Checkout Call in [`client/src/pages/pricing.js`](file:///e:/Workspace/MAD/Reality-Snap/client/src/pages/pricing.js)
```javascript
const { data } = await paymentAPI.createOrder({ 
  plan: (plan.name || '').toLowerCase(), 
  billingCycle, 
  couponCode: couponCode || undefined 
});

const order = data?.data || data;

const options = {
  key: order.keyId || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY,
  amount: (order.amount || plan.monthlyPrice) * 100, // in paise
  currency: order.currency || 'INR',
  name: 'Reality Snap',
  description: `Subscription to ${plan.name} Plan`,
  order_id: order.orderId || order.id,
  handler: async function (response) {
    await paymentAPI.verify({
      razorpay_payment_id: response.razorpay_payment_id,
      razorpay_order_id: response.razorpay_order_id,
      razorpay_signature: response.razorpay_signature,
    });
    router.push('/dashboard');
  },
  prefill: {
    name: user.name || '',
    email: user.email || '',
  },
};

const paymentObject = new window.Razorpay(options);
paymentObject.open();
```
