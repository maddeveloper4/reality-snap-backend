  # 📤 Upload API & Quality Gate Specification

The Upload API handles multipart file uploads for property listing images, property videos, floorplans, verification documents, project brochures, and profile avatars with **Magic-Number MIME verification** and **Automatic Image Quality Gate Inspection**.

---

## 📌 Base Endpoints: `/api/v1/uploads` & `/api/v1/upload`

- **Authentication**: Bearer Token required (`Authorization: Bearer <token>`)
- **Rate Limit**: Write Rate Limiter (30 requests/minute)
- **Content-Type**: `multipart/form-data`

---

## 🛡️ Image Quality Gate Rules

| Upload Type | Endpoint | Min Dimension | Allowed Formats | Quality Bar Enforcement |
|:------------|:---------|:-------------:|:---------------:|:------------------------|
| **Property Photos** | `POST /uploads/property-images` | **1080px** | JPEG, PNG, WebP | Rejects low-res (<1080px) and distorted photos |
| **Profile Avatar** | `POST /uploads/profile-image` | **300px** | JPEG, PNG, WebP | Square/portrait avatar validation |
| **Floorplans / Docs**| `POST /uploads/documents` | **400px** | PDF, JPEG, PNG | Supports legal PDFs and floorplans |
| **Project Brochures**| `POST /uploads/brochures` | **400px** | PDF, JPEG, PNG, WebP | High-res marketing collateral |
| **Property Videos** | `POST /uploads/property-videos` | — | MP4 (H.264) | Max 50MB per video clip |

---

## 1. Upload Property Images (High-Resolution 1080p+)

Uploads up to 20 listing photos simultaneously. Inspects image headers, enforces a minimum 1080p quality bar, and returns enriched dimension and quality score metadata.

- **Method**: `POST`
- **URL**: `/api/v1/uploads/property-images`
- **Form Field**: `images` (Array of files, up to 20 files, max 10MB per file)

### Success Response (`200 OK`)
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Files uploaded successfully",
  "data": [
    {
      "url": "/uploads/1724075100000-123456789.jpg",
      "key": "1724075100000-123456789.jpg",
      "originalname": "living-room-1080p.jpg",
      "size": 1845230,
      "mimetype": "image/jpeg",
      "dimensions": {
        "width": 1920,
        "height": 1080
      },
      "aspectRatio": "16:9",
      "qualityScore": 85
    }
  ]
}
```

### Error Response (`400 Bad Request - Low Resolution Rejection`)
```json
{
  "success": false,
  "statusCode": 400,
  "message": "Image quality bar rejected 'bedroom-small.jpg': Image resolution (640x480px) is below the minimum required standard of 1080px. Please upload high-resolution photos."
}
```

---

## 2. Upload Profile Avatar (Min 300px)

- **Method**: `POST`
- **URL**: `/api/v1/uploads/profile-image`
- **Form Field**: `image` (Single file, max 5MB)

### Success Response (`200 OK`)
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Files uploaded successfully",
  "data": [
    {
      "url": "/uploads/1724075200000-987654321.png",
      "key": "1724075200000-987654321.png",
      "originalname": "avatar.png",
      "size": 425100,
      "mimetype": "image/png",
      "dimensions": {
        "width": 500,
        "height": 500
      },
      "aspectRatio": "1:1",
      "qualityScore": 75
    }
  ]
}
```

---

## 3. Upload Property Videos

- **Method**: `POST`
- **URL**: `/api/v1/uploads/property-videos`
- **Form Field**: `videos` (Array of MP4 files, up to 5 files)

---

## 4. Upload Documents / Floorplans

- **Method**: `POST`
- **URL**: `/api/v1/uploads/documents`
- **Form Field**: `documents` (PDF / JPEG / PNG files, up to 5 files)

---

## 5. Upload Project Brochures

- **Method**: `POST`
- **URL**: `/api/v1/uploads/brochures`
- **Form Field**: `brochures` (PDF / JPEG / PNG / WebP files, up to 5 files)
