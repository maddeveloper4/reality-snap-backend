# 👔 Agent API Specification

The Agent API manages registered real estate agents, broker verification badges, active listings portfolios, and agent performance metrics.

---

## 📌 Base Endpoint: `/api/v1/agents`

### 1. List Real Estate Agents
- **Method**: `GET`
- **Path**: `/api/v1/agents`
- **Caching**: 300s TTL (`agent:list`)
- **Query Params**: `city`, `locality`, `page`, `limit`

---

### 2. Agent Management
- `GET /api/v1/agents/:id`: Detailed agent profile & active listings. Returns `agentId` (e.g. `AGT-1001`).
- `POST /api/v1/agents`: Register as verified real estate agent.
- `PATCH /api/v1/agents/:id`: Update agent bio, coverage areas & license credentials (Owner or Admin).
- `DELETE /api/v1/agents/:id`: Delete agent profile (Owner or Admin).
- `PATCH /api/v1/agents/:id/verify`: Toggle RERA / admin verified agent badge (Admin only).
  - Body: `{ "isVerified": true, "reason": "optional reason for rejection" }`
  - Email Delivery: Dispatches branded `getAgentApprovedEmail` on verification or `getAgentRejectedEmail` on rejection.

> [!NOTE]
> **Role-Based Agent Identifier (`agentId`)**:
> Agents are assigned a sequential custom ID with prefix `AGT-` (e.g., `AGT-1001`, `AGT-1002`). Agents can log in via `/api/v1/auth/login` using either their registered email address or their `agentId` (or `customId`).



---

### 3. Agent Team & Agency Hierarchy Management

Allows agency leads to build and manage associate sub-agent rosters and team sales performance.

#### A. Get Agent Team Roster (`GET /api/v1/agents/:id/team`)
- **Authentication**: None (Public / 300s TTL cache)
- Returns agency lead info, team name, and full list of team associates.

##### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Agent team roster retrieved successfully",
  "data": {
    "agentId": "650000000000000000000001",
    "agencyName": "Apex Realty Group",
    "teamName": "Apex Advisory Team",
    "isAgencyLead": true,
    "teamSize": 2,
    "teamMembers": [
      {
        "_id": "650000000000000000000002",
        "name": "Rohan Sharma",
        "role": "junior_agent",
        "email": "rohan@apexrealty.com",
        "phone": "+919876543210",
        "designation": "Commercial Property Associate",
        "dealsClosed": 6,
        "joinedAt": "2026-08-19T10:00:00.000Z"
      }
    ]
  }
}
```

#### B. Add Team Member (`POST /api/v1/agents/:id/team`)
- **Authentication**: Bearer Token (`agent` profile owner or `admin`)
- **Roles Allowed**: `associate`, `specialist`, `junior_agent`, `team_lead`, `coordinator`

##### Request Body
```json
{
  "name": "Rohan Sharma",
  "role": "junior_agent",
  "email": "rohan@apexrealty.com",
  "phone": "+919876543210",
  "designation": "Commercial Property Associate",
  "dealsClosed": 6
}
```

#### C. Update Team Member (`PATCH /api/v1/agents/:id/team/:memberId`)
- **Authentication**: Bearer Token (`agent` profile owner or `admin`)

#### D. Remove Team Member (`DELETE /api/v1/agents/:id/team/:memberId`)
- **Authentication**: Bearer Token (`agent` profile owner or `admin`)

---

### 4. Agent Q&A & Locality Advisory

Enables property buyers, sellers, and tenants to seek expert advice from licensed agents regarding locality trends, legal documentation, stamp duty, property valuation, and loan financing.

#### 4.1. List Agent Questions (`GET /api/v1/agents/:id/questions`)
- **Authentication**: None (Public / 120s TTL cache)
- **Query Parameters**: `category`, `status`, `isPinned`, `search`, `sortBy`, `page`, `limit`
- **Response**: Paginated list of questions with answers thread.

#### 4.2. Ask Agent a Question (`POST /api/v1/agents/:id/questions`)
- **Authentication**: `Bearer <token>` (`authenticate`)
- **Request Body**:
  ```json
  {
    "title": "What are the registration and stamp duty charges in Whitefield?",
    "content": "I am purchasing a resale 3BHK flat in Whitefield. Can you outline the total government registration fees, stamp duty percentages, and standard advocate vetting charges?",
    "category": "legal_and_documentation",
    "isPrivate": false,
    "tags": ["stamp-duty", "registration", "whitefield"]
  }
  ```

#### 4.3. Get Agent Q&A Statistics (`GET /api/v1/agents/:id/qa-stats`)
- **Authentication**: None (Public / 300s TTL cache)
- **Response `200 OK`**: Returns total questions, answered ratio, official agent replies count, and category breakdown.

