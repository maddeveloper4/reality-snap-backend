# Backend Commercial Projects & Builder Lifecycle E2E Test Report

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
Register Builder & Non-Builder Buyer Accounts
  ↓
Create Builder Corporate Profile (Role Guard & Validation)
  ↓
Retrieve Self Builder Profile (GET /api/v1/builders/my-profile)
  ↓
Add Builder Awards & Accreditations (Excellence in High-Rise Architecture)
  ↓
Create Commercial/Residential Real Estate Project (RERA, Pricing, Units, Coordinates)
  ↓
Add Project Construction Milestone (15th Floor Slab Casted)
  ↓
Add Architectural Floor Plan (3BHK Lake View Layout)
  ↓
Retrieve Project by ID (Populated Builder & Address)
  ↓
Retrieve Project by Slug (SEO & Public Routes)
  ↓
Query Catalogue with Status Filter (under_construction)
  ↓
Builder Retrieves Projects via /my-projects
  ↓
Progress Project Construction Status to 'ready_to_move'
  ↓
Security & Authorization Checks (403 Forbidden for Non-Builders)
  ↓
Teardown & Clean Database Deletion (Project & Builder Documents)
```

---

## Test Results

| # | Test Name | Endpoint | Expected | Actual | Status |
|---|---|---|---|---|---|
| 1 | Reject builder profile creation by unauthorized non-builder | `POST /api/v1/builders` | 403 Forbidden | 403 Forbidden | **PASS** |
| 2 | Reject builder profile creation with missing required fields | `POST /api/v1/builders` | 400 Bad Request | 400 Bad Request | **PASS** |
| 3 | Successfully create Builder profile under authenticated builder | `POST /api/v1/builders` | 201 Created, document persisted | 201 Created | **PASS** |
| 4 | Retrieve self builder profile via `/my-profile` | `GET /api/v1/builders/my-profile` | 200 OK, builder returned | 200 OK | **PASS** |
| 5 | List builders in public catalogue | `GET /api/v1/builders` | 200 OK, array of builders | 200 OK | **PASS** |
| 6 | Retrieve builder profile by ID | `GET /api/v1/builders/:id` | 200 OK, builder details returned | 200 OK | **PASS** |
| 7 | Add award to builder profile | `POST /api/v1/builders/:id/awards` | 200 or 201, award added | 201 Created | **PASS** |
| 8 | Update builder details via PATCH | `PATCH /api/v1/builders/:id` | 200 OK, happyCustomers updated | 200 OK | **PASS** |
| 9 | Reject project creation by non-builder role | `POST /api/v1/projects` | 403 Forbidden | 403 Forbidden | **PASS** |
| 10 | Reject project creation without authentication | `POST /api/v1/projects` | 401 Unauthorized | 401 Unauthorized | **PASS** |
| 11 | Successfully create project under builder | `POST /api/v1/projects` | 201 Created, slug generated | 201 Created | **PASS** |
| 12 | Add construction milestone to project | `POST /api/v1/projects/:id/milestones` | 200 or 201, milestone added | 201 Created | **PASS** |
| 13 | Add floor plan unit layout to project | `POST /api/v1/projects/:id/floor-plans` | 200 or 201, floor plan added | 201 Created | **PASS** |
| 14 | Retrieve project by ID with populated builder | `GET /api/v1/projects/:id` | 200 OK, builder populated | 200 OK | **PASS** |
| 15 | Retrieve project by slug | `GET /api/v1/projects/slug/:slug` | 200 OK, project returned | 200 OK | **PASS** |
| 16 | List projects in catalogue with status filter | `GET /api/v1/projects?status=under_construction` | 200 OK, matches returned | 200 OK | **PASS** |
| 17 | List projects belonging to builder via `/my-projects` | `GET /api/v1/projects/my-projects` | 200 OK, builder projects | 200 OK | **PASS** |
| 18 | Reject project update from non-builder | `PATCH /api/v1/projects/:id` | 403 Forbidden | 403 Forbidden | **PASS** |
| 19 | Allow builder to update project status to ready_to_move | `PATCH /api/v1/projects/:id` | 200 OK, status updated | 200 OK | **PASS** |
| 20 | Reject non-builder user from creating a commercial project | `POST /api/v1/projects` | 403 Forbidden | 403 Forbidden | **PASS** |
| 21 | Reject project creation referencing non-existent builder | `POST /api/v1/projects` | 404 or 400 Bad Request | 404 Not Found | **PASS** |
| 22 | Reject project with coordinates outside valid geographic range | `POST /api/v1/projects` | 400 Bad Request | 400 Bad Request | **PASS** |
| 23 | Reject single project query with malformed non-ObjectId format | `GET /api/v1/projects/:id` | 400 or 404 Not Found | 404 Not Found | **PASS** |
| 24 | Reject project deletion by unauthorized buyer | `DELETE /api/v1/projects/:id` | 403 Forbidden | 403 Forbidden | **PASS** |
| 25 | Allow builder to delete project | `DELETE /api/v1/projects/:id` | 200 OK, removed from DB | 200 OK | **PASS** |
| 26 | Allow builder to delete builder profile | `DELETE /api/v1/builders/:id` | 200 OK, removed from DB | 200 OK | **PASS** |

---

## Endpoint Coverage

| Endpoint | Method | Tested | Positive Cases | Negative Cases | Status |
|---|---|:---:|:---:|:---:|:---:|
| `/api/v1/builders` | `POST` | Yes | 1 | 2 | **COVERED** |
| `/api/v1/builders/my-profile` | `GET` | Yes | 1 | 0 | **COVERED** |
| `/api/v1/builders` | `GET` | Yes | 1 | 0 | **COVERED** |
| `/api/v1/builders/:id` | `GET` | Yes | 1 | 0 | **COVERED** |
| `/api/v1/builders/:id` | `PATCH` | Yes | 1 | 0 | **COVERED** |
| `/api/v1/builders/:id/awards` | `POST` | Yes | 1 | 0 | **COVERED** |
| `/api/v1/builders/:id` | `DELETE` | Yes | 1 | 0 | **COVERED** |
| `/api/v1/projects` | `POST` | Yes | 1 | 5 | **COVERED** |
| `/api/v1/projects/:id` | `GET` | Yes | 1 | 1 | **COVERED** |
| `/api/v1/projects/slug/:slug` | `GET` | Yes | 1 | 0 | **COVERED** |
| `/api/v1/projects` | `GET` | Yes | 1 | 0 | **COVERED** |
| `/api/v1/projects/my-projects` | `GET` | Yes | 1 | 0 | **COVERED** |
| `/api/v1/projects/:id/milestones` | `POST` | Yes | 1 | 0 | **COVERED** |
| `/api/v1/projects/:id/floor-plans` | `POST` | Yes | 1 | 0 | **COVERED** |
| `/api/v1/projects/:id` | `PATCH` | Yes | 1 | 1 | **COVERED** |
| `/api/v1/projects/:id` | `DELETE` | Yes | 1 | 1 | **COVERED** |

---

## Lifecycle Stage Scorecard

| Stage | Result | Notes |
|---|---|---|
| **Builder Onboarding** | **PASS** | Validated corporate creation, ownership association with builder user, and city indexing. |
| **Builder Awards & Specs** | **PASS** | Verified award subdocuments, customer stats updates, and contact info modification. |
| **Project Creation** | **PASS** | Verified RERA number ingestion, price range bounds, total/available units, geo-coordinate validation, and slug creation. |
| **Milestones & Floor Plans** | **PASS** | Verified architectural subdocuments (construction % and carpet area layouts). |
| **Discovery & Search** | **PASS** | Verified ID lookups with populated builder details, SEO slug lookups, malformed ID rejection, and status filters. |
| **Construction Transition** | **PASS** | Verified status update from `under_construction` to `ready_to_move`. |
| **Authorization Boundaries** | **PASS** | Enforced 403 Forbidden across project creation, edits, and deletion for non-builders. |
| **Teardown & Cleanup** | **PASS** | Clean cascading deletion of project and builder documents from MongoDB. |

---

## Final Assessment

### **PASS**

All 26 test assertions passed with zero defects or breaking regressions.
