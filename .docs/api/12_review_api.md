# ⭐ Review API Specification

The Review API manages ratings, comments, and reviews for properties, builders, agents, and service vendors.

---

## 📌 Base Endpoint: `/api/v1/reviews`

### 1. Review Endpoints
- `GET /api/v1/reviews`: List reviews filtered by target entity (`targetType`: `property`|`agent`|`builder`|`vendor`, `targetId`).
- `POST /api/v1/reviews`: Post a rating and review (Authenticated users).

#### Request Body
```json
{
  "targetType": "agent",
  "targetId": "650000000000000000000006",
  "rating": 5,
  "comment": "Outstanding support throughout the home purchasing process!"
}
```
