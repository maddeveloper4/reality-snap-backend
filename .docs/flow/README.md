# 🔄 System Process & Architecture Flows

This directory contains visual sequence diagrams, state machines, architectural component layouts, and execution flow charts for the Reality Snap backend platform.

---

## 📐 Diagram Notation & Mermaid Standard

All flow diagrams are rendered using standard GitHub Flavored Markdown **Mermaid.js** blocks.

```mermaid
graph TD
    Client --> API_Gateway
    API_Gateway --> Auth_Middleware
    Auth_Middleware --> Controller
```

---

## 📁 Flow Document Directory Index

| # | Flow Document | Key Systems / Concepts | Link |
|---|---|---|---|
| 01 | **Architecture Overview** | Monolith Layering, Middleware Pipeline, Datastores | [01_architecture_overview.md](file:///e:/Workspace/MAD/Reality-Snap/server/.docs/flow/01_architecture_overview.md) |
| 02 | **Authentication & AuthZ** | Dual-Token JWT, Cookies, Session DB & RBAC | [02_authentication_and_authz_flow.md](file:///e:/Workspace/MAD/Reality-Snap/server/.docs/flow/02_authentication_and_authz_flow.md) |
| 03 | **Property Listing Lifecycle** | Submission, Moderation, GIS Indexing, Expiration | [03_property_listing_lifecycle_flow.md](file:///e:/Workspace/MAD/Reality-Snap/server/.docs/flow/03_property_listing_lifecycle_flow.md) |
| 04 | **Realtime Auction Bidding** | Socket Rooms, Bid State, Timers, Settlement | [04_realtime_auction_and_bidding_flow.md](file:///e:/Workspace/MAD/Reality-Snap/server/.docs/flow/04_realtime_auction_and_bidding_flow.md) |
| 05 | **Lead Generation & Routing** | Inquiry Capture, Agent Matching, CRM Webhooks | [05_lead_generation_and_routing_flow.md](file:///e:/Workspace/MAD/Reality-Snap/server/.docs/flow/05_lead_generation_and_routing_flow.md) |
| 06 | **Realtime Chat & Messaging** | WebSocket Gateway, Room Fallback & Unread Counter | [06_realtime_chat_and_messaging_flow.md](file:///e:/Workspace/MAD/Reality-Snap/server/.docs/flow/06_realtime_chat_and_messaging_flow.md) |
| 07 | **Payment & Transactions** | Order Creation, Signature Verification, Receipts | [07_payment_and_transaction_flow.md](file:///e:/Workspace/MAD/Reality-Snap/server/.docs/flow/07_payment_and_transaction_flow.md) |
| 08 | **AI Recommendations & Valuation**| OpenAI Engine, Market Vectors, Cache Strategy | [08_ai_recommendation_and_valuation_flow.md](file:///e:/Workspace/MAD/Reality-Snap/server/.docs/flow/08_ai_recommendation_and_valuation_flow.md) |
| 09 | **Background Jobs & Tasks** | Cron Schedulers, Expiration Sweeper & Stats Aggregator | [09_background_jobs_and_scheduled_tasks.md](file:///e:/Workspace/MAD/Reality-Snap/server/.docs/flow/09_background_jobs_and_scheduled_tasks.md) |
| 10 | **Ads & Monetization Flow** | Banner Ad Caching, Lead Marketplace Unlocks, Subscriptions | [10_ad_and_monetization_flow.md](file:///e:/Workspace/MAD/Reality-Snap/server/.docs/flow/10_ad_and_monetization_flow.md) |
