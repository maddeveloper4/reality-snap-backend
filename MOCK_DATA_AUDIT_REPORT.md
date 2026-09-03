# Server Mock Data Audit Report.

This report documents all identified hardcoded mock data, dummy fallback values, fake contact details, and placeholder statistics across the `server/src` codebase, along with their resolution status.

---

## 1. Hardcoded Dummy Contacts in Inquiries & Quotes

### A. Auction Inquiry Route
- **File:** [`server/src/modules/auction/auction.routes.ts`](file:///e:/Workspace/MAD/Reality-Snap/server/src/modules/auction/auction.routes.ts#L108-L125)
- **Status:** **RESOLVED**
- **Resolution:** Added `optionalAuth` middleware. Sourced contact info from `(req as any).user?.email`, `phone`, `name` or `req.body`. Completely eliminated `'bidder@example.com'` and `'9999999999'`.

---

### B. Vendor Quote Route
- **File:** [`server/src/modules/vendor/vendor.routes.ts`](file:///e:/Workspace/MAD/Reality-Snap/server/src/modules/vendor/vendor.routes.ts#L80-L97)
- **Status:** **RESOLVED**
- **Resolution:** Added `optionalAuth` middleware. Sourced contact info dynamically from `(req as any).user` or `req.body`. Completely eliminated `'customer@example.com'` and `'9999999999'`.

---

## 2. Mock Order ID & Hardcoded Price in Lead Unlock

- **File:** [`server/src/modules/lead/lead.service.ts`](file:///e:/Workspace/MAD/Reality-Snap/server/src/modules/lead/lead.service.ts#L343-L354)
- **Status:** **RESOLVED**
- **Resolution:** Replaced fallback `499` with `updatedLead.price || 0`. Renamed variable `mockOrderId` to standard `orderId`.

---

## 3. Hardcoded Fallback Values in AI Services

- **File:** [`server/src/modules/ai/ai.service.ts`](file:///e:/Workspace/MAD/Reality-Snap/server/src/modules/ai/ai.service.ts#L423-L450)
- **Status:** **RESOLVED**
- **Resolution:** Replaced fabricated `10000000` (1 Crore) and `3` BHK defaults with `property.price || 0` and `property.features?.bedrooms || 0`. Added early return for `price <= 0` with zero yields/rents instead of projecting fictitious cashflow.

---

## 4. Hardcoded Dummy Averages for Empty Localities

- **File:** [`server/src/modules/analytics/forecast.service.ts`](file:///e:/Workspace/MAD/Reality-Snap/server/src/modules/analytics/forecast.service.ts#L72-L88)
- **Status:** **RESOLVED**
- **Resolution:** Removed fabricated `8500000` (85L) avg price, `6500` avg price/sqft, and `2.0` demand velocity. When `totalListings === 0`, all metrics accurately evaluate to `0`. Updated test assertions in `tests/unit/forecast.test.ts`.

---

## 5. Agent Stats Mock Fallback

- **File:** [`server/src/modules/agent/agent.service.ts`](file:///e:/Workspace/MAD/Reality-Snap/server/src/modules/agent/agent.service.ts#L87-L90)
- **Status:** **RESOLVED**
- **Resolution:** Changed hardcoded defaults `5`, `4.8`, `24`, `12` to `0`:
  ```typescript
  experienceYears: agent.experienceYears || 0,
  rating: agent.rating || 0,
  dealsClosed: agent.dealsClosed || 0,
  reviewCount: agent.reviewCount || 0,
  ```

---

## Summary Matrix

| # | File | Line(s) | Category | Mock Value | Status |
|---|------|---------|----------|------------|--------|
| 1 | `auction.routes.ts` | 115–116 | Contact Fallback | `bidder@example.com`, `9999999999` | **RESOLVED** |
| 2 | `vendor.routes.ts` | 86–87 | Contact Fallback | `customer@example.com`, `9999999999` | **RESOLVED** |
| 3 | `lead.service.ts` | 344–345 | Pricing / Order ID | `|| 499`, `mockOrderId` | **RESOLVED** |
| 4 | `ai.service.ts` | 423, 426 | Price / Bedroom Fallback | `|| 10000000`, `|| 3` | **RESOLVED** |
| 5 | `forecast.service.ts` | 74–75, 88 | Empty Inventory Stats | `8500000`, `6500`, `2.0` | **RESOLVED** |
| 6 | `agent.service.ts` | 87–90 | Agent Performance Stats | `5`, `4.8`, `24`, `12` | **RESOLVED** |
