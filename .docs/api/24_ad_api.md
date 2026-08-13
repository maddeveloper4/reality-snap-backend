# 📢 Advertisement & Monetization API Specification

The Advertisement API powers banner ad campaign creation, placement slot targeting, active banner retrieval for frontend displays, click & impression counters, and campaign status tracking.

---

## 📌 Base Endpoint: `/api/v1/ads`

---

### 1. Get Active Advertisements
Retrieves active advertisement banners for a specified display placement slot. Cached in Redis for performance.

- **Method**: `GET`
- **Path**: `/api/v1/ads/active`
- **Authentication**: None Required
- **Query Parameters**:
  - `placement` (*optional*, `string`): Filter by placement slot: `hero_banner` | `search_sidebar` | `mobile_interstitial` | `locality_top`
- **Rate Limit**: Global Rate Limiter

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
      "tier": "featured",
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
- **Rate Limit**: Global Rate Limiter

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

### 3. Get Advertiser's Campaigns
Retrieves all advertisement campaigns created by the authenticated user.

- **Method**: `GET`
- **Path**: `/api/v1/ads/my-ads`
- **Authentication**: Bearer Token Required (`agent` | `builder` | `vendor` | `admin`)
- **Rate Limit**: Global Rate Limiter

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
      "tier": "featured"
    }
  ]
}
```

---

### 4. Create Advertisement Campaign
Creates a new banner advertisement campaign.

- **Method**: `POST`
- **Path**: `/api/v1/ads`
- **Authentication**: Bearer Token Required (`agent` | `builder` | `vendor` | `admin`)
- **Rate Limit**: Write Rate Limiter (30 req/min)

#### Request Body
```json
{
  "title": "Luxury Penthouse Pre-Launch",
  "placement": "hero_banner",
  "imageUrl": "https://cdn.realitysnap.com/ads/hero_penthouse.jpg",
  "targetUrl": "https://realitysnap.com/projects/650000000000000000000004",
  "startDate": "2026-08-15T00:00:00.000Z",
  "endDate": "2026-09-15T23:59:59.000Z",
  "tier": "featured"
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
    "startDate": "2026-08-15T00:00:00.000Z",
    "endDate": "2026-09-15T23:59:59.000Z",
    "status": "active",
    "tier": "featured",
    "createdAt": "2026-08-13T10:00:00.000Z"
  }
}
```

---

### 5. Update Advertisement Status
Updates the campaign status of an advertisement (e.g., pause, resume, end).

- **Method**: `PATCH`
- **Path**: `/api/v1/ads/:id/status`
- **Authentication**: Bearer Token Required
- **Path Parameters**:
  - `id` (`string`, required): Advertisement ID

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
