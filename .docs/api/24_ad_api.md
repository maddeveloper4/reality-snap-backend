# 📢 Advertisement & Monetization API Specification

The **Advertisement & Monetization API** powers banner ad campaign creation, placement slot targeting, active banner retrieval with automated A/B creative rotation, sponsored property & project listings, click & impression counters, variant-level tracking beacons, budget & CPC/CPM spending management, CTR analytics, and campaign lifecycle controls.

---

## 📌 Base Endpoint: `/api/v1/ads`

### 🔐 Authorization & Ownership Model (IDOR Protection)
- **Public Endpoints**:
  - `GET /active` — Active banner retrieval with placement & city/locality targeting and A/B creative rotation
  - `GET /sponsored-listings` — High-priority sponsored property, project, or builder cards for search results
  - `POST /:id/click` — Campaign click beacon with target URL redirection
  - `POST /:id/impression` — Campaign impression beacon
  - `POST /impressions/batch` — Bulk impression recording
  - `POST /:id/creatives/:creativeId/click` — Variant-level click beacon with budget decrement
  - `POST /:id/creatives/:creativeId/impression` — Variant-level impression beacon with budget decrement
- **Advertiser / Admin Endpoints**:
  - `GET /my-ads` — List campaigns owned by authenticated advertiser
  - `GET /:id` — Campaign details with populated sponsored entities
  - `GET /:id/analytics` — Campaign metrics, CTR, budget remaining, and expiry timeline
  - `GET /:id/ab-test` — A/B split testing comparative performance and winner detection
  - `POST /` — Create campaign (roles: `agent`, `builder`, `vendor`, `admin`)
  - `PATCH /:id` — Update campaign parameters, targeting, and budget
  - `PATCH /:id/status` — Pause/resume campaign (`active`, `paused`, `expired`)
  - `DELETE /:id` — Delete campaign
  - `POST /:id/creatives` — Add creative variant for A/B split testing
  - `PATCH /:id/creatives/:creativeId` — Update creative variant weight/content
  - `DELETE /:id/creatives/:creativeId` — Delete creative variant
- **Admin Only**:
  - `GET /admin/overview` — Platform monetization dashboard, total revenue spent, and CTR distributions

---

## 📡 Endpoints Specification

### 1. Get Active Advertisements with A/B Creative Rotation
Retrieves active advertisement banners for a specified placement slot, filtering by city/locality targeting and budget availability. Automatically executes weighted random sampling across creative variants for A/B testing. Cached in Redis for 120 seconds (`ad:active`).

- **Method**: `GET`
- **Path**: `/api/v1/ads/active`
- **Authentication**: None Required
- **Query Parameters**:
  - `placement` (*optional*, `enum`): `hero_banner` | `search_sidebar` | `mobile_interstitial` | `locality_top` | `sponsored_feed`
  - `city` (*optional*, `string`): e.g. `Hyderabad`, `Bangalore`
  - `locality` (*optional*, `string`): e.g. `Gachibowli`, `Whitefield`
  - `sponsoredType` (*optional*, `enum`): `banner` | `property` | `project` | `builder`

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Active advertisements retrieved",
  "data": [
    {
      "_id": "650000000000000000000090",
      "title": "Luxury Villa Gachibowli Launch",
      "placement": "hero_banner",
      "imageUrl": "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9",
      "targetUrl": "https://realitysnap.com/properties/luxury-villa",
      "advertiser": "650000000000000000000003",
      "isABTestEnabled": true,
      "activeCreative": {
        "creativeId": "650000000000000000000091",
        "title": "Variant B - Poolside View",
        "imageUrl": "https://images.unsplash.com/photo-1512917774080-9991f1c4c750",
        "targetUrl": "https://realitysnap.com/properties/luxury-villa?src=variant-b",
        "tag": "Pool Creative"
      },
      "targetCities": ["Hyderabad", "Bangalore"],
      "targetLocalities": ["Gachibowli", "Hitec City"],
      "impressions": 1420,
      "clicks": 88,
      "startDate": "2026-08-01T00:00:00.000Z",
      "endDate": "2026-08-31T23:59:59.000Z",
      "status": "active",
      "tier": "premium"
    }
  ]
}
```

---

### 2. Get Sponsored Listings (`GET /api/v1/ads/sponsored-listings`)
Retrieves pinned sponsored property, project, or developer builder listings for high-visibility platform search feeds.

- **Query Parameters**:
  - `type` (*optional*, default: `property`): `property` | `project` | `builder`
  - `city` (*optional*, `string`)
  - `limit` (*optional*, default: 10, max: 50)

---

### 3. Track Variant Impression & Click Beacons
- **Variant Click**: `POST /api/v1/ads/:id/creatives/:creativeId/click`
  - Increments variant clicks and total ad clicks.
  - Updates campaign `spentAmount` if CPC is active.
  - Returns `{ "targetUrl": "https://...", "creativeClicks": 12, "totalClicks": 89 }`.
- **Variant Impression**: `POST /api/v1/ads/:id/creatives/:creativeId/impression`
  - Increments variant impressions and updates `spentAmount` if CPM is active.

---

### 4. A/B Split Testing Performance & Winner Detection
- **Method**: `GET`
- **Path**: `/api/v1/ads/:id/ab-test`
- **Authentication**: Required (`agent`, `builder`, `vendor`, `admin`)

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "A/B test performance results retrieved",
  "data": {
    "adId": "650000000000000000000090",
    "title": "Luxury Villa Gachibowli Launch",
    "isABTestEnabled": true,
    "totalVariants": 2,
    "variants": [
      {
        "creativeId": "650000000000000000000091",
        "title": "Variant B - Poolside View",
        "tag": "Pool Creative",
        "weight": 50,
        "impressions": 800,
        "clicks": 56,
        "ctrPercentage": 7.0
      },
      {
        "creativeId": "650000000000000000000092",
        "title": "Variant A - Sunset View",
        "tag": "Sunset Creative",
        "weight": 50,
        "impressions": 620,
        "clicks": 18,
        "ctrPercentage": 2.9
      }
    ],
    "winner": {
      "creativeId": "650000000000000000000091",
      "title": "Variant B - Poolside View",
      "tag": "Pool Creative",
      "ctrPercentage": 7.0,
      "recommendation": "Variant 'Variant B - Poolside View' is outperforming other creatives with 7% CTR."
    }
  }
}
```

