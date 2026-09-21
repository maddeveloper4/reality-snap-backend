# 🛡️ Roles & Dynamic RBAC API Specification

The Roles & RBAC API manages dynamic platform roles, granular capability permissions (`<resource>:<action>`), permission taxonomy catalogs, and administrative role assignments to user accounts.

---

## 📌 Base Endpoints: `/api/v1/roles` & `/api/v1/admin/roles` *(Both Paths Fully Supported)*

- **Public / Read Endpoints**: Open or authenticated for role dropdowns, registration options, and permission discovery.
- **Management Endpoints**: Require `Bearer <token>` with `admin` role (`authenticate, authorizeRoles('admin')`).

---

## 🔑 Permissions Taxonomy & Hierarchy

Permissions are formatted using a `<module>:<action>` convention with wildcard matching support:
- `*`: Super Admin wildcard granting unconditional access across all platform modules.
- `<module>:*`: Resource-level wildcard granting all actions within a domain (e.g. `properties:*`, `users:*`).
- `<module>:<action>`: Granular permission capability (e.g. `properties:verify`, `kyc:approve`, `roles:write`).

### Core System Functional Modules:
| Module Key | Module Name | Available Permission Keys |
|---|---|---|
| `system` | System & Administration | `*` |
| `users` | User Management | `users:read`, `users:write`, `users:delete`, `users:ban`, `users:verify` |
| `roles` | Roles & RBAC | `roles:read`, `roles:write`, `roles:delete` |
| `properties` | Properties & Listings | `properties:read`, `properties:create`, `properties:edit`, `properties:delete`, `properties:verify` |
| `projects` | Builder Projects | `projects:read`, `projects:create`, `projects:edit`, `projects:delete` |
| `vendors` | Vendor Services | `vendors:read`, `vendors:create`, `vendors:edit`, `vendors:delete`, `vendors:verify` |
| `agents` | Real Estate Agents | `agents:read`, `agents:create`, `agents:edit`, `agents:delete`, `agents:verify` |
| `kyc` | KYC & Verification | `kyc:read`, `kyc:approve`, `kyc:reject` |
| `finance` | Finance & Subscriptions | `finance:read`, `subscriptions:manage` |
| `moderation` | Content Moderation | `moderation:read`, `moderation:approve`, `moderation:reject` |
| `content` | CMS & Editorial | `content:read`, `content:write`, `content:delete` |
| `support` | Customer Support | `support:read`, `support:reply`, `support:escalate` |
| `auditLogs` | Security & Audit Logs | `audit_logs:read` |
| `auctions` | Live Auctions | `auctions:read`, `auctions:create`, `auctions:edit`, `auctions:delete` |
| `leads` | Leads & Inquiries | `leads:read`, `leads:write`, `leads:delete` |

---

## 📡 Endpoints

### 1. List Available Roles (`GET /api/v1/roles` or `GET /api/v1/admin/roles`)
Fetches all configured platform roles, sorted by system roles first and then alphabetically. Automatically enriches each role record with a live count of active users currently assigned to that role.

