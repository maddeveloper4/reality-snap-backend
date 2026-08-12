# 💳 Payment API Specification

The Payment API handles billing operations, payment order generation, subscription management for sellers/agents, invoice generation, transaction histories, and webhook processing.

---

## 📌 Base Endpoint: `/api/v1/payments`

### 1. Payment Endpoints
- `POST /api/v1/payments/create-order`: Initialize payment checkout session for listing promotion or subscription.
- `POST /api/v1/payments/verify`: Verify payment signature post gateway checkout.
- `POST /api/v1/payments/webhook`: Process async webhook notifications from payment provider.
- `GET /api/v1/payments/subscription`: Retrieve active user subscription plan details.
- `GET /api/v1/payments/subscription/history`: Fetch historical billing statements & invoices.
- `PUT /api/v1/payments/subscription/:id/cancel`: Cancel recurring subscription renewal.
