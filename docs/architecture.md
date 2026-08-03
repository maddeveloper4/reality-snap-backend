# Reality-Snap System Architecture & Infrastructure Guide

This document presents a detailed overview of the system design, modular architecture, data flow, and third-party integrations powering the **Reality-Snap Real Estate Backend Platform**.

---

## 🏢 Architectural Blueprint

Reality-Snap is constructed around a clean **Controller-Service-Route** layered architecture with an environment-aware **App Factory** pattern. This structure ensures testability, modular maintenance, and decoupling of HTTP transport from business logic.

```mermaid
graph TD
    Client[Client App / Web / Mobile] -->|HTTP REST API| Express[Express App Factory src/app.js]
    Client -->|WebSocket Connections| SocketIO[Socket.io Server src/server.js]

    subgraph Middleware Pipeline
        Express --> Security[Helmet / CORS / MongoSanitize / HPP]
        Security --> RateLimiter[Express Rate Limiter]
        RateLimiter --> AuthMiddleware[JWT Authentication Middleware]
    end

    subgraph Business Logic Layer
        AuthMiddleware --> Controllers[Route Controllers src/controllers/]
        Controllers --> Services[Domain Services src/services/]
    end

    subgraph Data & Storage Layer
        Services --> Mongoose[MongoDB / Mongoose src/models/]
        Services --> Redis[Redis Cache Config src/config/redis.js]
        Services --> ES[Elasticsearch Index src/config/elasticsearch.js]
    end

    subgraph Third-Party Cloud Integrations
        Services --> S3[AWS S3 SDK presigned URLs]
        Services --> Payments[Razorpay / Stripe Gateway]
        Services --> Comms[Twilio SMS/WhatsApp / SendGrid / Firebase]
        Services --> OpenAI[OpenAI API GPT Models]
    end
```

---

## 🧩 Component Directory Structure

The core codebase is organized within `server/src/` into functional layers:

| Layer / Directory | Primary Responsibility | Key Modules |
| :--- | :--- | :--- |
| **`src/app.js`** | Application factory that mounts global middleware, error handlers, rate limiters, and routes. | `createApp()` |
| **`src/server.js`** | Entry point executing DB connection, attaching Socket.io listener, and binding HTTP server port. | `server.listen()` |
| **`src/routes/`** | Defines 21 modular route files mapping URIs to specific controller actions. | `properties.js`, `auth.js`, `payments.js` |
| **`src/controllers/`** | Handles HTTP request parameters, invokes domain services, formats responses. | `propertyController.js`, `authController.js` |
| **`src/services/`** | Encapsulates third-party integrations and complex business logic. | `aiService.js`, `emailService.js`, `paymentService.js` |
| **`src/models/`** | Defines 14 Mongoose ODM schemas, indexes, schema hooks, and static methods. | `Property.js`, `User.js`, `Subscription.js` |
| **`src/middleware/`** | Authentication token verification (`protect`), role guards (`authorize`), and input validation. | `auth.js`, `validate.js` |
| **`src/config/`** | Central configuration initializers for external clients. | `db.js`, `s3.js`, `razorpay.js`, `elasticsearch.js` |
| **`src/utils/`** | Shared utilities for pagination, regex filtering, and helper routines. | `apiFeatures.js`, `helpers.js` |

---

## 🛠️ Infrastructure & Tech Stack Breakdown

### 1. HTTP Server & App Factory Pattern
- **Express.js App Factory (`src/app.js`):** Instantiates and returns an un-bound Express application. This pattern allows unit testing via `supertest` without launching live HTTP ports or database listeners.
- **Global Error Handling Pipeline:** Intercepts Mongoose driver errors (e.g. `CastError`, `ValidationError`, duplicate key code `11000`) and translates them into uniform 4xx HTTP responses.

### 2. Database & Data Caching Layer
- **MongoDB & Mongoose ODM (`src/config/db.js`):** Primary database storing structured domain models. Implements `2dsphere` geospatial indexing for location queries and compound indexes for high-frequency queries.
- **Redis Cache Manager (`redis@v5.0.1`):** In-memory data store for caching hot property listings, active user sessions, and API throttling metadata.
- **Elasticsearch Engine (`src/config/elasticsearch.js`):** Provides distributed multi-field full-text search, fuzzy matching, and spatial bounding-box filtering over property records.

### 3. Real-time Communication Layer
- **Socket.io (`src/server.js`):** Handles bidirectional low-latency events:
  - Direct buyer-to-agent instant messaging.
  - Real-time property auction bidding updates broadcasted to listing rooms.
  - In-app notification pushes.

---

## ☁️ Third-Party Cloud Integrations

```mermaid
flowchart LR
    subgraph RealitySnap [Reality-Snap Server]
        Controller[Controllers]
    end

    Controller -->|Presigned Upload URLs| S3[AWS S3]
    Controller -->|Order Creation & Webhooks| Razorpay[Razorpay / Stripe]
    Controller -->|Transactional Email| SendGrid[SendGrid / Nodemailer]
    Controller -->|SMS & WhatsApp Messages| Twilio[Twilio Client]
    Controller -->|Push Notifications| FCM[Firebase Admin SDK]
    Controller -->|AI Valuation & Search| OpenAI[OpenAI API]
```

1. **AWS S3 Bucket Integration (`src/config/s3.js`):** Generates secure presigned PUT URLs for direct client-to-S3 media uploads (property images, floor plans, verification documents).
2. **Razorpay & Stripe SDKs (`src/services/paymentService.js`):** Manages payment order creation, plan subscriptions, and HMAC webhook verification.
3. **Communication Suite (`src/services/`):**
   - **Email:** `emailService.js` (SendGrid / Nodemailer) for account activation & invoice delivery.
   - **SMS & WhatsApp:** `smsService.js` & `whatsappService.js` (Twilio) for OTP verification and lead alerts.
   - **Mobile Push:** `pushNotificationService.js` (Firebase Cloud Messaging) for mobile push notifications.
4. **OpenAI Service (`src/services/aiService.js`):** Uses GPT models to generate automated property marketing descriptions, calculate estimated property market values, and parse natural language search queries.

---

## ⚙️ Middleware Execution Flow

Each request hitting `/api/v1/*` passes through the following pipeline:

```
[ Incoming Request ]
        │
        ▼
[ Security Headers (Helmet) ] ──► [ CORS Validation ]
        │
        ▼
[ Body Parsers (JSON/URL-encoded) ] ──► [ Mongo Sanitize & HPP ]
        │
        ▼
[ Compression & Logger (Morgan) ]
        │
        ▼
[ Global API Rate Limiter (200 req / 15 min) ]
        │
        ▼
[ Auth Specific Rate Limiter (10 fails / 15 min on IP+Email) ]
        │
        ▼
[ Route Match & Authentication Guard (protect) ]
        │
        ▼
[ Role Authorization Guard (authorize('admin', 'agent')) ]
        │
        ▼
[ Controller Logic execution ]
        │
        ▼
[ Response Payload OR Global Error Middleware ]
```