---

### 5. Create Advertisement Campaign
- **Method**: `POST`
- **Path**: `/api/v1/ads`
- **Authentication**: Required (`agent`, `builder`, `vendor`, `admin`)

#### Request Body:
```json
{
  "title": "Luxury Villa Gachibowli Launch",
  "placement": "hero_banner",
  "imageUrl": "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9",
  "targetUrl": "https://realitysnap.com/properties/luxury-villa",
  "targetCities": ["Hyderabad", "Bangalore"],
  "targetLocalities": ["Gachibowli", "Hitec City"],
  "budget": {
    "totalBudget": 50000,
    "dailyBudget": 2000,
    "costPerClick": 5,
    "costPerImpression": 0.1
  },
  "creatives": [
    {
      "title": "Variant A - Sunset View",
      "imageUrl": "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9",
      "targetUrl": "https://realitysnap.com/properties/luxury-villa?src=variant-a",
      "weight": 50,
      "tag": "Sunset Creative"
    }
  ],
  "isABTestEnabled": true,
  "startDate": "2026-08-20T00:00:00.000Z",
  "endDate": "2026-09-20T23:59:59.000Z",
  "tier": "premium"
}
```

---

### 6. Sub-resource: Add Creative Variant (`POST /api/v1/ads/:id/creatives`)
- **Request Body**:
```json
{
  "title": "Variant B - Poolside View",
  "imageUrl": "https://images.unsplash.com/photo-1512917774080-9991f1c4c750",
  "targetUrl": "https://realitysnap.com/properties/luxury-villa?src=variant-b",
  "weight": 50,
  "tag": "Pool Creative"
}
```

---

### 7. Campaign Analytics & Budget Tracking (`GET /api/v1/ads/:id/analytics`)
- **Response**:
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Advertisement analytics retrieved",
  "data": {
    "adId": "650000000000000000000090",
    "title": "Luxury Villa Gachibowli Launch",
    "placement": "hero_banner",
    "tier": "premium",
    "status": "active",
    "impressions": 1420,
    "clicks": 88,
    "ctrPercentage": 6.2,
    "budget": {
      "totalBudget": 50000,
      "spentAmount": 440,
      "budgetRemaining": 49560
    },
    "isABTestActive": true,
    "totalCreatives": 2,
    "isExpired": false,
    "daysRemaining": 30
  }
}
```

---

### 8. Admin Monetization Overview (`GET /api/v1/ads/admin/overview`)
- **Authentication**: Required (`admin`)
- **Response**:
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Admin advertisement monetization overview retrieved",
  "data": {
    "totalAds": 50,
    "activeAds": 32,
    "totalImpressions": 450000,
    "totalClicks": 24800,
    "totalRevenueSpent": 124000,
    "overallCtrPercentage": 5.51,
    "placementBreakdown": [
      { "_id": "hero_banner", "count": 20, "activeCount": 15 },
      { "_id": "search_sidebar", "count": 18, "activeCount": 10 },
      { "_id": "sponsored_feed", "count": 12, "activeCount": 7 }
    ]
  }
}
```
