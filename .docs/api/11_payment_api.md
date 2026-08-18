# 💳 Payment & Subscription API Specification

The Payment API handles billing operations, Razorpay order generation, signature verification, server-to-server webhook ingestion with HMAC-SHA256 signature verification, listing tier promotions, subscription packages, billing histories, and cancellations.

---

## 📌 Base Endpoint: `/api/v1/payments`

### Subscription Pricing Matrix
| Plan Tier | Monthly (INR) | Yearly (INR) |
| :--- | :---: | :---: |
| **Silver** | ₹999 | ₹9,999 |
| **Gold** | ₹2,499 | ₹24,999 |
| **Platinum** | ₹4,999 | ₹49,999 |

---

## 📡 Endpoints

### 1. Server-to-Server Razorpay Webhook (`POST /api/v1/payments/webhook`)
- **Authentication**: None (HMAC-SHA256 signature verified via `x-razorpay-signature` header).
- **Supported Events**: `payment.captured`, `order.paid`, `payment.failed`.
- **Behavior**: Idempotently activates subscriptions and updates transactions, protecting against client drops.

#### Request Headers
```http
x-razorpay-signature: <hex_digest_hmac_sha256>
Content-Type: application/json
```

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Webhook processed successfully",
  "data": {
    "received": true,
    "processed": true
  }
}
```

---

### 2. Create Razorpay Payment Order (`POST /api/v1/payments/create-order`)
- **Authentication**: `Bearer <token>` (Required)
- **Validation**:
  - `plan` *(enum, required)*: `silver` | `gold` | `platinum`
  - `billingCycle` *(enum, required)*: `monthly` | `yearly`

#### Request Body
```json
{
  "plan": "gold",
  "billingCycle": "monthly"
}
```

#### Response `201 Created`
```json
{
  "success": true,
  "statusCode": 201,
  "message": "Payment order created",
  "data": {
    "orderId": "order_1723980000000_abc12",
    "amount": 2499,
    "currency": "INR",
    "plan": "gold",
    "billingCycle": "monthly"
  }
}
```

---

### 3. Verify Payment & Activate Subscription (`POST /api/v1/payments/verify`)
- **Authentication**: `Bearer <token>` (Required)
- **Behavior**:
  - Validates HMAC-SHA256 signature.
  - Enforces price matching against server pricing table.
  - Executes multi-document ACID transaction (`Transaction` status + `Subscription` document).

#### Request Body (Accepts both camelCase and snake_case directly from Razorpay SDK)
```json
{
  "razorpayOrderId": "order_1723980000000_abc12",
  "razorpayPaymentId": "pay_1723980000000_xyz89",
  "razorpaySignature": "d5b128...",
  "plan": "gold",
  "billingCycle": "monthly"
}
```
*Or directly passing Razorpay SDK callback:*
```json
{
  "razorpay_order_id": "order_1723980000000_abc12",
  "razorpay_payment_id": "pay_1723980000000_xyz89",
  "razorpay_signature": "d5b128...",
  "plan": "gold"
}
```

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Payment verified and subscription activated",
  "data": {
    "subscription": {
      "_id": "650000000000000000000025",
      "user": "650000000000000000000001",
      "plan": "gold",
      "billingCycle": "monthly",
      "status": "active",
      "startDate": "2026-08-18T10:00:00.000Z",
      "endDate": "2026-09-18T10:00:00.000Z"
    },
    "transaction": {
      "_id": "650000000000000000000024",
      "amount": 2499,
      "currency": "INR",
      "status": "success",
      "razorpayOrderId": "order_1723980000000_abc12",
      "razorpayPaymentId": "pay_1723980000000_xyz89"
    }
  }
}
```

---

### 4. Upgrade Listing Promotion Tier (`POST /api/v1/payments/upgrade-listing`)
- **Authentication**: `Bearer <token>` (Requires listing ownership and active Gold/Platinum subscription).

#### Request Body
```json
{
  "propertyId": "650000000000000000000002",
  "tier": "featured"
}
```

---

### 5. Get My Active Subscription (`GET /api/v1/payments/subscription/my`)
- **Authentication**: `Bearer <token>` (Required)

---

### 6. Get Billing History (`GET /api/v1/payments/subscription/history`)
- **Authentication**: `Bearer <token>` (Required)

---

### 7. Cancel Subscription (`PUT /api/v1/payments/subscription/:id/cancel`)
- **Authentication**: `Bearer <token>` (Required)
