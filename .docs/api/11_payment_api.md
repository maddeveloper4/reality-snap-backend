# 💳 Payment & Subscription API Specification

The Payment API handles billing operations, Razorpay order generation, signature verification, listing tier promotions, agent/builder subscription packages, billing histories, and subscription cancellations.

---

## 📌 Base Endpoint: `/api/v1/payments`

---

### 1. Create Razorpay Payment Order
Initializes a payment order for subscription purchase, featured listing upgrade, or lead marketplace credit.

- **Method**: `POST`
- **Path**: `/api/v1/payments/create-order`
- **Authentication**: Bearer Token Required

#### Request Body
```json
{
  "amount": 2999,
  "currency": "INR",
  "receipt": "rcpt_sub_12345",
  "notes": {
    "planType": "agent_pro",
    "durationMonths": 1
  }
}
```

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Payment order created successfully",
  "data": {
    "orderId": "order_N1234567890",
    "amount": 299900,
    "currency": "INR",
    "keyId": "rzp_test_1234567890"
  }
}
```

---

### 2. Verify Payment Signature
Verifies payment authenticity using HMAC-SHA256 signature calculation post-checkout.

- **Method**: `POST`
- **Path**: `/api/v1/payments/verify`
- **Authentication**: Bearer Token Required

#### Request Body
```json
{
  "razorpayOrderId": "order_N1234567890",
  "razorpayPaymentId": "pay_N1234567890",
  "razorpaySignature": "e7b0a7b7..."
}
```

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Payment verified successfully",
  "data": {
    "paymentId": "pay_N1234567890",
    "status": "completed",
    "verifiedAt": "2026-08-13T10:00:00.000Z"
  }
}
```

---

### 3. Upgrade Listing Promotion Tier
Upgrades a property listing to `featured` or `sponsored` tier using payment confirmation.

- **Method**: `POST`
- **Path**: `/api/v1/payments/upgrade-listing`
- **Authentication**: Bearer Token Required

#### Request Body
```json
{
  "propertyId": "650000000000000000000002",
  "tier": "featured",
  "durationDays": 30,
  "paymentId": "pay_N1234567890"
}
```

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Property listing upgraded successfully",
  "data": {
    "propertyId": "650000000000000000000002",
    "listingTier": "featured",
    "tierExpiresAt": "2026-09-12T10:00:00.000Z"
  }
}
```

---

### 4. Get Current User Subscription
Retrieves active subscription tier, listing limits, and renewal dates.

- **Method**: `GET`
- **Path**: `/api/v1/payments/subscription`
- **Authentication**: Bearer Token Required

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Subscription details retrieved",
  "data": {
    "id": "650000000000000000000013",
    "planName": "Agent Pro Monthly",
    "planCode": "agent_pro",
    "status": "active",
    "listingLimit": 50,
    "featuredLimit": 5,
    "startDate": "2026-08-01T00:00:00.000Z",
    "endDate": "2026-09-01T00:00:00.000Z",
    "autoRenew": true
  }
}
```

---

### 5. Get Billing History
Fetches historical invoices and payment receipts.

- **Method**: `GET`
- **Path**: `/api/v1/payments/subscription/history`
- **Authentication**: Bearer Token Required

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Billing history retrieved",
  "data": [
    {
      "invoiceId": "INV-2026-08-001",
      "amount": 2999,
      "currency": "INR",
      "description": "Agent Pro Monthly Subscription",
      "paidAt": "2026-08-01T10:00:00.000Z",
      "pdfUrl": "https://cdn.realitysnap.com/invoices/inv_001.pdf"
    }
  ]
}
```

---

### 6. Cancel Subscription Renewal
Cancels automatic subscription renewal at period end.

- **Method**: `PUT`
- **Path**: `/api/v1/payments/subscription/:id/cancel`
- **Authentication**: Bearer Token Required

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Subscription renewal cancelled. Access remains active until period end.",
  "data": {
    "id": "650000000000000000000013",
    "autoRenew": false,
    "cancelsAt": "2026-09-01T00:00:00.000Z"
  }
}
```
