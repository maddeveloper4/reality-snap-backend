# 📐 Coding Standards & Module Architecture

This document defines the architectural patterns and coding standards used across the hybrid-monolith server.

---

## 🏗️ Module Blueprint Structure

Each module in `src/modules/<module-name>/` follows a strict layered separation of concerns:

```
src/modules/property/
├── property.routes.ts        <- Express Route definitions & middleware binding
├── property.controller.ts    <- Request handling & HTTP response serialization
├── property.service.ts       <- Business logic, DB operations & Redis caching
├── property.model.ts         <- Mongoose Schema definition & Indexing
└── property.validator.ts     <- Zod input validation schemas
```

---

## 📜 Architectural Rules

1. **Controller Layer**:
   - Controllers MUST NOT contain raw database queries or direct Mongoose invocations.
   - Controllers MUST delegate business tasks to the Service layer.
   - Controllers wrap execution with `asyncHandler` to avoid unhandled promise rejections.

2. **Validation Layer**:
   - Every input payload (`body`, `query`, `params`) MUST be validated using Zod via `validateRequest` middleware prior to controller entry.

3. **Service Layer**:
   - Services implement business rules, database queries, and Redis caching.
   - Services throw `AppError` instances for expected failure conditions (e.g. `new AppError('Property not found', 404)`).

4. **Response Utilities**:
   - Use `sendSuccessResponse(res, statusCode, message, data, meta)` (or `sendSuccess`) for all HTTP responses to guarantee consistent JSON structure.

5. **Authorization & RBAC Middleware**:
   - Endpoints requiring specific administrative or domain capabilities MUST use `requirePermission('<module>:<action>')` (e.g. `requirePermission('properties:verify')`) or `requireAnyPermission(...)` rather than hardcoding user roles.
   - For role-level gating across high-level user types, use `authorizeRoles('admin', 'agent')`.
   - Super Admin accounts and wildcard permissions (`*`, `<module>:*`) automatically bypass granular constraints.
