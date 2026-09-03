# 💬 Q&A (Questions & Answers) API Specification

The Q&A API provides an interactive community inquiry and developer/agent advisory platform. Property buyers and investors can ask targeted questions to Builders and Real Estate Agents, receive verified official responses, explore community insights, upvote helpful questions and answers, mark accepted answers, and access curated FAQ repositories.

---

## 📌 Base Endpoint: `/api/v1/qa`

---

## 🧭 Overview & Core Architecture

1. **Target Entities**:
   - `builder`: Real estate developers and construction firms.
   - `agent`: Verified brokers and agency leads.
2. **Key Capabilities**:
   - **Role-Aware Official Answers**: If a response is posted by the target builder's verified account or the target agent, it is automatically badged with `isOfficial: true`.
   - **Category Tagging**: Topics such as `construction_quality`, `possession_timeline`, `pricing_and_payment_plans`, `legal_rera_approvals`, `market_valuation_and_trends`, `home_loans_and_financing`.
   - **Privacy Controls**: Questions can be marked `isPrivate: true` for direct confidential advisory (accessible only to asker, target recipient, and platform admins).
   - **Pinned FAQs**: Developers and agents can pin top/frequently asked questions directly to their public profile feeds.
   - **Acceptance & Helpful Upvotes**: Asker can mark the best answer as accepted; users can toggle helpful upvotes on questions and answers.
   - **Real-Time & Email Notifications**: Automatic in-app alerts and branded HTML emails dispatched upon receiving questions or answers.

---

## 📡 Endpoints Summary

| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `GET` | `/api/v1/qa/questions` | List questions with search, category, status & sorting | Public / Optional |
| `GET` | `/api/v1/qa/questions/:id` | Get question detail with answers thread | Public / Optional |
| `POST` | `/api/v1/qa/questions` | Ask a question to a builder or agent | `authenticate` |
| `PATCH` | `/api/v1/qa/questions/:id` | Update question details | Author or Admin |
| `DELETE` | `/api/v1/qa/questions/:id` | Delete question | Author, Target or Admin |
| `POST` | `/api/v1/qa/questions/:id/helpful` | Upvote / toggle helpful on question | `authenticate` |
| `PATCH` | `/api/v1/qa/questions/:id/pin` | Pin/unpin question to profile FAQ | Target Owner or Admin |
| `PATCH` | `/api/v1/qa/questions/:id/status` | Update status (`open`, `answered`, `closed`) | Target Owner or Admin |
| `POST` | `/api/v1/qa/questions/:id/report` | Report question for moderation | `authenticate` |
| `POST` | `/api/v1/qa/questions/:id/answers` | Post an answer to a question | `authenticate` |
| `PATCH` | `/api/v1/qa/questions/:id/answers/:answerId` | Edit an answer | Answer Author or Admin |
| `DELETE` | `/api/v1/qa/questions/:id/answers/:answerId` | Delete an answer | Author, Target or Admin |
| `POST` | `/api/v1/qa/questions/:id/answers/:answerId/helpful` | Upvote / toggle helpful on answer | `authenticate` |
| `POST` | `/api/v1/qa/questions/:id/answers/:answerId/accept` | Mark answer as accepted/best answer | Question Asker or Admin |
| `POST` | `/api/v1/qa/questions/:id/answers/:answerId/report` | Report an answer for moderation | `authenticate` |
| `GET` | `/api/v1/qa/stats/:targetType/:targetId` | Get Q&A analytics & category breakdown | Public |
| `GET` | `/api/v1/qa/my-questions` | Get questions submitted by current user | `authenticate` |
| `GET` | `/api/v1/qa/my-assigned` | Get questions targeted to current builder/agent | `authenticate` |

---

## 📖 Endpoint Details

