# ⏱️ Background Jobs & Scheduled Tasks

This document describes the in-process background job scheduler, Distributed Redis Locking (`job:lock:*`) mechanism, execution frequencies, and error recovery policies.

---

## 🛠️ Background Jobs Registry

The server initializes 4 primary background tasks (`src/jobs/index.ts`):

| Job Name | Interval | Redis Lock TTL | Function | Purpose |
|---|---|---|---|---|
| `auction-status` | 5 Minutes | 295s | `syncAuctionStatuses` | Transitions upcoming auctions to `active` and past auctions to `ended`. |
| `listing-expiry` | 60 Minutes | 3595s | `expireStaleListings` | Retires active property listings older than 45 days as `expired`, alerts owners, and dispatches 5-day advance renewal reminders. |
| `subscription-lifecycle` | 30 Minutes | 1795s | `processSubscriptionLifecycle` | Demotes expired subscribers, dispatches expiration alerts & 3-day renewal notices. |
| `location-stats` | 6 Hours | 21595s | `refreshLocationStatistics` | Aggregates locality average price/sqft and listing density metrics. |

---

## 🔒 Multi-Node Redis Lock Synchronization Sequence

```mermaid
sequenceDiagram
    autonumber
    participant NodeA as Application Instance A
    participant NodeB as Application Instance B
    participant Redis as Redis Cache Server
    participant DB as MongoDB Data Store

    Note over NodeA,NodeB: Timer Ticks concurrently on both instances
    NodeA->>Redis: SET job:lock:auction-status "LOCKED" EX 295 NX
    NodeB->>Redis: SET job:lock:auction-status "LOCKED" EX 295 NX
    Redis-->>NodeA: OK (Lock Acquired)
    Redis-->>NodeB: NULL (Lock Failed)

    Note over NodeB: Node B skips execution tick
    NodeA->>DB: Execute syncAuctionStatuses() task
    DB-->>NodeA: Task complete
    NodeA->>Redis: DEL job:lock:auction-status
```
