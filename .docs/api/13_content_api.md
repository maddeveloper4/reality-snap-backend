# 📰 Content & Magazine API Specification

The Content API powers the CMS engine, real estate market guides, blog articles, locality auto-complete lookups, and locality popularity analytics with administrative moderation and deletion workflows.

---

## 📌 Base Endpoint: `/api/v1/content`

---

## 📡 Endpoints

### 1. Suggest Locations (`GET /api/v1/content/locations/suggest`)
- **Authentication**: None (Public)
- **Caching**: 600s TTL (`content:location`)
- **Query Parameters**:
  - `q` *(string, required)*

---

### 2. Get Popular Localities (`GET /api/v1/content/locations/popular`)
- **Authentication**: None (Public)
- **Caching**: 600s TTL (`content:location`)
- **Query Parameters**:
  - `city` *(string, default: 'Hyderabad')*

---

### 3. List Articles (`GET /api/v1/content`)
- **Authentication**: None (Public)
- **Caching**: 300s TTL (`content:article`)
- **Query Parameters**:
  - `category` *(string, optional)*
  - `search` *(string, optional, sanitized via `createSafeSearchRegExp`)*
  - `page` *(number, default: 1)*
  - `limit` *(number, default: 10)*

---

### 4. Get Article by Slug (`GET /api/v1/content/:slug`)
- **Authentication**: None (Public)
- **Caching**: 300s TTL (`content:article`)

---

### 5. Create Article Draft / Post (`POST /api/v1/content`)
- **Authentication**: `Bearer <token>` (`admin` only)
- **Validation**:
  - `title` *(string, 5-200 chars, required)*
  - `summary` *(string, max 500 chars, required)*
  - `content` *(string, min 20 chars, required)*
  - `category` *(enum, required)*: `news` | `buying_guide` | `market_trends` | `home_decor` | `legal` | `investment`
  - `coverImage` *(URL, optional)*
  - `tags` *(array of strings, optional)*
  - `status` *(enum, optional)*: `draft` | `published`

---

### 6. Publish Article (`POST /api/v1/content/:id/publish`)
- **Authentication**: `Bearer <token>` (`admin` only)

---

### 7. Update Article (`PATCH /api/v1/content/:id`)
- **Authentication**: `Bearer <token>` (`admin` only)

---

### 8. Delete Article (`DELETE /api/v1/content/:id`)
- **Authentication**: `Bearer <token>` (`admin` only)
- **Behavior**: Permanently deletes the article entity and invalidates content cache.