### 1. List Questions (`GET /api/v1/qa/questions`)
- **Authentication**: None (Public) or `Bearer <token>` (Optional - enables viewing user's own private questions).
- **Caching**: 120s TTL (`qa:list`).
- **Query Parameters**:
  - `targetType` *(string, optional: `builder` \| `agent`)*
  - `targetId` *(string, 24-char ObjectId, optional)*
  - `category` *(string, optional)*
  - `status` *(string, optional: `open` \| `answered` \| `closed`)*
  - `isPinned` *(boolean, optional)*
  - `search` *(string, sanitized text search on title, content, and tags)*
  - `sortBy` *(string, optional: `recent` \| `helpful` \| `unanswered` \| `answers`, default: `recent`)*
  - `page` *(number, default: 1)*
  - `limit` *(number, default: 10, max: 100)*

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Questions retrieved successfully",
  "data": [
    {
      "_id": "650000000000000000000050",
      "asker": {
        "_id": "650000000000000000000001",
        "name": "Aarav Mehta",
        "avatar": "https://cdn.realitysnap.com/avatars/aarav.png",
        "role": "buyer"
      },
      "targetType": "builder",
      "targetId": "650000000000000000000003",
      "title": "What is the expected possession timeline for Phase 2?",
      "content": "Can you provide clarity on the expected delivery date for Tower C in the Green Acres development? Has RERA approved the extension?",
      "category": "possession_timeline",
      "status": "answered",
      "isPrivate": false,
      "isPinned": true,
      "tags": ["rera", "handover", "phase-2"],
      "helpfulCount": 14,
      "answersCount": 2,
      "lastAnsweredAt": "2026-09-02T14:30:00.000Z",
      "createdAt": "2026-09-01T10:15:00.000Z"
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

### 2. Get Question Detail by ID (`GET /api/v1/qa/questions/:id`)
- **Authentication**: None or `Bearer <token>` (Optional)
- **Description**: Returns complete question document along with populated answers subdocument thread.

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Question details retrieved successfully",
  "data": {
    "_id": "650000000000000000000050",
    "asker": {
      "_id": "650000000000000000000001",
      "name": "Aarav Mehta",
      "avatar": "https://cdn.realitysnap.com/avatars/aarav.png",
      "role": "buyer"
    },
    "targetType": "builder",
    "targetId": "650000000000000000000003",
    "title": "What is the expected possession timeline for Phase 2?",
    "content": "Can you provide clarity on the expected delivery date for Tower C in the Green Acres development? Has RERA approved the extension?",
    "category": "possession_timeline",
    "status": "answered",
    "isPrivate": false,
    "isPinned": true,
    "helpfulCount": 14,
    "answersCount": 1,
    "answers": [
      {
        "_id": "650000000000000000000051",
        "author": {
          "_id": "650000000000000000000003",
          "name": "Prestige Group Official",
          "avatar": "https://cdn.realitysnap.com/builders/prestige-logo.png",
          "role": "builder"
        },
        "authorRole": "builder",
        "isOfficial": true,
        "isAccepted": true,
        "content": "Possession for Tower C is scheduled for December 2026. The construction is progressing ahead of schedule and the 18th floor slab has been cast. RERA approval certificate is available in our documents section.",
        "helpfulCount": 9,
        "createdAt": "2026-09-02T14:30:00.000Z"
      }
    ],
    "createdAt": "2026-09-01T10:15:00.000Z"
  }
}
```

---

### 3. Ask a Question (`POST /api/v1/qa/questions`)
- **Authentication**: `Bearer <token>` (`authenticate`)
- **Rate Limit**: 30 requests / minute

#### Request Body
```json
{
  "targetType": "builder",
  "targetId": "650000000000000000000003",
  "title": "What are the maintenance charges for 3BHK units?",
  "content": "Could you clarify the per-sqft monthly maintenance deposit and whether clubhouse amenities are billed separately?",
  "category": "maintenance_charges",
  "project": "650000000000000000000004",
  "isPrivate": false,
  "tags": ["maintenance", "clubhouse", "charges"]
}
```

#### Response `201 Created`
```json
{
  "success": true,
  "statusCode": 201,
  "message": "Question submitted successfully",
  "data": {
    "_id": "650000000000000000000060",
    "asker": "650000000000000000000001",
    "targetType": "builder",
    "targetId": "650000000000000000000003",
    "title": "What are the maintenance charges for 3BHK units?",
    "category": "maintenance_charges",
    "status": "open",
    "answersCount": 0
  }
}
```

---

### 4. Post an Answer (`POST /api/v1/qa/questions/:id/answers`)
- **Authentication**: `Bearer <token>` (`authenticate`)
- **Badge Logic**: If the authenticated user is the owner of the target builder or the assigned agent, the answer automatically receives `isOfficial: true` and `authorRole: "builder" | "agent"`. Community members receive `isOfficial: false` and `authorRole: "user"`.

#### Request Body
```json
{
  "content": "Maintenance charges are fixed at ₹3.50 per sqft/month for the initial 24 months post-handover. All clubhouse, swimming pool, and gym facilities are included at no additional cost."
}
```

#### Response `201 Created`
```json
{
  "success": true,
  "statusCode": 201,
  "message": "Answer submitted successfully",
  "data": {
    "_id": "650000000000000000000061",
    "author": "650000000000000000000003",
    "authorRole": "builder",
    "isOfficial": true,
    "isAccepted": false,
    "content": "Maintenance charges are fixed at ₹3.50 per sqft/month for the initial 24 months post-handover. All clubhouse, swimming pool, and gym facilities are included at no additional cost.",
    "helpfulCount": 0,
    "createdAt": "2026-09-03T12:00:00.000Z"
  }
}
```

---

### 5. Mark Answer as Accepted (`POST /api/v1/qa/questions/:id/answers/:answerId/accept`)
- **Authentication**: `Bearer <token>` (Question Asker or Admin only)
- **Description**: Marks the chosen answer as the verified/best solution (`isAccepted: true`).

---

### 6. Toggle Helpful Upvote
- **Question**: `POST /api/v1/qa/questions/:id/helpful`
- **Answer**: `POST /api/v1/qa/questions/:id/answers/:answerId/helpful`
- **Authentication**: `Bearer <token>` (`authenticate`)
- **Response**:
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Helpful feedback recorded",
  "data": {
    "helpfulCount": 15,
    "hasVoted": true
  }
}
```

---

### 7. Pin / Unpin Question (`PATCH /api/v1/qa/questions/:id/pin`)
- **Authentication**: `Bearer <token>` (Target Builder Owner, Target Agent, or Admin)
- **Body**: `{ "isPinned": true }`

---

### 8. Update Question Status (`PATCH /api/v1/qa/questions/:id/status`)
- **Authentication**: `Bearer <token>` (Target Builder Owner, Target Agent, or Admin)
- **Body**: `{ "status": "closed" }` (`open` \| `answered` \| `closed`)

---

### 9. Get Q&A Statistics (`GET /api/v1/qa/stats/:targetType/:targetId`)
- **Authentication**: None (Public)
- **Caching**: 300s TTL (`qa:stats`)

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Q&A statistics retrieved successfully",
  "data": {
    "targetType": "builder",
    "targetId": "650000000000000000000003",
    "totalQuestions": 42,
    "answeredQuestions": 39,
    "openQuestions": 3,
    "officialAnswersCount": 38,
    "responseRatePercent": 93,
    "categories": {
      "possession_timeline": 15,
      "maintenance_charges": 12,
      "pricing_and_payment_plans": 8,
      "legal_rera_approvals": 7
    }
  }
}
```

---

## 🔗 Convenience Resource Routes

In addition to `/api/v1/qa`, direct convenience routes are available on Builders and Agents:

### Builder Q&A Routes
- `GET /api/v1/builders/:id/questions` (Alias for `GET /api/v1/qa/questions?targetType=builder&targetId=:id`)
- `POST /api/v1/builders/:id/questions` (Alias for `POST /api/v1/qa/questions` with `targetType=builder`)
- `GET /api/v1/builders/:id/qa-stats` (Alias for `GET /api/v1/qa/stats/builder/:id`)

### Agent Q&A Routes
- `GET /api/v1/agents/:id/questions` (Alias for `GET /api/v1/qa/questions?targetType=agent&targetId=:id`)
- `POST /api/v1/agents/:id/questions` (Alias for `POST /api/v1/qa/questions` with `targetType=agent`)
- `GET /api/v1/agents/:id/qa-stats` (Alias for `GET /api/v1/qa/stats/agent/:id`)
