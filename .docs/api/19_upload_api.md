# 📤 Upload API Specification

The Upload API handles multi-part file uploads using Multer, supporting property images, floor plan PDFs, virtual tour videos, 3D assets, and document verifications.

---

## 📌 Base Endpoint: `/api/v1/uploads`

- **Authentication**: Bearer Token required
- **Rate Limit**: Write Rate Limiter (30 req/min)

---

### 1. Upload Endpoints
- `POST /api/v1/uploads/image`: Upload single or multiple image assets (`multipart/form-data`).
- `POST /api/v1/uploads/document`: Upload legal or verification PDF documents.
- `POST /api/v1/uploads/avatar`: Upload profile picture avatar.
- `POST /api/v1/uploads/media`: Upload property video / virtual tour file.
