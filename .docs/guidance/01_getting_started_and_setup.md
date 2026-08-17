# 🚀 Getting Started & Local Setup Guide

This guide provides instructions for setting up the local development environment for the Reality Snap backend server.

---

## 💻 Prerequisites

- **Node.js**: v20.x or higher
- **npm**: v10.x or higher
- **MongoDB**: Community Server 6.0+ or Atlas instance
- **Redis**: v6.0+ (Optional for dev, recommended for caching & job locks)

---

## ⚡ Quick Start Instructions

### 1. Clone Repository & Install Dependencies
```bash
cd server
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```

Ensure key settings match local infrastructure:
```ini
NODE_ENV=development
PORT=5001
MONGODB_URI=mongodb://localhost:27017/reality_snap_db
REDIS_URL=redis://localhost:6379
JWT_SECRET=dev_jwt_secret_key_32_characters_long_1234
JWT_REFRESH_SECRET=dev_refresh_secret_key_32_characters_long
COOKIE_SECRET=dev_cookie_secret_key_32_characters
```

### 3. Run Development Server
```bash
npm run dev
```
The server will start at `http://localhost:5001/api/v1/health`.

### 4. Running Tests & Type Checks
```bash
npm run type-check   # Verify TypeScript types
npm test             # Execute Jest test suite
```
