# 🏡 Property API Specification

The Property API forms the core real estate marketplace engine, handling property listings, advanced query filtering, geospatial radius searches, GIS map listings, property comparisons, and listing management for buyers, owners, agents, builders, and administrators.

---

## 📌 Base Endpoint: `/api/v1/properties`

### 1. Search & Filter Properties
Retrieves listings based on location, price, property type, sub-types, amenities, and pagination.

- **Method**: `GET`
- **Path**: `/api/v1/properties`
- **Authentication**: None (Public)
- **Caching**: 120s TTL (`property:list`)

#### Query Parameters
| Parameter | Type | Default | Description |
|---|---|---|---|
| `page` | number | 1 | Page number |
| `limit` | number | 10 | Items per page (max 100) |
| `search` | string | - | Text search matching title, description, city, locality |
| `city` | string | - | City name (e.g. `Hyderabad`) |
| `locality` | string | - | Locality / neighborhood name |
| `listingType` | string | - | `sale`, `rent`, `lease` |
| `propertyType` | string | - | `apartment`, `villa`, `plot`, `commercial`, `office`, `land`, `house`, `independent_house`, `penthouse`, `studio`, `shop`, `warehouse`, `residential_plot`, `commercial_plot`, `agricultural_land`, `residential` |
| `propertySubType` | string | - | Granular sub-type filter (e.g. `penthouse`, `studio`) |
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

### 1.1. Custom Drawn Map Polygon Spatial Search
Filters properties located within or intersecting a custom hand-drawn boundary polygon on the interactive map using MongoDB `$geoWithin` and `$geoIntersects`.

- **Method**: `POST` or `GET`
- **Path**: `/api/v1/properties/search-polygon`
- **Authentication**: None (Public)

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

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Properties within custom polygon boundary retrieved successfully",
  "data": {
    "total": 2,
    "polygon": {
      "type": "Polygon",
      "coordinates": [
        [
          [78.3200, 17.3900],
          [78.3600, 17.3900],
          [78.3600, 17.4300],
          [78.3200, 17.4300],
          [78.3200, 17.3900]
        ]
      ]
    },
    "properties": [
      {
        "_id": "650000000000000000000002",
        "title": "Kokapet Villa Inside Boundary",
        "price": 35000000,
        "location": {
          "type": "Point",
          "coordinates": [78.3350, 17.4050]
        }
      }
    ]
  }
}
```

---

### 2. Create Property Listing
Creates a new property listing. Open to any authenticated user (buyers, owners, agents, builders).

- **Method**: `POST`
- **Path**: `/api/v1/properties`
- **Authentication**: Bearer Token (`authenticate`)
- **Rate Limit**: Write Limiter (30 req/min)

#### Request Body
```json
{
  "title": "Spacious 3 BHK Apartment in Gachibowli",
  "description": "Luxurious 3 BHK apartment with modern amenities, prime location, and club access.",
  "price": 12500000,
  "listingType": "sale",
  "propertyType": "apartment",
  "propertySubType": "apartment",
  "address": {
    "line1": "Flat 501, Oak Tower",
    "street": "ISB Road",
    "landmark": "Near DLF Cybercity",
    "locality": "Gachibowli",
    "city": "Hyderabad",
    "state": "Telangana",
    "pincode": "500032",
    "country": "India"
  },
  "location": {
    "type": "Point",
    "coordinates": [78.3489, 17.4401]
  },
  "parcelPolygon": {
    "type": "Polygon",
    "coordinates": [
      [
        [78.3300, 17.4000],
        [78.33094, 17.4000],
        [78.33094, 17.4009],
        [78.3300, 17.4009],
        [78.3300, 17.4000]
      ]
    ]
  },
  "features": {
    "bedrooms": 3,
    "bathrooms": 3,
    "balconies": 2,
    "areaSqFt": 1850,
    "furnishing": "semi-furnished",
    "parking": 2,
    "floor": 5,
    "floorNumber": 5,
    "totalFloors": 15,
    "facing": "north_east",
    "age": "1_to_3",
    "possessionStatus": "ready_to_move"
  },
  "amenities": ["Swimming Pool", "Gym", "Clubhouse", "Power Backup", "Security"],
  "media": [
    {
      "url": "https://cdn.realitysnap.com/properties/sample.jpg",
      "thumbnailUrl": "https://cdn.realitysnap.com/properties/sample-thumb.jpg",
      "caption": "Living Room View",
      "order": 1
    }
  ]
}
```

#### Response `201 Created`
```json
{
  "success": true,
  "statusCode": 201,
  "message": "Property listing created successfully",
  "data": {
    "_id": "650000000000000000000002",
    "slug": "spacious-3-bhk-apartment-in-gachibowli-abc12",
    "title": "Spacious 3 BHK Apartment in Gachibowli",
    "status": "available",
    "price": 12500000,
    "parcelPolygon": {
      "type": "Polygon",
      "coordinates": [
        [
          [78.3300, 17.4000],
          [78.33094, 17.4000],
          [78.33094, 17.4009],
          [78.3300, 17.4009],
          [78.3300, 17.4000]
        ]
      ]
    },
    "parcelAreaSqm": 10034.52,
    "parcelAreaSqFt": 108010.63
  }
}
```

---

### 3. Update Property Listing
Allows property owner (or admin) to perform full or partial updates to a property listing.

- **Method**: `PUT` or `PATCH`
- **Path**: `/api/v1/properties/:id`
- **Authentication**: Bearer Token (Listing Owner or Admin)
- **Rate Limit**: Write Limiter (30 req/min)

#### Request Body (Partial or Full)
```json
{
  "title": "Updated 3 BHK Apartment in Gachibowli",
  "price": 13000000,
  "features": {
    "areaSqFt": 1850,
    "furnishing": "fully-furnished",
    "floorNumber": 5
  }
}
```

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Property listing updated successfully",
  "data": {
    "_id": "650000000000000000000002",
    "title": "Updated 3 BHK Apartment in Gachibowli",
    "price": 13000000
  }
}
```

