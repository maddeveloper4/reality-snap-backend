# 👤 User API Specification

The User API manages account profiles, preferences, saved property bookmarks, address directory records, search history logs, KYC document submissions, and admin user administration.

---

## 📌 Base Endpoint: `/api/v1/users`

---

### 1. Get User Profile
Retrieves detailed profile information for the authenticated user.

- **Method**: `GET`
- **Path**: `/api/v1/users/profile`
- **Authentication**: Bearer Token Required

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "User profile retrieved successfully",
  "data": {
    "id": "650000000000000000000001",
    "name": "Jane Doe",
    "email": "jane.doe@example.com",
    "phone": "+919876543210",
    "role": "buyer",
    "avatar": "https://cdn.realitysnap.com/avatars/jane.jpg",
    "isVerified": true,
    "savedProperties": ["650000000000000000000002"],
    "preferences": {
      "preferredCities": ["Mumbai", "Bangalore"],
      "budgetMin": 5000000,
      "budgetMax": 20000000,
      "propertyTypes": ["apartment", "villa"]
    },
    "createdAt": "2026-08-01T10:00:00.000Z"
  }
}
```

---

### 2. Update Profile
Updates profile attributes of the authenticated user.

- **Method**: `PATCH`
- **Path**: `/api/v1/users/profile`
- **Authentication**: Bearer Token Required

#### Request Body
```json
{
  "name": "Jane Smith",
  "phone": "+919876543210",
  "avatar": "https://cdn.realitysnap.com/avatars/new_jane.jpg"
}
```

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Profile updated successfully",
  "data": {
    "id": "650000000000000000000001",
    "name": "Jane Smith",
    "email": "jane.doe@example.com",
    "phone": "+919876543210",
    "avatar": "https://cdn.realitysnap.com/avatars/new_jane.jpg"
  }
}
```

---

### 3. Toggle Save Property (Bookmark)
Toggles the saved/favorited status of a property on the user profile.

- **Method**: `POST`
- **Path**: `/api/v1/users/save-property/:propertyId`
- **Authentication**: Bearer Token Required

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Property saved to favorites",
  "data": {
    "isSaved": true
  }
}
```

---

### 4. Submit KYC Verification Document
Submits user identity documents (PAN, Aadhaar, Passport) for administrative fraud prevention & badge verification.

- **Method**: `POST`
- **Path**: `/api/v1/users/kyc`
- **Authentication**: Bearer Token Required

#### Request Body
```json
{
  "documentType": "aadhaar",
  "documentNumber": "1234-5678-9012",
  "documentUrls": [
    "https://cdn.realitysnap.com/documents/kyc_front.pdf",
    "https://cdn.realitysnap.com/documents/kyc_back.pdf"
  ]
}
```

#### Response `201 Created`
```json
{
  "success": true,
  "statusCode": 201,
  "message": "KYC document submitted for verification",
  "data": {
    "id": "650000000000000000000099",
    "documentType": "aadhaar",
    "status": "pending",
    "submittedAt": "2026-08-13T10:00:00.000Z"
  }
}
```

---

### 5. Check KYC Status
Retrieves current KYC verification status and review remarks.

- **Method**: `GET`
- **Path**: `/api/v1/users/kyc/status`
- **Authentication**: Bearer Token Required

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "KYC status retrieved",
  "data": {
    "status": "approved",
    "verifiedAt": "2026-08-13T12:00:00.000Z",
    "remarks": "Identity documents verified successfully"
  }
}
```

---

### 6. Address Directory Operations
- `GET /api/v1/users/addresses`: Retrieve user saved delivery/billing addresses.
- `POST /api/v1/users/addresses`: Add new address record.
- `DELETE /api/v1/users/addresses/:addressId`: Remove address.

---

### 7. User Preferences & Search History
- `PUT /api/v1/users/preferences`: Save property search criteria & email alert preferences.
- `GET /api/v1/users/search-history`: Retrieve recent query terms and filters.
- `DELETE /api/v1/users/search-history`: Clear search history logs.

---

### 8. Admin User Administration (`authorize('admin')`)
- `GET /api/v1/users`: List users with pagination, role filter, search.
- `GET /api/v1/users/:id`: Admin view full user details.
- `PATCH /api/v1/users/:id`: Update user parameters/roles.
- `POST /api/v1/users/:id/ban`: Ban user account with reason.
- `POST /api/v1/users/:id/unban`: Restore user account.
- `DELETE /api/v1/users/:id`: Permanently delete user.
