# Auction Cron Job, Dates, & Status Lifecycle Audit Report

**System**: Reality-Snap Backend Real Estate & Bank Auction Platform  
**Target Module**: Auction Background Job Scheduler (`src/jobs/auction-status.job.ts`), Query Filters, Dates, and Lifecycle State Machine  
**Test Suite Executed**: `tests/api/auction-cron-dates.e2e.test.ts`  
**Execution Date**: September 7, 2026  
**Overall Engine Health**: **PASSING (15 / 15 Automated E2E Tests Passed — 100%)**  
**Audit Finding Summary**: Core synchronization logic is robust and transitions documents reliably; however, **4 critical latency and client-synchronization discrepancies were uncovered** regarding the 5-minute interval tick, startup delays, frontend `'live'` vs `'active'` badge mismatches, and raw `?status=active` query filtering.

---

## 1. Executive Summary

An in-depth automated and architectural audit was performed on Reality-Snap's **Auction Cron Job (`syncAuctionStatuses`)**, its background scheduler (`src/jobs/index.ts`), API date queries (`/upcoming`, `?status=active`, etc.), and live bidding enforcement windows.

### Key Audit Metrics
| Metric | Status / Value | Details |
|---|:---:|---|
| **Automated Test Results** | **15 / 15 PASSED (100%)** | Full lifecycle automated suite passed in ~19.0s |
| **Cron Job Interval** | `5 minutes` (`300,000 ms`) | Configured in `src/jobs/index.ts` |
| **Concurrency Protection** | Distributed Lock + Local Set | Redis `job:lock:auction-status` with TTL fallback |
| **Date Timezone Handling** | UTC (ISO 8601) | Mongoose BSON Date + Zod `z.coerce.date()` |
| **Upcoming / Live Filter Logic** | Hybrid Compound Query | `/upcoming` returns both `upcoming` + `active` with `endTime >= now` |
| **Identified Critical Bugs/Gaps** | **4 Findings** | Latency block on bids, startup delay, UI badge mismatch, query leakage |

---

## 2. Cron Job Architecture & Mechanism Walkthrough

### 2.1 Scheduler Initialization (`src/jobs/index.ts` & `src/server.ts`)
The server launches background jobs via `startScheduledJobs()` during HTTP server boot:
```typescript
export const JOBS: readonly ScheduledJob[] = [
  { name: 'auction-status', intervalMs: 5 * MINUTE, run: syncAuctionStatuses },
  { name: 'listing-expiry', intervalMs: 60 * MINUTE, run: expireStaleListings },
  { name: 'location-stats', intervalMs: 6 * 60 * MINUTE, run: refreshLocationStatistics },
  { name: 'subscription-lifecycle', intervalMs: 30 * MINUTE, run: processSubscriptionLifecycle },
];
```

#### Concurrency & Multi-Node Safety (`runSafely`):
1. **Redis Distributed Mutex**: Acquires `job:lock:auction-status` with `SET NX EX <TTL>`. If another server instance holds the lock, execution skips gracefully.
2. **Local Re-entrancy Protection**: Maintains an in-memory `runningJobs = new Set<string>()` to prevent concurrent execution on the same Node event loop.
3. **Graceful Teardown**: `stopScheduledJobs()` clears active `NodeJS.Timeout` timers and frees resources during `SIGTERM`/`SIGINT`.

---

## 3. Auction Lifecycle & State Machine Transitions

```mermaid
stateDiagram-v2
    [*] --> Upcoming: Auction Created (startTime > now)
    [*] --> Active: Immediate Auction (startTime <= now <= endTime)
    Upcoming --> Active: Cron Tick (startTime <= now)
    Active --> Completed_Sold: Cron Tick (endTime <= now, Reserve Met)
    Active --> Completed_Unsold: Cron Tick (endTime <= now, No Bids / Reserve Unmet)
    Active --> Completed_Manual: Owner / Admin Complete Action (PATCH /:id/complete)
    Completed_Sold --> [*]
    Completed_Unsold --> [*]
```

