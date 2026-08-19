# 🔍 Search & Discovery API Specification

The Search API provides high-speed full-text search, multi-entity global search across properties, projects, builders, vendors, and agents, autocomplete suggestions, saved search alerts, and property comparison matrix generation.

---

## 📌 Base Endpoints: `/api/v1/search`, `/api/v1/comparisons`, & `/api/v1/saved-searches`

---

## 📡 Endpoints

### 1. Global Multi-Entity Search (`GET /api/v1/search`)
- **Query Parameters**:
  - `q` *(string, required)*: Search query keyword. Sanitized with safe regex protection against ReDoS.
  - `type` *(enum, optional)*: Filter entity scope: `properties` | `projects` | `builders` | `vendors` | `agents`. If omitted, searches across all 5 entity types simultaneously.
- **Cache**: 120 seconds Redis cache (`search:global`).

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
        "slug": "modern-3bhk-apartment-gachibowli",
        "price": 12500000,
        "listingType": "sale",
        "propertyType": "apartment",
        "address": { "locality": "Gachibowli", "city": "Hyderabad", "state": "Telangana", "country": "India" },
        "features": { "bedrooms": 3, "bathrooms": 3, "areaSqFt": 1850 },
        "media": [{ "url": "https://example.com/prop1.jpg", "order": 1 }],
        "owner": { "_id": "650000000000000000000001", "name": "John Doe", "avatar": "https://example.com/avatar.jpg" }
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
          { "name": "2 BHK", "minAreaSqFt": 1200, "maxAreaSqFt": 1400, "minPrice": 8500000, "maxPrice": 9500000 }
        ],
        "address": { "locality": "Nallagandla", "city": "Hyderabad", "state": "Telangana" },
        "media": [{ "url": "https://example.com/proj1.jpg", "order": 1 }],
        "isFeatured": true,
        "builder": {
          "_id": "650000000000000000000003",
          "name": "Aparna Constructions",
          "slug": "aparna-constructions",
          "logo": "https://example.com/logos/aparna.png"
        }
      }
    ],
    "builders": [
      {
        "_id": "650000000000000000000003",
        "name": "Aparna Constructions",
        "slug": "aparna-constructions",
        "logo": "https://example.com/logos/aparna.png",
        "city": "Hyderabad",
        "rating": 4.8,
        "totalProjects": 12,
        "completedProjects": 8,
        "ongoingProjects": 4,
        "isVerified": true
      }
    ],
    "vendors": [
      {
        "_id": "650000000000000000000005",
        "name": "Livspace Interiors",
        "slug": "livspace-interiors",
        "logo": "https://example.com/logos/livspace.png",
        "category": "interior_design",
        "rating": 4.9,
        "city": "Hyderabad",
        "phone": "+919876543210",
        "email": "contact@livspace.com",
        "isVerified": true
      }
    ],
    "agents": [
      {
        "_id": "650000000000000000000006",
        "agencyName": "Prime Realty Advisors",
        "city": "Hyderabad",
        "operatingLocalities": ["Gachibowli", "Hitec City"],
        "rating": 4.7,
        "reviewCount": 18,
        "isVerified": true,
        "user": {
          "_id": "650000000000000000000007",
          "name": "Rajesh Sharma",
          "email": "rajesh@primerealty.com",
          "avatar": "https://example.com/agent.jpg"
        }
      }
    ]
  }
}
```

---

### 2. Autocomplete Suggestions (`GET /api/v1/search/autocomplete`)
- **Query Parameters**:
  - `q` *(string, required, min 2 chars)*: Prefix search term.
- **Cache**: 300 seconds Redis cache (`search:global`).

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "data": [
    { "type": "city", "value": "Hyderabad" },
    { "type": "locality", "value": "Gachibowli" },
    { "type": "project", "value": "Aparna Zenith", "slug": "aparna-zenith-4a9f", "city": "Hyderabad" },
    { "type": "builder", "value": "Aparna Constructions", "slug": "aparna-constructions", "city": "Hyderabad" },
    { "type": "vendor", "value": "Livspace Interiors", "slug": "livspace-interiors", "category": "interior_design", "city": "Hyderabad" }
  ]
}
```

