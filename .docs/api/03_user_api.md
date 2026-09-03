# 👤 User API Specification

The User API manages account profiles, preferences, saved property bookmarks, address directory records, search history logs, KYC document submissions with strict Zod validation, and admin user administration with ReDoS-safe search.

---

## 📌 Base Endpoint: `/api/v1/users`

---

## 📡 Endpoints

### 1. Get User Profile (`GET /api/v1/users/profile`)
- **Authentication**: `Bearer <token>` (Required)

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "User profile retrieved successfully",
  "data": {
    "_id": "650000000000000000000001",
    "name": "Jane Doe",
    "email": "jane.doe@example.com",
    "phone": "+919876543210",
    "role": "buyer",
    "avatar": "https://cdn.realitysnap.com/avatars/jane.jpg",
    "isEmailVerified": true,
    "isPhoneVerified": true,
    "savedProperties": ["650000000000000000000002"],
    "preferences": {
      "notifications": true,
      "currency": "INR",
      "language": "en"
    },
    "createdAt": "2026-08-01T10:00:00.000Z"
  }
}
```

---

### 2. Update Profile (`PATCH` / `PUT /api/v1/users/profile`)
- **Method**: `PATCH` (partial update) or `PUT` (full replacement)
- **Authentication**: `Bearer <token>` (Required)
- **Validation**:
  - `name` *(string, 2-120 chars, optional)*
  - `phone` *(string, optional)*
  - `avatar` *(string or null, optional)*
  - `city` *(string, optional)*
  - `bio` *(string, optional)*
  - `preferences` *(object, optional)*: `propertyTypes`, `preferredCities`, `priceRange`

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "User profile updated successfully",
  "data": {
    "_id": "650000000000000000000001",
    "name": "Jane Doe Updated",
    "email": "jane.doe@example.com",
    "phone": "+919876543210",
    "role": "buyer"
  }
}
```

---

### 3. Toggle Save Property (Bookmark) (`POST /api/v1/users/save-property/:propertyId`)
- **Authentication**: `Bearer <token>` (Required)

---

### 4. Submit KYC Verification Document (`POST /api/v1/users/kyc`)
- **Authentication**: `Bearer <token>` (Required)
- **Validation (`submitKYCSchema`)**:
  - `docType` *(enum, required)*: `aadhaar` | `pan` | `passport` | `business_registration`
  - `docNumberMasked` *(string, min 4, max 50 chars, required)*
  - `frontImageUrl` *(string, valid URL, required)*
  - `backImageUrl` *(string, valid URL, optional)*

#### Request Body
```json
{
  "docType": "aadhaar",
  "docNumberMasked": "XXXXXXXX1234",
  "frontImageUrl": "https://cdn.realitysnap.com/documents/kyc_front.jpg",
  "backImageUrl": "https://cdn.realitysnap.com/documents/kyc_back.jpg"
}
```

#### Response `201 Created`
```json
{
  "success": true,
  "statusCode": 201,
  "message": "KYC document submitted for verification",
  "data": {
    "_id": "650000000000000000000099",
    "user": "650000000000000000000001",
    "docType": "aadhaar",
    "docNumberMasked": "XXXXXXXX1234",
    "frontImageUrl": "https://cdn.realitysnap.com/documents/kyc_front.jpg",
    "backImageUrl": "https://cdn.realitysnap.com/documents/kyc_back.jpg",
    "status": "pending",
    "createdAt": "2026-08-18T10:00:00.000Z"
  }
}
```

---

### 5. Check KYC Status (`GET /api/v1/users/kyc/status`)
- **Authentication**: `Bearer <token>` (Required)

---

### 6. Address Directory Operations
- `GET /api/v1/users/addresses`: Retrieve user saved delivery/billing addresses.
- `POST /api/v1/users/addresses`: Add new address record with geo coordinates.
- `DELETE /api/v1/users/addresses/:addressId`: Remove address.

---

### 7. User Preferences & Search History
- `PUT /api/v1/users/preferences`: Save currency, language, notification preferences.
- `GET /api/v1/users/search-history`: Retrieve recent query terms.
- `DELETE /api/v1/users/search-history`: Clear search history logs.

---

### 8. Staff / Admin User Administration (`authorize('admin')`)
- `GET /api/v1/users`: List users with pagination, role filter, and ReDoS-safe search.
- `GET /api/v1/users/:id`: Admin view full user details.
- `PATCH /api/v1/users/:id`: Update user parameters/roles.
- `POST /api/v1/users/:id/ban`: Ban user account with reason.
- `POST /api/v1/users/:id/unban`: Restore user account.
- `DELETE /api/v1/users/:id`: Permanently delete user.
