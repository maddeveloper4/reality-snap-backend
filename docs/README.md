# Reality-Snap Backend Documentation Hub (`/server/docs`)

Welcome to the official documentation hub for the **Reality-Snap Backend API Service**. Reality-Snap is a full-featured real estate marketplace platform supporting property management, verified agent and builder ecosystems, real-time messaging, AI-assisted property valuations, auction bidding, subscription plans, payment processing, and geolocation search.

---

## 📚 Documentation Index

| Guide | Description |
| :--- | :--- |
| 🏗️ [**Architecture & System Design**](file:///d:/Workspace/MAD/Reality-Snap/server/docs/architecture.md) | High-level system architecture, microservices layout, tech stack, external service integrations, and runtime middleware pipeline. |
| 🔄 [**API Sequence Flows**](file:///d:/Workspace/MAD/Reality-Snap/server/docs/api-flows.md) | Mermaid sequence flows for core business operations (Auth, Property Lifecycle, Payments, Real-time Chat/Sockets, and AI Valuations). |
| 📡 [**API Endpoint Reference**](file:///d:/Workspace/MAD/Reality-Snap/server/docs/api-reference.md) | Complete catalog of all 21 REST API route controllers, HTTP methods, headers, body payloads, parameters, and status responses. |
| 🗄️ [**Database & Schema Guide**](file:///d:/Workspace/MAD/Reality-Snap/server/docs/database-schema.md) | Entity-Relationship (ER) diagram, Mongoose model definitions (14 schemas), indexes, fields, enums, and middleware hooks. |
| 🛡️ [**Security & RBAC Matrix**](file:///d:/Workspace/MAD/Reality-Snap/server/docs/security-rbac.md) | 8-tier Role-Based Access Control matrix, JWT security lifecycle, rate limiting strategies, and security audit remediations. |
| 🛠️ [**Developer & Onboarding Guide**](file:///d:/Workspace/MAD/Reality-Snap/server/docs/developer-guide.md) | Local environment setup instructions (`.env`), database seeding, automated testing with Jest, Docker workflows, and coding standards. |

---

## 🚀 Quick Reference Cheatsheet

### Key Commands

```bash
# 1. Install dependencies
npm install

# 2. Seed database with initial real estate mock data
npm run seed

# 3. Start local development server (with nodemon auto-reload)
npm run dev

# 4. Run automated test suite with coverage
npm test

# 5. Spin up standalone local MongoDB script
npm run mongo:local
```

### Base URLs & Global Prefixes

- **Local API Base:** `http://localhost:5000/api/v1`
- **Health Check Endpoint:** `http://localhost:5000/health`
- **Socket.io Endpoint:** `ws://localhost:5000`

### Postman Collection

A pre-built Postman collection containing all endpoint configurations and sample request bodies is located at:
📁 [`/server/postman_collection.json`](file:///d:/Workspace/MAD/Reality-Snap/server/postman_collection.json)

---

## 🏛️ Core Technology Stack Summary

```
                      +-----------------------------------+
                      |      Express.js App Factory       |
                      +-----------------------------------+
                                        |
      +---------------------+-----------+-----------+---------------------+
      |                     |                       |                     |
+-----------+         +-----------+           +-----------+         +-----------+
|  MongoDB  |         |   Redis   |           |Elastic-   |         | Socket.io |
| Mongoose  |         |  Caching  |           |  search   |         | Real-time |
+-----------+         +-----------+           +-----------+         +-----------+
      |                     |                       |                     |
      +---------------------+-----------+-----------+---------------------+
                                        |
                    +-----------------------------------+
                    |       External Cloud APIs         |
                    | AWS S3 | Razorpay | Twilio | AI   |
                    +-----------------------------------+
```

- **Runtime & Server Engine:** Node.js (v18+) with Express.js (`src/app.js` & `src/server.js`)
- **Database & Persistence:** MongoDB (Mongoose ODM), Redis v5 (Caching & Session Store), Elasticsearch v9 (Full-text & Spatial Search)
- **Real-Time Layer:** Socket.io v4 (Instant messaging, auction bid streams, live notifications)
- **External Integrations:**
  - **Media Storage:** AWS S3 Presigned Uploads (`@aws-sdk/client-s3`)
  - **Financial Checkout:** Razorpay & Stripe SDKs
  - **Communication:** Twilio (SMS & WhatsApp), SendGrid & Nodemailer (Transactional Email), Firebase Admin (Push Notifications)
  - **AI Services:** OpenAI SDK (GPT-powered property descriptions, valuation estimates, and intelligent search)
