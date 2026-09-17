# 🏡 Property Listing Lifecycle Flow

This document maps out the creation, media upload processing, editing, admin moderation approval queue, publication state transitions (`available`, `sold`, `rented`, `pending`, `in-auction`), active auction locks, and deletion for property listings.

---

## 🔄 Property Lifecycle State Diagram

```mermaid
stateDiagram-v2
    [*] --> Available: User creates listing (expiresAt = now + 45 days)
    Available --> WarningSent: 5 Days to Expiry (Day 40 warning alert)
    WarningSent --> Available: Owner renews listing (POST /:id/renew, +45 days)
    WarningSent --> Expired: 45 Days elapsed (listing-expiry cron retires listing)
    Available --> Expired: 45 Days elapsed (listing-expiry cron retires listing)
    Expired --> Available: Owner renews listing (POST /:id/renew, +45 days)
    Available --> ModerationQueue: Auto-flagged or pending verification
    ModerationQueue --> Available: Admin approves (isVerified = true)
    ModerationQueue --> Rejected: Admin rejects (reports/issues)
    Available --> Updated: Owner edits listing via PUT/PATCH
    Updated --> Available: Changes saved & cache invalidated
    Available --> InAuction: Owner creates Live Auction event
    InAuction --> Sold: Auction concludes with winner & marked as sold
    InAuction --> Available: Auction cancelled or ends without winner
    Available --> Sold: Owner sets status = "sold" (Direct standard purchase)
    Available --> Rented: Owner sets status = "rented" (Standard lease)
    Rented --> Available: Owner toggles status back to available
    Sold --> Available: Owner or Admin reactivates listing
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
    participant AuctionServer as Auction Module (/api/v1/auctions)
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
    Server-->>Owner: HTTP 201 Created { data: propertyDoc, status: "available" }

    Note over Owner,AuctionServer: Step 3: Optional Auction Event Creation
    Owner->>AuctionServer: POST /api/v1/auctions (Attach documents, set starting bid)
    AuctionServer->>Server: Auto-transition property status to "in-auction"
    Server->>Server: Lock standard purchase/rental actions during active auction

    Note over Owner,Server: Step 4: Edit / Update Listing
    Owner->>Server: PUT /api/v1/properties/:id (Full payload) or PATCH /:id (Partial payload)
    Server->>Server: Check ownership (property.owner === req.user.id or role === 'admin')
    Server->>Server: Normalize floor to floorNumber & update DB document
    Server->>Cache: Invalidate propertyList cache
    Server-->>Owner: HTTP 200 OK (Updated property)

    Note over Owner,Admin: Step 5: Admin Oversight & Entity Management
    Admin->>Server: GET /api/v1/admin/entities/properties?page=1&limit=25
    Server-->>Admin: HTTP 200 OK (Populated list with pagination)
    Admin->>Server: PATCH /api/v1/admin/properties/:id/verify { isVerified: true }
    Server-->>Admin: HTTP 200 OK (Property Verified)

    Note over Owner,Server: Step 6: Deletion
    Owner->>Server: DELETE /api/v1/properties/:id
    Server->>Server: Check ownership & delete from DB
    Server->>Cache: Invalidate propertyList cache
    Server-->>Owner: HTTP 200 OK (Deleted successfully)
```
