# 🏗️ Project API Specification

The Project API manages master-planned construction developments, housing towers, floor plan configurations, and unit availability matrices.

---

## 📌 Base Endpoint: `/api/v1/projects`

### 1. List Construction Projects
- **Method**: `GET`
- **Path**: `/api/v1/projects`
- **Caching**: 300s TTL (`project:list`)
- **Query Params**: `page`, `limit`, `builderId`, `status` (`under-construction`, `ready-to-move`, `upcoming`)

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "data": [
    {
      "id": "650000000000000000000004",
      "projectName": "Skyline Heights",
      "builderId": "650000000000000000000003",
      "status": "under-construction",
      "possessionDate": "2027-12-31",
      "priceRange": {
        "min": 450000,
        "max": 1200000
      },
      "unitsAvailable": 42
    }
  ]
}
```

---

### 2. Project Operations
- `GET /api/v1/projects/:id`: Get detailed project specs, floor plans, and unit matrix.
- `POST /api/v1/projects`: Create new real estate project (Builder / Admin).
- `PATCH /api/v1/projects/:id`: Update project parameters & possession timeline.
