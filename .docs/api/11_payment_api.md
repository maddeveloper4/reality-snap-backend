# 💳 Payment & Subscription API Specification

The **Payment & Billing API** handles checkout order generation, multi-gateway fallback (**Razorpay** & **Stripe International**), cryptographic HMAC-SHA256 signature verification, server-to-server webhook ingestion, SAC `998314` **GST 18% Tax Invoice Generation**, **Promotional Discount Coupon Engine**, property listing promotion upgrades, subscription lifecycle management, auto-renewals, and refund requests.

---

## 📌 Base Endpoint: `/api/v1/payments`

- **Authentication**: Bearer Token required (`Authorization: Bearer <token>`) for checkout & billing; Public for Razorpay webhooks and active promo coupons list.
- **Rate Limit**: Standard Rate Limiter (60 requests/minute); Write Rate Limiter on checkout endpoints.

---

## 💰 Subscription Pricing Matrix

| Plan Tier | Monthly (INR) | Yearly (INR) | Key Features Included |
| :--- | :---: | :---: | :--- |
| **Silver** | ₹999 | ₹9,999 | 10 active listings, basic AI staging, email lead alerts |
| **Gold** | ₹2,499 | ₹24,999 | 35 active listings, 3D floorplan tours, AI valuation reports, priority phone leads |
| **Platinum** | ₹4,999 | ₹49,999 | Unlimited listings, sponsored ad slots, full CRM export, dedicated account manager |

---

## 🎟️ Promotional Coupons

| Coupon Code | Discount | Applicable Plans | Constraint |
|:------------|:--------:|:-----------------|:-----------|
| `REALITY50` | **50% OFF** (Max ₹1,000) | Silver, Gold, Platinum | Min Order ₹999 |
| `DIWALI2026` | **Flat ₹500 OFF** | Silver, Gold, Platinum | Min Order ₹1,500 |
| `PLATINUMYEAR` | **25% OFF** (Max ₹15,000) | Platinum | Valid on Yearly billing only |
| `WELCOME10` | **10% OFF** | Silver, Gold, Platinum | Min Order ₹900 |

---

## 📡 Endpoints Summary

| Method | Path | Description |
|:-------|:-----|:------------|
| `GET` | `/api/v1/payments/plans` | Public list of available subscription tiers, pricing, and feature breakdown |
| `GET` | `/api/v1/payments/coupons/active` | Lists currently active public promo coupons |
| `POST` | `/api/v1/payments/apply-coupon` | Validates promo coupon code and returns discounted total breakdown |
| `POST` | `/api/v1/payments/create-order` | Creates checkout order with live Razorpay SDK or Stripe SDK, returning `orderId`, `id`, and `keyId` |
| `POST` | `/api/v1/payments/verify` | Verifies Razorpay HMAC signature & idempotently activates subscription |
| `POST` | `/api/v1/payments/verify-stripe` | Verifies Stripe PaymentIntent status & activates subscription |
| `GET` | `/api/v1/payments/invoice/:transactionId` | Generates official Indian GST Tax Invoice (SAC 998314, 18% GST split) |
| `POST` | `/api/v1/payments/upgrade-listing` | Promotes a property listing to Featured or Premium tier |
| `GET` | `/api/v1/payments/subscription/my` | Retrieves user's active subscription status |
| `GET` | `/api/v1/payments/subscription/history` | Fetches complete transaction & billing history |
| `POST` | `/api/v1/payments/subscription/renew` | Renews subscription for another billing cycle |
| `PUT` | `/api/v1/payments/subscription/:id/cancel` | Cancels auto-renewal of subscription |
| `POST` | `/api/v1/payments/transactions/:id/refund` | Submits a refund request with reason |
| `POST` | `/api/v1/payments/webhook` | Server-to-server Razorpay/Stripe webhook listener (`payment.captured`, `payment.failed`, `refund.processed`) |
| `GET` | `/api/v1/payments/admin/analytics` | Admin-only platform subscription, MRR, ARR, and revenue analytics |


---

## 📡 Detailed Request & Response Specifications

### 1. Create Checkout Order with Coupon (`POST /api/v1/payments/create-order`)

- **Authentication**: `Bearer <token>` (Required)

#### Request Body
```json
{
  "plan": "gold",
  "billingCycle": "monthly",
  "gateway": "razorpay",
  "couponCode": "REALITY50",
  "state": "Telangana"
}
```

#### Response `201 Created`
```json
{
  "success": true,
  "statusCode": 201,
  "message": "Payment order created",
  "data": {
    "gateway": "razorpay",
    "orderId": "order_1723980000000_abc12",
    "amount": 1499,
    "currency": "INR",
    "plan": "gold",
    "billingCycle": "monthly",
    "discountAmount": 1000,
    "appliedCoupon": "REALITY50",
    "invoiceNumber": "INV-2026-980000-4321"
  }
}
```

---

### 2. Download / View GST Tax Invoice (`GET /api/v1/payments/invoice/:transactionId`)

