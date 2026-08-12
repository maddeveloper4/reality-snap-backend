# 👔 Agent API Specification

The Agent API manages registered real estate agents, broker verification badges, active listings portfolios, and agent performance metrics.

---

## 📌 Base Endpoint: `/api/v1/agents`

### 1. List Real Estate Agents
- **Method**: `GET`
- **Path**: `/api/v1/agents`
- **Caching**: 300s TTL (`agent:list`)
- **Query Params**: `city`, `agencyName`, `verified`, `specialization`

---

### 2. Agent Management
- `GET /api/v1/agents/:id`: Detailed agent profile & active listings.
- `POST /api/v1/agents`: Register as verified real estate agent.
- `PATCH /api/v1/agents/:id`: Update agent bio, coverage areas & license credentials.
