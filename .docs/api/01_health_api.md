# 🩺 Health API Specification

The Health API provides endpoint diagnostics to monitor server status, database connection state, Redis status, uptime, and system performance metrics.

---

## 📌 Base Endpoint: `/api/v1/health`

### 1. Check System Health
Returns the operational health of the application, database, and Redis cache.

- **Method**: `GET`
- **Path**: `/api/v1/health`
- **Authentication**: None Required
- **Rate Limit**: Global Rate Limiter

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Health check successful",
  "data": {
    "status": "UP",
    "timestamp": "2026-08-12T19:20:00.000Z",
    "uptimeSeconds": 1420.55,
    "services": {
      "database": "CONNECTED",
      "redis": "CONNECTED"
    },
    "memoryUsage": {
      "rssMB": 82.4,
      "heapTotalMB": 45.2,
      "heapUsedMB": 32.1
    }
  }
}
```
