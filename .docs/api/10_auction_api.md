# 🔨 Auction API Specification

The Auction API manages real-time property bidding events, participant registrations, deposit status verification, bid submission, and auction lifecycle state transitions (`upcoming`, `active`, `ended`, `cancelled`).

---

## 📌 Base Endpoint: `/api/v1/auctions`

### 1. List Property Auctions
- **Method**: `GET`
- **Path**: `/api/v1/auctions`
- **Caching**: 60s TTL (`auction:list`)
- **Query Params**: `status`, `propertyId`, `page`, `limit`

---

### 2. Auction Detail & Registration
- `GET /api/v1/auctions/:id`: Retrieve live auction status, current high bid, bid count, reserve price status, and timer.
- `POST /api/v1/auctions/:id/register`: Register user to participate in auction.
- `POST /api/v1/auctions`: Create new auction listing (Admin / Verified Seller).
- `POST /api/v1/auctions/:id/bid`: Place HTTP bid (Also supported via WebSocket).

#### Bid Request Body
```json
{
  "bidAmount": 550000
}
```

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Bid placed successfully",
  "data": {
    "auctionId": "650000000000000000000008",
    "currentBid": 550000,
    "totalBids": 12,
    "highestBidderId": "650000000000000000000001"
  }
}
```
