# 🔨 Auction API Specification

The Auction API manages property bidding events, participant registrations with verified deposit transaction records, live bid submissions, document attachments, automated PDF brochure generation, and lifecycle state transitions (`upcoming`, `active`, `completed`, `cancelled`).

---

## 📌 Base Endpoint: `/api/v1/auctions`

---

## 📡 Endpoints

### 1. List Property Auctions (`GET /api/v1/auctions`)
- **Authentication**: None (Public)
- **Caching**: 60s TTL (`auction:list`)
- **Query Parameters**:
  - `status` *(enum, optional)*: `upcoming` | `active` | `completed` | `cancelled`
  - `property` *(string, ObjectId, optional)*
  - `page` *(number, default: 1)*
  - `limit` *(number, default: 10)*

---

### 2. Create Auction Listing (`POST /api/v1/auctions`)
- **Authentication**: `Bearer <token>` (Property Owner or Admin only)
- **Validation**:
  - `property` *(string, ObjectId, required)* - User must own the property listing (unless Admin).
  - `title` *(string, 5-150 chars, required)*
  - `startingBid` *(number, positive, required)*
  - `reservePrice` *(number, positive, optional)*
  - `minBidIncrement` *(number, min 100, required)*
  - `startTime` *(date, required)*
  - `endTime` *(date, required, must be > startTime)*
  - `terms`, `brochureUrl`, `images` *(optional)*
  - `documents` *(array of objects, optional)*:
    - `name` *(string, required)*
    - `url` *(string, URL, required)*
    - `category` *(enum: `auction_notice` | `property_details` | `sale_terms` | `emd_details` | `title_report` | `other`, default: `other`)*
- **Lifecycle & Business Rules**:
  - Automatically transitions property status to `'in-auction'`.
  - Rejects creation if property is currently marked as `sold` or `rented`.
  - Rejects creation if an active or upcoming auction already exists for the property.
  - Auto-derives auction status as `active` if current time is within `[startTime, endTime]`, otherwise `upcoming`.

---

### 3. Get My Auctions (`GET /api/v1/auctions/my-auctions`)
- **Authentication**: `Bearer <token>` (Property Owner / Seller or Admin)
- **Description**: Returns all live, upcoming, and past auction listings for properties owned by the authenticated user.
- **Response `200 OK`**:
  ```json
  {
    "success": true,
    "statusCode": 200,
    "message": "My auctions retrieved",
    "data": [
      {
        "_id": "650000000000000000000008",
        "title": "Prime Commercial Land Auction - Gachibowli",
        "startingBid": 25000000,
        "reservePrice": 30000000,
        "currentHighestBid": 25500000,
        "status": "active",
        "startTime": "2026-08-19T06:27:33.568Z",
        "endTime": "2026-08-25T18:00:00.000Z",
        "property": {
          "_id": "650000000000000000000002",
          "title": "Luxury Villa in Jubilee Hills",
          "price": 35000000,
          "status": "in-auction"
        }
      }
    ]
  }
  ```

---

### 4. Download Auction Brochure PDF (`GET /api/v1/auctions/:id/brochure`)
- **Authentication**: None (Public)
- **Description**: Dynamically generates and downloads an official PDF brochure (`application/pdf`) formatted with auction bidding rules, timings, reserve pricing, property specifications, amenities, EMD instructions, legal disclaimers, and attached documents.
- **Response Headers**:
  - `Content-Type`: `application/pdf`
  - `Content-Disposition`: `attachment; filename="<title>_auction_brochure.pdf"`

---

### 5. Attach Document to Auction (`POST /api/v1/auctions/:id/documents`)
- **Authentication**: `Bearer <token>` (Property Owner or Admin only)
- **Request Body**:
  ```json
  {
    "name": "Official Auction Notice 2026",
    "url": "https://cdn.realitysnap.com/auctions/notice.pdf",
    "category": "auction_notice"
  }
  ```
- **Categories**: `auction_notice`, `property_details`, `sale_terms`, `emd_details`, `title_report`, `other`.
- **Response `201 Created`**:
  ```json
  {
    "success": true,
    "statusCode": 201,
    "message": "Document attached to auction successfully",
    "data": {
      "_id": "650000000000000000000099",
      "name": "Official Auction Notice 2026",
      "url": "https://cdn.realitysnap.com/auctions/notice.pdf",
      "category": "auction_notice",
      "uploadedAt": "2026-08-20T10:00:00.000Z"
    }
  }
  ```

---

### 6. Delete Auction Document (`DELETE /api/v1/auctions/:id/documents/:docId`)
- **Authentication**: `Bearer <token>` (Property Owner or Admin only)
- **Response `200 OK`**:
  ```json
  {
    "success": true,
    "statusCode": 200,
    "message": "Auction document removed successfully"
  }
  ```

---

### 7. Register for Auction (`POST /api/v1/auctions/:id/register`)
- **Authentication**: `Bearer <token>` (Required)
- **Request Body (Optional)**:
  ```json
  {
    "depositTransactionId": "650000000000000000000024"
  }
  ```
