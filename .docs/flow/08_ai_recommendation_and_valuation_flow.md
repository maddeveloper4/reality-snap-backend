# 🤖 AI Recommendation & Valuation Flow

This document details how real estate attributes, financial algorithms, and market statistics interact with OpenAI models (GPT-4o & DALL-E 3) and Redis caching layers.

---

## 📌 1. AI Valuation & Prediction Sequence (Cache-Aside Pattern)

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant Server as AI Service
    participant Cache as Redis Cache
    participant DB as MongoDB (Property Data)
    participant OpenAI as OpenAI API (GPT-4o)

    User->>Server: GET /api/v1/ai/growth-prediction/:propertyId
    Server->>Cache: Check key "ai:growth-prediction:propertyId"
    alt Cache Hit
        Cache-->>Server: Return cached JSON payload
    else Cache Miss
        Server->>DB: Fetch property details & locality stats
        Server->>Server: Construct prompt context (Location, Price/sqft, Age)
        alt OpenAI API Available
            Server->>OpenAI: Request completion (temperature: 0.3, json_object)
            OpenAI-->>Server: Return prediction JSON payload
        else API Error / Fallback
            Server->>Server: Generate structured heuristic growth model
        end
        Server->>Cache: Set cache key with 24-hour TTL
    end
    Server-->>User: HTTP 200 OK (Growth Prediction Payload)
```

---

## 📌 2. Interactive Real Estate AI Assistant Chat Flow

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant Server as AI Assistant Controller
    participant DB as MongoDB (Property Context)
    participant OpenAI as OpenAI API (GPT-4o)

    User->>Server: POST /api/v1/ai/chat (message, history, propertyId?)
    opt Property Context Provided
        Server->>DB: Fetch property attributes by propertyId
        DB-->>Server: Return property context details
    end
    Server->>Server: Build system role message + user context
    alt OpenAI API Key Available
        Server->>OpenAI: Send chat completion request (temperature: 0.7)
        OpenAI-->>Server: Return completion response text
    else Offline / Fallback
        Server->>Server: Generate contextual real estate guidance response
    end
    Server-->>User: HTTP 200 OK (Reply string + follow-up suggestions)
```

---

## 📌 3. Smart Property Recommendation Engine Flow

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant Server as Recommendation Service
    participant DB as MongoDB (Properties)

    User->>Server: POST /api/v1/ai/recommendations (budget, locality, city, bedrooms)
    Server->>DB: Query properties matching city, locality, budget & bedrooms
    DB-->>Server: Return candidate property records
    Server->>Server: Score each property suitability & construct AI reasoning
    Server-->>User: HTTP 200 OK (Ranked recommendations + suitability scores)
```

---

## 📌 4. Virtual Room Staging & Financial Calculators Flow

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant Server as AI Controller
    participant OpenAI as OpenAI DALL-E 3
    participant DB as MongoDB (Property)

    alt Virtual Staging Request
        User->>Server: POST /api/v1/ai/staging/:propertyId? (roomDescription, style)
        Server->>OpenAI: Generate staging image (dall-e-3, 1024x1024)
        OpenAI-->>Server: Return image URL
        opt propertyId provided
            Server->>DB: Append staging image to property.stagingImages
        end
        Server-->>User: HTTP 200 OK (Staging Image URL)
    else Financial Calculation Request (EMI / Affordability)
        User->>Server: GET /api/v1/ai/emi-calculator or /affordability
        Server->>Server: Compute financial loan EMI & 50% FOIR cap math
        Server-->>User: HTTP 200 OK (EMI / Max Property Price breakdown)
    end
```

---

## 📌 5. AI Vastu Compliance Analysis Sequence

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant Server as AI Service
    participant Cache as Redis Cache
    participant DB as MongoDB (Property)
    participant OpenAI as OpenAI API (GPT-4o)

    alt Property-Bound Request
        User->>Server: GET /api/v1/ai/vastu-analysis/:propertyId
        Server->>DB: Fetch property facing & room layout features
    else Standalone On-Demand Request
        User->>Server: POST /api/v1/ai/vastu-analysis (facing, entrance, kitchen, bedroom, pooja)
    end
    Server->>Cache: Check cached Vastu result key (24h TTL)
    alt Cache Hit
        Cache-->>Server: Return cached compliance payload
    else Cache Miss
        Server->>Server: Compute deterministic 8-quadrant directional score matrix
        alt OpenAI API Key Available
            Server->>OpenAI: Request Vastu Shastra analysis & non-destructive remedies
            OpenAI-->>Server: Return structured JSON (quadrant analysis, doshas, remedies)
        else Offline / Heuristic Fallback
            Server->>Server: Generate rule-based dosha identification and traditional remedies
        end
        Server->>Cache: Store computed analysis in Redis
    end
    Server-->>User: HTTP 200 OK (Vastu Score, Directional Breakdown, Remedies)
```

---

## 📌 6. AI Rental Yield & 3-Year Cashflow Forecaster Sequence

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant Server as AI Service
    participant Cache as Redis Cache
    participant DB as MongoDB (Property Comps)

    alt Property-Bound Request
        User->>Server: GET /api/v1/ai/rental-forecast/:propertyId
        Server->>DB: Fetch listing price, size, bedrooms & locality
    else Standalone Deal Analyzer
        User->>Server: POST /api/v1/ai/rental-forecast (price, areaSqFt, locality, furnishing)
    end
    Server->>Cache: Check rental forecast cache key (24h TTL)
    alt Cache Hit
        Cache-->>Server: Return cached rental projection
    else Cache Miss
        Server->>DB: Aggregate active rental comps (listingType: 'rent') in locality
        DB-->>Server: Return avgRentPerSqFt & sample count
        Server->>Server: Apply furnishing multipliers (unfurnished/semi/fully)
        Server->>Server: Deduct maintenance dues, property taxes & vacancy allowance (NOI)
        Server->>Server: Compute 3-year escalation schedule (compound 6.5% - 7.5% YoY)
        Server->>Cache: Store forecast in Redis
    end
    Server-->>User: HTTP 200 OK (Gross/Net Yields, 3-Year Cashflow, Tenant Profile)
```

---

## 📌 7. AI Smart Deal Negotiation Insights Sequence

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant Server as AI Service
    participant Cache as Redis Cache
    participant DB as MongoDB (Property & Comps)
    participant OpenAI as OpenAI API (GPT-4o)

    alt 1-Click Property Negotiation Playbook
        User->>Server: GET /api/v1/ai/negotiation-insights/:propertyId (Auth)
        Server->>DB: Fetch property listing details
        Server->>Server: Derive Days on Market (DOM) from createdAt / relistedAt
    else Custom Deal Analyzer
        User->>Server: POST /api/v1/ai/negotiation-insights (Auth, price, DOM, condition)
    end
    Server->>Cache: Check negotiation insights cache key (12h TTL)
    alt Cache Hit
        Cache-->>Server: Return cached negotiation playbook
    else Cache Miss
        Server->>DB: Aggregate average price/sq.ft in locality
        DB-->>Server: Return locality average rate benchmark
        Server->>Server: Calculate price delta, opening anchor offer & walkaway ceiling
        alt OpenAI API Key Available
            Server->>OpenAI: Request tactical negotiation playbook & non-price concessions
            OpenAI-->>Server: Return structured negotiation strategy
        else Offline / Heuristic Fallback
            Server->>Server: Generate rule-based tactics (stamp duty split, parking slot inclusion)
        end
        Server->>Cache: Store negotiation playbook in Redis
    end
    Server-->>User: HTTP 200 OK (Anchor Offer, Closing Target, Tactics & Concessions)
```

