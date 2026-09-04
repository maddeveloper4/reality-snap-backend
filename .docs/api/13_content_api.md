# 📰 Content & Magazine API Specification

The Content & Magazine API powers the digital magazine engine, real estate market guides, blog articles, featured & trending feeds, category aggregations, and locality popularity analytics with administrative publishing workflows.

---

## 📌 Base Endpoints: `/api/v1/magazine` & `/api/v1/content` *(Both Paths Fully Supported)*

---

## 📡 Endpoints

### 1. List Magazine Articles (`GET /api/v1/magazine` or `GET /api/v1/content`)
- **Authentication**: None (Public)
- **Caching**: 300s TTL (`content:article`)
- **Query Parameters**:
  - `category` *(string, optional)*: `news` | `buying_guide` | `market_trends` | `magazine_edition` | `market_reports` | `investment_tips` | `area_insights`
  - `search` *(string, optional, sanitized via `createSafeSearchRegExp`)*
  - `page` *(number, default: 1)*
  - `limit` *(number, default: 10)*

---

### 2. Get Featured Magazine Articles (`GET /api/v1/magazine/featured`)
- **Authentication**: None (Public)
- **Caching**: 300s TTL (`content:featured`)
- **Query Parameters**: `limit` *(number, default: 5)*
- Returns curated / pinned articles with `isFeatured: true` (with automatic fallback to latest published articles if none are flagged).

---

### 3. Get Trending Magazine Articles (`GET /api/v1/magazine/trending`)
- **Authentication**: None (Public)
- **Caching**: 300s TTL (`content:trending`)
- **Query Parameters**: `limit` *(number, default: 5)*
- Returns articles sorted by highest viewer engagement and reads (`views: -1`).

---

### 4. Get Magazine Categories (`GET /api/v1/magazine/categories`)
- **Authentication**: None (Public)
- **Caching**: 600s TTL (`content:categories`)
- Returns predefined magazine categories with dynamic live article counts:
  - `news` (Real Estate News)
  - `buying_guide` (Home Buying Guides)
  - `market_trends` (Market Trends & Analytics)
  - `magazine_edition` (Magazine Editions)
  - `market_reports` (Market Reports & Research)
  - `investment_tips` (Investment Tips & Strategies)
  - `area_insights` (Area & Locality Insights)

---

### 5. Get Article by Slug (`GET /api/v1/magazine/:slug` or `GET /api/v1/content/:slug`)
- **Authentication**: None (Public)
- **Caching**: 300s TTL (`content:article`)
- Increments view counter asynchronously on retrieval.

---

### 6. Suggest Locations (`GET /api/v1/content/locations/suggest`)
- **Authentication**: None (Public)
- **Caching**: 600s TTL (`content:location`)
- **Query Parameters**: `q` *(string, required)*

---

### 7. Get Popular Localities (`GET /api/v1/content/locations/popular`)
- **Authentication**: None (Public)
- **Caching**: 600s TTL (`content:location`)
- **Query Parameters**: `city` *(string, default: 'Hyderabad')*

---

### 8. Create Article Draft / Post (`POST /api/v1/content`)
- **Authentication**: `Bearer <token>` (`admin` only)
- **Validation**:
  - `title` *(string, 5-200 chars, required)*
  - `summary` *(string, max 1000 chars, optional)*
  - `content` *(string, min 20 chars, required)*
  - `category` *(enum, required)*: `news` | `buying_guide` | `market_trends` | `magazine_edition` | `market_reports` | `investment_tips` | `area_insights`
  - `coverImage` *(URL, optional)*
  - `isFeatured` *(boolean, optional)*
  - `status` *(enum, optional)*: `draft` | `published`
  - `pdfUrl` *(URL, optional)*: Downloadable or viewable issue PDF
  - `digitalEditionUrl` *(URL, optional)*: Digital Flipbook / HTML5 viewer link
  - `totalPages` *(integer, optional)*: Number of pages in digital edition
  - `edition` *(string, optional)*: Edition title or volume label (e.g. `Issue #42 — Q3 2026`)

---

### 9. Publish Article (`POST /api/v1/content/:id/publish`)
- **Authentication**: `Bearer <token>` (`admin` only)
- Transitions article status to `published` and updates `publishedAt` timestamp.

---

### 10. Update Article (`PATCH` / `PUT /api/v1/content/:id`)
- **Authentication**: `Bearer <token>` (`admin` only)
- **Validation (`updateArticleSchema`)**:
  - `title` *(string, optional)*
  - `summary` *(string, optional)*
  - `content` *(string, optional)*
  - `category` *(enum, optional)*
  - `coverImage` *(URL, optional)*
  - `isFeatured` *(boolean, optional)*
  - `status` *(enum: `draft` | `published`, optional)*
  - `pdfUrl` *(URL, optional)*
  - `digitalEditionUrl` *(URL, optional)*
  - `totalPages` *(integer, optional)*
  - `edition` *(string, optional)*

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Article updated successfully",
  "data": {
    "_id": "650000000000000000000011",
    "title": "Hyderabad Real Estate Market Trends 2026",
    "slug": "hyderabad-real-estate-market-trends-2026",
    "status": "published"
  }
}
```

---

### 11. Delete Article (`DELETE /api/v1/content/:id`)
- **Authentication**: `Bearer <token>` (`admin` only)
- Permanently removes the article and invalidates content caches.

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Article deleted successfully"
}
```

