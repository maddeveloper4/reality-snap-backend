# ⚙️ Admin API Specification

The Admin API exposes control endpoints for system administrators, moderation queues, property verification badges, KYC verification approvals, entity management (`properties`, `projects`, `builders`, `vendors`, `users`, `leads`), revenue reports, bulk approvals, data exports, and audit logs.

---

## 📌 Base Endpoint: `/api/v1/admin`

- **Authentication**: Bearer Token required
- **Authorization**: Role `admin` required (`authorizeRoles('admin')`)

---

## 1. Generic Entity Management Endpoints

The generic entity management API powers the unified administrative entity management screens in the admin dashboard (`/admin/properties`, `/admin/projects`, `/admin/builders`, `/admin/vendors`, `/admin/users`, `/admin/leads`).

### Supported Entity Types (`:type`)
- `properties` -> Real estate property listings
- `projects` -> Builder development projects
- `builders` -> Developer company profiles
- `vendors` -> Home service vendor profiles
- `users` -> System user accounts
- `leads` -> Marketplace inquiries and leads

---

### A. List Entities (`GET /api/v1/admin/entities/:type`)
Fetches paginated records of any entity type with search support and populated relations.

- **Method**: `GET`
- **Path**: `/api/v1/admin/entities/:type`
- **Query Parameters**:
  - `page`: Page number (default: `1`)
  - `limit`: Records per page (default: `25`, max `100`)
  - `q`: Optional search keyword (matches text fields per entity configuration)

#### Example Request
`GET /api/v1/admin/entities/properties?page=1&limit=25&q=Gachibowli`

#### Response `200 OK`
```json
{
  "success": true,
  "message": "properties retrieved successfully",
  "data": [
    {
      "_id": "650000000000000000000002",
      "title": "3BHK Premium Suite in Financial District",
      "price": 18500000,
      "propertyType": "apartment",
      "status": "available",
      "address": {
        "locality": "Financial District",
        "city": "Hyderabad",
        "state": "Telangana"
      },
      "owner": {
        "_id": "650000000000000000000001",
        "name": "John Doe",
        "email": "john@example.com",
        "role": "owner"
      },
      "builder": {
        "_id": "650000000000000000000005",
        "name": "Prestige Group",
        "slug": "prestige-group"
      },
      "createdAt": "2026-08-17T10:28:58.371Z"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 25,
    "total": 1,
    "totalPages": 1,
    "pages": 1
  },
  "pagination": {
    "page": 1,
    "limit": 25,
    "total": 1,
    "pages": 1
  }
}
```

---

### B. Get Entity By ID (`GET /api/v1/admin/entities/:type/:id`)
Fetches single entity details with populated relations.

- **Method**: `GET`
- **Path**: `/api/v1/admin/entities/:type/:id`

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "builders retrieved successfully",
  "data": {
    "_id": "650000000000000000000005",
    "name": "Prestige Group",
    "slug": "prestige-group",
    "city": "Hyderabad",
    "reraNumber": "P02400001234",
    "totalProjects": 12,
    "completedProjects": 8,
    "ongoingProjects": 4,
    "rating": 4.8
  }
}
```

---

### C. Update Entity (`PUT /api/v1/admin/entities/:type/:id`)
Updates an entity document by ID and automatically creates an administrative audit log.

- **Method**: `PUT`
- **Path**: `/api/v1/admin/entities/:type/:id`

#### Request Body
```json
{
  "status": "approved",
  "isVerified": true
}
```

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "properties updated successfully",
  "data": {
    "_id": "650000000000000000000002",
    "isVerified": true
  }
}
```

---

### D. Delete Entity (`DELETE /api/v1/admin/entities/:type/:id`)
Deletes an entity record by ID and records an administrative audit trail.

