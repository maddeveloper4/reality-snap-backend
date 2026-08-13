# ⚙️ Admin API Specification

The Admin API exposes control endpoints for system administrators, moderation queues, property verification badges, KYC verification approvals, revenue reports, bulk approvals, data exports, and audit logs.

---

## 📌 Base Endpoint: `/api/v1/admin`

- **Authentication**: Bearer Token required
- **Authorization**: Role `admin` required (`authorizeRoles('admin')`)

---

### 1. Get Administrative Dashboard Statistics
Returns platform stats including total users, active listings, lead counts, and GMV revenue breakdown.

- **Method**: `GET`
- **Path**: `/api/v1/admin/dashboard-stats`

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Dashboard statistics retrieved",
  "data": {
    "totalUsers": 1250,
    "totalProperties": 450,
    "pendingModeration": 12,
    "totalLeads": 3890,
    "totalRevenue": 450000,
    "activeSubscriptions": 85
  }
}
```

---

### 2. Moderation Queue & Listing Approvals
- `GET /api/v1/admin/moderation-queue`: Retrieve property listings waiting for admin verification (`isVerified: false`).
- `PATCH /api/v1/admin/properties/:propertyId/verify`: Verify (`status: verified`) or reject listing with comments.
- `POST /api/v1/admin/bulk-approve`: Bulk approve an array of property IDs:
  ```json
  {
    "propertyIds": ["650000000000000000000002", "650000000000000000000003"]
  }
  ```

---

### 3. KYC Document Verification Queue
Manages identity verification documents submitted by agents, sellers, and builders.

- `GET /api/v1/admin/kyc/pending`: List pending KYC submissions requiring verification.
- `PATCH /api/v1/admin/kyc/:id/approve`: Approve user KYC submission and automatically issue `isVerified: true` badge on profile:
  ```json
  {
    "remarks": "Documents verified against national registry"
  }
  ```
- `PATCH /api/v1/admin/kyc/:id/reject`: Reject KYC submission with reasoning:
  ```json
  {
    "reason": "ID document image is blurry and unreadable"
  }
  ```

---

### 4. User Verification Checks
- `PUT /api/v1/admin/users/:userId/verify-badge`: Toggle blue verified checkmark badge on agent/builder public profile.

---

### 5. Financial & Platform Audit Logging
- `GET /api/v1/admin/revenue`: Platform financial report breakdown (subscription plans vs ad campaigns vs lead marketplace).
- `GET /api/v1/admin/export`: Export platform datasets in JSON format.
- `GET /api/v1/admin/audit-logs`: System audit trail logging administrative actions, IP addresses, and user management events.
