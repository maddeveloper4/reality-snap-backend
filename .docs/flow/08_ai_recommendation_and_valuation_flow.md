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
