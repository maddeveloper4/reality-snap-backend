# Backend CRM Leads, Webhooks & Pipeline Lifecycle E2E Test Report

## Test Environment

* **Backend framework**: Express 4.19.2 (Node.js 20.x, TypeScript 5.4.5)
* **Test framework**: Jest 30.4.2 & Supertest 7.2.2 with `ts-jest`
* **Database**: MongoDB 6.0 (via `mongodb-memory-server` / `TestMongoContainer` fallback, Mongoose 8.4.0)
* **Environment**: Local Test Runner (`testEnvironment: 'node'`)
* **Branch**: `feature/bugs`
* **Commit**: `276dc7b`

---

## Workflow Tested

```text
Register Property Owner, Agent, and Buyer Accounts
  ↓
Create Property Listing under Owner
  ↓
Public / Buyer Inquiry Submission (Validation: Email & Target Constraints)
  ↓
Create Marketplace-Eligible Lead Inquiry
  ↓
Owner Inspects Incoming Inquiries via /api/v1/leads & /api/v1/leads/:id
  ↓
CRM Pipeline Progression (new → contacted → qualified → closed)
  ↓
Outbound CRM Webhooks Management (Create Webhook → List Webhooks → Delete)
  ↓
Lead Marketplace Discovery (GET /api/v1/leads/marketplace)
  ↓
Marketplace Authorization & Monetization Guards:
  - Non-eligible Buyer Role Rejected (403 Forbidden)
  - Agent without Active Subscription Rejected (403 Forbidden)
  ↓
Agent Activates Paid Subscription (Gold Tier)
  ↓
Agent Successfully Unlocks & Purchases Marketplace Lead (200 OK)
  ↓
Database Verification: Lead Assigned & Audit Transaction Generated
  ↓
Teardown & Clean Deletion
```

---

## Test Results

| # | Test Name | Endpoint | Expected | Actual | Status |
|---|---|---|---|---|---|
| 1 | Reject lead creation with invalid email format | `POST /api/v1/leads` | 400 Bad Request | 400 Bad Request | **PASS** |
| 2 | Reject lead creation without target or marketplace flag | `POST /api/v1/leads` | 400 Bad Request | 400 Bad Request | **PASS** |
| 3 | Submit public buyer inquiry for property | `POST /api/v1/leads` | 201 Created, status: new | 201 Created | **PASS** |
| 4 | Create marketplace eligible lead inquiry | `POST /api/v1/leads` | 201 Created | 201 Created | **PASS** |
| 5 | List leads for property owner | `GET /api/v1/leads` | 200 OK, array of leads | 200 OK | **PASS** |
| 6 | Retrieve lead detail by ID | `GET /api/v1/leads/:id` | 200 OK, lead details | 200 OK | **PASS** |
| 7 | Transition lead status to contacted | `PATCH /api/v1/leads/:id/status` | 200 OK, status: contacted | 200 OK | **PASS** |
| 8 | Transition lead status to qualified | `PATCH /api/v1/leads/:id/status` | 200 OK, status: qualified | 200 OK | **PASS** |
| 9 | Transition lead status to closed (deal completed) | `PATCH /api/v1/leads/:id/status` | 200 OK, status: closed | 200 OK | **PASS** |
| 10 | Configure outbound CRM webhook | `POST /api/v1/leads/webhooks` | 200 or 201, webhook created | 201 Created | **PASS** |
| 11 | List configured webhooks for user | `GET /api/v1/leads/webhooks` | 200 OK, webhook array | 200 OK | **PASS** |
| 12 | Delete configured webhook | `DELETE /api/v1/leads/webhooks/:id` | 200 OK, removed from DB | 200 OK | **PASS** |
| 13 | List marketplace eligible leads | `GET /api/v1/leads/marketplace` | 200 OK, marketplace array | 200 OK | **PASS** |
| 14 | Reject purchase from unauthorized buyer role | `POST /api/v1/leads/marketplace/:id/purchase` | 403 Forbidden | 403 Forbidden | **PASS** |
| 15 | Reject purchase from agent without active paid subscription | `POST /api/v1/leads/marketplace/:id/purchase` | 403 Forbidden | 403 Forbidden | **PASS** |
| 16 | Allow agent with active subscription to purchase marketplace lead | `POST /api/v1/leads/marketplace/:id/purchase` | 200 OK, lead assigned & audit tx | 200 OK | **PASS** |
| 17 | Reject purchasing non-existent marketplace lead with active subscription | `POST /api/v1/leads/marketplace/:id/purchase` | 404 Not Found | 404 Not Found | **PASS** |
| 18 | Reject purchasing a marketplace lead that has already been purchased | `POST /api/v1/leads/marketplace/:id/purchase` | 400 Bad Request | 400 Bad Request | **PASS** |
| 19 | Reject lead creation referencing non-existent property | `POST /api/v1/leads` | 404 Not Found | 404 Not Found | **PASS** |
| 20 | Reject lead creation with malformed non-ObjectId property ID | `POST /api/v1/leads` | 400 Bad Request | 400 Bad Request | **PASS** |
| 21 | Reject unauthorized user from viewing a private lead via IDOR check | `GET /api/v1/leads/:id` | 403 Forbidden | 403 Forbidden | **PASS** |
| 22 | Reject single lead query with malformed non-ObjectId parameter | `GET /api/v1/leads/:id` | 400 Bad Request | 400 Bad Request | **PASS** |
| 23 | Reject status update with invalid status enum value | `PATCH /api/v1/leads/:id/status` | 400 Bad Request | 400 Bad Request | **PASS** |
| 24 | Reject status update from unauthorized third party | `PATCH /api/v1/leads/:id/status` | 403 Forbidden | 403 Forbidden | **PASS** |
| 25 | Reject webhook configuration with invalid URL format | `POST /api/v1/leads/webhooks` | 400 Bad Request | 400 Bad Request | **PASS** |
| 26 | Delete lead record | `DELETE /api/v1/leads/:id` | 200 OK, removed from DB | 200 OK | **PASS** |