- **Authentication**: `Bearer <token>` (Required)

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "GST tax invoice retrieved successfully",
  "data": {
    "invoiceNumber": "INV-2026-980000-4321",
    "invoiceDate": "2026-08-20T12:00:00.000Z",
    "paymentGateway": "razorpay",
    "paymentReference": "pay_1723980000000_xyz89",
    "status": "success",
    "sellerDetails": {
      "companyName": "Reality Snap Technologies Private Limited",
      "gstin": "36AABCR1234F1Z5",
      "sacCode": "998314",
      "registeredAddress": "Plot 42, Hitech City IT Park, Madhapur, Hyderabad, Telangana - 500081, India",
      "supportEmail": "billing@realitysnap.com"
    },
    "buyerDetails": {
      "name": "Paying Subscriber",
      "email": "subscriber@example.com",
      "phone": "+919876543210",
      "state": "Telangana"
    },
    "lineItems": [
      {
        "description": "Reality Snap Subscription Platform Access (subscription)",
        "sacCode": "998314",
        "quantity": 1,
        "baseAmount": 1270.34,
        "discount": 1000,
        "cgst": 114.33,
        "sgst": 114.33,
        "igst": 0,
        "totalAmount": 1499
      }
    ],
    "financialSummary": {
      "baseAmount": 1270.34,
      "discountAmount": 1000,
      "appliedCoupon": "REALITY50",
      "cgst": 114.33,
      "sgst": 114.33,
      "igst": 0,
      "totalTax": 228.66,
      "grandTotal": 1499,
      "currency": "INR"
    },
    "isTaxInvoiceVerified": true
  }
}
```

---

### 3. Validate & Apply Promo Coupon (`POST /api/v1/payments/apply-coupon`)

- **Authentication**: `Bearer <token>` (Required)

#### Request Body
```json
{
  "couponCode": "REALITY50",
  "plan": "gold",
  "billingCycle": "monthly"
}
```

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Coupon applied successfully",
  "data": {
    "valid": true,
    "couponCode": "REALITY50",
    "description": "50% discount up to ₹1,000 on monthly and yearly plans",
    "originalPrice": 2499,
    "discountAmount": 1000,
    "finalAmount": 1499
  }
}
```

---

### 4. Submit Refund Request (`POST /api/v1/payments/transactions/:id/refund`)

- **Authentication**: `Bearer <token>` (Required)

#### Request Body
```json
{
  "reason": "Accidental duplicate checkout charged to card"
}
```

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Refund request submitted successfully for administrative review",
  "data": {
    "transactionId": "66c4598...01",
    "refundStatus": "requested",
    "reason": "Accidental duplicate checkout charged to card"
  }
}
```

---

### 5. Platform Subscription & Revenue Analytics (`GET /api/v1/payments/admin/analytics`)

- **Authentication**: `Bearer <token>` (Admin Only)

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Platform subscription & revenue analytics retrieved",
  "data": {
    "activeSubscribers": {
      "silver": 12,
      "gold": 28,
      "platinum": 8,
      "free": 140
    },
    "statusBreakdown": {
      "active": 48,
      "expired": 6,
      "cancelled": 2
    },
    "financials": {
      "mrr": 121952,
      "arr": 1463424,
      "totalRevenue": 485000,
      "totalDiscountGiven": 34000,
      "estimatedGst": 73983,
---

### 6. Promote / Upgrade Listing Tier Checkout

Enables property owners, builders, and agents to elevate listings to `featured` or `premium` status through a two-step verified checkout.

#### 6.1 Create Listing Upgrade Order (`POST /api/v1/payments/upgrade-listing` or `POST /api/v1/payments/upgrade-listing/order`)
- **Authentication**: `Bearer <token>` (Required)
- **Request Body (`upgradeListingSchema`)**:
  ```json
  {
    "propertyId": "650000000000000000000002",
    "tier": "featured"
  }
  ```
- **Response `201 Created`**:
  ```json
  {
    "success": true,
    "statusCode": 201,
    "message": "Listing upgrade order created",
    "data": {
      "gateway": "razorpay",
      "orderId": "order_upgrade_1723980000",
      "amount": 999,
      "currency": "INR",
      "propertyId": "650000000000000000000002",
      "tier": "featured"
    }
  }
  ```

#### 6.2 Verify Listing Upgrade Payment (`POST /api/v1/payments/upgrade-listing/verify`)
- **Authentication**: `Bearer <token>` (Required)
- **Request Body (`verifyUpgradePaymentSchema`)**:
  ```json
  {
    "propertyId": "650000000000000000000002",
    "razorpayOrderId": "order_upgrade_1723980000",
    "razorpayPaymentId": "pay_upgrade_987654321",
    "razorpaySignature": "9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08",
    "tier": "featured"
  }
  ```
- **Response `200 OK`**:
  ```json
  {
    "success": true,
    "statusCode": 200,
    "message": "Listing upgraded successfully",
    "data": {
      "propertyId": "650000000000000000000002",
      "listingTier": "featured",
      "upgradedAt": "2026-09-03T12:00:00.000Z"
    }
  }
  ```