---

### 3. Frequent & Trending Searches (`GET /api/v1/search/frequent`)
Returns dynamically aggregated trending localities, popular development projects, top-rated verified builders, and trending search categories.

- **Method**: `GET`
- **Path**: `/api/v1/search/frequent`
- **Cache**: 300 seconds Redis cache (`search:frequent`)

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Frequent searches retrieved",
  "data": {
    "trendingLocalities": [
      {
        "locality": "Gachibowli",
        "city": "Hyderabad",
        "count": 48,
        "avgPrice": 16500000
      },
      {
        "locality": "Hitec City",
        "city": "Hyderabad",
        "count": 36,
        "avgPrice": 19200000
      }
    ],
    "popularProjects": [
      {
        "_id": "650000000000000000000004",
        "name": "Aparna Zenith",
        "slug": "aparna-zenith-4a9f",
        "projectType": "residential",
        "address": { "locality": "Nallagandla", "city": "Hyderabad" },
        "isFeatured": true,
        "status": "under_construction"
      }
    ],
    "topBuilders": [
      {
        "_id": "650000000000000000000003",
        "name": "Aparna Constructions",
        "slug": "aparna-constructions",
        "city": "Hyderabad",
        "rating": 4.9,
        "totalProjects": 14
      }
    ],
    "popularCategories": [
      { "label": "Apartments in Hyderabad", "query": "Apartment", "type": "propertyType" },
      { "label": "Luxury Villas", "query": "Villa", "type": "propertyType" },
      { "label": "Residential Plots & Lands", "query": "Plot", "type": "propertyType" },
      { "label": "Commercial Spaces & Offices", "query": "Commercial", "type": "propertyType" },
      { "label": "Gated Community Projects", "query": "Gated Community", "type": "project" }
    ]
  }
}
```

---

### 4. Property Comparisons (`POST /api/v1/comparisons`)
- **Request Body**:
```json
{
  "propertyIds": [
    "650000000000000000000002",
    "650000000000000000000099"
  ]
}
```
- **Validation**: Requires array of 2 to 4 valid Property ObjectIds.

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Property comparison retrieved",
  "data": [
    {
      "_id": "650000000000000000000002",
      "title": "Modern 3BHK Apartment Gachibowli",
      "price": 12500000,
      "listingType": "sale",
      "propertyType": "apartment",
      "address": { "locality": "Gachibowli", "city": "Hyderabad" },
      "features": { "bedrooms": 3, "bathrooms": 3, "areaSqFt": 1850 },
      "amenities": ["Swimming Pool", "Gym", "Clubhouse"],
      "owner": { "name": "John Doe", "avatar": "https://example.com/avatar.jpg" }
    }
  ]
}
```

---

### 4. Saved Search Management (`/api/v1/saved-searches`)
- **Authentication**: `Bearer <token>` (Required)

#### 4.1 List User's Saved Searches (`GET /api/v1/saved-searches`)
- Returns all saved search filters created by the authenticated user, ordered by newest first.

#### 4.2 Create Saved Search (`POST /api/v1/saved-searches`)
- **Request Body**:
```json
{
  "title": "3BHK in Gachibowli under 1.5Cr",
  "filters": {
    "city": "Hyderabad",
    "locality": "Gachibowli",
    "bedrooms": 3,
    "maxPrice": 15000000
  },
  "notifyEmail": true,
  "frequency": "daily"
}
```
- **Response**: `201 Created`

#### 4.3 Update Saved Search (`PATCH /api/v1/saved-searches/:id`)
- **Request Body**:
```json
{
  "title": "Updated 3BHK Search in Gachibowli",
  "frequency": "weekly"
}
```
- **Response**: `200 OK` (or `404 Not Found` if not owned by user - IDOR protection)

#### 4.4 Delete Saved Search (`DELETE /api/v1/saved-searches/:id`)
- **Response**: `200 OK` (or `404 Not Found` if not owned by user - IDOR protection)
