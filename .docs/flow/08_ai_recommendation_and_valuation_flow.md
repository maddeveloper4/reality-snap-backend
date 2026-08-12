# 🤖 AI Recommendation & Valuation Flow

This document details how real estate attributes are combined with market statistics to construct context prompts for OpenAI valuation models and cache predictions in Redis.

---

## 🤖 AI Valuation & Prompt Construction Sequence

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant Server as AI Service
    participant Cache as Redis Cache
    participant DB as MongoDB (Property & Market Stats)
    participant OpenAI as OpenAI API (GPT-4o)

    User->>Server: GET /api/v1/ai/growth-prediction/:propertyId
    Server->>Cache: Check key "ai:prediction:propertyId"
    alt Cache Hit
        Cache-->>Server: Return cached prediction JSON
    else Cache Miss
        Server->>DB: Fetch property details & locality price history
        Server->>Server: Build structured prompt context (Area, Type, Historical trends)
        Server->>OpenAI: Request completion (temperature: 0.2, response_format: json)
        OpenAI-->>Server: Return JSON completion payload
        Server->>Cache: Set cache key with TTL 24 hours
    end
    Server-->>User: HTTP 200 OK (AI Prediction Score & Breakdown)
```
