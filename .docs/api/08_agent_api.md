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
- `GET /api/v1/agents/:id`: Detailed agent profile & active listings.
- `POST /api/v1/agents`: Register as verified real estate agent.
- `PATCH /api/v1/agents/:id`: Update agent bio, coverage areas & license credentials (Owner or Admin).
- `DELETE /api/v1/agents/:id`: Delete agent profile (Owner or Admin).
- `PATCH /api/v1/agents/:id/verify`: Toggle RERA / admin verified agent badge (Admin only).
  - Body: `{ "isVerified": true }`
