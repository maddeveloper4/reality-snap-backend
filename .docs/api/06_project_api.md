# 🏗️ Project API Specification

The Project API manages master-planned construction developments, townships, gated communities, commercial complexes, floor plan configurations, and unit matrices.

---

## 📌 Base Endpoint: `/api/v1/projects`

### 🔐 Authorization & Ownership Model (IDOR Protection)
- **Public**: `GET /`, `GET /stats`, `GET /:id`, `GET /slug/:slug`, `GET /:id/properties`, `GET /:id/comparable`
- **Builder / Admin**: `GET /my-projects`, `POST /`, `PATCH /:id`, `PUT /:id`, `DELETE /:id`
- **Ownership & Flexible Schema**: For `POST`, `PATCH`, and `DELETE`, the authenticated user must own the associated `builder` profile (`builder.owner == userId`) or possess the `admin` role. If `builder` is omitted on `POST /`, it is automatically resolved from the caller's builder account. `propertyType` is accepted as an alias for `projectType`. Attempting to modify or delete another builder's project returns `403 Forbidden`.

---

## 📡 Endpoints

### 1. List Projects (`GET /api/v1/projects`)
- **Caching**: 300s TTL (`project:list`)
- **Query Parameters**:
  - `city` *(string, optional)*: Filter by city name (e.g. `Hyderabad`, `Bangalore`)
  - `locality` *(string, optional)*: Filter by locality name (e.g. `Gachibowli`, `Whitefield`)
  - `builder` *(string, optional)*: 24-character hexadecimal ObjectId of the builder
  - `projectType` *(enum, optional)*: `residential` | `commercial` | `mixed`
  - `status` *(enum, optional)*: `upcoming` | `under_construction` | `ready_to_move`
  - `minPrice` *(number, optional)*: Minimum price filter across unit configurations
  - `maxPrice` *(number, optional)*: Maximum price filter across unit configurations
  - `isFeatured` *(boolean, optional)*: `true` | `false`
  - `search` *(string, optional)*: Keyword searched against name, description, city, locality
  - `sort` *(enum, default: `newest`)*: `newest` | `oldest` | `price_asc` | `price_desc` | `name_asc` | `name_desc` | `featured`
  - `page` *(number, default: 1)*
  - `limit` *(number, default: 10, max: 100)*

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Projects retrieved",
  "data": [
    {
      "_id": "650000000000000000000004",
      "name": "Aparna Zenith",
      "slug": "aparna-zenith-4a9f",
      "builder": {
        "_id": "650000000000000000000003",
        "name": "Aparna Constructions",
        "slug": "aparna-constructions",
        "logo": "https://example.com/logo.png",
        "city": "Hyderabad",
        "rating": 4.8,
        "isVerified": true
      },
      "projectType": "residential",
      "status": "under_construction",
      "address": {
        "locality": "Nallagandla",
        "city": "Hyderabad",
        "state": "Telangana",
        "pincode": "500019"
      },
      "unitConfigurations": [
        {
          "name": "2 BHK Deluxe",
          "minAreaSqFt": 1250,
          "maxAreaSqFt": 1350,
          "minPrice": 8500000,
          "maxPrice": 9500000
        },
        {
          "name": "3 BHK Premium",
          "minAreaSqFt": 1850,
          "maxAreaSqFt": 2150,
          "minPrice": 13500000,
          "maxPrice": 16000000
        }
      ],
      "media": [
        {
          "url": "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00",
          "caption": "Project Elevation Render",
          "order": 1
        }
      ],
      "isFeatured": true,
      "createdAt": "2026-08-17T12:00:00.000Z"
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

### 2. Get Project Details by ID (`GET /api/v1/projects/:id`)
- **Caching**: 300s TTL (`project:detail`)
- **Path Variable**: `id` (24-hex ObjectId)

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Project details retrieved",
  "data": {
    "_id": "650000000000000000000004",
    "name": "Aparna Zenith",
    "slug": "aparna-zenith-4a9f",
    "builder": {
      "_id": "650000000000000000000003",
      "name": "Aparna Constructions",
      "slug": "aparna-constructions",
      "logo": "https://example.com/logo.png",
      "description": "Leading real estate builder in South India",
      "totalProjects": 12,
      "ongoingProjects": 4,
      "completedProjects": 8,
      "rating": 4.8,
      "city": "Hyderabad",
      "isVerified": true
    },
    "description": "Ultra-luxury residential project located at Nallagandla.",
    "projectType": "residential",
    "status": "under_construction",
    "possessionDate": "2027-12-31T00:00:00.000Z",
    "reraNumber": "P02400001234",
    "location": {
      "type": "Point",
      "coordinates": [78.3123, 17.4721]
    },
    "address": {
      "locality": "Nallagandla",
      "city": "Hyderabad",
      "state": "Telangana",
      "pincode": "500019"
    },
    "amenities": ["Swimming Pool", "Tennis Court", "Supermarket", "Pharmacy", "Clubhouse"],
    "unitConfigurations": [
      {
        "name": "2 BHK Deluxe",
        "minAreaSqFt": 1250,
        "maxAreaSqFt": 1350,
        "minPrice": 8500000,
        "maxPrice": 9500000
      }
    ],
    "media": [
      {
        "url": "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00",
        "caption": "Project Elevation Render",
        "order": 1
      }
    ],
    "isFeatured": true
  }
}
```

---

### 3. Get Project Details by Slug (`GET /api/v1/projects/slug/:slug`)
- **Caching**: 300s TTL (`project:detail`)
- **Path Variable**: `slug` (e.g. `aparna-zenith-4a9f`)
- **Response**: Same payload as `GET /api/v1/projects/:id`.

---

### 4. Get Project Properties / Units (`GET /api/v1/projects/:id/properties`)
- **Path Variable**: `id` (Project ID or Slug)
- **Query Params**: `page` *(default: 1)*, `limit` *(default: 10)*
- **Response**: List of available property units associated with this project.

---

### 5. Create Project (`POST /api/v1/projects`)
- **Authentication**: `Bearer <token>` (Role: `builder` or `admin`)
- **Ownership**: The authenticated user must own the `builder` profile referenced in the body.
- **Metric Sync**: Atomically increments the builder's `totalProjects: +1` and `ongoingProjects: +1` (or `completedProjects: +1` if `status === 'ready_to_move'`).

#### Request Body
```json
{
  "name": "Aparna Zenith",
  "builder": "650000000000000000000003",
  "description": "Ultra-luxury residential project located at Nallagandla.",
  "projectType": "residential",
  "status": "under_construction",
  "possessionDate": "2027-12-31",
  "reraNumber": "P02400001234",
  "location": {
    "type": "Point",
    "coordinates": [78.3123, 17.4721]
  },
  "address": {
    "locality": "Nallagandla",
    "city": "Hyderabad",
    "state": "Telangana",
    "pincode": "500019"
  },
  "amenities": ["Swimming Pool", "Tennis Court", "Clubhouse"],
  "unitConfigurations": [
    {
      "name": "2 BHK Deluxe",
      "minAreaSqFt": 1250,
      "maxAreaSqFt": 1350,
      "minPrice": 8500000,
      "maxPrice": 9500000
    }
  ],
  "media": [
    {
      "url": "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00",
      "caption": "Project Elevation Render",
      "order": 1
    }
  ],
  "isFeatured": true
}
```

#### Response `201 Created`
```json
{
  "success": true,
  "statusCode": 201,
  "message": "Project created successfully",
  "data": {
    "_id": "650000000000000000000004",
    "name": "Aparna Zenith",
    "slug": "aparna-zenith-4a9f",
    "builder": "650000000000000000000003",
    "status": "under_construction"
  }
}
```

---

### 6. Update Project (`PATCH /api/v1/projects/:id`)
- **Authentication**: `Bearer <token>` (Role: `builder` [owner only] or `admin`)
- **Metric Sync**: If status transitions between `under_construction`/`upcoming` and `ready_to_move`, builder `ongoingProjects` and `completedProjects` are automatically updated.

#### Request Body
```json
{
  "status": "ready_to_move",
  "description": "Ready to move with occupancy certificate received."
}
```

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Project updated successfully",
  "data": {
    "_id": "650000000000000000000004",
    "name": "Aparna Zenith",
    "status": "ready_to_move"
  }
}
```

---

### 7. Delete Project (`DELETE /api/v1/projects/:id`)
- **Authentication**: `Bearer <token>` (Role: `builder` [owner only] or `admin`)
- **Metric Sync**: Decrements builder `totalProjects: -1` and either `ongoingProjects: -1` or `completedProjects: -1`.

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Project deleted successfully"
}
```