- **Authentication**: None Required (Public / Form Dropdowns)
- **Query Parameters**:
  - `page` *(number, default: 1)*
  - `limit` *(number, default: 50)*
  - `search` *(string, optional, ReDoS-safe text search on name, slug, description)*
  - `isSystem` *(boolean, optional: filter default system roles vs custom roles)*

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Roles retrieved successfully",
  "data": [
    {
      "_id": "650000000000000000000001",
      "name": "Administrator",
      "slug": "admin",
      "description": "Full system administrator access with wildcard privileges",
      "isSystem": true,
      "isActive": true,
      "permissions": ["*"],
      "userCount": 3,
      "createdAt": "2026-09-21T05:00:00.000Z",
      "updatedAt": "2026-09-21T05:00:00.000Z"
    },
    {
      "_id": "650000000000000000000002",
      "name": "Property Buyer",
      "slug": "buyer",
      "description": "Standard marketplace property seeker account",
      "isSystem": true,
      "isActive": true,
      "permissions": [
        "properties:read",
        "projects:read",
        "vendors:read",
        "agents:read",
        "leads:write",
        "reviews:write",
        "qa:read",
        "qa:write",
        "saved:manage"
      ],
      "userCount": 1250,
      "createdAt": "2026-09-21T05:00:00.000Z",
      "updatedAt": "2026-09-21T05:00:00.000Z"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 50,
    "total": 6,
    "totalPages": 1
  }
}
```

---

### 2. Get Permissions Metadata (`GET /api/v1/roles/permissions` or `GET /api/v1/admin/roles/permissions`)
Returns the complete platform permissions catalog grouped by functional module for rendering dynamic permission matrix checkboxes in administrator interfaces.

- **Authentication**: None Required (Public)

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "System permissions metadata retrieved",
  "data": {
    "modules": [
      {
        "key": "system",
        "label": "System & Administration",
        "description": "Core administrative privileges across the entire platform",
        "permissions": [
          {
            "key": "*",
            "label": "Super Admin Access",
            "description": "Wildcard granting full unrestricted access to all capabilities and operations",
            "module": "system"
          }
        ]
      },
      {
        "key": "properties",
        "label": "Properties & Listings",
        "description": "Residential and commercial property management",
        "permissions": [
          {
            "key": "properties:read",
            "label": "View Properties",
            "description": "Browse active and pending property listings",
            "module": "properties"
          },
          {
            "key": "properties:verify",
            "label": "Verify Properties",
            "description": "Approve property verification and physical inspection status",
            "module": "properties"
          }
        ]
      }
    ],
    "allPermissions": [
      "*",
      "users:read",
      "users:write",
      "users:delete",
      "users:ban",
      "users:verify",
      "roles:read",
      "roles:write",
      "roles:delete",
      "properties:read",
      "properties:create",
      "properties:edit",
      "properties:delete",
      "properties:verify"
    ]
  }
}
```

---

### 3. Get Role Details (`GET /api/v1/roles/:id` or `GET /api/v1/admin/roles/:id`)
Fetches role specification by either 24-character hex MongoDB ObjectId or unique role `slug`.