- **Method**: `DELETE`
- **Path**: `/api/v1/admin/entities/:type/:id`

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "property deleted successfully"
}
```

---

## 2. Dashboard Stats & Moderation Queue

### Get Dashboard Statistics (`GET /api/v1/admin/dashboard-stats`)
Returns aggregated platform statistics:
```json
{
  "success": true,
  "statusCode": 200,
  "data": {
    "totalUsers": 1250,
    "totalProperties": 450,
    "totalProjects": 85,
    "totalLeads": 3890,
    "activeSubscriptions": 85,
    "totalRevenue": 450000
  }
}
```

### Moderation Queue (`GET /api/v1/admin/moderation-queue`)
Lists unverified property listings requiring administrative review.

### Verify Listing (`PATCH /api/v1/admin/properties/:propertyId/verify`)
Verifies (`isVerified: true`) or un-verifies a property listing.

### Bulk Approve Properties (`POST /api/v1/admin/bulk-approve`)
Approves an array of property IDs in a single batch:
```json
{
  "propertyIds": ["650000000000000000000002", "650000000000000000000003"]
}
```

---

## 3. KYC Document Verification Queue

- `GET /api/v1/admin/kyc/pending`: List pending KYC submissions requiring review.
- `PATCH /api/v1/admin/kyc/:id/approve`: Approve KYC submission, set `isEmailVerified: true` / `isPhoneVerified: true`, and send branded `getKycApprovedEmail`.
- `PATCH /api/v1/admin/kyc/:id/reject`: Reject KYC submission with `reason` and send branded `getKycRejectedEmail` with re-upload instructions.


---

## 4. User Verification Badge
- `PUT /api/v1/admin/users/:userId/verify-badge`: Toggle verification badge on user profile.

---

## 5. Financial Reports & Audit Trails

- `GET /api/v1/admin/revenue`: Monthly aggregated revenue metrics.
- `GET /api/v1/admin/export?type=users|properties|leads`: Export dataset objects.
- `GET /api/v1/admin/audit-logs`: Paginated audit records of administrative actions.

---

## 6. Subscriptions & Platform Management

### List All Platform Subscriptions (`GET /api/v1/admin/subscriptions`)
Retrieves all subscription records with populated user profile details.

- **Method**: `GET`
- **Path**: `/api/v1/admin/subscriptions`
- **Authentication**: Bearer Token (`admin` role required)

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Subscriptions retrieved successfully",
  "data": [
    {
      "_id": "650000000000000000000099",
      "user": {
        "_id": "650000000000000000000001",
        "name": "John Doe",
        "email": "john@example.com",
        "role": "owner",
        "phone": "+919876543210"
      },
      "plan": "platinum",
      "status": "active",
      "startDate": "2026-08-01T00:00:00.000Z",
      "endDate": "2026-09-01T00:00:00.000Z",
      "razorpaySubscriptionId": "sub_Nx12345678",
      "createdAt": "2026-08-01T00:00:00.000Z"
    }
  ]
}
```

---

## 7. Banners & SEO Management

- `POST /api/v1/admin/banners`: Manage promotional platform banners.
- `POST /api/v1/admin/seo`: Update meta tags and global SEO configuration.

---

## 8. Dynamic RBAC Roles & Permissions Management

Allows superadministrators to inspect, define, and manage custom roles with granular capability toggles across all platform domains, and assign them to staff or user accounts. 

> [!NOTE]
> For the complete standalone specification of role structures, permissions taxonomy, and public dropdown discovery endpoints, refer to [27_role_api.md](file:///e:/Workspace/MAD/Reality-Snap/server/.docs/api/27_role_api.md).

### Base Routes:
- `/api/v1/admin/roles` (Aliased to `/api/v1/roles`)
- `/api/v1/admin/users/:userId/assign-role` (Aliased to `/api/v1/roles/users/:userId/assign`)

### A. List Admin Roles (`GET /api/v1/admin/roles`)
- **Authentication**: Bearer Token (`admin` only)
- Returns all defined roles enriched with active `userCount`.

### B. Get System Permissions Metadata (`GET /api/v1/admin/roles/permissions`)
- **Authentication**: Bearer Token (`admin` only)
- Returns the complete catalog of system permission modules and `<module>:<action>` keys for populating admin checkboxes.

### C. Create Custom Admin Role (`POST /api/v1/admin/roles`)
- **Authentication**: Bearer Token (`admin` only)
- Supports both standard string arrays (`['properties:verify', 'kyc:approve']`) and legacy nested domain objects:

#### Request Body (Standard String Array)
```json
{
  "name": "Listing Moderator",
  "description": "Specialized role for property approvals and KYC review",
  "permissions": [
    "properties:read",
    "properties:verify",
    "kyc:read",
    "kyc:approve",
    "kyc:reject",
    "support:read",
    "support:reply"
  ]
}
```

#### Request Body (Legacy Object Format Supported)
```json
{
  "name": "Listing Moderator",
  "description": "Specialized role for property approvals and KYC review",
  "permissions": {
    "properties": { "view": true, "create": true, "edit": true, "delete": false, "verify": true },
    "users": { "view": true, "edit": false, "ban": false, "verifyBadge": true },
    "kyc": { "view": true, "approve": true, "reject": true },
    "moderation": { "reviewQueue": true, "bulkApprove": true },
    "support": { "viewTickets": true, "replyTickets": true, "escalateTickets": false }
  }
}
```

### D. Update Admin Role (`PUT /api/v1/admin/roles/:id`)
- **Authentication**: Bearer Token (`admin` only)
- Supports updates to `name`, `description`, and `permissions` (accepts string array or object matrix).

### E. Delete Custom Role (`DELETE /api/v1/admin/roles/:id`)
- **Authentication**: Bearer Token (`admin` only)
- Built-in system roles (`isSystem: true`) are protected against deletion. Roles currently assigned to users cannot be deleted until users are reassigned.

### F. Assign Role to User (`POST /api/v1/admin/users/:userId/assign-role` or `POST /api/v1/admin/roles/users/:userId/assign`)
- **Authentication**: Bearer Token (`admin` only)
- Updates target user's primary `role` reference to the specified role ID or slug, and records an immutable audit log entry.

#### Request Body
```json
{
  "roleId": "650000000000000000000088"
}
```
*(Or by slug: `{"roleId": "listing-moderator"}`)*


