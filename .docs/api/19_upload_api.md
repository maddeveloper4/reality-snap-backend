# 📤 Upload API & Quality Gate Specification

The **Upload API** handles multipart file uploads for property listing photos, 4K property videos, architectural floorplans, legal verification documents, project brochures, and user avatars with **Magic-Number MIME verification**, **Automated 1080p Image Quality Gate Inspection**, **Competitor & Stock Watermark Detection Filters**, **Direct Cloud Presigned Upload URLs**, **Storage Cleanup / File Deletion**, and **Cryptographic SHA-256 Checksum Hashing**.

---

## 📌 Base Endpoints: `/api/v1/uploads` & `/api/v1/upload`

- **Authentication**: Bearer Token required (`Authorization: Bearer <token>`)
- **Rate Limit**: Write Rate Limiter (30 requests/minute)
- **Content-Type**: `multipart/form-data` or `application/json` (for presigned URLs & file deletion)

---

## 🛡️ Image Quality Gate & Watermark Inspection Rules

| Upload Type | Endpoint | Min Dimension | Allowed Formats | Quality Bar & Watermark Enforcement |
|:------------|:---------|:-------------:|:---------------:|:------------------------------------|
| **Property Photos** | `POST /uploads/property-images` | **1080px** | JPEG, PNG, WebP | Rejects low-res (<1080px), distorted photos, and competitor/stock watermarks (99acres, MagicBricks, Shutterstock) |
| **Profile Avatar** | `POST /uploads/profile-image` | **300px** | JPEG, PNG, WebP | Square/portrait avatar validation |
| **Floorplans / Docs**| `POST /uploads/documents` | **400px** | PDF, JPEG, PNG | Supports legal PDFs and floorplans |
| **Project Brochures**| `POST /uploads/brochures` | **400px** | PDF, JPEG, PNG, WebP | High-res marketing collateral |
| **Property Videos** | `POST /uploads/property-videos` | — | MP4 (H.264) | Max 50MB per file via multipart, up to 500MB via presigned URL |
| **Presigned URL** | `POST /uploads/presigned-url` | — | JSON Request | Direct-to-S3 signed PUT upload URL with 15-min expiry |
| **Secure Legal Doc** | `POST /uploads/document-secure` | — | PDF, JPEG, PNG | Computes cryptographic SHA-256 checksum and categorization metadata |
| **Delete File** | `DELETE /uploads/:key` or `DELETE /uploads` | — | Key parameter | Safely deletes media asset from S3/Disk with path traversal protection |

---

## 📡 Endpoints Specification

### 1. Upload Property Images (High-Resolution 1080p+ & Watermark Filter)

Uploads up to 20 listing photos simultaneously. Inspects image binary headers, enforces a minimum 1080p quality bar, runs automated watermark detection, and returns enriched dimensions, quality score, and SHA-256 hash.

- **Method**: `POST`
- **URL**: `/api/v1/uploads/property-images`
- **Form Field**: `images` (Array of files, up to 20 files, max 10MB per file)

#### Success Response (`200 OK`)
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Files uploaded successfully",
  "data": [
    {
      "url": "https://cdn.realitysnap.com/uploads/1724075100000-123456789.jpg",
      "key": "uploads/1724075100000-123456789.jpg",
      "originalname": "living-room-1080p.jpg",
      "size": 1845230,
      "mimetype": "image/jpeg",
      "sha256": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
      "dimensions": {
        "width": 1920,
        "height": 1080
      },
      "aspectRatio": "16:9",
      "qualityScore": 85,
      "isWatermarked": false
    }
  ]
}
```

#### Watermark / Low-Res Rejection Response (`400 Bad Request`)
```json
{
  "success": false,
  "statusCode": 400,
  "message": "Image quality bar rejected 'photo.jpg': Image contains competitor or stock watermark overlay ('99acres'). Please upload clean, unwatermarked listing photos."
}
```

---

### 2. Direct Cloud Presigned Upload URL Generator (`POST /api/v1/uploads/presigned-url`)

Generates a secure S3 / CloudFront presigned PUT URL allowing clients to upload massive video files (up to 500MB) directly to AWS S3 without server buffering.

- **Method**: `POST`
- **URL**: `/api/v1/uploads/presigned-url`
- **Request Body**:
```json
{
  "filename": "drone-aerial-walkthrough-4k.mp4",
  "contentType": "video/mp4",
  "targetFolder": "property-videos",
  "fileSize": 104857600
}
```

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Presigned upload URL generated successfully",
  "data": {
    "uploadUrl": "https://reality-snap-bucket.s3.ap-south-1.amazonaws.com/uploads/property-videos/1724075100000-123456789.mp4?AWSAccessKeyId=...",
    "key": "uploads/property-videos/1724075100000-123456789.mp4",
    "publicUrl": "https://cdn.realitysnap.com/uploads/property-videos/1724075100000-123456789.mp4",
    "expiresInSeconds": 900,
    "method": "PUT",
    "headers": {
      "Content-Type": "video/mp4"
    }
  }
}
```

---

### 3. Upload Secure Legal Document (`POST /api/v1/uploads/document-secure`)

Uploads and verifies sensitive legal documentation (RERA Certificates, Title Deeds, Occupancy Certificates, Building Plans) with cryptographic SHA-256 integrity verification.

- **Method**: `POST`
- **URL**: `/api/v1/uploads/document-secure`
- **Form Fields**:
  - `document`: File (PDF, JPEG, PNG, max 20MB)
  - `category`: `rera_certificate` | `title_deed` | `property_tax_receipt` | `occupancy_certificate` | `building_plan` | `noc_certificate` | `general`
  - `documentType`: string (e.g. `RERA Master Layout Plan`)
  - `notes`: string (optional)

#### Response `201 Created`
```json
{
  "success": true,
  "statusCode": 201,
  "message": "Secure document uploaded and verified successfully",
  "data": {
    "url": "https://cdn.realitysnap.com/uploads/1724075100000-987654321.pdf",
    "key": "uploads/1724075100000-987654321.pdf",
    "originalname": "rera_approval_certificate.pdf",
    "size": 524288,
    "mimetype": "application/pdf",
    "category": "rera_certificate",
    "documentType": "RERA Master Layout Plan",
    "notes": "Verified official certificate",
    "sha256Checksum": "a1b2c3d4e5f67890123456789abcdef0123456789abcdef0123456789abcdef0",
    "verifiedIntegrity": true,
    "uploadedAt": "2026-08-20T11:45:00.000Z"
  }
}
```

---

### 4. Delete Uploaded File Asset (`DELETE /api/v1/uploads/:key` or `DELETE /api/v1/uploads`)

Safely deletes an uploaded image, video, or document from S3 cloud bucket or local disk storage with strict path traversal prevention.

- **Method**: `DELETE`
- **URL**: `/api/v1/uploads/:key` or `/api/v1/uploads` (with body `{ "key": "..." }`)

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "File deleted successfully from cloud storage",
  "data": {
    "key": "uploads/1724075100000-123456789.jpg"
  }
}
```
