# 📰 Content & Magazine API Specification

The Content & Magazine API powers the digital magazine engine, real estate market guides, editorial articles, featured & trending feeds, PDF brochure generation, PDF document import to HTML, article likes, dynamic category management, and locality popularity analytics with administrative publishing workflows.

---

## 📌 Base Endpoints: `/api/v1/magazine` & `/api/v1/content` *(Both Paths Fully Supported)*

- **Public / Read Endpoints**: Cached in Redis with automatic cache invalidation on edits.
- **Administrative Endpoints**: Require `Bearer <token>` with `admin` role (`authenticate, authorizeRoles('admin')`).

---

## 📡 Endpoints

### 1. List Magazine Articles (`GET /api/v1/magazine` or `GET /api/v1/content`)
- **Authentication**: None (Public)
- **Caching**: 300s TTL (`content:article`)
- **Query Parameters**:
  - `category` *(string, optional)*: Category slug or ID (`news`, `buying_guide`, `market_trends`, `magazine_edition`, etc.)
  - `search` *(string, optional, sanitized via `createSafeSearchRegExp`)*
  - `status` *(string, optional, default: 'published', admin can query 'draft' or 'all')*
  - `sortBy` *(string, optional)*: `-createdAt` | `createdAt` | `-views` | `-likes`
  - `tag` *(string, optional)*
  - `locationTag` *(string, optional)*
  - `page` *(number, default: 1)*
  - `limit` *(number, default: 10)*

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Articles retrieved successfully",
  "data": [
    {
      "_id": "650000000000000000000011",
      "title": "Hyderabad Real Estate Market Trends 2026",
      "slug": "hyderabad-real-estate-market-trends-2026",
      "summary": "Key trends defining residential and commercial investments in Hitec City and Financial District.",
      "category": "market_trends",
      "coverImage": "https://cdn.realitysnap.com/magazine/covers/trends-2026.jpg",
      "author": { "name": "Editorial Team" },
      "views": 342,
      "likes": 28,
      "status": "published",
      "publishedAt": "2026-09-01T12:00:00.000Z"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 10,
    "total": 45,
    "totalPages": 5
  }
}
```

---

### 2. Get Featured Articles (`GET /api/v1/magazine/featured` or `GET /api/v1/content/featured`)
- **Authentication**: None (Public)
- **Caching**: 300s TTL (`content:featured`)
- **Query Parameters**: `limit` *(number, default: 5)*
- Returns curated / pinned articles with `isFeatured: true` (with automatic fallback to latest published articles if none are flagged).

---

### 3. Get Trending Articles (`GET /api/v1/magazine/trending` or `GET /api/v1/content/trending`)
- **Authentication**: None (Public)
- **Caching**: 300s TTL (`content:trending`)
- **Query Parameters**: `limit` *(number, default: 5)*
- Returns articles sorted by highest viewer engagement and reads (`views: -1`).

---

### 4. Get Magazine Categories (`GET /api/v1/magazine/categories` or `GET /api/v1/content/categories`)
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

### 5. Category Management (Admin CRUD)

#### 5.1 Create Category (`POST /api/v1/content/categories`)
- **Authentication**: `Bearer <token>` (`admin` only)
- **Validation**:
  - `name` *(string, required)*
  - `slug` *(string, optional, auto-generated from name)*
  - `description` *(string, optional)*
  - `icon` *(string, optional)*
  - `color` *(string, optional)*

#### 5.2 Update Category (`PATCH /api/v1/content/categories/:id`)
- **Authentication**: `Bearer <token>` (`admin` only)
- **Validation**: Partial fields of category schema.

#### 5.3 Delete Category (`DELETE /api/v1/content/categories/:id`)
- **Authentication**: `Bearer <token>` (`admin` only)
- Removes custom category.

---

### 6. Get Article by Slug (`GET /api/v1/magazine/:slug` or `GET /api/v1/content/:slug`)
- **Authentication**: Optional (`optionalAuth` for viewer like status)
- **Caching**: 300s TTL (`content:article`)
- Increments view counter asynchronously on retrieval.
- Returns full formatted markdown/HTML article body, metadata, author, reading time, and tags.

---

### 7. Download Article PDF (`GET /api/v1/content/:slug/pdf` or `GET /api/v1/magazine/:slug/pdf`)
- **Authentication**: None (Public)
- **Response Headers**:
  - `Content-Type: application/pdf`
  - `Content-Disposition: attachment; filename="<slug>-magazine.pdf"`
- Generates a high-resolution, print-ready branded PDF brochure using headless Puppeteer rendering with cover image, typography styling, and author byline.

---

### 8. Toggle Article Like (`POST /api/v1/content/:id/like` or `POST /api/v1/magazine/:id/like`)
- **Authentication**: `Bearer <token>` (Required)
- Toggles user like state for the specified article ID.
- Atomically increments/decrements `likes` counter and updates user interaction tracking.

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Article like status updated",
  "data": {
    "articleId": "650000000000000000000011",
    "isLiked": true,
    "likes": 29
  }
}
```

