# 📢 Advertisement & Monetization API Specification

The Advertisement API powers banner ad campaign creation, placement slot targeting, active banner retrieval for frontend displays, click & impression counters, CTR analytics, and campaign status lifecycle management.

---

## 📌 Base Endpoint: `/api/v1/ads`

### 🔐 Authorization & Ownership Model (IDOR Protection)
- **Public**: `GET /active`, `POST /:id/click`, `POST /:id/impression`, `POST /impressions/batch`
- **Authenticated Advertiser / Admin**: `GET /my-ads`, `GET /:id`, `GET /:id/analytics`, `POST /`, `PATCH /:id`, `PATCH /:id/status`, `DELETE /:id`
- **Ownership Verification**: For `GET /:id`, `GET /:id/analytics`, `PATCH /:id`, `PATCH /:id/status`, and `DELETE /:id`, the authenticated user must be the advertiser who created the campaign (`ad.advertiser == userId`) or an `admin`. Attempting to access or alter another advertiser's ad returns `403 Forbidden`.

---

## 📡 Endpoints Specification

### 1. Get Active Advertisements
Retrieves active advertisement banners for a specified display placement slot. Cached in Redis for 120 seconds.

- **Method**: `GET`
- **Path**: `/api/v1/ads/active`
- **Authentication**: None Required
- **Query Parameters**:
  - `placement` (*optional*, `enum`): `hero_banner` | `search_sidebar` | `mobile_interstitial` | `locality_top`

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Active advertisements retrieved",
  "data": [
    {
      "_id": "650000000000000000000090",
      "title": "Luxury Penthouse Pre-Launch",
      "placement": "hero_banner",
      "imageUrl": "https://cdn.realitysnap.com/ads/hero_penthouse.jpg",
      "targetUrl": "https://realitysnap.com/projects/650000000000000000000004",
      "advertiser": "650000000000000000000003",
      "impressions": 1420,
      "clicks": 88,
      "startDate": "2026-08-01T00:00:00.000Z",
      "endDate": "2026-08-31T23:59:59.000Z",
      "status": "active",
      "tier": "premium",
      "createdAt": "2026-08-01T10:00:00.000Z"
    }
  ]
}
```

---

### 2. Record Advertisement Click
Increments the click counter for an advertisement and returns the destination redirect URL.

- **Method**: `POST`
- **Path**: `/api/v1/ads/:id/click`
- **Authentication**: None Required
- **Path Parameters**:
  - `id` (`string`, required): Advertisement ID

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Ad click recorded successfully",
  "data": {
    "targetUrl": "https://realitysnap.com/projects/650000000000000000000004"
  }
}
```

---

### 3. Record Ad Impression Beacon
Increments the impression counter for an ad when rendered on client viewport.

- **Method**: `POST`
- **Path**: `/api/v1/ads/:id/impression`
- **Authentication**: None Required

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Ad impression recorded successfully",
  "data": {
    "id": "650000000000000000000090",
    "impressions": 1421
  }
}
```

---

### 4. Record Batch Impressions
Batch records impressions for multiple banner slots on a page in a single request.

- **Method**: `POST`
- **Path**: `/api/v1/ads/impressions/batch`
- **Authentication**: None Required

#### Request Body
```json
{
  "adIds": [
    "650000000000000000000090",
    "650000000000000000000091"
  ]
}
```

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "2 impressions recorded successfully"
}
```

---

### 5. Get Advertiser's Campaigns
Retrieves advertisement campaigns created by the authenticated advertiser with pagination and filters.

