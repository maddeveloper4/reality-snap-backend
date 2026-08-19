# 💬 Chat HTTP API Specification

The Chat API provides REST endpoints for initializing direct user-to-user and buyer-to-agent messaging, retrieving conversation threads, loading chronological message histories, and managing unread counters.

---

## 📌 Base Endpoint: `/api/v1/chat`
- **Authentication**: `Bearer <token>` (Required across all chat endpoints)

---

## 📡 Endpoints

### 1. Start or Retrieve Conversation (`POST /api/v1/chat/conversations`)
- Initializes a new conversation thread or returns an existing one between the two participants.

#### Request Body
```json
{
  "recipientId": "650000000000000000000006",
  "propertyId": "650000000000000000000002",
  "initialMessage": "Hi Bob! Is the villa in Jubilee Hills still available for viewing?"
}
```

#### Response `201 Created`
```json
{
  "success": true,
  "statusCode": 201,
  "message": "Conversation started successfully",
  "data": {
    "_id": "650000000000000000000010",
    "participants": [
      {
        "_id": "650000000000000000000001",
        "name": "Alice Buyer",
        "email": "alice@example.com",
        "avatar": "https://example.com/avatars/alice.jpg",
        "role": "buyer"
      },
      {
        "_id": "650000000000000000000006",
        "name": "Bob Seller",
        "email": "bob@example.com",
        "avatar": "https://example.com/avatars/bob.jpg",
        "role": "agent"
      }
    ],
    "property": {
      "_id": "650000000000000000000002",
      "title": "Luxury 3BHK Apartment in Gachibowli",
      "price": 13500000,
      "address": { "locality": "Gachibowli", "city": "Hyderabad" },
      "media": [{ "url": "https://example.com/prop1.jpg" }]
    },
    "unreadCounts": {
      "650000000000000000000001": 0,
      "650000000000000000000006": 1
    },
    "lastMessage": {
      "_id": "650000000000000000000020",
      "content": "Hi Bob! Is the villa in Jubilee Hills still available for viewing?",
      "createdAt": "2026-08-18T10:00:00.000Z"
    },
    "lastMessageAt": "2026-08-18T10:00:00.000Z"
  }
}
```

---

### 2. List Active Conversations (`GET /api/v1/chat/conversations`)
- **Query Parameters**:
  - `page` *(number, optional, default: 1)*: Page number
  - `limit` *(number, optional, default: 20)*: Conversations per page
- Returns all conversation threads for the authenticated user ordered by `lastMessageAt: -1`.

---

### 3. Get Conversation Details (`GET /api/v1/chat/conversations/:id`)
- Returns full conversation metadata if the caller is a participant.
- Rejects non-participants with `403 Forbidden`.

---

### 4. Get Conversation Messages (`GET /api/v1/chat/conversations/:id/messages`)
- **Query Parameters**:
  - `page` *(number, optional, default: 1)*: Message page number
  - `limit` *(number, optional, default: 50)*: Messages per page
- Returns messages formatted in chronological order for UI display.

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Messages retrieved successfully",
  "data": [
    {
      "_id": "650000000000000000000020",
      "conversation": "650000000000000000000010",
      "content": "Hi Bob! Is the villa in Jubilee Hills still available for viewing?",
      "sender": {
        "_id": "650000000000000000000001",
        "name": "Alice Buyer",
        "avatar": "https://example.com/avatars/alice.jpg"
      },
      "attachments": [],
      "readBy": ["650000000000000000000001"],
      "createdAt": "2026-08-18T10:00:00.000Z"
    },
    {
      "_id": "650000000000000000000021",
      "conversation": "650000000000000000000010",
      "content": "Hi Alice! Yes, it is available for viewing this weekend.",
      "sender": {
        "_id": "650000000000000000000006",
        "name": "Bob Seller",
        "avatar": "https://example.com/avatars/bob.jpg"
      },
      "attachments": [],
      "readBy": ["650000000000000000000006"],
      "createdAt": "2026-08-18T10:05:00.000Z"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 50,
    "total": 2,
    "totalPages": 1
  }
}
```

---

### 5. Send Message (`POST /api/v1/chat/conversations/:id/messages`)
- **Request Body**:
```json
{
  "content": "Hi Alice! Yes, it is available for viewing this weekend.",
  "attachments": [
    {
      "url": "https://example.com/brochures/site-layout.pdf",
      "fileType": "pdf",
      "fileName": "site-layout.pdf"
    }
  ]
}
```
- **Response**: `201 Created` with populated sender (`name`, `avatar`).

---

### 6. Mark Conversation Read (`PATCH /api/v1/chat/conversations/:id/read`)
- Resets the caller's unread counter to `0` and adds the user to `readBy` on all messages in the thread.
- **Response**: `200 OK`

---

### 7. Send File & Media Attachment (`POST /api/v1/chat/conversations/:id/attachment`)
- **Authentication**: `Bearer <token>` (Required, participant only)
- **Content-Type**: `multipart/form-data`
- **Form Data Fields**:
  - `file` *(binary file, required)*: Image (JPEG, PNG, WEBP), Floor Plan, or Document (PDF)
  - `caption` *(string, optional)*: Text description accompanying the attachment
- **Response `201 Created`**:
```json
{
  "success": true,
  "statusCode": 201,
  "message": "Attachment sent successfully",
  "data": {
    "_id": "650000000000000000000030",
    "conversation": "650000000000000000000010",
    "sender": {
      "_id": "650000000000000000000006",
      "name": "Bob Seller",
      "avatar": "https://example.com/avatars/bob.jpg"
    },
    "content": "Here is the requested 3BHK blueprint PDF",
    "attachments": [
      {
        "url": "/uploads/chat/17871309-blueprint_3bhk.pdf",
        "fileType": "application/pdf",
        "fileName": "blueprint_3bhk.pdf"
      }
    ],
    "readBy": ["650000000000000000000006"],
    "createdAt": "2026-08-19T12:00:00.000Z"
  }
}
```
