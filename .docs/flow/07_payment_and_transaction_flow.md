# 💳 Payment & Transaction Processing Flow

This document details order creation, payment gateway checkout, webhook signature verification, transaction status persistence, and agent subscription renewals.

---

## 💸 Payment Webhook & Checkout Flow

```mermaid
sequenceDiagram
    autonumber
    actor Seller
    participant Server as Payment API
    participant Gateway as Payment Gateway API
    participant DB as MongoDB (Transaction & Subscription)

    Seller->>Server: POST /api/v1/payments/create-order { planId: "pro_monthly" }
    Server->>Gateway: Create checkout order
    Gateway-->>Server: Return orderId & checkout script URL
    Server-->>Seller: Return order payload

    Seller->>Gateway: Complete payment on gateway UI
    Gateway->>Server: POST /api/v1/payments/webhook (Headers: Signature)
    Server->>Server: Verify cryptographic webhook signature
    Server->>DB: Update Transaction status = 'success'
    Server->>DB: Activate user Subscription & update role permissions
    Server-->>Gateway: HTTP 200 OK (Webhook Received)
```