### Stage 1: Auction Creation & Status Derivation
- **Input Schema**: Validated via Zod `createAuctionSchema` (`src/modules/auction/auction.validator.ts`). Note that `status` is deliberately excluded from `createAuctionSchema` to prevent client tampering.
- **Initial Status Computation**:
  ```typescript
  const now = new Date();
  const derivedStatus = input.startTime <= now && input.endTime >= now ? 'active' : 'upcoming';
  ```
- **Property Transition**: The associated property listing is automatically shifted to `status: 'in-auction'` to prevent double-listing or conflicting sales.

### Stage 2: Upcoming → Active Transition
- **Trigger**: Every 5 minutes, `syncAuctionStatuses()` executes:
  ```typescript
  const startingAuctions = await Auction.find({
    status: 'upcoming',
    startTime: { $lte: now },
  }).select('_id');

  if (startingAuctions.length > 0) {
    await Auction.updateMany(
      { _id: { $in: ids } },
      { $set: { status: 'active' } }
    );
    await cacheInvalidateNamespace(CACHE_KEYS.auctionList);
    await cacheInvalidateNamespace(CACHE_KEYS.auctionDetail);
  }
  ```
- **Effect**: Status updates to `'active'`. Redis caches for auction listings and details are invalidated.

### Stage 3: Active Bidding Window (`POST /api/v1/auctions/:id/bid`)
- Real-time timestamp comparison in `AuctionService.placeBid`:
  ```typescript
  const now = new Date();
  if (now < auction.startTime || now > auction.endTime || auction.status !== 'active') {
    throw new AppError('Bidding is only allowed while the auction is active', 400);
  }
  ```
- **Registration Check**: User must possess an approved registration (`status: 'approved'`).
- **Atomic Bid Update**: Uses `findOneAndUpdate` with concurrency guard (`currentHighestBid: { $lte: bid - increment }`).

### Stage 4: Active → Completed Transition & Settlement
- **Trigger**: `syncAuctionStatuses()` evaluates:
  ```typescript
  const endingAuctions = await Auction.find({
    status: 'active',
    endTime: { $lte: now },
  });
  ```
- **Settlement Logic Executed per Concluded Auction**:
  1. **Reserve Price Evaluation**:
     ```typescript
     const meetsReserve = !auction.reservePrice || (auction.currentHighestBid >= auction.reservePrice);
     const winnerId = (auction.highestBidder && meetsReserve) ? auction.highestBidder : null;
     ```
  2. **Document Update**: Sets `status: 'completed'`, `completedAt: new Date()`, `winnerId`, and `winningBidAmount`.
  3. **Property Status Routing**:
     - If Winner Declared (`winnerId !== null`): Property status transitions to `'sold'`.
     - If Unsold / Reserve Unmet (`winnerId === null`): Property status reverts to `'available'`.
  4. **Winner Notifications & Email**:
     - Winner receives an in-app notification (`type: 'auction'`).
     - Branded HTML settlement email sent via `getAuctionWinnerSettlementEmail()`.
     - Winner's `AuctionRegistration` record is updated to `status: 'approved'`.
  5. **Participant & Owner Notifications**:
     - All other registered participants receive "Auction Closed" in-app notifications.
     - Property owner receives "Auction Concluded" notification (`type: 'system'`) and `getAuctionOwnerConcludedEmail()`.

---

## 4. API Endpoints Date & Status Query Behavior

| Endpoint | Implemented Query Filter | Behavior & Date Accuracy |
|---|---|---|
| `GET /api/v1/auctions/upcoming` | `{ status: { $in: ['upcoming', 'active'] }, endTime: { $gte: now } }` | **Accurate**: Returns both scheduled upcoming auctions and ongoing live auctions that have not expired. Cleanly excludes expired auctions even before the cron job ticks. |
| `GET /api/v1/auctions?status=upcoming` | Same as `/upcoming` | **Accurate**: Automatically routes to the upcoming + active future filter. |
| `GET /api/v1/auctions?status=active` | `{ status: 'active' }` | **Slight Gap**: Does NOT filter by `endTime: { $gte: now }`. Leaks expired auctions if called between `endTime` and the next cron tick. |
| `GET /api/v1/auctions?status=completed` | `{ status: 'completed' }` | **Accurate**: Returns settled auctions. |
| `GET /api/v1/auctions` | `{}` (sorted by `startTime: 1`) | **Deterministic**: Returns full auction catalog ordered from earliest starting to latest. |