- **Authentication**: None Required
- **Path Parameters**:
  - `id` *(string, required)*: MongoDB ObjectId (e.g. `650000000000000000000001`) or role slug (e.g. `admin`, `buyer`, `listing-moderator`).

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Role details retrieved",
  "data": {
    "_id": "650000000000000000000003",
    "name": "Listing Moderator",
    "slug": "listing-moderator",
    "description": "Staff account with property verification and KYC review permissions",
    "isSystem": false,
    "isActive": true,
    "permissions": [
      "properties:read",
      "properties:verify",
      "kyc:read",
      "kyc:approve",
      "kyc:reject"
    ],
    "createdAt": "2026-09-21T06:00:00.000Z",
    "updatedAt": "2026-09-21T06:00:00.000Z"
  }
}
```

---

### 4. Create Custom Role (`POST /api/v1/roles` or `POST /api/v1/admin/roles`)
Creates a new custom role with granular permissions assigned from the permission catalog. Automatically generates a URL-safe unique `slug` from the role name if omitted.

- **Authentication**: `Bearer <token>` (`admin` role required)
- **Validation**:
  - `name` *(string, 2-50 chars, required)*
  - `slug` *(string, optional, auto-sanitized lowercase kebab-case)*
  - `description` *(string, max 250 chars, optional)*
  - `permissions` *(array of valid permission key strings, optional)*

#### Request Body
```json
{
  "name": "Regional Compliance Officer",
  "description": "Reviews KYC submissions, verifies agents, and manages audits",
  "permissions": [
    "kyc:read",
    "kyc:approve",
    "kyc:reject",
    "agents:read",
    "agents:verify",
    "audit_logs:read"
  ]
}
```

#### Response `201 Created`
```json
{
  "success": true,
  "statusCode": 201,
  "message": "Role created successfully",
  "data": {
    "_id": "650000000000000000000010",
    "name": "Regional Compliance Officer",
    "slug": "regional-compliance-officer",
    "description": "Reviews KYC submissions, verifies agents, and manages audits",
    "isSystem": false,
    "isActive": true,
    "permissions": [
      "kyc:read",
      "kyc:approve",
      "kyc:reject",
      "agents:read",
      "agents:verify",
      "audit_logs:read"
    ],
    "createdBy": "650000000000000000000001",
    "createdAt": "2026-09-21T06:30:00.000Z",
    "updatedAt": "2026-09-21T06:30:00.000Z"
  }
}
```

---

### 5. Update Role (`PUT /api/v1/roles/:id` or `PUT /api/v1/admin/roles/:id`)
Updates name, description, and capability permissions for an existing role. Records an audit log entry for changes made.

- **Authentication**: `Bearer <token>` (`admin` role required)
- **Path Parameters**:
  - `id` *(string, required)*: MongoDB ObjectId or role slug

#### Request Body
```json
{
  "name": "Senior Compliance Officer",
  "description": "Elevated compliance review capabilities",
  "permissions": [
    "kyc:read",
    "kyc:approve",
    "kyc:reject",
    "agents:read",
    "agents:verify",
    "vendors:verify",
    "audit_logs:read"
  ]
}
```

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Role updated successfully",
  "data": {
    "_id": "650000000000000000000010",
    "name": "Senior Compliance Officer",
    "slug": "regional-compliance-officer",
    "description": "Elevated compliance review capabilities",
    "isSystem": false,
    "isActive": true,
    "permissions": [
      "kyc:read",
      "kyc:approve",
      "kyc:reject",
      "agents:read",
      "agents:verify",
      "vendors:verify",
      "audit_logs:read"
    ]
  }
}
```

---

### 6. Delete Custom Role (`DELETE /api/v1/roles/:id` or `DELETE /api/v1/admin/roles/:id`)
Deletes an unused custom role. Protected against system-role deletion and in-use role deletion.

- **Authentication**: `Bearer <token>` (`admin` role required)
- **Safety Guards**:
  - Built-in system roles (`isSystem: true`: `admin`, `buyer`, `owner`, `agent`, `builder`, `vendor`) return **HTTP 400 Bad Request**.
  - Custom roles with active assigned users (`User.countDocuments({ role: roleId }) > 0`) return **HTTP 400 Bad Request** instructing the administrator to reassign users first.

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Role 'Senior Compliance Officer' deleted successfully"
}
```

---

### 7. Assign Role to Target User (`POST /api/v1/roles/users/:userId/assign` or `POST /api/v1/admin/roles/users/:userId/assign`)
Reassigns a target user's primary role to another role (by ObjectId or slug) and writes an immutable `AuditLog` entry.

- **Authentication**: `Bearer <token>` (`admin` role required)
- **Alternative Admin Alias**: `POST /api/v1/admin/users/:userId/assign-role`
- **Path Parameters**:
  - `userId` *(string, required)*: MongoDB ObjectId of target user account
- **Request Body**:
  - `roleId` *(string, required)*: MongoDB ObjectId or role slug (e.g. `"650000000000000000000010"` or `"listing-moderator"`)

#### Request Body
```json
{
  "roleId": "listing-moderator"
}
```

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Assigned role 'Listing Moderator' to user 'John Doe'",
  "data": {
    "id": "650000000000000000000001",
    "name": "John Doe",
    "email": "john.doe@example.com",
    "role": {
      "_id": "650000000000000000000003",
      "name": "Listing Moderator",
      "slug": "listing-moderator"
    }
  }
}
```
