# Backend Auction, EMD Escrow & Live Bidding Lifecycle E2E Test Report

## Test Environment

* **Backend framework**: Express 4.19.2 (Node.js 20.x, TypeScript 5.4.5)
* **Test framework**: Jest 30.4.2 & Supertest 7.2.2 with `ts-jest`
* **Database**: MongoDB 6.0 (via `mongodb-memory-server` / `TestMongoContainer` fallback, Mongoose 8.4.0)
* **Environment**: Local Test Runner (`testEnvironment: 'node'`)
* **Branch**: `feature/bugs`
* **Commit**: `276dc7b`

---

## Workflow Tested

```text
Register Property Owner & Multiple Bidders
  ↓
Create Property Listing under Owner
  ↓
Create Auction Listing (Property Automatically Transitions to 'in-auction')
  ↓
Query Active Auction Catalogue & Auction Details
  ↓
Enforce Eligibility: Reject Bids from Unapproved Bidders (403 Forbidden)
  ↓
Lock EMD Escrow Deposit for Bidders (status: 'approved', escrowStatus: 'held')
  ↓
Verify Bidder Eligibility via /my-registration (isApprovedBidder: true)
  ↓
Submit Ascending Bids (Min Increment Validation, Outbidding Progression)
  ↓
Conclude Auction (Winner Declared, Winning Bid Met Reserve Price)
  ↓
Automatic Property Status Transition to 'sold'
  ↓
Winner Inspects Won Auctions via /api/v1/auctions/won
  ↓
Escrow Settlement for Non-Winning Participant (Refund Flow)
  ↓
Final Database Integrity Verification (Property Marked Sold, Auction Completed)
```

---

## Test Results

| # | Test Name | Endpoint | Expected | Actual | Status |
|---|---|---|---|---|---|
| 1 | Reject auction creation by non-owner buyer | `POST /api/v1/auctions` | 403 Forbidden | 403 Forbidden | **PASS** |
| 2 | Reject auction creation when property does not exist | `POST /api/v1/auctions` | 404 Not Found | 404 Not Found | **PASS** |
| 3 | Create active auction and auto-transition property to `in-auction` | `POST /api/v1/auctions` | 201 Created, property status updated | 201 Created | **PASS** |
| 4 | List auction in active catalogue | `GET /api/v1/auctions?status=active` | 200 OK, matches returned | 200 OK | **PASS** |
| 5 | Retrieve auction details by ID | `GET /api/v1/auctions/:id` | 200 OK, details returned | 200 OK | **PASS** |
| 6 | Reject bid from unapproved / non-EMD bidder | `POST /api/v1/auctions/:id/bid` | 403 Forbidden | 403 Forbidden | **PASS** |
| 7 | Lock EMD escrow deposit for Bidder 1 | `POST /api/v1/auctions/:id/lock-emd` | 200 OK, approved bidder | 200 OK | **PASS** |
| 8 | Lock EMD escrow deposit for Bidder 2 | `POST /api/v1/auctions/:id/lock-emd` | 200 OK, approved bidder | 200 OK | **PASS** |
| 9 | Confirm bidder approval via `/my-registration` | `GET /api/v1/auctions/:id/my-registration` | 200 OK, isApprovedBidder: true | 200 OK | **PASS** |
| 10 | Reject bid below starting bid + min increment | `POST /api/v1/auctions/:id/bid` | 400 Bad Request | 400 Bad Request | **PASS** |
| 11 | Place valid bid for Bidder 1 (₹5.5M) | `POST /api/v1/auctions/:id/bid` | 200 OK, highestBidder updated | 200 OK | **PASS** |
| 12 | Outbid with Bidder 2 (₹6.2M, meeting reserve) | `POST /api/v1/auctions/:id/bid` | 200 OK, highestBidder updated | 200 OK | **PASS** |
| 13 | Reject auction completion by non-owner | `POST /api/v1/auctions/:id/complete` | 403 Forbidden | 403 Forbidden | **PASS** |
| 14 | Complete auction, declare winner, update property to `sold` | `POST /api/v1/auctions/:id/complete` | 200 OK, winner set, property sold | 200 OK | **PASS** |
| 15 | Verify won auction endpoint for Bidder 2 | `GET /api/v1/auctions/won` | 200 OK, auction returned | 200 OK | **PASS** |
| 16 | Reject unauthorized non-owner from settling escrow | `POST /api/v1/auctions/:id/emd/settle/:regId` | 403 Forbidden | 403 Forbidden | **PASS** |
| 17 | Settle escrow for outbid participant (refund) | `POST /api/v1/auctions/:id/emd/settle/:regId` | 200 OK | 200 OK | **PASS** |
| 18 | Reject re-settling an already settled escrow deposit | `POST /api/v1/auctions/:id/emd/settle/:regId` | 400 Bad Request | 400 Bad Request | **PASS** |
| 19 | Reject duplicate EMD escrow locking when already held | `POST /api/v1/auctions/:id/lock-emd` | 400 Bad Request | 400 Bad Request | **PASS** |
| 20 | Reject EMD locking with malformed non-ObjectId parameter | `POST /api/v1/auctions/:id/lock-emd` | 400 or 404 Bad Request | 400 Bad Request | **PASS** |
| 21 | Reject bid amount equal to current highest bid | `POST /api/v1/auctions/:id/bid` | 400 Bad Request | 400 Bad Request | **PASS** |
| 22 | Reject placing new bids on an already completed auction | `POST /api/v1/auctions/:id/bid` | 400 Bad Request | 400 Bad Request | **PASS** |
| 23 | Verify property final state shows status: `sold` | `GET /api/v1/properties/:id` | 200 OK, status: sold | 200 OK | **PASS** |