- **Method**: `GET`
- **Path**: `/api/v1/ads/my-ads`
- **Authentication**: Bearer Token Required (`agent` | `builder` | `vendor` | `admin`)
- **Query Parameters**:
  - `status` (*optional*, `enum`): `active` | `paused` | `expired`
  - `placement` (*optional*, `enum`): Filter by slot
  - `page` (*number*, default: 1)
  - `limit` (*number*, default: 10)

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "User advertisements retrieved",
  "data": [
    {
      "_id": "650000000000000000000090",
      "title": "Luxury Penthouse Pre-Launch",
      "placement": "hero_banner",
      "imageUrl": "https://cdn.realitysnap.com/ads/hero_penthouse.jpg",
      "targetUrl": "https://realitysnap.com/projects/650000000000000000000004",
      "impressions": 1420,
      "clicks": 88,
      "startDate": "2026-08-01T00:00:00.000Z",
      "endDate": "2026-08-31T23:59:59.000Z",
      "status": "active",
      "tier": "premium"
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

### 6. Get Advertisement Analytics
Returns impression counts, clicks, Click-Through Rate (CTR%), and remaining campaign duration.

- **Method**: `GET`
- **Path**: `/api/v1/ads/:id/analytics`
- **Authentication**: Bearer Token Required (Owner or Admin)

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Advertisement analytics retrieved",
  "data": {
    "adId": "650000000000000000000090",
    "title": "Luxury Penthouse Pre-Launch",
    "placement": "hero_banner",
    "tier": "premium",
    "status": "active",
    "impressions": 1420,
    "clicks": 88,
    "ctrPercentage": 6.2,
    "isExpired": false,
    "daysRemaining": 14,
    "startDate": "2026-08-01T00:00:00.000Z",
    "endDate": "2026-08-31T23:59:59.000Z"
  }
}
```

---

### 7. Create Advertisement Campaign
Creates a new banner advertisement campaign. Validates `endDate > startDate`.

- **Method**: `POST`
- **Path**: `/api/v1/ads`
- **Authentication**: Bearer Token Required (`agent` | `builder` | `vendor` | `admin`)

#### Request Body
```json
{
  "title": "Luxury Penthouse Pre-Launch",
  "placement": "hero_banner",
  "imageUrl": "https://cdn.realitysnap.com/ads/hero_penthouse.jpg",
  "targetUrl": "https://realitysnap.com/projects/650000000000000000000004",
  "startDate": "2026-08-15T00:00:00.000Z",
  "endDate": "2026-09-15T23:59:59.000Z",
  "tier": "premium"
}
```

#### Response `201 Created`
```json
{
  "success": true,
  "statusCode": 201,
  "message": "Advertisement campaign created successfully",
  "data": {
    "_id": "650000000000000000000091",
    "title": "Luxury Penthouse Pre-Launch",
    "placement": "hero_banner",
    "imageUrl": "https://cdn.realitysnap.com/ads/hero_penthouse.jpg",
    "targetUrl": "https://realitysnap.com/projects/650000000000000000000004",
    "advertiser": "650000000000000000000003",
    "impressions": 0,
    "clicks": 0,
    "status": "active",
    "tier": "premium"
  }
}
```

---

### 8. Update Advertisement Campaign
Partially updates an ad campaign's creative or dates.

- **Method**: `PATCH`
- **Path**: `/api/v1/ads/:id`
- **Authentication**: Bearer Token Required (Owner or Admin)

#### Request Body
```json
{
  "title": "Updated Luxury Penthouse Pre-Launch",
  "targetUrl": "https://realitysnap.com/projects/650000000000000000000004?ref=campaign"
}
```

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Advertisement campaign updated successfully",
  "data": {
    "_id": "650000000000000000000091",
    "title": "Updated Luxury Penthouse Pre-Launch"
  }
}
```

---

### 9. Update Advertisement Status
Updates campaign status (`active`, `paused`, `expired`).

- **Method**: `PATCH`
- **Path**: `/api/v1/ads/:id/status`
- **Authentication**: Bearer Token Required (Owner or Admin)

#### Request Body
```json
{
  "status": "paused"
}
```

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Advertisement status updated",
  "data": {
    "_id": "650000000000000000000091",
    "status": "paused"
  }
}
```

---

### 10. Delete Advertisement Campaign
Deletes an ad campaign from the database and invalidates Redis active cache.

- **Method**: `DELETE`
- **Path**: `/api/v1/ads/:id`
- **Authentication**: Bearer Token Required (Owner or Admin)

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Advertisement campaign deleted successfully"
}
```
