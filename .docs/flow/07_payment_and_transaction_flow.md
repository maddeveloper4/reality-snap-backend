# 💳 Payment & Transaction Processing Flow

This document details order creation, payment gateway checkout (Razorpay & Stripe SDKs), 2-step client verification, webhook HMAC signature validation, transaction persistence, GST tax invoicing (SAC 998314), and background auto-expiry management.

---

## 💸 Complete 2-Step Checkout & Activation Flow

```mermaid
sequenceDiagram
    autonumber
    actor User as User / Client
    participant Server as Reality Snap API
    participant Razorpay as Razorpay Live Gateway
    participant DB as MongoDB (Transaction & Subscription)
    participant Email as SendGrid Email Service

    User->>Server: 1. POST /api/v1/payments/create-order { plan, billingCycle, gateway, couponCode }
    Server->>Server: Validate coupon, compute SAC 998314 GST 18% tax split
    Server->>Razorpay: razorpay.orders.create({ amount: finalAmount * 100, currency: "INR", receipt: invoiceNumber })
    Razorpay-->>Server: Return genuine orderId (e.g. "order_OExxx")
    Server->>DB: Save Transaction (status: "pending", razorpayOrderId, invoiceNumber)
    Server-->>User: HTTP 201 Created { orderId, id, keyId, amount, currency, invoiceNumber }

    User->>Razorpay: 2. Open Razorpay Modal & Pay with keyId (UPI / Cards / NetBanking)
    Razorpay-->>User: Return { razorpay_payment_id, razorpay_order_id, razorpay_signature }

    User->>Server: 3. POST /api/v1/payments/verify { razorpayOrderId, razorpayPaymentId, razorpaySignature }
    Server->>Server: Verify HMAC-SHA256 signature against RAZORPAY_KEY_SECRET
    Server->>DB: Update Transaction status = "success"
    Server->>DB: Create Subscription (status: "active", startDate, endDate)
    Server->>Email: Dispatch GST Tax Invoice & Payment Receipt Email
    Server-->>User: HTTP 200 OK { subscription, transaction }
```

---

## 🔄 Asynchronous Webhook Processing Flow

```mermaid
sequenceDiagram
    autonumber
    participant Gateway as Razorpay / Stripe Servers
    participant Server as Reality Snap Webhook Endpoint
    participant DB as MongoDB

    Gateway->>Server: POST /api/v1/payments/webhook (Header: x-razorpay-signature)
    Server->>Server: validateRazorpayWebhookSignature(payload, signature, webhookSecret)
    alt Invalid Signature
        Server-->>Gateway: HTTP 400 Bad Request (Invalid signature)
    else Signature Valid & Event = payment.captured
        Server->>DB: Find Transaction by razorpayOrderId
        Server->>DB: Update Transaction status = "success", paymentId = payload.id
        Server->>DB: Upsert active Subscription (startDate, endDate)
        Server-->>Gateway: HTTP 200 OK { success: true, processed: true }
    else Signature Valid & Event = payment.failed
        Server->>DB: Mark Transaction status = "failed" with error description
        Server-->>Gateway: HTTP 200 OK { success: true, processed: true }
    else Signature Valid & Event = refund.processed
        Server->>DB: Mark Transaction status = "refunded"
        Server-->>Gateway: HTTP 200 OK { success: true, processed: true }
    end
```

---

## ⏳ Background Subscription Expiry & Demotion

1. Scheduled job `subscription-lifecycle.job.ts` runs every 30 minutes.
2. Queries active subscriptions where `endDate <= now()`.
3. Marks expired subscriptions as `status: 'expired'`.
4. Demotes user's featured and premium property listings to `standard`.
5. Sends automated subscription expiration email alert with renewal CTA.
6. Automatically scans for impending expirations in 2-3 days and dispatches advance renewal alerts.
