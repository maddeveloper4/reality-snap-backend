# 🔨 Real-time Auction & Bidding Flow

This document details live property bidding events, participant socket room synchronization, bid validation rules, EMD escrow locking, document attachments, PDF brochure generation, reserve price evaluation, and winner settlement workflows.

---

## ⚡ Live Bidding Sequence Flow

```mermaid
sequenceDiagram
    autonumber
    actor Owner as Property Owner (Seller)
    actor BidderA as Bidder A (Socket Client)
    actor BidderB as Bidder B (Socket Client)
    participant Gateway as Socket.io Gateway
    participant Server as Auction Controller & Service
    participant DB as MongoDB (Auction & Property)
    participant Redis as Redis PubSub / Cache

    Note over Owner,Server: Step 1: Auction Creation & Document Attachment
    Owner->>Server: POST /api/v1/auctions (Attach Notice, Title Report, EMD rules)
    Server->>DB: Create Auction document & set Property.status = "in-auction"
    Server-->>Owner: HTTP 201 Created (Auction created)

    Note over BidderA,Server: Step 2: Brochure Download & EMD Escrow Lock
    BidderA->>Server: GET /api/v1/auctions/:id/brochure (Download PDF Brochure)
    Server-->>BidderA: HTTP 200 OK (Official PDF Brochure binary stream)
    BidderA->>Server: POST /api/v1/auctions/:id/emd/lock { depositAmount: 500000 }
    Server->>DB: Lock registration escrowStatus = "held", status = "approved"
    Server-->>BidderA: HTTP 200 OK (Bidder Badge & Live Access Approved)

    Note over BidderA,Gateway: Step 3: Real-Time Live Bidding
    BidderA->>Gateway: Event `auction:join` { auctionId: "A1" }
    Gateway->>Gateway: Join socket room `auction:A1`
    BidderB->>Gateway: Event `auction:join` { auctionId: "A1" }
    Gateway->>Gateway: Join socket room `auction:A1`

    BidderA->>Server: POST /api/v1/auctions/A1/bid { bidAmount: 25500000 }
    Server->>DB: Fetch auction details & verify status == 'active'
    Server->>Server: Validate bidAmount >= currentHighestBid + minBidIncrement
    Server->>DB: Atomically update currentHighestBid & highestBidder
    Server->>Gateway: Call emitAuctionBid("A1", bidPayload)
    Gateway-->>BidderA: Broadcast event `auction:new_bid` { currentHighestBid: 25500000 }
    Gateway-->>BidderB: Broadcast event `auction:new_bid` { currentHighestBid: 25500000 }
    Gateway-->>BidderB: Emit user notification `notification:new` (You have been outbid!)
```

---

## ⏲️ Auction Lifecycle State Machine

```mermaid
stateDiagram-v2
    [*] --> Scheduled: Auction created by seller (Property becomes 'in-auction')
    Scheduled --> Active: Start Time reached (or auto-activated)
    Active --> Extended: Bid placed in closing minutes (Timer Auto-Extension)
    Extended --> Active: Timer reset
    Active --> ReserveMet: Current Bid >= Reserve Price
    Active --> Ended: End Time reached
    ReserveMet --> ClosedWon: Highest bidder declared winner -> Owner marks Property as 'sold'
    Active --> ClosedUnmet: End Time reached without meeting Reserve Price -> Property returns to 'available'
    Scheduled --> Cancelled: Owner cancels auction -> Property returns to 'available'
    Active --> Cancelled: Owner cancels live auction -> Property returns to 'available'
    ClosedWon --> [*]
    ClosedUnmet --> [*]
    Cancelled --> [*]
```
