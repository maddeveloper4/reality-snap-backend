# 📰 Content API Specification

The Content API powers the CMS engine, real estate market guides, blog articles, locality auto-complete lookup, and locality popularity stats.

---

## 📌 Base Endpoint: `/api/v1/content`

### 1. Locality Suggestions & Search
- `GET /api/v1/content/locations/suggest`: Locality auto-complete suggestion (`?q=Down`).
- `GET /api/v1/content/locations/popular`: Top searched real estate localities.

---

### 2. Articles & Blog CMS
- `GET /api/v1/content`: List blog articles and buying guides.
- `GET /api/v1/content/:slug`: Retrieve full article by URL slug.
- `POST /api/v1/content`: Publish new article (Admin / Editor).
- `PATCH /api/v1/content/:id`: Update article contents.