- **Deposit Verification Logic**:
  - If `depositTransactionId` is provided, the server verifies that a successful `Transaction` record exists for the user (`status: 'success'`).
  - If verified, the registration is immediately set to `depositPaid: true, status: 'approved'`.
  - If no transaction ID is supplied, registration is created with `depositPaid: false, status: 'pending'`.
  - If an invalid or unverified transaction ID is supplied, the server rejects the request with `400 Bad Request`.

---

### 8. Place Live Bid (`POST /api/v1/auctions/:id/bid`)
- **Authentication**: `Bearer <token>` (Requires approved registration: `status: 'approved'`)
- **Validation**:
  - `bidAmount` *(number, required, must be >= currentHighestBid + minBidIncrement)*
- **Concurrency**: Handled atomically via MongoDB conditional queries to prevent concurrent race conditions. Broadcasts `auction:new_bid` event via Socket.IO.
- **Outbid Email Alert**: Automatically dispatches a branded high-urgency HTML email (`getAuctionOutbidEmail`) to the previous highest bidder with formatted INR currency and direct counter-bid CTA.


---

### 9. Get Auction Details (`GET /api/v1/auctions/:id`)
- **Authentication**: None (Public)
- **Caching**: 30s TTL (`auction:detail`)

---

### 10. Update Auction Listing (`PUT /api/v1/auctions/:id`)
- **Authentication**: `Bearer <token>` (Property Owner or Admin only)
- **Validation**:
  - `title`, `startingBid`, `reservePrice`, `minBidIncrement`, `startTime`, `endTime`, `terms`, `brochureUrl`, `images`, `documents`, `status`
- **Guard Rules**:
  - Closed auctions (`completed` or `cancelled`) cannot be modified.
  - If bids have already been placed, `startingBid` cannot be altered and `reservePrice` cannot be lowered below the current highest bid.
  - If an auction is transitioned to `cancelled`, property status reverts to `'available'` automatically if no other active auctions exist.

---

### 11. EMD Escrow & Verified Bidder Management

#### 11.1. Lock EMD Escrow Deposit (`POST /api/v1/auctions/:id/emd/lock` & `POST /api/v1/auctions/:id/lock-emd`)
- **Authentication**: `Bearer <token>` (Authenticated User)
- **Request Body (`lockEmdSchema`)**:
  ```json
  {
    "depositAmount": 500000,
    "depositTransactionId": "txn_emd_lock_12345"
  }
  ```

#### 11.2. Get My Registration & Bidder Badge (`GET /api/v1/auctions/:id/my-registration`)
- **Authentication**: `Bearer <token>` (Authenticated)

#### 11.3. List Auction Registrations (`GET /api/v1/auctions/:id/registrations`)
- **Authentication**: `Bearer <token>` (Property Owner or Admin only)

#### 11.4. Settle Escrow Refund / Release (`POST /api/v1/auctions/:id/emd/settle/:registrationId` & `POST /api/v1/auctions/:id/registrations/:registrationId/settle`)
- **Authentication**: `Bearer <token>` (Property Owner or Admin only)
- **Request Body (`settleEscrowSchema`)**:
  ```json
  {
    "decision": "refund",
    "refundTransactionId": "txn_settle_refund_99887"
  }
  ```

---

### 12. Won Auctions (`GET /api/v1/auctions/won`)
Retrieves all property auctions successfully won by the authenticated bidder.

- **Method**: `GET`
- **Path**: `/api/v1/auctions/won`
- **Authentication**: `Bearer <token>` (Required)

---

### 13. Top Auction Lending Banks Aggregation (`GET /api/v1/auctions/top-banks`)
Aggregates and ranks institutional banking partners offering SARFAESI and distressed asset auction loan underwriting.

- **Method**: `GET`
- **Path**: `/api/v1/auctions/top-banks`
- **Authentication**: None (Public)
- **Caching**: 120s TTL (`auction:top-banks`)
- **Query Parameters**:
  - `limit` (*optional*, `number`, default `20`)
  - `status` (*optional*, `enum`): `upcoming` | `active` | `completed` | `cancelled` | `all`

---

### 14. Complete Auction (`PATCH` / `POST /api/v1/auctions/:id/complete`)
Completes a live auction event, determines and records the final winning bidder, and settles reserve price thresholds.

- **Method**: `PATCH` / `POST`
- **Path**: `/api/v1/auctions/:id/complete`
- **Authentication**: `Bearer <token>` (Auction Owner or Admin)

---

### 15. Inquire on Auction Property (`POST /api/v1/auctions/:id/inquire`)
Submits a prospective buyer lead inquiry specifically for an auction listing.

- **Method**: `POST`
- **Path**: `/api/v1/auctions/:id/inquire`
- **Authentication**: Optional (Guest or Authenticated)
- **Request Body**:
  ```json
  {
    "name": "Vikram Seth",
    "email": "vikram.seth@example.com",
    "phone": "+919876543212",
    "message": "Inquiry regarding SARFAESI legal clearances and physical possession timeline."
  }
  ```

