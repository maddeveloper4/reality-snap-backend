# 🛡️ Security & Compliance Controls

This document outlines the security controls, header protection, rate limiters, input sanitization, and production secret validation policies implemented in the server.

---

## 🔒 Security Middleware Stack

```typescript
// Security Header Hardening
app.use(helmet());

// CORS Enforcement
app.use(cors({ origin: config.security.corsOrigin, credentials: true }));

// HTTP Parameter Pollution Protection
app.use(hpp());

// Global Rate Limiting
app.use(globalRateLimiter);
```

---

## 🔑 Production Secret Validation Policy

During production boot (`NODE_ENV=production`), `env.config.ts` enforces strict validation rules:
- `JWT_SECRET`, `JWT_REFRESH_SECRET`, and `COOKIE_SECRET` MUST be at least 32 characters in length.
- Dev default secrets (e.g. `re_marketplace_jwt_secret_key_2026_prod`) are strictly forbidden; if detected, the process terminates immediately with an error log.

---

## 🛑 Rate Limiting Thresholds

- **Global Rate Limit**: 100 requests per 15-minute window.
- **Auth Endpoint Rate Limit**: 15 requests per 15-minute window.
- **Write Endpoint Rate Limit**: 30 requests per minute.
- **Lead Submission Limit**: 20 requests per hour.
