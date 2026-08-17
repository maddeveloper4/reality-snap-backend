# 🎯 Lead API Specification

The Lead API manages buyer inquiries, lead submission rate-limiting, pipeline status tracking, automated CRM webhooks, and the pay-per-lead Marketplace.

---

## 📌 Base Endpoint: `/api/v1/leads`

---

### 1. Submit Inquiry / Create Lead
Submits a direct property inquiry or tour request.

- **Method**: `POST`
- **Path**: `/api/v1/leads`
- **Authentication**: Optional (Guest / Authenticated)
- **Rate Limit**: Lead Rate Limiter (20 requests per hour per IP)

#### Request Body
```json
{
  "propertyId": "650000000000000000000002",
  "recipientType": "agent",
  "recipientId": "650000000000000000000006",
  "name": "Alex Johnson",
  "email": "alex.j@example.com",
  "phone": "+919876543210",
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
    "propertyId": "650000000000000000000002",
    "status": "new",
    "createdAt": "2026-08-13T10:00:00.000Z"
  }
}
```

---

### 2. Get My Assigned Leads
Retrieves leads received by the logged-in agent, builder, or vendor.

- **Method**: `GET`
- **Path**: `/api/v1/leads/my-leads`
- **Authentication**: Bearer Token Required
- **Query Parameters**:
  - `status` (*optional*): Filter by status (`new` | `contacted` | `qualified` | `converted` | `lost`)
  - `page` (*optional*, default `1`): Page number
  - `limit` (*optional*, default `10`): Items per page

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Leads retrieved successfully",
  "data": [
    {
      "_id": "650000000000000000000007",
      "name": "Alex Johnson",
      "email": "alex.j@example.com",
      "phone": "+919876543210",
      "message": "I am interested in scheduling a site visit this weekend.",
      "status": "new",
      "createdAt": "2026-08-13T10:00:00.000Z"
    }
  ]
}
```

---

### 3. Lead Marketplace (Unassigned / General Leads)
Lists unassigned property buyer leads available for purchase by real estate agents. Phone numbers and email addresses are masked until purchased.

- **Method**: `GET`
- **Path**: `/api/v1/leads/marketplace`
- **Authentication**: Bearer Token Required (`agent` | `builder` | `admin`)

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Marketplace leads retrieved",
  "data": [
    {
      "_id": "650000000000000000000088",
      "propertyTitle": "3 BHK Luxury Apartment in Worli",
      "locality": "Worli, Mumbai",
      "budget": "₹2.5 Cr",
      "maskedName": "A*** J***",
      "maskedPhone": "+91 9876XXXXXX",
      "price": 499,
      "createdAt": "2026-08-13T09:00:00.000Z"
    }
  ]
}
```

---

### 4. Purchase Lead from Marketplace
Unlocks full buyer contact information by deducting credits or completing payment.

- **Method**: `POST`
- **Path**: `/api/v1/leads/marketplace/:id/purchase`
- **Authentication**: Bearer Token Required (`agent` | `builder` | `admin`)

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Lead unlocked successfully",
  "data": {
    "_id": "650000000000000000000088",
    "name": "Amit Sharma",
    "email": "amit.sharma@example.com",
    "phone": "+919876543210",
    "unlockedAt": "2026-08-13T10:05:00.000Z"
  }
}
```

---

### 5. Update Lead Status
Updates the pipeline status of an assigned lead.

- **Method**: `PATCH`
- **Path**: `/api/v1/leads/:id/status`
- **Authentication**: Bearer Token Required

#### Request Body
```json
{
  "status": "contacted"
}
```

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Lead status updated",
  "data": {
    "id": "650000000000000000000007",
    "status": "contacted"
  }
}
```
