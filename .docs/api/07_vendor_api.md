# 🛠️ Vendor API Specification

The Vendor API provides a directory of third-party real estate service providers (e.g., home inspectors, interior designers, legal advisors, architects).

---

## 📌 Base Endpoint: `/api/v1/vendors`

### 1. List Vendors
- **Method**: `GET`
- **Path**: `/api/v1/vendors`
- **Caching**: 300s TTL (`vendor:list`)
- **Query Params**: `serviceCategory`, `city`, `verified`, `rating`

---

### 2. Vendor Management
- `GET /api/v1/vendors/:id`: Retrieve vendor profile & customer reviews.
- `POST /api/v1/vendors`: Register new service vendor profile.
- `PATCH /api/v1/vendors/:id`: Update vendor contact details & services list.
