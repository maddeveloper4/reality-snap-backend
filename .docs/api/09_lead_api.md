# 🎯 Lead API Specification

The Lead API manages buyer inquiries, lead submission rate-limiting, pipeline status tracking, and automated routing to agents, builders, or vendors.

---

## 📌 Base Endpoint: `/api/v1/leads`

### 1. Submit Inquiry / Create Lead
- **Method**: `POST`
- **Path**: `/api/v1/leads`
- **Authentication**: Optional (Guest / Authenticated)
- **Rate Limit**: Lead Rate Limiter (5 req/10min per IP)

#### Request Body
```json
{
  "propertyId": "650000000000000000000002",
  "recipientType": "agent",
  "recipientId": "650000000000000000000006",
  "name": "Alex Johnson",
  "email": "alex.j@example.com",
  "phone": "+1555019283",
  "message": "I am interested in scheduling a site visit this weekend."
}
```

#### Response `201 Created`
```json
{
  "success": true,
  "statusCode": 201,
  "message": "Inquiry submitted successfully. An agent will contact you shortly.",
  "data": {
    "id": "650000000000000000000007",
    "status": "new",
    "createdAt": "2026-08-12T19:25:00.000Z"
  }
}
```

---

### 2. Lead Management
- `GET /api/v1/leads`: Retrieve assigned leads (Agent / Builder / Vendor / Admin).
- `GET /api/v1/leads/:id`: Get individual lead details.
- `PATCH /api/v1/leads/:id`: Update lead status (`new`, `contacted`, `qualified`, `closed`, `lost`).
