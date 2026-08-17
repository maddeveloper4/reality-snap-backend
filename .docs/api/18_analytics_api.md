# 📊 Analytics API Specification

The Analytics API delivers user activity charts, property view performance, inquiry conversion stats, and seller dashboard overview metrics.

---

## 📌 Base Endpoint: `/api/v1/analytics`

- **Authentication**: Bearer Token required

---

### 1. Analytics Endpoints
- `GET /api/v1/analytics/dashboard`: Returns aggregate stats on active listings, total views, total leads, conversion percentage, and time series chart data.

```json
{
  "success": true,
  "statusCode": 200,
  "data": {
    "totalListings": 8,
    "totalViews": 1420,
    "totalLeads": 36,
    "conversionRate": "2.53%",
    "viewsByDay": [
      { "date": "2026-08-06", "views": 180 },
      { "date": "2026-08-07", "views": 210 }
    ]
  }
}
```
