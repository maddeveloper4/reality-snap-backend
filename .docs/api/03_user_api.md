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
    "customId": "BYR-10001",
    "name": "Jane Doe",
    "email": "jane.doe@example.com",
    "phone": "+919876543210",
    "role": "buyer",
    "avatar": "https://cdn.realitysnap.com/avatars/jane.jpg",
    "isEmailVerified": true,
    "isPhoneVerified": true,
    "savedProperties": ["650000000000000000000002"],
    "savedVendors": ["650000000000000000000005"],
    "preferences": {
      "notifications": true,
      "currency": "INR",
      "language": "en"
    },
    "createdAt": "2026-08-01T10:00:00.000Z"
  }
}
```

> [!NOTE]
> **Role-Based Custom ID Format (`customId`)**:
> Every user account automatically receives an auto-incrementing, collision-proof custom identifier upon creation:
> - `buyer`: `BYR-10001` (5-digit padded sequence starting at 10001)
> - `agent`: `AGT-1001` (4-digit padded sequence starting at 1001)
> - `vendor`: `VND-1001` (4-digit padded sequence starting at 1001)
> - `builder`: `BLD-1001` (4-digit padded sequence starting at 1001)
> - `owner`: `OWN-1001` (4-digit padded sequence starting at 1001)
> - `admin`: `ADM-1001` (4-digit padded sequence starting at 1001)
> 
> Users can log in using either their registered email address or their `customId` alongside their password.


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

### 4. Saved Vendors (Favorites)

#### 4.1 Save a Vendor (`POST /api/v1/users/saved-vendors/:vendorId`)
- **Authentication**: `Bearer <token>` (Required)
- **Path Parameters**:
  - `vendorId` *(string, 24-character hex ObjectId, required)*
- **Validation**: `savedVendorParamsSchema` verifies valid MongoDB ObjectId. Checks if vendor exists in collection (returns `404 Not Found` if missing).
- **Behavior**: Uses `$addToSet` to prevent duplicate saves.

##### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Vendor saved successfully"
}
```

#### 4.2 Unsave a Vendor (`DELETE /api/v1/users/saved-vendors/:vendorId`)
- **Authentication**: `Bearer <token>` (Required)
- **Path Parameters**:
  - `vendorId` *(string, 24-character hex ObjectId, required)*
- **Behavior**: Uses `$pull` to remove vendor ID from user's `savedVendors` array.

##### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Vendor removed from saved vendors"
}
```

#### 4.3 Get Saved Vendors (`GET /api/v1/users/saved-vendors`)
- **Authentication**: `Bearer <token>` (Required)
- **Query Parameters (Optional)**:
  - `page` *(number, min 1, optional)*
  - `limit` *(number, min 1, max 100, optional)*
- **Behavior**: Fetches authenticated user's `savedVendors` with full vendor objects populated. Gracefully filters out any `null` entries (deletion integrity). Supports optional pagination meta.

##### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Saved vendors retrieved successfully",
  "data": [
    {
      "_id": "650000000000000000000005",
      "name": "Acme Interior Studio",
      "slug": "acme-interior-studio-a1b2",
      "category": "interior_design",
      "description": "Premium luxury interior design and renovation services",
      "phone": "+919876543210",
      "email": "vendor@acmeinteriors.com",
      "city": "Hyderabad",
      "rating": 4.8,
      "reviewCount": 24,
      "isVerified": true
    }
  ]
}
```

---

### 5. Submit KYC Verification Document (`POST /api/v1/users/kyc`)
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

### 6. Check KYC Status (`GET /api/v1/users/kyc/status`)
- **Authentication**: `Bearer <token>` (Required)

---

### 7. Address Directory Operations
- `GET /api/v1/users/addresses`: Retrieve user saved delivery/billing addresses.
- `POST /api/v1/users/addresses`: Add new address record with geo coordinates.
- `DELETE /api/v1/users/addresses/:addressId`: Remove address.

---

### 8. User Preferences & Search History
- `PUT /api/v1/users/preferences`: Save currency, language, notification preferences.
- `GET /api/v1/users/search-history`: Retrieve recent query terms.
- `DELETE /api/v1/users/search-history`: Clear search history logs.

---

### 9. Staff / Admin User Administration (`authorize('admin')`)
- `GET /api/v1/users`: List users with pagination, role filter, and ReDoS-safe search. Populates full dynamic `Role` object.
- `POST /api/v1/users`: Admin creation of new user accounts with specific roles.
- `GET /api/v1/users/:id`: Admin view full user details with populated saved properties and dynamic role.
- `PATCH /api/v1/users/:id`: Update user parameters, email, name, or reassign `role` (accepts Role ObjectId or slug).
- `POST /api/v1/users/:id/ban`: Ban user account with mandatory reason.
- `POST /api/v1/users/:id/unban`: Restore banned user account.
- `DELETE /api/v1/users/:id`: Permanently delete user account and clean up active sessions.
- `POST /api/v1/users/backfill-ids`: Administrative maintenance task to lazily evaluate and assign missing sequential `customId` values (`BYR-10001`, `AGT-1001`, etc.) to legacy accounts.