---

### 4. Delete Property Listing
Deletes a property listing.

- **Method**: `DELETE`
- **Path**: `/api/v1/properties/:id`
- **Authentication**: Bearer Token (Listing Owner or Admin)

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Property listing deleted successfully"
}
```

---

### 5. Listing Status & Upgrades
- `PUT /api/v1/properties/:id/status`: Update status (`status: 'available' | 'sold' | 'rented' | 'pending'`).
- `PUT /api/v1/properties/:id/upgrade`: Upgrade listing tier (`listingTier: 'basic' | 'featured' | 'premium'`).
- `GET /api/v1/properties/:id/analytics`: View listing analytics (views, leads count).
- `POST /api/v1/properties/:id/report`: Report a misleading or fraudulent listing.

---

### 6. Special Discovery & User Endpoints
- `GET /api/v1/properties/my-listings`: Returns listings belonging to the authenticated user.
- `GET /api/v1/properties/saved`: Returns saved/bookmarked listings for the authenticated user.
- `GET /api/v1/properties/featured`: Promoted listings.
- `GET /api/v1/properties/nearby`: Nearby radius search (`lat`, `lng`, `maxDistanceKm`).
- `GET /api/v1/properties/map`: Geospatial boundary query (`swLat`, `swLng`, `neLat`, `neLng`).
- `GET /api/v1/properties/compare`: Compare multiple properties by comma-separated IDs (`?ids=id1,id2,id3`).
- `GET /api/v1/properties/locality-stats`: Aggregated price & volume metrics for locality.

---

### 7. Consolidated Explore Bundle Aggregation
Retrieves a consolidated high-performance bundle of featured properties, top development projects, verified builders, live auctions, hot localities, hero banner ads, and platform statistics in a single call.

- **Method**: `GET`
- **Path**: `/api/v1/properties/explore-bundle`
- **Authentication**: None (Public)
- **Caching**: 180s TTL (`property:explore`)

#### Query Parameters
| Parameter | Type | Default | Description |
|---|---|---|---|
| `city` | string | - | Optional city filter (e.g. `Hyderabad`) |

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Explore bundle retrieved successfully",
  "data": {
    "featuredProperties": [
      {
        "_id": "650000000000000000000002",
        "title": "Luxury 3BHK Penthouse in Financial District",
        "slug": "luxury-3bhk-penthouse-in-financial-district-abc12",
        "price": 18500000,
        "propertyType": "apartment",
        "listingType": "sale",
        "listingTier": "premium",
        "address": {
          "locality": "Financial District",
          "city": "Hyderabad"
        },
        "owner": {
          "name": "John Doe",
          "email": "john@example.com"
        }
      }
    ],
    "featuredProjects": [
      {
        "_id": "650000000000000000000003",
        "name": "Skyline Heights",
        "slug": "skyline-heights-xyz78",
        "builder": {
          "name": "Prestige Group",
          "slug": "prestige-group"
        }
      }
    ],
    "topBuilders": [
      {
        "_id": "650000000000000000000004",
        "name": "Prestige Group",
        "rating": 4.8,
        "totalProjects": 24,
        "isVerified": true
      }
    ],
    "liveAuctions": [
      {
        "_id": "650000000000000000000005",
        "status": "active",
        "currentBid": 12500000,
        "property": {
          "title": "Prime Villa in Jubilee Hills",
          "price": 12000000
        }
      }
    ],
    "hotLocations": [
      {
        "locality": "Gachibowli",
        "city": "Hyderabad",
        "count": 48,
        "avgPrice": 14200000
      }
    ],
    "heroBanners": [
      {
        "title": "Mega Monsoon Property Fest",
        "imageUrl": "https://cdn.realitysnap.com/banners/fest.jpg",
        "targetUrl": "/explore?discount=true"
      }
    ],
    "stats": {
      "totalProperties": 450,
      "totalProjects": 85,
      "verifiedBuilders": 34,
      "activeAuctions": 6
    }
  }
}
```