---

## 5. Automated Test Matrix Results

The test suite (`tests/api/auction-cron-dates.e2e.test.ts`) was executed with 15 focused tests verifying realistic timestamps, database persistence, and query filters.

| Suite Section | Test Case ID & Description | Timestamp Scenario | Result |
|---|---|---|:---:|
| **1. Creation & Derivation** | `1.1`: Future `startTime` derives `'upcoming'` | `startTime = +1h`, `endTime = +2h` | **PASS** |
| | `1.2`: Past `startTime` and future `endTime` derives `'active'` | `startTime = -1h`, `endTime = +1h` | **PASS** |
| | `1.3`: Reject creation if `endTime <= startTime` | `startTime = +2h`, `endTime = +1h` | **PASS** |
| **2. Cron Job Transitions** | `2.1`: Upcoming → Active transition when `startTime` passed | `startTime = -10m`, `endTime = +1h` | **PASS** |
| | `2.2`: Active → Completed, assign winner, mark property `'sold'` | `endTime = -5m`, Bid = 32L, Reserve = 30L | **PASS** |
| | `2.3`: Active → Completed, no bids, revert property to `'available'` | `endTime = -10m`, No bidder | **PASS** |
| | `2.4`: Active → Completed, reserve unmet, revert property to `'available'` | `endTime = -5m`, Bid = 35L, Reserve = 45L | **PASS** |
| | `2.5`: Downtime recovery (both `startTime` and `endTime` in past) | `startTime = -3h`, `endTime = -1h` | **PASS** |
| **3. API Date & Queries** | `3.1`: `/upcoming` returns both upcoming and live active auctions | Both present in DB | **PASS** |
| | `3.2`: `/upcoming` excludes expired auctions before cron runs | `endTime = -10m` with `status: 'active'` | **PASS** |
| | `3.3`: `?status=active` returns raw active documents | Raw status verification | **PASS** |
| **4. Bidding Validations** | `4.1`: Reject bids on upcoming auctions before `startTime` | `startTime = +1h` | **PASS** |
| | `4.2`: Reject bids after `endTime` even if DB status is still `'active'` | `endTime = -2m` | **PASS** |
| | `4.3`: Accept bids on active auctions within `[startTime, endTime]` | Valid live window | **PASS** |
| **5. Concurrency Guard** | `5.1`: `runSafely` suppresses overlapping execution | Concurrent job invocation | **PASS** |

---

## 6. Discrepancies, Latency Gotchas & Bugs Discovered

### Finding 1: 5-Minute Polling Lag Blocks Bidders at Scheduled Start Time (Severity: HIGH)
* **Location**: `src/jobs/index.ts:17` and `src/modules/auction/auction.service.ts:191`
* **Root Cause**: The auction status cron runs every **5 minutes** (`5 * MINUTE`). If an auction is scheduled to start at `10:00:00`, it remains marked `status: 'upcoming'` in the database until `10:05:00`.
* **Impact**: When a registered bidder attempts to bid at `10:00:05`, `placeBid` checks:
  ```typescript
  if (now < auction.startTime || now > auction.endTime || auction.status !== 'active') {
    throw new AppError('Bidding is only allowed while the auction is active', 400);
  }
  ```
  Because `auction.status` is still `'upcoming'`, the bidder is **rejected with HTTP 400** for up to 5 minutes after the auction was scheduled to start.

