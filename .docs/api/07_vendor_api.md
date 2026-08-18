# 🛠️ Vendor API Specification

The Vendor API provides a directory of third-party real estate service providers (e.g., home inspectors, interior designers, legal advisors, architects, contractors).

---

## 📌 Base Endpoint: `/api/v1/vendors`

### 1. List & Discovery Endpoints
- `GET /api/v1/vendors`: List vendors with pagination (`category`, `city`, `search`, `page`, `limit`).
- `GET /api/v1/vendors/categories`: List valid vendor categories (`VENDOR_CATEGORIES`).
- `GET /api/v1/vendors/category/:category`: Filter vendors by specialized category.
- `GET /api/v1/vendors/:id` / `GET /api/v1/vendors/listings/:id`: Retrieve vendor profile & customer reviews.

---

### 2. Vendor Management & Listings
- `POST /api/v1/vendors/register`: Public registration endpoint creating vendor account (`role: 'vendor'`).
- `GET /api/v1/vendors/my-profile`: Retrieve logged-in vendor's primary profile.
- `GET /api/v1/vendors/my-listings` / `GET /api/v1/vendors/listings`: Retrieve listings owned by logged-in vendor.
- `POST /api/v1/vendors` / `POST /api/v1/vendors/listings`: Create service vendor profile (Requires approved KYC).
- `PATCH /api/v1/vendors/:id` / `PUT /api/v1/vendors/:id`: Update vendor contact details & services list (Owner or Admin).
- `DELETE /api/v1/vendors/:id` / `DELETE /api/v1/vendors/listings/:id`: Delete vendor profile (Owner or Admin).
- `PATCH /api/v1/vendors/:id/verify`: Toggle verified vendor badge (Admin only).
  - Body: `{ "isVerified": true }`

