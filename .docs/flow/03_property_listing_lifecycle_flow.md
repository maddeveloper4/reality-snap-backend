# 🏡 Property Listing Lifecycle Flow

This document maps out the creation, media upload processing, editing, admin moderation approval queue, publication state transitions, and deletion for property listings.

---

## 🔄 Property Lifecycle State Diagram

```mermaid
stateDiagram-v2
    [*] --> Available: User (Buyer/Owner/Agent/Builder) creates listing
    Available --> ModerationQueue: Auto-flagged or pending verification
    ModerationQueue --> Available: Admin approves (isVerified = true)
    ModerationQueue --> Rejected: Admin rejects (reports/issues)
    Available --> Updated: Owner edits listing via PUT/PATCH
    Updated --> Available: Changes saved & cache invalidated
    Available --> Sold: Owner sets status = "sold"
    Available --> Rented: Owner sets status = "rented"
    Available --> Featured: Owner purchases Tier Upgrade
    Featured --> Available: Upgrade period completes
    Available --> Deleted: Owner or Admin deletes listing
    Deleted --> [*]
```

---

## 📽️ Submission, Modification & Media Pipeline Sequence

```mermaid
sequenceDiagram
    autonumber
    actor Owner as User / Owner / Buyer
    participant Server as Server API (/api/v1/properties)
    participant Upload as Upload API (/api/v1/uploads)
    participant Admin as Admin Panel (/api/v1/admin)
    participant Cache as Redis Cache

    Note over Owner,Server: Step 1: Upload Property Media
    Owner->>Upload: POST /api/v1/uploads/property-images (Images/Videos)
    Upload-->>Owner: HTTP 201 Created { data: [{ url: "...", thumbnailUrl: "..." }] }

    Note over Owner,Server: Step 2: Create Listing
    Owner->>Server: POST /api/v1/properties (Body with features, media, address)
    Server->>Server: Validate schema with Zod & create DB document (Owner = req.user.id)
    Server->>Cache: Invalidate propertyList cache
    Server-->>Owner: HTTP 201 Created { data: propertyDoc }

    Note over Owner,Server: Step 3: Edit / Update Listing
    Owner->>Server: PUT /api/v1/properties/:id (Full payload) or PATCH /:id (Partial payload)
    Server->>Server: Check ownership (property.owner === req.user.id or role === 'admin')
    Server->>Server: Normalize floor to floorNumber & update DB document
    Server->>Cache: Invalidate propertyList cache
    Server-->>Owner: HTTP 200 OK (Updated property)

    Note over Owner,Admin: Step 4: Admin Oversight & Entity Management
    Admin->>Server: GET /api/v1/admin/entities/properties?page=1&limit=25
    Server-->>Admin: HTTP 200 OK (Populated list with pagination)
    Admin->>Server: PATCH /api/v1/admin/properties/:id/verify { isVerified: true }
    Server-->>Admin: HTTP 200 OK (Property Verified)

    Note over Owner,Server: Step 5: Deletion
    Owner->>Server: DELETE /api/v1/properties/:id
    Server->>Server: Check ownership & delete from DB
    Server->>Cache: Invalidate propertyList cache
    Server-->>Owner: HTTP 200 OK (Deleted successfully)
```
