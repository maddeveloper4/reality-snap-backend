# 🏢 Builder API Specification

The Builder API provides developer directory services, builder verification credentials, ongoing development portfolios, and builder analytics.

---

## 📌 Base Endpoint: `/api/v1/builders`

### 1. List Builders
- **Method**: `GET`
- **Path**: `/api/v1/builders`
- **Caching**: 300s TTL (`builder:list`)
- **Query Params**: `page`, `limit`, `search`, `city`, `verified`

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "data": [
    {
      "id": "650000000000000000000003",
      "companyName": "Apex Realty Developers",
      "logo": "https://cdn.realitysnap.com/builders/apex.png",
      "isVerified": true,
      "totalProjects": 14,
      "rating": 4.8,
      "establishedYear": 2005
    }
  ]
}
```

---

### 2. Create Builder Profile
- **Method**: `POST`
- **Path**: `/api/v1/builders`
- **Authentication**: Bearer Token (Builder / Admin)

---

### 3. Get / Update Builder
- `GET /api/v1/builders/:id`: Get builder details & projects list.
- `PATCH /api/v1/builders/:id`: Update builder details.
