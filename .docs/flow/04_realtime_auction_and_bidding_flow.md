# 🔨 Real-time Auction & Bidding Flow

This document details live property bidding events, participant socket room synchronization, bid validation rules, reserve price evaluation, and winner settlement workflows.

---

## ⚡ Live Bidding Sequence Flow

```mermaid
sequenceDiagram
    autonumber
    actor BidderA as Bidder A (Socket Client)
    actor BidderB as Bidder B (Socket Client)
    participant Gateway as Socket.io Gateway
    participant Server as Auction Controller & Service
    participant DB as MongoDB (Auction Model)
    participant Redis as Redis PubSub / Cache

    BidderA->>Gateway: Event `auction:join` { auctionId: "A1" }
    Gateway->>Gateway: Join socket room `auction:A1`
    BidderB->>Gateway: Event `auction:join` { auctionId: "A1" }
    Gateway->>Gateway: Join socket room `auction:A1`

    BidderA->>Server: POST /api/v1/auctions/A1/bid { bidAmount: 600000 }
    Server->>DB: Fetch auction details & verify status == 'active'
    Server->>Server: Validate bidAmount > currentBid + minIncrement
    Server->>DB: Push new bid, update currentBid & highestBidderId
    Server->>Gateway: Call emitAuctionBid("A1", bidPayload)
    Gateway-->>BidderA: Broadcast event `auction:new_bid` { currentBid: 600000 }
    Gateway-->>BidderB: Broadcast event `auction:new_bid` { currentBid: 600000 }
    Gateway-->>BidderB: Emit user notification `notification:new` (You were outbid!)
```

---

## ⏲️ Auction Lifecycle State Machine

```mermaid
stateDiagram-v2
    [*] --> Scheduled: Auction created by seller
    Scheduled --> Active: Start Time reached (Cron Job)
    Active --> Extended: Bid placed within last 5 mins (Timer Auto-Extension)
    Extended --> Active: Timer reset by 5 minutes
    Active --> ReserveMet: Current Bid >= Reserve Price
    Active --> Ended: End Time reached
    ReserveMet --> ClosedWon: Highest bidder awarded property
    Active --> ClosedUnmet: End Time reached without meeting Reserve Price
    ClosedWon --> [*]
    ClosedUnmet --> [*]
```
