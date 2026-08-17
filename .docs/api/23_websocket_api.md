# ⚡ WebSocket API Gateway Specification

The WebSocket API utilizes Socket.io v4 for real-time bidirectional communication covering chat, live auction bids, and instant push notifications.

---

## 📌 Gateway Configuration

- **Path**: `/socket.io`
- **Transport**: `websocket`, `polling`
- **Authentication**: JWT token passed in `auth: { token }` or `Authorization: Bearer <token>` header.

---

## 📡 Socket Rooms & Namespace Architecture

Upon successful connection, the server automatically assigns sockets to private user rooms:
- **User Notification Room**: `user:<userId>`
- **Live Auction Room**: `auction:<auctionId>`
- **Chat Conversation Room**: `chat:<conversationId>`

---

## 📥 Inbound Client Events (Client -> Server)

### 1. Join Auction Room
- **Event**: `auction:join`
- **Payload**:
  ```json
  { "auctionId": "650000000000000000000008" }
  ```

### 2. Leave Auction Room
- **Event**: `auction:leave`
- **Payload**:
  ```json
  { "auctionId": "650000000000000000000008" }
  ```

---

## 📤 Outbound Server Events (Server -> Client)

### 1. Real-time New Bid Broadcast
- **Event**: `auction:new_bid`
- **Room**: `auction:<auctionId>`
- **Payload**:
  ```json
  {
    "auctionId": "650000000000000000000008",
    "bidAmount": 575000,
    "bidderId": "650000000000000000000001",
    "bidderName": "Jane D.",
    "timestamp": "2026-08-12T19:30:00.000Z"
  }
  ```

### 2. In-App Direct User Notification
- **Event**: `notification:new`
- **Room**: `user:<userId>`
- **Payload**:
  ```json
  {
    "id": "notif_12345",
    "title": "Outbid Alert!",
    "message": "You were outbid on Property #2. Current high bid is $575,000.",
    "type": "auction_outbid",
    "timestamp": "2026-08-12T19:30:01.000Z"
  }
  ```
