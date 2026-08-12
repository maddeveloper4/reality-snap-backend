# 📧 Newsletter API Specification

The Newsletter API manages email newsletter subscriptions, topic preferences, and unsubscribe links.

---

## 📌 Base Endpoint: `/api/v1/newsletter`

### 1. Newsletter Endpoints
- `POST /api/v1/newsletter/subscribe`: Subscribe email address to market trends newsletter.
- `POST /api/v1/newsletter/unsubscribe`: Unsubscribe email address.
- `GET /api/v1/newsletter/subscribers`: Admin list subscriber emails.