---

### 9. Import PDF Document to HTML (`POST /api/v1/content/import-pdf`)
- **Authentication**: `Bearer <token>` (`admin` only)
- **Content-Type**: `multipart/form-data`
- **Payload**:
  - `file`: PDF document (`application/pdf`, max 15MB)
- Parses the uploaded PDF binary stream using `pdf-parse`, extracts text hierarchies, titles, paragraphs, and formats them into semantic HTML content ready for direct injection into the CMS Rich Text Editor.

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "PDF imported successfully",
  "data": {
    "html": "<h2>Executive Summary</h2><p>The Hyderabad commercial corridor recorded a 14% year-on-year growth...</p>",
    "totalPages": 8,
    "title": "Hyderabad Commercial Market Analysis 2026",
    "charCount": 14280
  }
}
```

---

### 10. Suggest Locations (`GET /api/v1/content/locations/suggest`)
- **Authentication**: None (Public)
- **Caching**: 600s TTL (`content:location`)
- **Query Parameters**: `q` *(string, required)*

---

### 11. Get Popular Localities (`GET /api/v1/content/locations/popular`)
- **Authentication**: None (Public)
- **Caching**: 600s TTL (`content:location`)
- **Query Parameters**: `city` *(string, default: 'Hyderabad')*

---

### 12. Create Article Draft / Post (`POST /api/v1/content`)
- **Authentication**: `Bearer <token>` (`admin` only)
- **Validation**:
  - `title` *(string, 5-200 chars, required)*
  - `slug` *(string, optional, auto-slugified from title)*
  - `summary` *(string, max 1000 chars, optional)*
  - `content` *(string, min 20 chars, required)*
  - `category` *(enum / ID, required)*: `news` | `buying_guide` | `market_trends` | `magazine_edition` | `market_reports` | `investment_tips` | `area_insights`
  - `tags` *(string[], optional)*
  - `locationTags` *(string[], optional)*
  - `coverImage` *(URL, optional)*
  - `isFeatured` *(boolean, optional)*
  - `status` *(enum, optional)*: `draft` | `published`
  - `pdfUrl` *(URL, optional)*: Downloadable or viewable issue PDF
  - `digitalEditionUrl` *(URL, optional)*: Digital Flipbook / HTML5 viewer link
  - `totalPages` *(integer, optional)*: Number of pages in digital edition
  - `edition` *(string, optional)*: Edition title or volume label (e.g. `Issue #42 — Q3 2026`)

---

### 13. Publish Article (`POST /api/v1/content/:id/publish`)
- **Authentication**: `Bearer <token>` (`admin` only)
- Transitions article status to `published` and updates `publishedAt` timestamp.

---

### 14. Update Article (`PATCH` / `PUT /api/v1/content/:id`)
- **Authentication**: `Bearer <token>` (`admin` only)
- **Validation (`updateArticleSchema`)**:
  - `title` *(string, optional)*
  - `slug` *(string, optional)*
  - `summary` *(string, optional)*
  - `content` *(string, optional)*
  - `category` *(enum / ID, optional)*
  - `tags` *(string[], optional)*
  - `locationTags` *(string[], optional)*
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

### 15. Delete Article (`DELETE /api/v1/content/:id`)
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
