# 🎯 Lead API Specification

The Lead API manages buyer inquiries, lead submission rate-limiting, pipeline status tracking, automated lead routing, and the subscription-protected pay-per-lead Marketplace.

---

## 📌 Base Endpoint: `/api/v1/leads`

### 🔐 Authorization & Access Control
- **Public / Buyer**: `POST /api/v1/leads` (Subject to Lead Rate Limiter: 20 req/hour per IP).
- **Authenticated (`agent` | `builder` | `admin`)**: `GET /`, `GET /my-leads`, `GET /export`, `GET /marketplace`, `POST /marketplace/:id/purchase`.
- **Ownership Verification (IDOR)**:
  - `GET /:id`, `PATCH /:id/status`, and `DELETE /:id` verify that the caller is the assigned agent/builder (`lead.assignedTo == userId`), the purchaser (`lead.purchasedBy == userId`), the inquirer (`lead.buyer == userId`), or an `admin`.
- **Status Normalization**:
  - Valid statuses: `'new' | 'contacted' | 'qualified' | 'closed' | 'rejected'`.
  - Aliases `'interested'` (maps to `qualified`) and `'not_interested'` (maps to `rejected`) are supported automatically.
- **Marketplace Purchase Guard**:
  - `POST /marketplace/:id/purchase` requires an **active paid subscription** (`silver` | `gold` | `platinum`). Unsubscribed agents and buyers are rejected with `403 Forbidden`.

---

## 📡 Endpoints Specification

### 1. Submit Inquiry / Create Lead
Submits a direct property or project inquiry, or a marketplace-eligible general buyer request.

- **Method**: `POST`
- **Path**: `/api/v1/leads`
- **Authentication**: Optional (Guest / Authenticated Buyer)
- **Rate Limit**: Lead Rate Limiter (20 requests per hour per IP)

#### Request Body
```json
{
  "property": "650000000000000000000002",
  "name": "Alex Johnson",
  "email": "alex.j@example.com",
  "phone": "+919876543210",
  "message": "I am interested in scheduling a site visit this weekend."
}
```
*(For project inquiries, provide `"project": "650000000000000000000004"`. For general marketplace leads, set `"isMarketplaceEligible": true, "city": "Hyderabad"`).*

#### Response `201 Created`
```json
{
  "success": true,
  "statusCode": 201,
  "message": "Inquiry submitted successfully",
  "data": {
    "_id": "650000000000000000000007",
    "property": "650000000000000000000002",
    "name": "Alex Johnson",
    "email": "alex.j@example.com",
    "phone": "+919876543210",
    "message": "I am interested in scheduling a site visit this weekend.",
    "status": "new",
    "assignedTo": "650000000000000000000006",
    "city": "Hyderabad",
    "locality": "Hitec City",
    "createdAt": "2026-08-13T10:00:00.000Z"
  }
}
```

---

### 2. Get Assigned Leads
Retrieves leads assigned to the authenticated agent or builder with filtering and pagination.

- **Method**: `GET`
- **Path**: `/api/v1/leads` or `/api/v1/leads/my-leads`
- **Authentication**: Bearer Token Required
- **Query Parameters**:
  - `status` (*optional*, `enum`): `new` | `contacted` | `qualified` | `closed` | `rejected`
  - `property` (*optional*, `string`): Filter by property ObjectId
  - `project` (*optional*, `string`): Filter by project ObjectId
  - `city` (*optional*, `string`): Filter by city
  - `page` (*optional*, default: `1`)
  - `limit` (*optional*, default: `10`)

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Leads list retrieved",
  "data": [
    {
      "_id": "650000000000000000000007",
      "name": "Alex Johnson",
      "email": "alex.j@example.com",
      "phone": "+919876543210",
      "message": "I am interested in scheduling a site visit this weekend.",
      "status": "new",
      "property": {
        "_id": "650000000000000000000002",
        "title": "Modern 3BHK Apartment Gachibowli",
        "price": 12500000,
        "listingType": "sale"
      },
      "createdAt": "2026-08-13T10:00:00.000Z"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 10,
    "total": 1,
    "totalPages": 1
  }
}
```

---

### 3. Get Lead Details by ID
Retrieves full unmasked details of a single lead. Enforces IDOR protection.

- **Method**: `GET`
- **Path**: `/api/v1/leads/:id`
- **Authentication**: Bearer Token Required (Assigned Owner, Purchaser, Inquirer, or Admin)

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Lead details retrieved successfully",
  "data": {
    "_id": "650000000000000000000007",
    "name": "Alex Johnson",
    "email": "alex.j@example.com",
    "phone": "+919876543210",
    "message": "I am interested in scheduling a site visit this weekend.",
    "status": "contacted",
    "notes": "[2026-08-17] Called buyer, scheduled visit for Saturday.",
    "city": "Hyderabad",
    "locality": "Hitec City"
  }
}
```

---

### 4. Lead Marketplace (Unassigned Leads)
Lists unassigned property buyer leads available for purchase. Phone numbers and email addresses are automatically masked.

