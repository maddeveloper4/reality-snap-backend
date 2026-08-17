# 🔍 Search & Discovery API Specification

The Search API provides high-speed full-text search, multi-entity global search across properties, projects, builders, and vendors, autocomplete suggestions, saved search alerts, and property comparison matrix generation.

---

## 📌 Base Endpoints: `/api/v1/search` & `/api/v1/saved-searches`

---

## 📡 Endpoints

### 1. Global Multi-Entity Search (`GET /api/v1/search`)
- **Query Parameters**:
  - `q` *(string, required)*: Search query keyword. Sanitized with safe regex protection against ReDoS.
  - `type` *(enum, optional)*: Filter entity scope: `properties` | `projects` | `builders` | `vendors`. If omitted, searches across all 4 entity types simultaneously.

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "data": {
    "properties": [
      {
        "_id": "650000000000000000000002",
        "title": "Modern 3BHK Apartment Gachibowli",
        "price": 12500000,
        "listingType": "sale",
        "propertyType": "apartment",
        "address": { "locality": "Gachibowli", "city": "Hyderabad" }
      }
    ],
    "projects": [
      {
        "_id": "650000000000000000000004",
        "name": "Aparna Zenith",
        "slug": "aparna-zenith-4a9f",
        "projectType": "residential",
        "status": "under_construction",
        "unitConfigurations": [
          { "name": "2 BHK", "minPrice": 8500000, "maxPrice": 9500000 }
        ],
        "builder": {
          "_id": "650000000000000000000003",
          "name": "Aparna Constructions",
          "slug": "aparna-constructions"
        }
      }
    ],
    "builders": [
      {
        "_id": "650000000000000000000003",
        "name": "Aparna Constructions",
        "slug": "aparna-constructions",
        "city": "Hyderabad",
        "rating": 4.8,
        "totalProjects": 12
      }
    ],
    "vendors": [
      {
        "_id": "650000000000000000000005",
        "name": "Livspace Interiors",
        "slug": "livspace-interiors",
        "category": "interior_design",
        "rating": 4.9,
        "city": "Hyderabad"
      }
    ]
  }
}
```

---

### 2. Autocomplete Suggestions (`GET /api/v1/search/autocomplete`)
- **Query Parameters**:
  - `q` *(string, required, min 2 chars)*: Prefix search term.

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "data": [
    { "type": "city", "value": "Hyderabad" },
    { "type": "locality", "value": "Hitec City" },
    { "type": "project", "value": "Aparna Zenith", "slug": "aparna-zenith-4a9f", "city": "Hyderabad" }
  ]
}
```

---

### 3. Property Comparisons (`GET /api/v1/search/compare` or `/api/v1/properties/compare`)
- **Query Parameters**:
  - `ids` *(string, required)*: Comma-separated property IDs (minimum 2 IDs).

---

### 4. Saved Search Management (`/api/v1/saved-searches`)
- **Authentication**: `Bearer <token>` (Required)
- `GET /api/v1/saved-searches`: List user's active saved search criteria.
- `POST /api/v1/saved-searches`: Save search filter parameters with notification preferences.
- `PATCH /api/v1/saved-searches/:id`: Update saved search rule.
- `DELETE /api/v1/saved-searches/:id`: Delete saved search rule.
