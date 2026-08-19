# 🔨 Auction API Specification

The Auction API manages property bidding events, participant registrations with verified deposit transaction records, live bid submissions, and lifecycle state transitions (`upcoming`, `active`, `completed`, `cancelled`).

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
  - `property` *(string, ObjectId, required)*
  - `title` *(string, 5-150 chars, required)*
  - `startingBid` *(number, positive, required)*
  - `minBidIncrement` *(number, min 100, required)*
  - `startTime` *(date, required)*
  - `endTime` *(date, required, must be > startTime)*
  - `terms`, `brochureUrl`, `images`, `documents` *(optional)*
- **Behavior**: Auto-derives status as `active` if current time is within `[startTime, endTime]`, otherwise `upcoming`.

---

### 3. Register for Auction (`POST /api/v1/auctions/:id/register`)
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

### 4. Place Live Bid (`POST /api/v1/auctions/:id/bid`)
- **Authentication**: `Bearer <token>` (Requires approved registration: `status: 'approved'`)
- **Validation**:
  - `bidAmount` *(number, required, must be >= currentHighestBid + minBidIncrement)*
- **Concurrency**: Handled atomically via MongoDB conditional queries to prevent concurrent race conditions. Broadcasts `auction:new_bid` event via Socket.IO.

---

### 5. Get Auction Details (`GET /api/v1/auctions/:id`)
- **Authentication**: None (Public)
- **Caching**: 30s TTL (`auction:detail`)

---

### 6. EMD Escrow & Verified Bidder Management

Enables buyers to lock Earnest Money Deposit (EMD) collateral in escrow to obtain approved bidding status, and allows auction owners/admins to manage registrations and settle post-auction refunds.

#### 6.1. Lock EMD Escrow Deposit (`POST /api/v1/auctions/:id/emd/lock`)
- **Authentication**: `Bearer <token>` (Authenticated)
- **Request Body**:
  ```json
  {
    "depositAmount": 3000000,
    "depositTransactionId": "TXN_EMD_LOCK_101"
  }
  ```
- **Response `200 OK`**:
  ```json
  {
    "success": true,
    "statusCode": 200,
    "message": "EMD escrow deposit locked successfully. Bidder eligibility verified.",
    "data": {
      "auction": "650000000000000000000008",
      "user": "650000000000000000000001",
      "depositPaid": true,
      "depositAmount": 3000000,
      "depositTransactionId": "TXN_EMD_LOCK_101",
      "escrowStatus": "held",
      "status": "approved"
    }
  }
  ```

#### 6.2. Get My Registration & Bidder Badge (`GET /api/v1/auctions/:id/my-registration`)
- **Authentication**: `Bearer <token>` (Authenticated)
- **Response `200 OK`**:
  ```json
  {
    "success": true,
    "statusCode": 200,
    "data": {
      "isRegistered": true,
      "isApprovedBidder": true,
      "registration": {
        "depositPaid": true,
        "escrowStatus": "held",
        "status": "approved"
      }
    }
  }
  ```

#### 6.3. List Auction Registrations (`GET /api/v1/auctions/:id/registrations`)
- **Authentication**: `Bearer <token>` (Property Owner or Admin only)

#### 6.4. Settle Escrow Refund / Release (`POST /api/v1/auctions/:id/emd/settle/:registrationId`)
- **Authentication**: `Bearer <token>` (Property Owner or Admin only)
- **Request Body**:
  ```json
  {
    "decision": "refund",
    "refundTransactionId": "REFUND_TXN_888"
  }
  ```
