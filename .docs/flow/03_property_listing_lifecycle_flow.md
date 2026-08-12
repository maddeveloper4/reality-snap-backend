# 🏡 Property Listing Lifecycle Flow

This document maps out the creation, media upload processing, admin moderation approval queue, publication state transitions, and background expiration sweeping for property listings.

---

## 🔄 Property Lifecycle State Diagram

```mermaid
stateDiagram-v2
    [*] --> Draft: User creates listing draft
    Draft --> ModerationPending: User submits listing for review
    ModerationPending --> Published: Admin approves listing
    ModerationPending --> Rejected: Admin rejects listing (with reason)
    Rejected --> Draft: User edits & updates property details
    Published --> Featured: Seller purchases featured promotion
    Featured --> Published: Promotion period expires
    Published --> Expired: 90 Days listing expiration job
    Published --> Archived: User deletes listing
    Expired --> Published: Seller renews listing
    Archived --> [*]
```

---

## 📽️ Submission & Media Upload Pipeline Sequence

```mermaid
sequenceDiagram
    autonumber
    actor Seller
    participant Server as Server API
    participant Multer as Multer Storage Middleware
    participant Admin as Admin Moderation Queue
    participant Cache as Redis Cache

    Seller->>Server: POST /api/v1/uploads/image (Multipart files)
    Server->>Multer: Process & save images to /uploads directory
    Multer-->>Server: Return file paths & metadata
    Server-->>Seller: HTTP 201 Created { imageUrls: [...] }

    Seller->>Server: POST /api/v1/properties (Body with imageUrls)
    Server->>Server: Validate schema with Zod & set status = "pending"
    Server->>Admin: Add listing to Moderation Queue
    Server-->>Seller: HTTP 201 Created (Pending Verification)

    Admin->>Server: PATCH /api/v1/admin/properties/:id/verify { isVerified: true }
    Server->>Server: Update status to "published"
    Server->>Cache: Invalidate property list cache tags (`property:list`)
    Server-->>Admin: HTTP 200 OK (Listing Published)
```
