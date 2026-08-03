# Reality-Snap API Sequence & Business Flows

This document details the core execution flows and sequence interactions across key business domains in the Reality-Snap backend.

---

## 🔑 1. User Authentication & Authorization Lifecycle

The authentication lifecycle uses JSON Web Tokens (JWT) stored in HTTP-only cookies or passed via `Authorization: Bearer <token>` headers.

```mermaid
sequenceDiagram
    autonumber
    actor Client as Client App / Mobile
    participant AuthRoute as POST /api/v1/auth/login
    participant AuthCtrl as Auth Controller
    participant UserDB as User Model (MongoDB)
    participant JWT as JWT Service

    Client->>AuthRoute: Send credentials { email, password }
    AuthRoute->>AuthCtrl: Validate payload & rate limit
    AuthCtrl->>UserDB: User.findOne({ email }).select('+password')
    UserDB-->>AuthCtrl: Return user document & password hash
    AuthCtrl->>AuthCtrl: bcrypt.compare(password, user.password)
    alt Invalid Credentials
        AuthCtrl-->>Client: 401 Unauthorized { success: false, message: "Invalid credentials" }
    else Valid Password
        AuthCtrl->>JWT: signToken({ id: user._id, role: user.role })
        JWT-->>AuthCtrl: Return JWT Access Token
        AuthCtrl-->>Client: 200 OK + Set HTTP-Only Cookie + JSON user payload
    end
```

---

## 🏡 2. Property Creation & Media Upload Lifecycle

Property listing media (images, floor plans, video tours) is uploaded directly to AWS S3 using presigned URLs to relieve backend server network load.

```mermaid
sequenceDiagram
    autonumber
    actor Agent as Agent / Owner
    participant UploadRoute as POST /api/v1/uploads/presigned-url
    participant S3Service as AWS S3 Service (s3.js)
    participant PropRoute as POST /api/v1/properties
    participant MongoDB as MongoDB (Property Schema)
    participant ES as Elasticsearch Sync

    Agent->>UploadRoute: Request presigned upload URL { fileType: "image/jpeg", folder: "properties" }
    UploadRoute->>S3Service: s3.getSignedUrlPromise('putObject', params)
    S3Service-->>Agent: Return { uploadUrl, fileKey, publicUrl }
    
    Agent->>Agent: Upload media binary directly to uploadUrl (AWS S3)
    
    Agent->>PropRoute: Create property payload + images: [publicUrl]
    PropRoute->>MongoDB: Property.create(req.body)
    MongoDB-->>PropRoute: Property created document
    PropRoute->>ES: Index property document in Elasticsearch
    PropRoute-->>Agent: 201 Created { success: true, data: property }
```

---

## 💳 3. Payment Order Creation & Webhook Verification

The payment flow supports Razorpay order creation, client-side checkout, and asynchronous server-side HMAC webhook signature validation.

```mermaid
sequenceDiagram
    autonumber
    actor Buyer as Buyer / Agent
    participant PayCtrl as Payment Controller
    participant Razorpay as Razorpay API Gateway
    participant WebhookRoute as POST /api/v1/payments/webhook
    participant SubDB as Subscription Model

    Buyer->>PayCtrl: POST /payments/create-order { plan: "gold", billingCycle: "yearly" }
    PayCtrl->>PayCtrl: Calculate exact price from server priceMap
    PayCtrl->>Razorpay: razorpay.orders.create({ amount, currency: "INR" })
    Razorpay-->>PayCtrl: Return order_id
    PayCtrl-->>Buyer: Return { orderId, amount, currency, key }

    Buyer->>Razorpay: Execute Client Checkout Modal
    Razorpay-->>Buyer: Return payment_id & signature

    par Webhook Async Verification
        Razorpay->>WebhookRoute: Send payment.authorized Webhook Event
        WebhookRoute->>WebhookRoute: Verify HMAC SHA256 against raw req buffer
        WebhookRoute->>SubDB: Upsert Subscription { status: "active", tier: "gold" }
        WebhookRoute-->>Razorpay: 200 OK ACK
    and Direct Verification
        Buyer->>PayCtrl: POST /payments/verify { orderId, paymentId, signature }
        PayCtrl->>PayCtrl: Validate Razorpay Signature HMAC
        PayCtrl->>SubDB: Return active subscription state
        PayCtrl-->>Buyer: 200 OK { success: true, subscription }
    end
```

---

## 💬 4. Real-time Messaging & Auction Socket Events

Socket.io connects buyers, sellers, and auction bidders over real-time WebSockets (`ws://`).

```mermaid
sequenceDiagram
    autonumber
    actor Bidder as Auction Bidder
    participant SocketServer as Socket.io Server
    actor Seller as Property Seller
    participant AuctionDB as Auction Model (MongoDB)

    Bidder->>SocketServer: socket.emit('join_auction_room', { auctionId })
    SocketServer-->>Bidder: Room joined acknowledgement

    Bidder->>SocketServer: socket.emit('place_bid', { auctionId, bidAmount })
    SocketServer->>AuctionDB: Find auction & update topBid
    AuctionDB-->>SocketServer: Bid updated successfully
    
    SocketServer->>Bidder: io.to(auctionId).emit('new_bid_placed', bidData)
    SocketServer->>Seller: io.to(auctionId).emit('new_bid_placed', bidData)
```

---

## 🤖 5. AI Property Valuation & Marketing Generator

OpenAI GPT models evaluate property characteristics to generate instant market valuations and tailored listing descriptions.

```mermaid
sequenceDiagram
    autonumber
    actor User as User / Agent
    participant AIRoute as POST /api/v1/ai/valuation
    participant AIService as AI Service (aiService.js)
    participant OpenAI as OpenAI ChatCompletion API

    User->>AIRoute: Send property details { area, bedrooms, city, amenities }
    AIRoute->>AIService: generateValuationEstimate(propertyDetails)
    AIService->>OpenAI: openai.chat.completions.create({ model: "gpt-4o", prompt })
    
    alt OpenAI Service Online
        OpenAI-->>AIService: Return AI analysis & price bounds
        AIService-->>User: 200 OK { estimatedPrice, confidenceScore, factors }
    else OpenAI Timeout / Failure
        AIService->>AIService: Fallback to heuristic regression algorithm
        AIService-->>User: 200 OK { estimatedPrice, source: "fallback_engine" }
    end
```
