# Reality Snap Backend Documentation Index

Welcome to the **Reality Snap Backend Server Documentation**. This directory contains comprehensive technical specifications, API reference manuals, architecture flow diagrams, and developer operational guidance for the Reality Snap platform server.

---

## 📚 Documentation Directory Structure

The documentation is organized into three dedicated sections:

```
server/.docs/
├── README.md                           <- Main Directory Index (This file)
├── api/                                <- Complete REST & WebSocket API Documentation
│   ├── README.md                       <- API Overview, Headers & Error Handling Standard
│   ├── 01_health_api.md                <- Health Check & System Status
│   ├── 02_auth_api.md                  <- Authentication, Tokens, Sessions & Privilege Guard
│   ├── 03_user_api.md                  <- User Profiles, Saved Items & KYC Verification
│   ├── 04_property_api.md              <- Full CRUD Property Listings, Sub-types, Features & Maps
│   ├── 05_builder_api.md               <- Builder Profiles & Directory
│   ├── 06_project_api.md               <- Construction Projects & Units
│   ├── 07_vendor_api.md                <- Vendor Directory & Verification
│   ├── 08_agent_api.md                 <- Real Estate Agent Profiles
│   ├── 09_lead_api.md                  <- Lead Generation, Pipeline & Lead Marketplace
│   ├── 10_auction_api.md               <- Property Auctions & Live Bidding
│   ├── 11_payment_api.md               <- Payments, Orders, Subscriptions & Upgrades
│   ├── 12_review_api.md                <- Ratings & Reviews System
│   ├── 13_content_api.md               <- CMS Articles & Location Autocomplete
│   ├── 14_notification_api.md          <- User Notifications & FCM Push Alerts
│   ├── 15_admin_api.md                 <- Generic Entity CRUD (/entities/:type), Moderation, KYC & Audits
│   ├── 16_ai_api.md                    <- AI Property Valuation, Staging & Recommendations
│   ├── 17_search_api.md                <- Saved Searches & Comparisons
│   ├── 18_analytics_api.md             <- Dashboard Analytics & View Metrics
│   ├── 19_upload_api.md                <- File & Media Upload Service
│   ├── 20_newsletter_api.md            <- Newsletter Subscriptions
│   ├── 21_support_api.md               <- Support Ticketing System
│   ├── 22_chat_api.md                  <- Chat Messaging HTTP Endpoints
│   ├── 23_websocket_api.md             <- Real-time Socket.io Gateway Events
│   ├── 24_ad_api.md                    <- Banner Advertisements & Monetization
│   ├── 25_backup_api.md                <- Database Snapshots, Cloud Backups & Point-in-time Restore
│   ├── 26_qa_api.md                    <- Community Q&A, Builder & Agent Inquiries, FAQs & Verified Answers
│   └── 27_role_api.md                  <- Dynamic Platform Roles, Granular RBAC Matrix & Role Assignments
├── flow/                               <- Process & Architectural Flow Diagrams
│   ├── README.md                       <- Overview of System Workflows & Mermaid Notation
│   ├── 01_architecture_overview.md     <- System Monolith Architecture & Request Lifecycle
│   ├── 02_authentication_and_authz_flow.md <- JWT Dual Token Rotation, RBAC & Permissions
│   ├── 03_property_listing_lifecycle_flow.md <- Property Submission, Approval & Expiration
│   ├── 04_realtime_auction_and_bidding_flow.md <- Real-time Socket Bidding & Winner Settlement
│   ├── 05_lead_generation_and_routing_flow.md <- Lead Capture, Marketplace Routing & Webhooks
│   ├── 06_realtime_chat_and_messaging_flow.md <- WebSocket Messaging & HTTP Fallback
│   ├── 07_payment_and_transaction_flow.md <- Order Initialization, Webhooks & Subscriptions
│   ├── 08_ai_recommendation_and_valuation_flow.md <- OpenAI Prompt Engine & Valuation Pipeline
│   ├── 09_background_jobs_and_scheduled_tasks.md <- Scheduled Cron Maintenance & Stats Aggregations
│   ├── 10_ad_and_monetization_flow.md  <- Banner Ad Serving, Lead Marketplace & Subscription Flows
│   └── 11_community_qa_and_advisory_flow.md <- Question Routing, Official Developer Badges & Best Answer Flow

└── guidance/                           <- Developer & Operational Guidance Playbooks
    ├── README.md                       <- Guidance Index & Operational Summary
    ├── 01_getting_started_and_setup.md <- Local Development Setup, Dynamic Role Migrations & Environment
    ├── 02_coding_standards_and_architecture.md <- TypeScript Monolith Design, Zod & RBAC Patterns
    ├── 03_security_and_compliance.md   <- Security Controls, Helmet, CORS & Rate Limits
    ├── 04_testing_strategy.md          <- Unit, Integration, API Testing & Testcontainers
    ├── 05_deployment_and_operations.md <- Production Build, Docker, Pino Logging & Monitoring
    └── 06_email_and_notification_templates.md <- Branded HTML Email Templates & Architecture
```

---

## 🔑 Key Platform Features

- **Dynamic Role-Based Access Control (RBAC)**: Decoupled database `Role` collection with granular `<resource>:<action>` permissions taxonomy, wildcard matching (`*`, `resource:*`), staff permission management UI, and real-time middleware validation.
- **Role-Based Custom Identifiers**: Every account and profile entity receives an auto-incrementing, collision-proof sequential code:
  - `buyer`: `BYR-10001` (5-digit padded sequence)
  - `agent`: `AGT-1001` (4-digit padded sequence, synced to `agentId`)
  - `vendor`: `VND-1001` (4-digit padded sequence, synced to `vendorId`)
  - `builder`: `BLD-1001` (4-digit padded sequence, synced to `builderId`)
  - `owner`: `OWN-1001` (4-digit padded sequence)
  - `admin`: `ADM-1001` (4-digit padded sequence)
- **Dual Login Support**: All users and vendors can authenticate via either their registered email or their role identifier (e.g. `VND-1042`, `AGT-1001`) with password across `/api/v1/auth/login` and `/api/v1/vendors/login`.
- **Atomic MongoDB Counter Engine**: Guarantees zero duplicate IDs under high concurrent registration loads using atomic `$inc` counters.

---

## 🛠️ Technology Stack Summary

- **Runtime Environment**: Node.js v20+ with TypeScript v5
- **Web Framework**: Express.js v4.19
- **Database**: MongoDB (via Mongoose v8.4 ORM)
- **Caching & Rate Limiting**: Redis (via ioredis v6 & rate-limit-redis)
- **Real-Time Communication**: Socket.io v4.8
- **Validation**: Zod v3.23
- **Security**: Helmet, CORS, HPP, BcryptJS, Cookie-Parser
- **AI Integration**: OpenAI SDK v7.4 & Google Gemini SDK
- **Testing**: Jest v30, Supertest v7, MongoDB Memory Server, Testcontainers
- **Logging**: Morgan & Winston / Pino

---

## 📌 Quick Links

- [API Reference Manual](file:///e:/Workspace/MAD/Reality-Snap/server/.docs/api/README.md)
- [Architecture & Sequence Flows](file:///e:/Workspace/MAD/Reality-Snap/server/.docs/flow/README.md)
- [Developer Setup & Guidance](file:///e:/Workspace/MAD/Reality-Snap/server/.docs/guidance/README.md)
