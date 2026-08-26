# 🏗️ Project API Specification

The **Project API** manages master-planned construction developments, townships, gated communities, commercial complexes, floor plan configurations, construction milestones, approved bank financing, dynamic PDF brochure generation, site visit scheduling, side-by-side comparison, and geospatial polygon discovery.

---

## 📌 Base Endpoint: `/api/v1/projects`

### 🔐 Authorization & Ownership Model (IDOR Protection)
- **Public Endpoints**:
  - `GET /` — List and filter projects
  - `GET /stats` — Overall project counts and statistics
  - `GET /:id` — Fetch project details by ID (increments views counter)
  - `GET /slug/:slug` — Fetch project details by SEO slug
  - `GET /:id/brochure` & `GET /slug/:slug/brochure` — Stream dynamically generated branded PDF brochure
  - `GET /:id/properties` — List active properties/units linked to project
  - `GET /:id/comparable` — Discover comparable projects in the locality
  - `POST /compare` — Compare 2 to 4 projects side-by-side
  - `POST /search-polygon` — Search projects within a custom drawn map polygon
  - `POST /:id/visit` & `POST /:id/site-visit` — Schedule a site visit appointment (creates builder CRM lead)
- **Builder / Admin Endpoints**:
  - `GET /my-projects` — Fetch projects owned by authenticated builder
  - `GET /:id/visits` & `GET /:id/site-visits` — List scheduled site visits with status filters
  - `PATCH /:id/visits/:visitId` — Update site visit status (`scheduled`, `completed`, `cancelled`, `no_show`)
  - `GET /:id/analytics` — Project traffic, lead conversions, and site visit breakdown
  - `POST /` — Create a new project development
  - `PATCH /:id` & `PUT /:id` — Update project metadata, polygon, specifications, etc.
  - `DELETE /:id` — Soft/Hard delete project
  - `POST /:id/milestones` — Add construction milestone
  - `PATCH /:id/milestones/:milestoneId` — Update milestone progress / completion
  - `DELETE /:id/milestones/:milestoneId` — Remove milestone
  - `POST /:id/floor-plans` — Add floor plan configuration
  - `DELETE /:id/floor-plans/:floorPlanId` — Remove floor plan
  - `POST /:id/bank-partners` — Add approved bank financing partner
  - `DELETE /:id/bank-partners/:partnerId` — Remove bank partner
  - `POST /:id/documents` — Attach project brochure, RERA certificate, master plan, etc.
  - `DELETE /:id/documents/:docId` — Delete attached document
- **IDOR Protection**: For all builder actions (`POST`, `PATCH`, `PUT`, `DELETE`, sub-resources, analytics, visits), the authenticated user must own the project's associated `builder` profile (`builder.owner == userId`) or have the `admin` role. Cross-builder modifications return `403 Forbidden`.

---