### Finding 2: `setInterval` Does Not Execute on Server Startup (Severity: MEDIUM)
* **Location**: `src/jobs/index.ts:77-81`
* **Root Cause**: `setInterval(() => void runSafely(job), job.intervalMs)` begins its first tick only after `intervalMs` (5 full minutes) has elapsed.
* **Impact**: Following any server deployment or restart, any auctions that should have transitioned during downtime remain stalled in `'upcoming'` or `'active'` for at least 5 minutes.

### Finding 3: Frontend Client Displays Active Auctions as "Upcoming" (Severity: HIGH)
* **Location**: `client/src/components/auction/AuctionCard.js:37-41`
* **Root Cause**: In `AuctionCard.js`:
  ```javascript
  const isLive = status === 'live';
  const badgeLabel = isLive ? 'Live Auction' : 'Upcoming';
  ```
  The backend database schema enum is `['upcoming', 'active', 'completed', 'cancelled']`. The backend never emits `'live'`, only `'active'`.
* **Impact**: `status === 'live'` always evaluates to `false`. On cards and search listings, **live active auctions display an "Upcoming" green badge instead of "Live Auction"**!
* **Comparison**: `client/src/pages/auction/[id].js` handles both (`active` and `live`), but `AuctionCard.js` does not.

### Finding 4: Raw `GET /api/v1/auctions?status=active` Leaks Concluded Auctions (Severity: LOW)
* **Location**: `src/modules/auction/auction.service.ts:274`
* **Root Cause**: While `/upcoming` explicitly adds `filter.endTime = { $gte: new Date() }`, `?status=active` merely queries `{ status: 'active' }`.
* **Impact**: If an auction ended at `10:02:00` and the cron job runs at `10:05:00`, querying `GET /api/v1/auctions?status=active` at `10:03:00` still returns the ended auction.

---

## 7. Recommended Production Remediations

### Remediation 1: Immediate Execution and Dynamic Status Activation in `placeBid`
In `src/modules/auction/auction.service.ts`, allow bidding if the current time is within the start/end window, and automatically advance the status:
```typescript
// Allow bid if time is valid and auto-advance status if cron tick has not yet arrived
const now = new Date();
if (now < auction.startTime || now > auction.endTime) {
  throw new AppError('Bidding is only allowed while the auction is active', 400);
}
if (auction.status === 'upcoming' && now >= auction.startTime) {
  auction.status = 'active';
  await auction.save();
}
```

### Remediation 2: Execute Jobs on Server Startup and Decrease Auction Tick Interval
In `src/jobs/index.ts`:
1. Reduce the `auction-status` interval from 5 minutes to 30 seconds or 1 minute.
2. Execute each job immediately on server startup before starting the interval timer:
```typescript
export const startScheduledJobs = (): void => {
  if (config.isTest) return;

  for (const job of JOBS) {
    // Run immediately on boot
    void runSafely(job);

    const timer = setInterval(() => void runSafely(job), job.intervalMs);
    timer.unref();
    timers.push(timer);
  }
};
```

### Remediation 3: Fix `AuctionCard.js` Badge Check
In `client/src/components/auction/AuctionCard.js:37`:
```javascript
// Check for both 'live' and 'active'
const isLive = status === 'live' || status === 'active';
const badgeColors = isLive 
  ? 'bg-[#FFE2E3] text-[#FF1F2A]' 
  : 'bg-[#ECFCE6] text-[#222222]';
const badgeLabel = isLive ? 'Live Auction' : 'Upcoming';
```

### Remediation 4: Add `endTime >= now` Filter to `status === 'active'` Queries
In `src/modules/auction/auction.service.ts:274`:
```typescript
} else if (query.status === 'active') {
  filter.status = 'active';
  filter.endTime = { $gte: new Date() };
} else {
  filter.status = query.status;
}
```

---

## 8. Conclusion

The Reality-Snap auction background job scheduler and date mechanisms are fundamentally sound, resilient against duplicate execution across cluster instances, and correctly manage property state, reserve pricing, notifications, and bidder registrations. 

Applying the 4 recommended optimizations above will eliminate startup delays, prevent premature bid rejections during the 5-minute cron lag, and ensure accurate "Live Auction" badges across all web pages.