- **Method**: `GET`
- **Path**: `/api/v1/leads/marketplace`
- **Authentication**: Bearer Token Required (`agent` | `builder` | `admin`)
- **Query Parameters**:
  - `city` (*optional*, `string`): Filter by city
  - `locality` (*optional*, `string`): Filter by locality
  - `minPrice` (*optional*, `number`): Minimum lead unlock price
  - `maxPrice` (*optional*, `number`): Maximum lead unlock price
  - `page` (*optional*, default: `1`)
  - `limit` (*optional*, default: `20`)

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Marketplace leads retrieved successfully",
  "data": [
    {
      "_id": "650000000000000000000088",
      "name": "General Buyer",
      "city": "Hyderabad",
      "locality": "Kondapur",
      "phone": "+91 91******80",
      "email": "ge***@***.com",
      "price": 499,
      "message": "Looking for 2 BHK flats in Kondapur under 90L.",
      "isMarketplaceEligible": true,
      "isPurchased": false,
      "createdAt": "2026-08-13T09:00:00.000Z"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 1,
    "totalPages": 1
  }
}
```

---

### 5. Purchase Lead from Marketplace
Unlocks full buyer contact information. Requires an active paid subscription or admin role.

- **Method**: `POST`
- **Path**: `/api/v1/leads/marketplace/:id/purchase`
- **Authentication**: Bearer Token Required (`agent` | `builder` | `admin`)

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Lead unlocked and purchased successfully",
  "data": {
    "_id": "650000000000000000000088",
    "name": "General Buyer",
    "email": "generalbuyer@example.com",
    "phone": "9123456780",
    "city": "Hyderabad",
    "locality": "Kondapur",
    "isPurchased": true,
    "purchasedBy": "650000000000000000000006",
    "assignedTo": "650000000000000000000006"
  }
}
```

---

### 6. Update Lead Pipeline Status & Notes
Updates the pipeline status (`new` | `contacted` | `qualified` | `closed` | `rejected`) and appends timestamped notes.

- **Method**: `PATCH`
- **Path**: `/api/v1/leads/:id/status`
- **Authentication**: Bearer Token Required (Assigned Owner or Admin)

#### Request Body
```json
{
  "status": "contacted",
  "notes": "Followed up via phone call; site visit booked."
}
```

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Lead status updated successfully",
  "data": {
    "_id": "650000000000000000000007",
    "status": "contacted",
    "notes": "[2026-08-17] Followed up via phone call; site visit booked."
  }
}
```

---

### 7. Delete Lead Inquiry
Deletes a lead inquiry from the system.

- **Method**: `DELETE`
- **Path**: `/api/v1/leads/:id`
- **Authentication**: Bearer Token Required (Assigned Owner or Admin)

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Lead inquiry deleted successfully"
}
```

---

### 8. Outbound CRM Webhooks & Real-Time Lead Streaming

Allows agents, builders, and sellers to configure outbound webhook endpoints (HubSpot, Salesforce, Zapier, Zoho, custom CRMs) to stream real-time lead capture events (`lead.created`, `lead.status_updated`, `lead.purchased`) with HMAC-SHA256 signature verification.

#### 8.1. Register Outbound Webhook (`POST /api/v1/leads/webhooks`)
- **Authentication**: `Bearer <token>` (Authenticated)
- **Request Body**:
  ```json
  {
    "targetUrl": "https://hooks.zapier.com/hooks/catch/123456/realitysnap",
    "events": ["lead.created", "lead.status_updated"],
    "provider": "zapier"
  }
  ```
- **Response `201 Created`**:
  ```json
  {
    "success": true,
    "statusCode": 201,
    "message": "Outbound lead webhook registered successfully",
    "data": {
      "_id": "650000000000000000000055",
      "user": "650000000000000000000001",
      "targetUrl": "https://hooks.zapier.com/hooks/catch/123456/realitysnap",
      "secretKey": "a9f8b4e7...",
      "events": ["lead.created", "lead.status_updated"],
      "provider": "zapier",
      "isActive": true
    }
  }
  ```

#### 8.2. List Configured Webhooks (`GET /api/v1/leads/webhooks`)
- **Authentication**: `Bearer <token>` (Authenticated)

#### 8.3. Trigger Test Ping (`POST /api/v1/leads/webhooks/:id/test`)
- **Authentication**: `Bearer <token>` (Authenticated)
- **Response `200 OK`**:
  ```json
  {
    "success": true,
    "statusCode": 200,
    "message": "Test ping signature generated and dispatched",
    "data": {
      "targetUrl": "https://hooks.zapier.com/hooks/catch/123456/realitysnap",
      "signature": "sha256=1a2b3c4d...",
      "payload": {
        "event": "lead.test_ping",
        "timestamp": "2026-08-19T12:00:00.000Z",
        "data": { "message": "Reality Snap outbound lead webhook integration test successful" }
      }
    }
  }
  ```

#### 8.4. Delete Webhook (`DELETE /api/v1/leads/webhooks/:id`)
- **Authentication**: `Bearer <token>` (Authenticated)