## 📡 Endpoints Specification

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
      "name": "Prestige Lakeside Habitat",
      "slug": "prestige-lakeside-habitat-4a9f",
      "builder": {
        "_id": "650000000000000000000003",
        "name": "Prestige Group",
        "slug": "prestige-group",
        "logo": "https://example.com/logo.png",
        "city": "Bangalore",
        "rating": 4.8,
        "isVerified": true
      },
      "projectType": "residential",
      "status": "under_construction",
      "address": {
        "locality": "Varthur",
        "city": "Bangalore",
        "state": "Karnataka",
        "pincode": "560087"
      },
      "unitConfigurations": [
        {
          "name": "2 BHK Luxury",
          "minAreaSqFt": 1195,
          "maxAreaSqFt": 1250,
          "minPrice": 8500000,
          "maxPrice": 9500000
        }
      ],
      "parcelAreaSqm": 40468.56,
      "parcelAreaSqFt": 435600,
      "media": [
        {
          "url": "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00",
          "caption": "Project Elevation Render",
          "order": 0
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
    "name": "Prestige Lakeside Habitat",
    "slug": "prestige-lakeside-habitat-4a9f",
    "builder": {
      "_id": "650000000000000000000003",
      "name": "Prestige Group",
      "slug": "prestige-group",
      "logo": "https://example.com/logo.png",
      "description": "Leading real estate developer",
      "totalProjects": 24,
      "ongoingProjects": 6,
      "completedProjects": 18,
      "rating": 4.8,
      "city": "Bangalore",
      "isVerified": true
    },
    "description": "Sprawling luxury residential township overlooking scenic Varthur lake.",
    "projectType": "residential",
    "status": "under_construction",
    "possessionDate": "2027-12-31T00:00:00.000Z",
    "reraNumber": "PRM/KA/RERA/1251/310/PR/170915/000234",
    "reraDetails": {
      "reraNumber": "PRM/KA/RERA/1251/310/PR/170915/000234",
      "reraState": "Karnataka",
      "reraApproved": true
    },
    "location": {
      "type": "Point",
      "coordinates": [77.7499, 12.9382]
    },
    "parcelPolygon": {
      "type": "Polygon",
      "coordinates": [
        [
          [77.749, 12.937],
          [77.751, 12.937],
          [77.751, 12.939],
          [77.749, 12.939],
          [77.749, 12.937]
        ]
      ]
    },
    "parcelAreaSqm": 48250.45,
    "parcelAreaSqFt": 519363.5,
    "address": {
      "locality": "Varthur",
      "city": "Bangalore",
      "state": "Karnataka",
      "pincode": "560087"
    },
    "amenities": ["Clubhouse", "Swimming Pool", "Tennis Court", "Gym", "Jogging Track"],
    "unitConfigurations": [
      {
        "name": "2 BHK Luxury",
        "minAreaSqFt": 1195,
        "maxAreaSqFt": 1250,
        "minPrice": 8500000,
        "maxPrice": 9500000
      }
    ],
    "floorPlans": [
      {
        "_id": "650000000000000000000050",
        "configurationName": "2 BHK Type A",
        "superBuiltUpAreaSqFt": 1250,
        "carpetAreaSqFt": 980,
        "bedrooms": 2,
        "bathrooms": 2,
        "floorPlanImage": "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00",
        "startingPrice": 8500000
      }
    ],
    "milestones": [
      {
        "_id": "650000000000000000000060",
        "title": "Substructure & Basement",
        "description": "Basement excavation and pillar footing complete.",
        "targetDate": "2026-11-30T00:00:00.000Z",
        "status": "completed",
        "order": 1
      }
    ],
    "bankPartners": [
      {
        "_id": "650000000000000000000070",
        "name": "HDFC Home Loans",
        "maxLoanPercentage": 80,
        "startingRoi": 8.5,
        "preApproved": true
      }
    ],
    "viewsCount": 240,
    "inquiriesCount": 42,
    "siteVisitsCount": 18,
    "rating": 4.8,
    "reviewCount": 15,
    "isFeatured": true
  }
}
```

---

### 3. Download Project PDF Brochure (`GET /api/v1/projects/:id/brochure`)
- **Authentication**: None (Public)
- **Response**: Binary stream (`Content-Type: application/pdf`, `Content-Disposition: attachment; filename="prestige_lakeside_habitat_brochure.pdf"`) containing formatted project highlights, unit pricing table, bank loan partners, RERA verification, and developer details.

---

### 4. Side-by-Side Project Comparison (`POST /api/v1/projects/compare`)
- **Authentication**: None (Public)
- **Request Body**:
```json
{
  "projectIds": [
    "650000000000000000000004",
    "650000000000000000000005"
  ]
}
```

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Project comparison details retrieved",
  "data": {
    "projects": [
      {
        "id": "650000000000000000000004",
        "name": "Prestige Lakeside Habitat",
        "slug": "prestige-lakeside-habitat-4a9f",
        "builder": {
          "name": "Prestige Group",
          "rating": 4.8
        },
        "projectType": "residential",
        "status": "under_construction",
        "priceRange": {
          "min": 8500000,
          "max": 9500000
        },
        "areaRangeSqFt": {
          "min": 1195,
          "max": 1250
        },
        "amenities": ["Clubhouse", "Swimming Pool", "Gym"],
        "bankPartners": [
          { "name": "HDFC", "maxLoanPercentage": 80, "startingRoi": 8.5 }
        ],
        "completedMilestones": 1,
        "milestonesCount": 3
      }
    ],
    "comparisonMatrix": {
      "totalCompared": 2,
      "allAvailableAmenities": ["Clubhouse", "Swimming Pool", "Gym", "Badminton Court"]
    }
  }
}
```

---

### 5. Search Projects by Map Polygon (`POST /api/v1/projects/search-polygon`)
- **Authentication**: None (Public)
- **Request Body**:
```json
{
  "polygon": [
    [77.74, 12.93],
    [77.76, 12.93],
    [77.76, 12.95],
    [77.74, 12.95],
    [77.74, 12.93]
  ],
  "projectType": "residential",
  "status": "under_construction",
  "page": 1,
  "limit": 20
}
```

