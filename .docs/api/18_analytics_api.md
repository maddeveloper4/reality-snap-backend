# 📊 Analytics API Specification

The Analytics API delivers user activity charts, property view performance, inquiry conversion stats, seller dashboard overview metrics, and **Locality Hotspots & Heatmap Clusters** for interactive map visualizations.

---

## 📌 Base Endpoint: `/api/v1/analytics` & `/api/v1/properties/hotspots`

---

## 1. Locality Hotspots & Heatmap Analytics (Public)

Aggregates listing supply, view volume, buyer demand velocity, average price per sqft, and GPS centroid clusters for interactive map heatmaps.

- **Method**: `GET`
- **Path**: `/api/v1/analytics/hotspots` or `/api/v1/properties/hotspots`
- **Authentication**: None (Public)
- **Caching**: 60s TTL

### Query Parameters
| Parameter | Type | Default | Description |
|---|---|---|---|
| `city` | string | `undefined` | Filter by city name (e.g. `Hyderabad`, `Bangalore`) |
| `limit` | number | `20` | Maximum number of locality clusters to return |

### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Locality hotspots and heatmap data retrieved successfully",
  "data": {
    "city": "Hyderabad",
    "totalLocalities": 3,
    "hotspots": [
      {
        "locality": "Gachibowli",
        "city": "Hyderabad",
        "totalListings": 2,
        "totalViews": 240,
        "totalLeads": 12,
        "avgPrice": 16500000,
        "minPrice": 15000000,
        "maxPrice": 18000000,
        "avgPriceSqFt": 8250,
        "centroid": [78.34945, 17.44055],
        "demandIntensityScore": 88,
        "heatLevel": "high"
      },
      {
        "locality": "Kokapet",
        "city": "Hyderabad",
        "totalListings": 1,
        "totalViews": 110,
        "totalLeads": 6,
        "avgPrice": 25000000,
        "minPrice": 25000000,
        "maxPrice": 25000000,
        "avgPriceSqFt": 12500,
        "centroid": [78.3305, 17.4005],
        "demandIntensityScore": 64,
        "heatLevel": "medium"
      }
    ],
    "geoJson": {
      "type": "FeatureCollection",
      "features": [
        {
          "type": "Feature",
          "geometry": {
            "type": "Point",
            "coordinates": [78.34945, 17.44055]
          },
          "properties": {
            "locality": "Gachibowli",
            "city": "Hyderabad",
            "totalListings": 2,
            "totalViews": 240,
            "avgPrice": 16500000,
            "avgPriceSqFt": 8250,
            "demandIntensityScore": 88,
            "intensity": 0.88,
            "heatLevel": "high"
          }
        }
      ]
    }
  }
}
```

---

## 2. Dashboard Analytics (Authenticated)

Returns aggregate stats on active listings, total views, total leads, conversion percentage, and time series chart data.

- **Method**: `GET`
- **Path**: `/api/v1/analytics/dashboard` or `/api/v1/analytics`
- **Authentication**: Bearer Token required (`authenticate`)

### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Dashboard analytics retrieved",
  "data": {
    "totalListings": 8,
    "activeListings": 6,
    "totalViews": 1420,
    "totalLeads": 36,
    "leadsByStatus": [
      { "_id": "new", "count": 14 },
      { "_id": "contacted", "count": 12 },
      { "_id": "qualified", "count": 7 },
      { "_id": "closed", "count": 3 }
    ],
    "viewsTrend": [
      { "_id": "2026-08-06", "views": 180 },
      { "_id": "2026-08-07", "views": 210 }
    ]
  }
}
```

---

## 3. Predictive Locality Appreciation Forecast (Public)

Provides 1-year, 3-year, and 5-year capital growth forecasts by locality based on real-time inventory averages, demand-to-supply velocity, and regional infrastructure growth indicators.

- **Method**: `GET`
- **Path**: `/api/v1/analytics/forecast/:locality`
- **Authentication**: None (Public)
- **Caching**: 60s TTL

### Query Parameters
| Parameter | Type | Default | Description |
|---|---|---|---|
| `city` | string | `undefined` | Filter by city name (e.g. `Hyderabad`, `Bengaluru`) |

### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Locality appreciation forecast retrieved successfully",
  "data": {
    "locality": "Gachibowli",
    "city": "Hyderabad",
    "currentMarket": {
      "totalListings": 12,
      "avgPrice": 14500000,
      "avgPricePerSqFt": 7250,
      "demandVelocity": 3.4
    },
    "metrics": {
      "annualCagrPercent": 14.8,
      "infrastructureGrowthIndex": 8.5,
      "confidenceScore": "high",
      "investmentRating": "Strong Buy",
      "outlookSummary": "High-growth infrastructure corridor with strong buyer demand and rapid capital appreciation."
    },
    "projections": [
      {
        "period": "1_year",
        "targetYear": 2027,
        "projectedPricePerSqFt": 8323,
        "appreciationPercent": 14.8,
        "projectedAvgPrice": 16646000
      },
      {
        "period": "3_year",
        "targetYear": 2029,
        "projectedPricePerSqFt": 10972,
        "appreciationPercent": 51.3,
        "projectedAvgPrice": 21944000
      },
      {
        "period": "5_year",
        "targetYear": 2031,
        "projectedPricePerSqFt": 14461,
        "appreciationPercent": 99.5,
        "projectedAvgPrice": 28922000
      }
    ]
  }
}
```