---

## Endpoint Coverage

| Endpoint | Method | Tested | Positive Cases | Negative Cases | Status |
|---|---|:---:|:---:|:---:|:---:|
| `/api/v1/leads` | `POST` | Yes | 2 | 4 | **COVERED** |
| `/api/v1/leads` | `GET` | Yes | 1 | 0 | **COVERED** |
| `/api/v1/leads/:id` | `GET` | Yes | 1 | 2 | **COVERED** |
| `/api/v1/leads/:id/status` | `PATCH` | Yes | 3 | 2 | **COVERED** |
| `/api/v1/leads/webhooks` | `POST` | Yes | 1 | 1 | **COVERED** |
| `/api/v1/leads/webhooks` | `GET` | Yes | 1 | 0 | **COVERED** |
| `/api/v1/leads/webhooks/:id` | `DELETE` | Yes | 1 | 0 | **COVERED** |
| `/api/v1/leads/marketplace` | `GET` | Yes | 1 | 0 | **COVERED** |
| `/api/v1/leads/marketplace/:id/purchase` | `POST` | Yes | 1 | 4 | **COVERED** |
| `/api/v1/leads/:id` | `DELETE` | Yes | 1 | 0 | **COVERED** |

---

## Lifecycle Stage Scorecard

| Stage | Result | Notes |
|---|---|---|
| **Public Lead Capture** | **PASS** | Enforced target requirement (property, project, builder, or marketplace), validated email/phone formatting, rejected non-existent property references (404), and assigned `status: 'new'`. |
| **Lead Inspection** | **PASS** | Verified routing to listing owner, detail endpoint inspection, and strict IDOR protection (403 for unauthorized users). |
| **Pipeline Progression** | **PASS** | Verified sequential status updates (`new` → `contacted` → `qualified` → `closed`), enum validation, and unauthorized edit rejection (403). |
| **CRM Webhook Ingestion** | **PASS** | Verified creation, listing, URL validation, and removal of outbound webhook subscribers. |
| **Monetization & Marketplace** | **PASS** | Verified multi-tier authorization: rejected buyers (403), rejected unsubscribed agents (403), unlocked for subscribed agents (200), prevented duplicate purchases (400), and handled 404s. |
| **Teardown & Cleanup** | **PASS** | Verified clean deletion of test lead records from MongoDB. |

---

## Final Assessment

### **PASS**

All 26 test assertions passed with zero defects or breaking regressions.