---

---

### 6. Book Site Visit Appointment (`POST /api/v1/projects/:id/site-visit` & `POST /api/v1/projects/:id/visit`)
- **Authentication**: Optional (Automatically associates authenticated buyer if token is provided)
- **Path Variable**: `:id` (Accepts either a **24-character hex MongoDB ObjectId** or the project **SEO Slug**, e.g., `quos-proident-vitae-gyms` or `prestige-lakeside-habitat-4a9f`)
- **Request Body**:
```json
{
  "name": "Rohan Sharma",
  "email": "rohan@example.com",
  "phone": "+91 98765 43210",
  "preferredDate": "2026-09-15T00:00:00.000Z",
  "preferredTimeSlot": "10:00 AM - 12:00 PM",
  "attendeesCount": 2,
  "notes": "Interested in 3 BHK lake-facing units."
}
```
> **Note**: `attendeesCount` is optional and defaults to `1` if omitted.

#### Response `201 Created`
```json
{
  "success": true,
  "statusCode": 201,
  "message": "Site visit scheduled successfully",
  "data": {
    "_id": "650000000000000000000088",
    "name": "Rohan Sharma",
    "email": "rohan@example.com",
    "phone": "+91 98765 43210",
    "preferredDate": "2026-09-15T00:00:00.000Z",
    "preferredTimeSlot": "10:00 AM - 12:00 PM",
    "attendeesCount": 2,
    "status": "scheduled",
    "createdAt": "2026-08-20T11:00:00.000Z"
  }
}
```

---

### 7. Manage Scheduled Site Visits (`GET /api/v1/projects/:id/site-visits` & `GET /api/v1/projects/:id/visits`)
- **Authentication**: Required (`builder`, `admin`)
- **Path Variable**: `:id` (Supports both ObjectId and Slug)
- **Query Parameters**:
  - `page` *(number, default: 1)*
  - `limit` *(number, default: 20)*
  - `status` *(enum, optional)*: `scheduled` | `completed` | `cancelled` | `no_show`

---

### 8. Update Site Visit Status (`PATCH /api/v1/projects/:id/site-visits/:visitId` & `PATCH /api/v1/projects/:id/visits/:visitId`)
- **Authentication**: Required (`builder`, `admin`)
- **Path Variables**:
  - `id`: Project ID or Slug
  - `visitId`: 24-character hex ObjectId of the site visit appointment
- **Request Body**:
```json
{
  "status": "completed"
}
```

---

### 9. Sub-resource: Construction Milestones
- **Add Milestone**: `POST /api/v1/projects/:id/milestones`
- **Update Milestone**: `PATCH /api/v1/projects/:id/milestones/:milestoneId`
- **Delete Milestone**: `DELETE /api/v1/projects/:id/milestones/:milestoneId`

#### Add Milestone Request Body:
```json
{
  "title": "Superstructure & Slab Laying",
  "description": "Floor 1 to 14 RCC slab casting in progress.",
  "targetDate": "2027-03-31T00:00:00.000Z",
  "status": "in_progress",
  "order": 2,
  "mediaUrl": "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00"
}
```

---

### 10. Sub-resource: Floor Plans & Bank Partners
- **Add Floor Plan**: `POST /api/v1/projects/:id/floor-plans`
- **Delete Floor Plan**: `DELETE /api/v1/projects/:id/floor-plans/:floorPlanId`
- **Add Bank Partner**: `POST /api/v1/projects/:id/bank-partners`
- **Delete Bank Partner**: `DELETE /api/v1/projects/:id/bank-partners/:partnerId`

---

### 11. Project Analytics & Traffic Insights (`GET /api/v1/projects/:id/analytics`)
- **Authentication**: Required (`builder`, `admin`)
- **Response**:
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Project analytics retrieved",
  "data": {
    "projectId": "650000000000000000000004",
    "name": "Prestige Lakeside Habitat",
    "viewsCount": 240,
    "inquiriesCount": 42,
    "siteVisitsCount": 18,
    "totalLeadsGenerated": 42,
    "visitsByStatus": {
      "scheduled": 12,
      "completed": 5,
      "cancelled": 1,
      "no_show": 0
    },
    "rating": 4.8,
    "reviewCount": 15
  }
}
```
