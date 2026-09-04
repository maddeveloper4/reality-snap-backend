# 🏡 Property API Specification

The Property API forms the core real estate marketplace engine, handling property listings, advanced query filtering, geospatial radius searches, GIS map listings, property comparisons, and listing lifecycle management (`available`, `sold`, `rented`, `pending`, `in-auction`) for buyers, owners, agents, builders, and administrators.

---

## 📌 Base Endpoint: `/api/v1/properties`

### 1. Search & Filter Properties
Retrieves listings based on status, location, price, property type, sub-types, amenities, and pagination.

- **Method**: `GET`
- **Path**: `/api/v1/properties`
- **Authentication**: None (Public)
- **Caching**: 120s TTL (`property:list`)

#### Query Parameters
| Parameter | Type | Default | Description |
|---|---|---|---|
| `status` | string | `available` | `available`, `sold`, `rented`, `pending`, `in-auction`, `all` |
| `page` | number | 1 | Page number |
| `limit` | number | 10 | Items per page (max 100) |
| `search` | string | - | Text search matching title, description, city, locality |
| `city` | string | - | City name (e.g. `Hyderabad`) |
| `locality` | string | - | Locality / neighborhood name |
| `listingType` | string | - | `sale`, `rent`, `lease` |
| `propertyType` | string | - | `apartment`, `villa`, `plot`, `commercial`, `office`, `land`, `house`, `independent_house`, `penthouse`, `studio`, `shop`, `warehouse`, `residential_plot`, `commercial_plot`, `agricultural_land`, `residential`, `factory`, `industrial_plot`, `cold_storage`, `hotel_resort`, `serviced_apartment`, `builder_floor` |
| `propertySubType` | string | - | Granular sub-type filter (e.g. `penthouse`, `studio`) |
| `furnishing` | string | - | `unfurnished`, `semi-furnished`, `fully-furnished`, `furnished` |
| `possessionStatus` | string | - | Possession status (e.g. `ready_to_move`, `under_construction`) |
| `isVerified` | boolean | - | Filter by verified listing badge (`true` / `false`) |
| `minPrice` | number | - | Minimum price bound |
| `maxPrice` | number | - | Maximum price bound |
| `bedrooms` | number | - | Number of bedrooms |
| `nearLat` | number | - | Latitude for proximity search |
| `nearLng` | number | - | Longitude for proximity search |
| `radiusKm` | number | 10 | Radius distance in kilometers |
| `sort` | string | `newest` | `newest`, `price_asc`, `price_desc`, `views` |

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "data": [
    {
      "_id": "650000000000000000000002",
      "title": "Luxury 3BHK Penthouse in Financial District",
      "slug": "luxury-3bhk-penthouse-in-financial-district-abc12",
      "price": 18500000,
      "propertyType": "apartment",
      "propertySubType": "penthouse",
      "listingType": "sale",
      "status": "available",
      "listingTier": "premium",
      "address": {
        "line1": "Tower 4, 1502",
        "locality": "Financial District",
        "city": "Hyderabad",
        "state": "Telangana",
        "pincode": "500032",
        "country": "India"
      },
      "features": {
        "bedrooms": 3,
        "bathrooms": 3,
        "balconies": 2,
        "areaSqFt": 2400,
        "furnishing": "fully-furnished",
        "parking": 2,
        "floorNumber": 15,
        "totalFloors": 25,
        "facing": "east",
        "age": "1_to_3",
        "possessionStatus": "ready_to_move"
      },
      "amenities": ["Swimming Pool", "Gym", "Clubhouse", "24x7 Security"],
      "media": [
        {
          "url": "https://cdn.realitysnap.com/properties/p1.jpg",
          "thumbnailUrl": "https://cdn.realitysnap.com/properties/p1-thumb.jpg",
          "order": 1
        }
      ],
      "owner": {
        "_id": "650000000000000000000001",
        "name": "John Doe",
        "email": "john@example.com",
        "phone": "+919876543210"
      },
      "views": 142,
      "isVerified": true,
      "isSaved": false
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

> [!NOTE]
> When a request to `GET /api/v1/properties` is made by an authenticated user (with `Authorization: Bearer <token>` or cookie), the server dynamically injects `isSaved: true` for bookmarked listings and `isSaved: false` for unsaved listings. Unauthenticated guests default to `isSaved: false`.

---

### 1.1. Dedicated Status Filter Convenience Endpoints
Quick shortcuts to retrieve properties filtered by specific statuses for portfolio, historical, and auction catalog displays.

- **`GET /api/v1/properties/sold`**: Returns properties marked as `sold`.
- **`GET /api/v1/properties/rented`**: Returns properties marked as `rented`.
- **`GET /api/v1/properties/in-auction`**: Returns properties currently listed under an active auction event (`in-auction`).

---

### 1.2. Custom Drawn Map Polygon Spatial Search
Filters properties located within or intersecting a custom hand-drawn boundary polygon on the interactive map using MongoDB `$geoWithin` and `$geoIntersects`.

- **Method**: `POST` or `GET`
- **Path**: `/api/v1/properties/search-polygon`
- **Authentication**: Optional Bearer Token
- **Returns**: Enriched list of properties with `isSaved: boolean`.

#### Request Body (`POST /api/v1/properties/search-polygon`)
```json
{
  "polygon": [
    [78.3200, 17.3900],
    [78.3600, 17.3900],
    [78.3600, 17.4300],
    [78.3200, 17.4300],
    [78.3200, 17.3900]
  ],
  "city": "Hyderabad",
  "listingType": "sale",
  "propertyType": "apartment",
  "bedrooms": 3,
  "minPrice": 10000000,
  "maxPrice": 30000000,
  "limit": 50
}
```

---

### 2. Get Saved Properties Suite (`GET /api/v1/properties/saved`)
Retrieves the authenticated user's saved/bookmarked properties with full-text search, multi-criteria sorting, tab category filtering (`Buy`, `Rent`, `New Projects`, `Commercial`), pagination, and categorical numerical counters.

- **Method**: `GET`
- **Path**: `/api/v1/properties/saved`
- **Authentication**: `Bearer <token>` (Required)

#### Query Parameters
| Parameter | Type | Default | Description |
|---|---|---|---|
| `page` | number | 1 | Page number |
| `limit` | number | 10 | Results per page (max 100) |
| `search` | string | - | Keyword search matching title, locality, city, description |
| `category` | string | `all` | Filter by tab: `all`, `buy`, `rent`, `new_projects`, `commercial` |
| `sortBy` | string | `newest` | Sort order: `newest`, `price_asc`, `price_desc`, `views` |

#### Response `200 OK`
```json
{
  "success": true,
  "message": "Saved properties retrieved",
  "data": [
    {
      "_id": "650000000000000000000002",
      "title": "Luxury 3BHK Penthouse in Financial District",
      "slug": "luxury-3bhk-penthouse-in-financial-district-abc12",
      "price": 18500000,
      "propertyType": "apartment",
      "listingType": "sale",
      "isSaved": true,
      "address": {
        "locality": "Financial District",
        "city": "Hyderabad",
        "state": "Telangana"
      }
    }
  ],
  "stats": {
    "total": 12,
    "buy": 6,
    "rent": 3,
    "newProjects": 2,
    "commercial": 1
  },
  "meta": {
    "page": 1,
    "limit": 10,
    "total": 6,
    "totalPages": 1
  }
}
```

---

### 3. Create Property Listing
Creates a new property listing. Open to any authenticated user (buyers, owners, agents, builders).

- **Method**: `POST`
- **Path**: `/api/v1/properties`
- **Authentication**: Bearer Token (`authenticate`)
- **Rate Limit**: Write Limiter (30 req/min)

---

### 4. Update Property Listing
Allows property owner (or admin) to perform full or partial updates to a property listing.

- **Method**: `PUT` or `PATCH`
- **Path**: `/api/v1/properties/:id`
- **Authentication**: Bearer Token (Listing Owner or Admin)
- **Rate Limit**: Write Limiter (30 req/min)

---

### 5. Delete Property Listing
Deletes a property listing.

- **Method**: `DELETE`
- **Path**: `/api/v1/properties/:id`
- **Authentication**: Bearer Token (Listing Owner or Admin)

---

### 6. Listing Status & Upgrades
- `PUT /api/v1/properties/:id/status`: Update status (`status: 'available' | 'sold' | 'rented' | 'pending' | 'in-auction'`).
  - **Auction Protection**: If a property is under an active live auction (`status: 'in-auction'`), standard modifications to `rented` or direct status overrides are blocked until the auction concludes or is cancelled.
  - **Ownership Control**: Only the listing owner or an admin has the authority to toggle statuses.
- `PUT /api/v1/properties/:id/upgrade`: Upgrade listing tier (`listingTier: 'basic' | 'featured' | 'premium'`).
- `GET /api/v1/properties/:id/analytics`: View listing analytics (views, reports count, status).
- `POST /api/v1/properties/:id/report`: Report a misleading or fraudulent listing.

---

### 7. Special Discovery & User Endpoints
- `GET /api/v1/properties/my-listings`: Returns listings belonging to the authenticated user.
- `GET /api/v1/properties/saved`: Returns saved/bookmarked listings with category stats & pagination for the authenticated user.
- `GET /api/v1/properties/featured`: Promoted listings (enriched with `isSaved`).
- `GET /api/v1/properties/nearby`: Nearby radius search (`lat`, `lng`, `maxDistanceKm`, enriched with `isSaved`).
- `GET /api/v1/properties/map`: Geospatial boundary query (`swLat`, `swLng`, `neLat`, `neLng`).
- `GET /api/v1/properties/compare`: Compare multiple properties by comma-separated IDs (`?ids=id1,id2,id3`).
- `GET /api/v1/properties/locality-stats`: Aggregated price & volume metrics for locality.

---

### 8. Consolidated Explore Bundle Aggregation
Retrieves a consolidated high-performance bundle of featured properties, top development projects, verified builders, live auctions, hot localities, hero banner ads, and platform statistics in a single call.

- **Method**: `GET`
- **Path**: `/api/v1/properties/explore-bundle`
- **Authentication**: None (Public)
- **Caching**: 180s TTL (`property:explore`)

---

### 9. Top Lending Banks Aggregation
Retrieves ranked institutional banking partners and pre-approved home loan lenders across active and verified property listings. Aggregates bank loan approval metrics, loan-to-value (LTV) ratios, and active listings count per institution.

- **Method**: `GET`
- **Path**: `/api/v1/properties/top-banks`
- **Authentication**: Optional
- **Caching**: 120s TTL (`property:top-banks`)
- **Query Parameters**:
  - `limit` (*optional*, `number`, default `20`, max `100`): Maximum number of banks to return
  - `status` (*optional*, `enum`): Filter by listing status (`upcoming`, `active`, `completed`, `cancelled`, `all`)

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Top banks retrieved successfully",
  "data": [
    {
      "bankName": "State Bank of India",
      "bankCode": "SBI",
      "logoUrl": "https://cdn.realitysnap.com/banks/sbi.png",
      "activeListingsCount": 42,
      "maxLtvRatio": 80,
      "interestRateMin": 8.5,
      "preApproved": true
    },
    {
      "bankName": "HDFC Bank",
      "bankCode": "HDFC",
      "logoUrl": "https://cdn.realitysnap.com/banks/hdfc.png",
      "activeListingsCount": 38,
      "maxLtvRatio": 85,
      "interestRateMin": 8.7,
      "preApproved": true
    }
  ]
}
```

---

### 16. Get Similar Properties
Retrieves comparable properties matching the same city, listing type, and property type within a balanced price bracket, powering the Figma "You might be interested in" section.

- **Method**: `GET`
- **Path**: `/api/v1/properties/:id/similar`
- **Authentication**: None (Public)
- **Caching**: 120s TTL (`property:similar`)

#### Query Parameters
| Parameter | Type | Default | Description |
|---|---|---|---|
| `limit` | number | 6 | Maximum number of similar properties to return (1-20) |

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Similar properties retrieved",
  "data": [
    {
      "_id": "650000000000000000000002",
      "title": "Contemporary 3BHK Apartment in Financial District",
      "slug": "contemporary-3bhk-apartment-in-financial-district",
      "price": 17500000,
      "propertyType": "apartment",
      "listingType": "sale",
      "status": "available",
      "address": {
        "locality": "Financial District",
        "city": "Hyderabad",
        "state": "Telangana"
      },
      "features": {
        "bedrooms": 3,
        "bathrooms": 3,
        "areaSqFt": 2100
      }
    }
  ]
}
```

---

### 17. Download Property Brochure (PDF)
Generates and downloads a dynamic, clean, print-ready PDF 1.4 brochure for the property listing with specifications, amenities, and owner contact details.

- **Method**: `GET`
- **Path**: `/api/v1/properties/:id/brochure`
- **Authentication**: None (Public)
- **Response**: Binary PDF stream (`Content-Type: application/pdf`, `Content-Disposition: attachment; filename="<slug>_brochure.pdf"`)



