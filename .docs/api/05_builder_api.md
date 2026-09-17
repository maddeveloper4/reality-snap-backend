# 🏢 Builder API Specification

The Builder API provides developer directory listings, builder verification credentials, ongoing project metrics, and administrative moderation workflows.

---

## 📌 Base Endpoint: `/api/v1/builders`

---

## 📡 Endpoints

### 1. List Builders (`GET /api/v1/builders`)
- **Authentication**: None (Public)
- **Caching**: 300s TTL (`builder:list`)
- **Query Parameters**:
  - `city` *(string, optional)*
  - `search` *(string, sanitized via `createSafeSearchRegExp`)*
  - `isVerified` *(boolean, optional)*
  - `page` *(number, default: 1)*
  - `limit` *(number, default: 10)*

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Builders directory retrieved",
  "data": [
    {
      "_id": "650000000000000000000003",
      "builderId": "BLD-1001",
      "name": "Prestige Group",
      "slug": "prestige-group-abc1",
      "logo": "https://cdn.realitysnap.com/builders/prestige.png",
      "city": "Bangalore",
      "establishedYear": 1995,
      "totalProjects": 18,
      "ongoingProjects": 4,
      "completedProjects": 14,
      "rating": 4.8,
      "isVerified": true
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

> [!NOTE]
> `builderId` is the unique role-based custom identifier (format `BLD-1001`, `BLD-1002`, etc.) automatically synchronized with the builder owner's `customId`. Builders can also log in via their `builderId` or account email.


---

### 2. Create Builder Profile (`POST /api/v1/builders`)
- **Authentication**: `Bearer <token>` (`builder` or `admin` role required)
- **Validation**:
  - `name` *(string, 2-150 chars, required)*
  - `city` *(string, required)*
  - `logo` *(URL, optional)*
  - `description` *(string, max 4000 chars, optional)*
  - `establishedYear` *(number, 1800-2100, optional)*
  - `contactEmail` *(email, optional)*
  - `contactPhone` *(string, optional)*
  - `website` *(URL, optional)*

---

### 3. Get My Builder Profile (`GET /api/v1/builders/my-profile`)
- **Authentication**: `Bearer <token>` (`authenticate`)
- **Description**: Retrieves the authenticated user's associated builder developer profile.

---

### 4. Get Builder by ID (`GET /api/v1/builders/:id`)
- **Authentication**: None (Public)
- **Caching**: 300s TTL (`builder:detail`)

---

### 5. Get Builder Projects (`GET /api/v1/builders/:id/projects`)
- **Authentication**: None (Public)
- **Caching**: 300s TTL (`builder:projects`)
- **Description**: Returns all residential, commercial, or mixed projects associated with this builder.

---

### 6. Update Builder Profile (`PATCH` / `PUT /api/v1/builders/:id`)
- **Authentication**: `Bearer <token>` (Builder Owner or Admin only)

---

### 7. Verify Builder Status (`PATCH /api/v1/builders/:id/verify`)
- **Authentication**: `Bearer <token>` (`admin` only)
- **Validation**:
  - `isVerified` *(boolean, default: true)*

#### Request Body
```json
{
  "isVerified": true
}
```

---

### 8. Delete Builder Profile (`DELETE /api/v1/builders/:id`)
- **Authentication**: `Bearer <token>` (Builder Owner or Admin only)
- **Behavior**: Permanently deletes builder entity and automatically invalidates list/detail caches.

---

### 9. Builder Awards & Accreditations Management

Enables developers to showcase verified industry awards (CREDAI, IGBC, LEED, NAREDCO) with admin verification badges.

#### 9.1. Add Builder Award (`POST /api/v1/builders/:id/awards`)
- **Authentication**: `Bearer <token>` (Builder Owner or Admin)
- **Request Body**:
  ```json
  {
    "title": "CREDAI National Real Estate Excellence Award 2025",
    "issuedBy": "CREDAI National Conclave",
    "year": 2025,
    "category": "architecture",
    "certificateUrl": "https://example.com/certificates/credai-2025.pdf"
  }
  ```
- **Response `201 Created`**:
  ```json
  {
    "success": true,
    "statusCode": 201,
    "message": "Builder award added successfully",
    "data": {
      "builderId": "650000000000000000000003",
      "award": {
        "_id": "650000000000000000000099",
        "title": "CREDAI National Real Estate Excellence Award 2025",
        "issuedBy": "CREDAI National Conclave",
        "year": 2025,
        "category": "architecture",
        "certificateUrl": "https://example.com/certificates/credai-2025.pdf",
        "isVerified": false
      }
    }
  }
  ```

#### 9.2. Verify Builder Award (`PATCH /api/v1/builders/:id/awards/:awardId/verify`)
- **Authentication**: `Bearer <token>` (`admin` only)
- **Request Body**:
  ```json
  {
    "isVerified": true
  }
  ```

#### 9.3. Remove Builder Award (`DELETE /api/v1/builders/:id/awards/:awardId`)
- **Authentication**: `Bearer <token>` (Builder Owner or Admin)
- **Responses**:
  - `200 OK`: Award removed successfully
    ```json
    {
      "success": true,
      "statusCode": 200,
      "message": "Builder award removed successfully"
    }
    ```
  - `404 Not Found`: Builder award does not exist
    ```json
    {
      "success": false,
      "statusCode": 404,
      "message": "Builder award not found"
    }
    ```

---

### 10. Builder Accreditations & Memberships Management

Enables developers to showcase verified industry memberships (e.g. CREDAI, RERA, IGBC, NAREDCO, ISO) with admin verification badges.

#### 10.1. Add Builder Accreditation (`POST /api/v1/builders/:id/accreditations`)
- **Authentication**: `Bearer <token>` (Builder Owner or Admin)
- **Request Body**:
  ```json
  {
    "name": "CREDAI National Member",
    "body": "CREDAI India",
    "certificateUrl": "https://example.com/certificates/credai.pdf",
    "validUntil": "2028-12-31T23:59:59.000Z"
  }
  ```
- **Response `201 Created`**:
  ```json
  {
    "success": true,
    "statusCode": 201,
    "message": "Builder accreditation added successfully",
    "data": {
      "builderId": "650000000000000000000003",
      "accreditation": {
        "_id": "650000000000000000000098",
        "name": "CREDAI National Member",
        "body": "CREDAI India",
        "certificateUrl": "https://example.com/certificates/credai.pdf",
        "validUntil": "2028-12-31T23:59:59.000Z",
        "isVerified": false
      }
    }
  }
  ```

#### 10.2. Verify Builder Accreditation (`PATCH /api/v1/builders/:id/accreditations/:accreditationId/verify`)
- **Authentication**: `Bearer <token>` (`admin` only)
- **Request Body**:
  ```json
  {
    "isVerified": true
  }
  ```
- **Response `200 OK`**:
  ```json
  {
    "success": true,
    "statusCode": 200,
    "message": "Builder accreditation verified successfully",
    "data": {
      "accreditationId": "650000000000000000000098",
      "isVerified": true
    }
  }
  ```

#### 10.3. Remove Builder Accreditation (`DELETE /api/v1/builders/:id/accreditations/:accreditationId`)
- **Authentication**: `Bearer <token>` (Builder Owner or Admin)
- **Responses**:
  - `200 OK`:
    ```json
    {
      "success": true,
      "statusCode": 200,
      "message": "Builder accreditation removed successfully"
    }
    ```
  - `404 Not Found`:
    ```json
    {
      "success": false,
      "statusCode": 404,
      "message": "Builder accreditation not found"
    }
    ```

---

### 11. Builder Q&A & Developer Advisory

Enables home seekers and prospective buyers to ask questions directly to real estate developers regarding construction updates, RERA approvals, payment schedules, and maintenance policies.

#### 11.1. List Builder Questions (`GET /api/v1/builders/:id/questions`)
- **Authentication**: None (Public / 120s TTL cache)
- **Query Parameters**: `category`, `status`, `isPinned`, `search`, `sortBy`, `page`, `limit`
- **Response**: Paginated list of questions with answers thread.

#### 11.2. Ask Builder a Question (`POST /api/v1/builders/:id/questions`)
- **Authentication**: `Bearer <token>` (`authenticate`)
- **Request Body**:
  ```json
  {
    "title": "When is possession expected for Tower C?",
    "content": "Can you provide clarity on the expected delivery milestone for Tower C in Phase 2? Has RERA approved the extension?",
    "category": "possession_timeline",
    "project": "650000000000000000000004",
    "isPrivate": false,
    "tags": ["rera", "possession", "tower-c"]
  }
  ```

#### 11.3. Get Builder Q&A Statistics (`GET /api/v1/builders/:id/qa-stats`)
- **Authentication**: None (Public / 300s TTL cache)
- **Response `200 OK`**: Returns total questions, answered ratio, official replies count, and category breakdown.



