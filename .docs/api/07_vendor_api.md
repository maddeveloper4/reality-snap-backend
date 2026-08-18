# 🛠️ Vendor API Specification

The Vendor API provides a directory of third-party real estate service providers (e.g., home inspectors, interior designers, legal advisors, architects).

---

## 📌 Base Endpoint: `/api/v1/vendors`

### 1. List Vendors
- **Method**: `GET`
- **Path**: `/api/v1/vendors`
- **Caching**: 300s TTL (`vendor:list`)
- **Query Params**: `category`, `city`, `search`, `page`, `limit`

---

### 2. Vendor Management
- `GET /api/v1/vendors/:id`: Retrieve vendor profile & customer reviews.
- `GET /api/v1/vendors/my-listings`: Retrieve vendor listings owned by logged-in user.
- `POST /api/v1/vendors`: Register new service vendor profile (Requires approved KYC).
- `PATCH /api/v1/vendors/:id`: Update vendor contact details & services list (Owner or Admin).
- `DELETE /api/v1/vendors/:id`: Delete vendor profile (Owner or Admin).
- `PATCH /api/v1/vendors/:id/verify`: Toggle verified vendor badge (Admin only).
  - Body: `{ "isVerified": true }`
