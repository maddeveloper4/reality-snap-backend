# 🏡 Property API Specification

The Property API forms the core real estate marketplace engine, handling property listings, advanced query filtering, geospatial radius searches, GIS map listings, property comparisons, and listing analytics.

---

## 📌 Base Endpoint: `/api/v1/properties`

### 1. Search & Filter Properties
Retrieves listings based on location, price, property type, amenities, and pagination.

- **Method**: `GET`
- **Path**: `/api/v1/properties`
- **Authentication**: None (Public)
- **Caching**: 120s TTL (`property:list`)

#### Query Parameters
| Parameter | Type | Default | Description |
|---|---|---|---|
| `page` | number | 1 | Page number |
| `limit` | number | 10 | Items per page |
| `search` | string | - | Text search on title/address |
| `type` | string | - | `apartment`, `villa`, `commercial`, `plot` |
| `listingType` | string | - | `sale`, `rent`, `auction` |
| `minPrice` | number | - | Minimum price bound |
| `maxPrice` | number | - | Maximum price bound |
| `bedrooms` | number | - | Bedroom count |
| `city` | string | - | Filter by city |

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "data": [
    {
      "id": "650000000000000000000002",
      "title": "Luxury 3BHK Penthouse in Downtown",
      "price": 1250000,
      "type": "apartment",
      "listingType": "sale",
      "bedrooms": 3,
      "bathrooms": 3,
      "areaSqFt": 2400,
      "location": {
        "address": "450 Skyline Blvd",
        "city": "Metropolis",
        "coordinates": [-73.935242, 40.73061]
      },
      "images": ["https://cdn.realitysnap.com/properties/p1.jpg"],
      "isVerified": true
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

### 2. GIS Map Search (`/map`)
Returns light-weight property coordinates for map viewport rendering.

- **Method**: `GET`
- **Path**: `/api/v1/properties/map`
- **Query Params**: `lat`, `lng`, `radius` (in km)

---

### 3. Create Property Listing
- **Method**: `POST`
- **Path**: `/api/v1/properties`
- **Authentication**: Bearer Token (Agent / Builder / Owner / Admin)
- **Rate Limit**: Write Limiter (30 req/min)

#### Request Body
```json
{
  "title": "Modern Suburban Villa",
  "description": "Spacious 4 bedroom villa with private pool and garden.",
  "type": "villa",
  "listingType": "sale",
  "price": 850000,
  "bedrooms": 4,
  "bathrooms": 4,
  "areaSqFt": 3200,
  "location": {
    "address": "12 Ocean Drive",
    "city": "Coastal City",
    "coordinates": [-118.2437, 34.0522]
  },
  "amenities": ["Pool", "Garage", "Solar Panels"]
}
```

---

### 4. Special Search Endpoints
- `GET /api/v1/properties/featured`: Top promoted listings.
- `GET /api/v1/properties/nearby`: Proximity-based search using lat/lng.
- `GET /api/v1/properties/compare`: Multi-property attribute matrix (`?ids=id1,id2`).
- `GET /api/v1/properties/locality-stats`: Aggregated price trends per locality.
- `GET /api/v1/properties/my-listings`: User's created listings.
- `GET /api/v1/properties/saved`: User's bookmarked listings.

---

### 5. Listing Detail & Modifications
- `GET /api/v1/properties/:id`: Single listing details.
- `PATCH /api/v1/properties/:id`: Update property attributes.
- `DELETE /api/v1/properties/:id`: Delete listing.
- `GET /api/v1/properties/:id/analytics`: View counts, leads, and inquiry metrics.
