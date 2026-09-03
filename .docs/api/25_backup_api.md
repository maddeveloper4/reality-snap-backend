# 💾 Database Backup & Disaster Recovery API Specification

The **Backup & Disaster Recovery API** provides production-grade database snapshot management, scheduled automated backups, on-demand manual triggers, cloud and local storage synchronization, cryptographic checksum verification, pre-signed download URL generation, direct archive streaming, and point-in-time restoration capabilities for the Reality Snap MongoDB database.

---

## 📌 Base Endpoints
- Primary Path: `/api/v1/admin/backups`
- Parity Alias: `/api/v1/backups`

### 🔐 Authorization & Access Control
- **Strict Role Requirement**: All backup and restoration operations are strictly restricted to users with the `admin` role.
- **Header**:
  ```http
  Authorization: Bearer <admin_jwt_token>
  ```
- **Automated Background Job**: Nightly database snapshots are automated via `node-cron` scheduled jobs (`0 2 * * *` at 02:00 UTC) which populate this audit trail.

---

## 📡 Endpoints Specification

### 1. List Backups and Storage Metrics
Retrieves all recorded database backup archives, sorted by creation date descending, alongside disk metrics, cloud storage driver status, and aggregate size statistics.

- **Method**: `GET`
- **Path**: `/api/v1/admin/backups` (or `/api/v1/backups`)
- **Authentication**: Bearer Token (`admin` only)
- **Query Parameters**:
  - `env` (*optional*, `string`): Filter backups by environment (`production`, `development`, `test`)

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Backups list and metrics retrieved",
  "data": {
    "metrics": {
      "totalBackups": 14,
      "totalSizeBytes": 524288000,
      "totalSizeFormatted": "500.00 MB",
      "storageDriver": "s3",
      "latestBackupDate": "2026-09-03T02:00:00.000Z"
    },
    "backups": [
      {
        "_id": "650000000000000000000099",
        "filename": "reality_snap_backup_2026_09_03_020000.tar.gz",
        "fileSizeBytes": 37482910,
        "fileSizeFormatted": "35.75 MB",
        "checksumSha256": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
        "triggeredBy": "scheduled",
        "status": "completed",
        "environment": "production",
        "storageDriver": "s3",
        "storageKey": "backups/reality_snap_backup_2026_09_03_020000.tar.gz",
        "collectionsCount": 24,
        "totalDocuments": 154200,
        "createdAt": "2026-09-03T02:00:00.000Z",
        "completedAt": "2026-09-03T02:02:15.000Z"
      }
    ]
  }
}
```

---

### 2. Trigger Manual Database Backup
Immediately triggers a database backup routine. Executes `mongodump`, streams the snapshot into a compressed gzip tarball archive, calculates SHA-256 integrity checksum, persists to the configured storage driver (AWS S3 or local directory), and records metadata.

- **Method**: `POST`
- **Path**: `/api/v1/admin/backups/run` (alias `POST /api/v1/admin/backups`)
- **Authentication**: Bearer Token (`admin` only)
- **Headers**:
  ```http
  Authorization: Bearer <admin_token>
  Content-Type: application/json
  ```
- **Request Body**: None required.

#### Response `201 Created`
```json
{
  "success": true,
  "statusCode": 201,
  "message": "Database backup completed successfully",
  "data": {
    "_id": "650000000000000000000100",
    "filename": "reality_snap_backup_manual_2026_09_03_123000.tar.gz",
    "fileSizeBytes": 38102400,
    "fileSizeFormatted": "36.34 MB",
    "checksumSha256": "4b227777d4dd1fc61c6f884f48641d02b4d121d3fd328cb08b5531fcacdabf8a",
    "triggeredBy": "manual",
    "triggeredByUserId": "650000000000000000000001",
    "status": "completed",
    "environment": "production",
    "storageDriver": "s3",
    "storageKey": "backups/reality_snap_backup_manual_2026_09_03_123000.tar.gz",
    "collectionsCount": 24,
    "createdAt": "2026-09-03T12:30:00.000Z",
    "completedAt": "2026-09-03T12:31:45.000Z"
  }
}
```

---

### 3. Get Backup Details
Fetches detailed metadata, storage metrics, checksum, and collection stats for a specific backup record.

- **Method**: `GET`
- **Path**: `/api/v1/admin/backups/:id`
- **Authentication**: Bearer Token (`admin` only)

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Backup details retrieved",
  "data": {
    "_id": "650000000000000000000099",
    "filename": "reality_snap_backup_2026_09_03_020000.tar.gz",
    "fileSizeBytes": 37482910,
    "checksumSha256": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
    "triggeredBy": "scheduled",
    "status": "completed",
    "environment": "production",
    "storageDriver": "s3",
    "storageKey": "backups/reality_snap_backup_2026_09_03_020000.tar.gz",
    "collectionsCount": 24,
    "totalDocuments": 154200,
    "createdAt": "2026-09-03T02:00:00.000Z",
    "completedAt": "2026-09-03T02:02:15.000Z"
  }
}
```

---

### 4. Generate Pre-signed Download URL
Generates a cryptographically signed, expiring URL (default TTL: 15 minutes) allowing an administrator to download the backup archive directly from cloud storage without routing heavy binary traffic through the API server.

- **Method**: `GET`
- **Path**: `/api/v1/admin/backups/:id/download`
- **Authentication**: Bearer Token (`admin` only)

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Download URL generated successfully",
  "data": {
    "backupId": "650000000000000000000099",
    "filename": "reality_snap_backup_2026_09_03_020000.tar.gz",
    "downloadUrl": "https://reality-snap-backups.s3.ap-south-1.amazonaws.com/backups/reality_snap_backup_2026_09_03_020000.tar.gz?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Expires=900...",
    "expiresInSeconds": 900
  }
}
```

---

### 5. Download Backup Archive File (Direct Stream)
Streams the `.tar.gz` archive directly from disk/storage driver with `Content-Disposition: attachment; filename=...`.

- **Method**: `GET`
- **Path**: `/api/v1/admin/backups/:id/download-file`
- **Authentication**: Bearer Token (`admin` only)
- **Response**: Binary stream (`application/gzip` or `application/octet-stream`)

---

### 6. Restore Database from Backup
Validates archive integrity against stored SHA-256 checksum and executes `mongorestore` to reconstruct collections and indexes from the specified archive snapshot.

> [!CAUTION]
> This is a high-impact administrative operation that replaces or merges active MongoDB data. It is audited and logged with IP, admin identity, and timestamp.

- **Method**: `POST`
- **Path**: `/api/v1/admin/backups/:id/restore`
- **Authentication**: Bearer Token (`admin` only)
- **Request Body**: None required.

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Database restoration completed successfully",
  "data": {
    "backupId": "650000000000000000000099",
    "restoredAt": "2026-09-03T12:35:10.000Z",
    "collectionsRestored": 24,
    "status": "success",
    "executedBy": "650000000000000000000001"
  }
}
```

---

### 7. Delete Backup Archive
Permanently removes the backup gzip file from local filesystem or AWS S3 bucket and deletes the corresponding database audit record.

- **Method**: `DELETE`
- **Path**: `/api/v1/admin/backups/:id`
- **Authentication**: Bearer Token (`admin` only)

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Backup archive and database record deleted successfully"
}
```
