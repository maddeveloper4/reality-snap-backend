# 👤 User API Specification

The User API manages account profiles, preferences, saved property bookmarks, address records, search history, and admin user management actions.

---

## 📌 Base Endpoint: `/api/v1/users`

### 1. Get Profile
- **Method**: `GET`
- **Path**: `/api/v1/users/profile`
- **Authentication**: Bearer Token

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "data": {
    "id": "650000000000000000000001",
    "name": "Jane Doe",
    "email": "jane.doe@example.com",
    "phone": "+1234567890",
    "savedProperties": ["650000000000000000000002"]
  }
}
```

---

### 2. Update Profile
- **Method**: `PATCH`
- **Path**: `/api/v1/users/profile`
- **Authentication**: Bearer Token

#### Request Body
```json
{
  "name": "Jane Smith",
  "phone": "+1987654321",
  "avatar": "https://cdn.realitysnap.com/avatars/new.jpg"
}
```

---

### 3. Toggle Save Property (Bookmark)
- **Method**: `POST`
- **Path**: `/api/v1/users/save-property/:propertyId`
- **Authentication**: Bearer Token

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

### 4. Address Directory Operations
- `GET /api/v1/users/addresses`: Retrieve saved addresses.
- `POST /api/v1/users/addresses`: Create new address entry.
- `DELETE /api/v1/users/addresses/:addressId`: Remove address.

---

### 5. Search History
- `GET /api/v1/users/search-history`: Retrieve past property searches.
- `DELETE /api/v1/users/search-history`: Clear search logs.

---

### 6. Admin User Control
- `GET /api/v1/users/:id`: Admin fetch user detail.
- `PATCH /api/v1/users/:id/role`: Admin update role.
- `POST /api/v1/users/:id/ban`: Admin ban user.
- `POST /api/v1/users/:id/unban`: Admin unban user.
- `DELETE /api/v1/users/:id`: Admin delete user account.
