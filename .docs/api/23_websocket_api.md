# ⚡ WebSocket API Gateway Specification

The WebSocket API utilizes Socket.io v4 for real-time bidirectional communication covering chat, live auction bidding streams, status transitions, and instant user push notifications with role-based and registration-verified room security.

---

## 📌 Gateway Configuration

- **Path**: `/socket.io`
- **Transport Protocols**: `websocket`, `polling`
- **Authentication**: JWT token passed in `socket.handshake.auth.token` or `Authorization: Bearer <token>` header.
- **Connection Security**: Unauthenticated connections or invalid/expired tokens are rejected immediately at the handshake stage.

---

## 📡 Socket Rooms & Security Architecture

Upon successful connection, the server assigns authenticated sockets to appropriate private and public broadcast channels:

| Channel Room | Room Identifier | Security / Access Rules |
| :--- | :--- | :--- |
| **User Direct Notification** | `user:<userId>` | Automatically joined on connect. Strictly scoped to the authenticated user ID. |
| **Live Auction Room** | `auction:<auctionId>` | Restricted: Requires approved `AuctionRegistration` (`status: 'approved'`), Property Owner, or Admin role. |
| **Chat Conversation Room** | `chat:<conversationId>` | Restricted: Requires conversation participant membership (`participants: userId`) or Admin role. |

---

## 📥 Inbound Client Events (Client ➡️ Server)

### 1. Join Live Auction Stream (`auction:join`)
- **Payload**:
  ```json
  { "auctionId": "650000000000000000000008" }
  ```
- **Authorization Enforcement**:
  - `admin`: Allowed immediately.
  - Property Owner: Allowed immediately.
  - Registered Bidder: Allowed only if `AuctionRegistration.findOne({ auction, user, status: 'approved' })` exists.
  - Unregistered / Pending User: Rejected with `auction:error` event (`code: 403`).
- **Success Event Emitted to Socket**: `auction:joined`
  ```json
  { "success": true, "auctionId": "650000000000000000000008" }
  ```

### 2. Leave Live Auction Stream (`auction:leave`)
- **Payload**:
  ```json
  { "auctionId": "650000000000000000000008" }
  ```

### 3. Join Chat Conversation Room (`chat:join`)
- **Payload**:
  ```json
  { "conversationId": "650000000000000000000010" }
  ```
- **Authorization Enforcement**: Caller must be a participant in the conversation thread or an admin.
- **Success Event Emitted to Socket**: `chat:joined`

### 4. Leave Chat Conversation Room (`chat:leave`)
- **Payload**:
  ```json
  { "conversationId": "650000000000000000000010" }
  ```

---

## 📤 Outbound Server Events (Server ➡️ Client)

### 1. Real-time New Bid Broadcast (`auction:new_bid`)
- **Room**: `auction:<auctionId>`
- **Payload**:
  ```json
  {
    "auctionId": "650000000000000000000008",
    "currentHighestBid": 25000000,
    "highestBidder": "650000000000000000000001",
    "updatedAt": "2026-08-18T10:00:00.000Z"
  }
  ```

### 2. Auction Status Transition Broadcast (`auction:status_change`)
- **Room**: `auction:<auctionId>`
- **Payload**:
  ```json
  {
    "auctionId": "650000000000000000000008",
    "status": "completed",
    "winningBid": 28500000,
    "winnerId": "650000000000000000000001"
  }
  ```

### 3. Direct Chat Message Delivery (`chat:new_message`)
- **Room**: `chat:<conversationId>`
- **Payload**:
  ```json
  {
    "_id": "650000000000000000000021",
    "conversation": "650000000000000000000010",
    "sender": "650000000000000000000001",
    "content": "Is this apartment still available for site visit?",
    "attachments": [],
    "createdAt": "2026-08-18T10:05:00.000Z"
  }
  ```

### 4. In-App Direct User Notification (`notification:new`)
- **Room**: `user:<userId>`
- **Payload**:
  ```json
  {
    "_id": "650000000000000000000077",
    "title": "Outbid Alert!",
    "message": "You have been outbid on auction Grand Villa Live Bidding Event.",
    "type": "auction",
    "isRead": false,
    "createdAt": "2026-08-18T10:00:01.000Z"
  }
  ```
