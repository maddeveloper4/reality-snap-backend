# 🧪 Testing Strategy & Execution Guide

This document describes the testing setup, Jest configuration, Supertest API automation, MongoDB Memory Server, and Testcontainers setup.

---

## 🧪 Test Suite Hierarchy

The codebase segregates tests into three distinct levels (`tests/` directory):

```
tests/
├── unit/         <- Fast isolated unit tests for services & utility functions
├── integration/  <- Service layer integration with MongoDB Memory Server
└── api/          <- Full HTTP API endpoint tests via Supertest
```

---

## 🚀 Running Test Commands

```bash
# Run all tests
npm test

# Run unit tests only
npm run test:unit

# Run integration tests only
npm run test:integration

# Run full API E2E tests
npm run test:api

# Run test coverage report
npm run test:coverage
```

---

## 🧰 Test Environment Features

- **MongoDB Memory Server**: Spins up an in-memory MongoDB instance for fast, clean isolation without affecting persistent databases.
- **Testcontainers**: Supports real MongoDB & Redis container instantiation for full production parity integration testing.
