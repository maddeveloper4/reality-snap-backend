# 🎫 Support & Ticketing API Specification

The Support API provides customer support ticketing, complaint tracking, category classification, reply message threads, and administrative escalation workflows with ReDoS-safe search and role-protected status modifications.

---

## 📌 Base Endpoint: `/api/v1/support`

---

## 📡 Endpoints

### 1. Create Support Ticket (`POST /api/v1/support/tickets`)
- **Authentication**: Optional (Guest or Authenticated User)
- **Validation**:
  - `name` *(string, min 2 chars)*
  - `email` *(string, valid email)*
  - `subject` *(string, min 5 chars)*
  - `category` *(enum)*: `property` | `account` | `billing` | `general` | `other`
  - `priority` *(enum, optional)*: `low` | `medium` | `high` | `urgent` (default: `medium`)
  - `message` *(string, min 10 chars)*
  - `attachments` *(array of strings, optional)*

#### Response `201 Created`
```json
{
  "success": true,
  "statusCode": 201,
  "message": "Support ticket created successfully",
  "data": {
    "ticketId": "TCK-48291",
    "subject": "Issue with property booking",
    "category": "property",
    "priority": "high",
    "status": "open",
    "createdAt": "2026-08-18T10:00:00.000Z"
  }
}
```

---

### 2. Get My Support Tickets (`GET /api/v1/support/tickets/my-tickets`)
- **Authentication**: `Bearer <token>` (Required)
- **Query Parameters**:
  - `status` *(optional)*: `open` | `in_progress` | `resolved` | `closed`
  - `category` *(optional)*
  - `page` *(number, optional, default: 1)*
  - `limit` *(number, optional, default: 10)*

---

### 3. Get Ticket Details by ID or Ticket Code (`GET /api/v1/support/tickets/:id`)
- **Authentication**: Optional (Public for guest tickets or authenticated for ticket owners / admins).

---

### 4. Add Reply to Ticket (`POST /api/v1/support/tickets/:id/reply`)
- **Authentication**: Optional (Guest or Authenticated User / Admin)
- Automatically advances `open` tickets to `in_progress` on admin reply, and reopens `resolved`/`closed` tickets on user reply.

#### Request Body
```json
{
  "message": "We have investigated the issue and processed the refund.",
  "attachments": []
}
```

---

### 5. Update Ticket Status (`PATCH /api/v1/support/tickets/:id/status`)
- **Authentication**: `Bearer <token>` (**Support Staff `agent` or `admin` only**)
- **Validation**:
  - `status` *(enum, required)*: `open` | `in_progress` | `resolved` | `closed`
- **Security**: Regular users (`buyer`, `owner`, `builder`, `vendor`) receive `403 Forbidden`.

#### Request Body
```json
{
  "status": "resolved"
}
```

---

### 6. Admin Search & List All Tickets (`GET /api/v1/support/admin/tickets`)
- **Authentication**: `Bearer <token>` (**`admin` only**)
- **Query Parameters**:
  - `search` *(string, sanitized via `createSafeSearchRegExp` for ReDoS protection)*
  - `status` *(optional)*
  - `category` *(optional)*
  - `priority` *(optional)*
  - `page`, `limit`
