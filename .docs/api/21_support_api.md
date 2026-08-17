# 🎫 Support API Specification

The Support API provides customer support ticketing, complaint tracking, category classification, and help desk escalation workflows.

---

## 📌 Base Endpoint: `/api/v1/support`

### 1. Support Endpoints
- `POST /api/v1/support/tickets`: Create new support ticket.
- `GET /api/v1/support/tickets`: List user's support tickets.
- `GET /api/v1/support/tickets/:id`: Get ticket message thread details.
- `POST /api/v1/support/tickets/:id/reply`: Add reply to ticket.
- `PATCH /api/v1/support/tickets/:id/status`: Update ticket status (`open`, `in-progress`, `resolved`, `closed`).
