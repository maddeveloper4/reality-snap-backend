# ⚙️ Admin API Specification

The Admin API exposes control endpoints for system administrators, moderation queues, property verification badges, revenue reports, bulk approvals, data exports, and security audit logs.

---

## 📌 Base Endpoint: `/api/v1/admin`

- **Authentication**: Bearer Token required
- **Authorization**: Role `admin` required (`authorizeRoles('admin')`)

---

### 1. Admin Endpoints
- `GET /api/v1/admin/dashboard-stats`: High-level system statistics (users, listings, leads, revenue).
- `GET /api/v1/admin/moderation-queue`: Listings pending admin review & approval.
- `PATCH /api/v1/admin/properties/:propertyId/verify`: Set property verification status.
- `PUT /api/v1/admin/users/:userId/verify-badge`: Toggle user/agent blue verification checkmark.
- `POST /api/v1/admin/bulk-approve`: Bulk approve multiple property listings.
- `GET /api/v1/admin/revenue`: Financial revenue reports broken down by subscriptions and featured ads.
- `GET /api/v1/admin/export`: Export platform data (CSV/JSON).
- `GET /api/v1/admin/audit-logs`: System activity & administrative audit log trail.
