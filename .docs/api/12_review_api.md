# ⭐ Review & Rating API Specification

The Review API manages ratings, comments, and reviews for properties, projects, builders, vendors, and verified real estate agents, with automatic background rating and review count recalculation, verified buyer badges, helpful upvoting, as well as verified entity owner response handling.

---

## 📌 Base Endpoint: `/api/v1/reviews`

---

## 📡 Endpoints

### 1. List Entity Reviews (`GET /api/v1/reviews`)
- **Query Parameters**:
  - `targetType` *(enum, required)*: Target entity type: `property` | `project` | `builder` | `vendor` | `agent`.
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
      "targetType": "project",
      "targetId": "650000000000000000000006",
      "rating": 5,
      "comment": "Outstanding support and transparent guidance throughout the home buying process!",
      "isVerifiedBuyer": true,
      "helpfulCount": 14,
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
- **Authentication**: `Bearer <token>` (Optional — supports both logged-in users and guest reviews)
- **Validation**:
  - `targetType` *(enum, required)*: `property` | `project` | `builder` | `vendor` | `agent`
  - `targetId` *(string, required)*: Target entity ID (must exist in DB)
  - `rating` *(integer, required, min: 1, max: 5)*: Star rating
  - `title` *(string, optional, min 2, max 150 chars)*: Review title headline
  - `comment` *(string, optional, max 2000 chars)*: Review feedback
  - `reviewerName` *(string, required for guest reviews, 2-100 chars)*: Guest reviewer display name
  - `reviewerEmail` *(string, required for guest reviews, valid email)*: Guest reviewer email address
  - `photos` *(array of string URLs, optional)*: Attached photo evidence
  - `isVerifiedBuyer` *(boolean, optional)*: Verified purchaser badge
- **Behavior**:
  - For logged-in users: records `user: req.user._id`, `isGuest: false`. Rejects duplicate reviews for the same target with `409 Conflict`.
  - For guest reviewers: records `isGuest: true`, `reviewerName`, and `reviewerEmail`.
  - Validates target entity existence and returns `404 Not Found` if missing.
  - Automatically updates aggregated `rating` and `reviewCount` on `Project`, `Builder`, `Vendor`, and `Agent` records.

#### Request Body — Authenticated User
```json
{
  "targetType": "project",
  "targetId": "650000000000000000000006",
  "rating": 5,
  "title": "Unmatched Quality & Transparent Delivery",
  "comment": "Outstanding construction progress and clubhouse facilities!",
  "isVerifiedBuyer": true
}
```

#### Request Body — Guest Reviewer (Unauthenticated)
```json
{
  "targetType": "agent",
  "targetId": "650000000000000000000008",
  "rating": 5,
  "title": "Found My Dream Apartment with Neha",
  "comment": "Very patient, showed 8 properties in one day and closed negotiation smoothly.",
  "reviewerName": "Rahul Sharma",
  "reviewerEmail": "rahul.sharma@example.com"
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
    "targetType": "project",
    "targetId": "650000000000000000000006",
    "rating": 5,
    "title": "Unmatched Quality & Transparent Delivery",
    "comment": "Outstanding construction progress and clubhouse facilities!",
    "isGuest": false,
    "isVerifiedBuyer": true,
    "helpfulCount": 0,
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
- **Authorization**: Ensures only the verified owner/builder of the reviewed property, project, builder, vendor, or agent profile (or admin) can reply.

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

---

### 4. Toggle Helpful Upvote (`POST /api/v1/reviews/:id/helpful`)
- **Authentication**: `Bearer <token>` (Required)
- Toggles the calling user's helpful vote on the review and returns updated helpful count.

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Marked review as helpful",
  "data": {
    "message": "Marked review as helpful",
    "helpfulCount": 15,
    "hasVoted": true
  }
}
```

---

### 5. Update Review (`PATCH` / `PUT /api/v1/reviews/:id`)
- **Authentication**: `Bearer <token>` (Required - Review Author or Admin)
- **Validation (`updateReviewSchema`)**:
  - `rating` *(integer, 1-5, optional)*
  - `comment` *(string, max 2000 chars, optional)*
  - `photos` *(array of URLs, optional)*
- **Behavior**: Automatically recalculates average rating on target entity upon update.

#### Request Body
```json
{
  "rating": 5,
  "comment": "Updated review: Outstanding construction quality and timely possession."
}
```

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Review updated successfully",
  "data": {
    "_id": "650000000000000000000099",
    "rating": 5,
    "comment": "Updated review: Outstanding construction quality and timely possession."
  }
}
```

---

### 6. Delete Review (`DELETE /api/v1/reviews/:id`)
- **Authentication**: `Bearer <token>` (Required - Review Author or Admin)
- **Behavior**: Permanently deletes review record and recalculates rating/reviewCount on target entity.

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Review deleted successfully"
}
```