---

## Endpoint Coverage

| Endpoint | Method | Tested | Positive Cases | Negative Cases | Status |
|---|---|:---:|:---:|:---:|:---:|
| `/api/v1/auctions` | `POST` | Yes | 1 | 2 | **COVERED** |
| `/api/v1/auctions` | `GET` | Yes | 1 | 0 | **COVERED** |
| `/api/v1/auctions/:id` | `GET` | Yes | 1 | 0 | **COVERED** |
| `/api/v1/auctions/:id/lock-emd` | `POST` | Yes | 2 | 2 | **COVERED** |
| `/api/v1/auctions/:id/my-registration` | `GET` | Yes | 1 | 0 | **COVERED** |
| `/api/v1/auctions/:id/bid` | `POST` | Yes | 2 | 4 | **COVERED** |
| `/api/v1/auctions/:id/complete` | `POST` | Yes | 1 | 1 | **COVERED** |
| `/api/v1/auctions/won` | `GET` | Yes | 1 | 0 | **COVERED** |
| `/api/v1/auctions/:id/emd/settle/:regId` | `POST` | Yes | 1 | 2 | **COVERED** |
| `/api/v1/properties/:id` | `GET` | Yes | 1 | 0 | **COVERED** |

---

## Lifecycle Stage Scorecard

| Stage | Result | Notes |
|---|---|---|
| **Auction Initiation** | **PASS** | Validated start/end bounds, reserve price, min increment, and automated property transition to `in-auction`. |
| **EMD Escrow Locking** | **PASS** | Verified that only participants with approved EMD deposits are permitted to bid, duplicate deposits rejected, and malformed IDs handled. |
| **Live Bidding** | **PASS** | Verified minimum increment enforcement, duplicate high-bid rejection, completed auction bid rejection, and state synchronization. |
| **Auction Completion** | **PASS** | Verified owner-only authorization, reserve price validation, winner declaration, and automatic property status transition to `sold`. |
| **Escrow Settlement** | **PASS** | Verified exact escrow refund route `/emd/settle/:registrationId`, non-owner 403 authorization guard, and re-settle 400 rejection. |
| **Database Integrity** | **PASS** | Document state transitions in both `auctions` and `properties` collections verified directly in MongoDB. |

---

## Final Assessment

### **PASS**

All 23 test assertions passed with zero defects or breaking regressions.
