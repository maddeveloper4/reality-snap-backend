# 🔍 Search API Specification

The Search API provides saved search alerts, custom search criteria persistence, email notification triggers when new properties match criteria, and property comparison matrix generation.

---

## 📌 Base Endpoint: `/api/v1/search` & `/api/v1/saved-searches`

### 1. Saved Search Management (`/api/v1/saved-searches`)
- `GET /api/v1/saved-searches`: List user's active saved search criteria.
- `POST /api/v1/saved-searches`: Save search filter parameters with notification preferences.
- `DELETE /api/v1/saved-searches/:id`: Delete saved search rule.

---

### 2. Property Comparisons (`/api/v1/comparisons`)
- `GET /api/v1/comparisons`: Side-by-side comparison feature matrix for up to 4 selected property IDs.
