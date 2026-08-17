# 🏗️ Architecture Overview & Request Lifecycle

This document describes the layered hybrid-monolith architecture of the Reality Snap backend server, depicting request handling pipelines, middleware order, controller-service abstraction, and data persistence interfaces.

---

## 🗺️ High-Level System Architecture

```mermaid
graph TD
    UserClient[Web / Mobile Client] -->|HTTP REST & Socket.io| SecurityLayer[Helmet & CORS & HPP]
    SecurityLayer --> RateLimiter[Express & Redis Rate Limiter]
    RateLimiter --> Parser[JSON / Cookie / UrlEncoded Parser]
    Parser --> Router[Express Module Routers /api/v1/*]
    
    subgraph Express Hybrid-Monolith
        Router --> AuthMW[Authentication & RBAC Middleware]
        AuthMW --> Validator[Zod Schema Request Validator]
        Validator --> Controller[Module Controller Layer]
        Controller --> Service[Module Service Layer]
    end

    Service --> MongoORM[(MongoDB Mongoose ORM)]
    Service --> RedisCache[(Redis In-Memory Cache)]
    Service --> SocketIO[Socket.io Realtime Gateway]
    Service --> ExternalServices[SendGrid Email / Twilio SMS / OpenAI]
```

---

## ⚡ HTTP Request Lifecycle Sequence

```mermaid
sequenceDiagram
    autonumber
    actor Client
    participant Express as Express App
    participant Security as Security & RateLimiter
    participant Router as API Router
    participant Auth as Auth Middleware
    participant Validator as Zod Validator
    participant Controller as Controller
    participant Service as Service Layer
    participant Cache as Redis Cache
    participant DB as MongoDB

    Client->>Express: HTTP GET /api/v1/properties?city=Metropolis
    Express->>Security: Pass security headers & IP checks
    Security-->>Express: Allowed
    Express->>Router: Match route handler
    Router->>Auth: Validate JWT / Session (if required)
    Auth-->>Router: Authenticated Context (req.user)
    Router->>Validator: Validate query parameters
    Validator-->>Router: Parsed & Sanitized Data
    Router->>Controller: Invoke controller action
    Controller->>Service: Call searchProperties(query)
    Service->>Cache: Check key "property:list:city=Metropolis"
    alt Cache Hit
        Cache-->>Service: Return cached JSON data
    else Cache Miss
        Service->>DB: Query MongoDB with geospatial filters
        DB-->>Service: Return property documents
        Service->>Cache: Set cache key with TTL 120s
    end
    Service-->>Controller: Return Domain DTOs
    Controller-->>Client: HTTP 200 OK Response (ApiResponse)
```
