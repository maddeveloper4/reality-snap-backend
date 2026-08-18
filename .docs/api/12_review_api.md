# ⭐ Review & Rating API Specification

The Review API manages ratings, comments, and reviews for properties, builders, vendors, and verified real estate agents, with automatic background rating and review count recalculation, as well as verified entity owner response handling.

---

## 📌 Base Endpoint: `/api/v1/reviews`

---

## 📡 Endpoints

### 1. List Entity Reviews (`GET /api/v1/reviews`)
- **Query Parameters**:
  - `targetType` *(enum, required)*: Target entity type: `property` | `builder` | `vendor` | `agent`.
  - `targetId` *(string, required)*: MongoDB ObjectId of the target entity.
  - `page` *(number, optional, default: 1)*: Page number for pagination.
  - `limit` *(number, optional, default: 10, max: 100)*: Items per page.

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "data": [
    {
      "_id": "650000000000000000000099",
      "targetType": "agent",
      "targetId": "650000000000000000000006",
      "rating": 5,
      "comment": "Outstanding support and transparent guidance throughout the home buying process!",
      "user": {
        "_id": "650000000000000000000001",
        "name": "Alice Buyer",
        "avatar": "https://example.com/avatars/alice.jpg"
      },
      "reply": {
        "message": "Thank you for your valuable review!",
        "repliedAt": "2026-08-18T10:30:00.000Z",
        "repliedBy": "650000000000000000000006"
      },
      "createdAt": "2026-08-18T10:00:00.000Z",
      "updatedAt": "2026-08-18T10:30:00.000Z"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 10,
    "total": 1,
    "totalPages": 1
  }
}
```

---

### 2. Submit Review & Rating (`POST /api/v1/reviews`)
- **Authentication**: `Bearer <token>` (Required)
- **Validation**:
  - `targetType` *(enum, required)*: `property` | `builder` | `vendor` | `agent`
  - `targetId` *(string, required)*: Target entity ID (must exist in DB)
  - `rating` *(integer, required, min: 1, max: 5)*: Star rating
  - `comment` *(string, optional, max 2000 chars)*: Review feedback
- **Behavior**:
  - Rejects duplicate reviews from the same user with `409 Conflict`.
  - Validates target entity existence and returns `404 Not Found` if the entity is missing.
  - Automatically updates aggregated `rating` (and `reviewCount` where applicable) on `Builder`, `Vendor`, and `Agent` records.

#### Request Body
```json
{
  "targetType": "agent",
  "targetId": "650000000000000000000006",
  "rating": 5,
  "comment": "Outstanding support throughout the home purchasing process!"
}
```

#### Response `201 Created`
```json
{
  "success": true,
  "statusCode": 201,
  "message": "Review submitted successfully",
  "data": {
    "_id": "650000000000000000000099",
    "user": "650000000000000000000001",
    "targetType": "agent",
    "targetId": "650000000000000000000006",
    "rating": 5,
    "comment": "Outstanding support throughout the home purchasing process!",
    "createdAt": "2026-08-18T10:00:00.000Z",
    "updatedAt": "2026-08-18T10:00:00.000Z"
  }
}
```

---

### 3. Reply to Review (`POST /api/v1/reviews/:id/reply`)
- **Authentication**: `Bearer <token>` (Required - Target Entity Owner or Admin)
- **Validation**:
  - `message` *(string, required, min 2, max 2000 chars)*: Official owner reply response.
- **Authorization**: Ensures only the verified owner of the reviewed property, builder, vendor, or agent profile (or admin) can reply.

#### Request Body
```json
{
  "message": "Thank you for your valuable feedback and recommendation!"
}
```

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Reply posted successfully",
  "data": {
    "_id": "650000000000000000000099",
    "reply": {
      "message": "Thank you for your valuable feedback and recommendation!",
      "repliedAt": "2026-08-18T10:30:00.000Z",
      "repliedBy": "650000000000000000000006"
    }
  }
}
```
