# Reality-Snap Developer Onboarding & Setup Guide

This guide provides step-by-step instructions for setting up, developing, testing, and deploying the **Reality-Snap Backend Service**.

---

## 💻 Prerequisites & System Requirements

Ensure the following runtimes and tools are installed on your local workstation:

- **Node.js:** v18.0.0 or higher
- **npm:** v9.0.0 or higher
- **MongoDB:** v6.0+ (Local service or MongoDB Atlas URI)
- **Redis Server:** v6.2+ (Local service or Redis Cloud)
- **Elasticsearch:** v8.x / v9.x (Optional for full-text search)

---

## 🛠️ Step-by-Step Environment Setup

### 1. Repository Setup & Dependency Installation

Navigate to the `server/` directory and install project dependencies:

```bash
cd server
npm install
```

### 2. Environment Configuration (`.env`)

Copy the template configuration file `.env.example` to create your local `.env` file:

```bash
cp .env.example .env
```

#### Core `.env` Key Reference

| Key Name | Sample Value | Description |
| :--- | :--- | :--- |
| `PORT` | `5000` | Local HTTP server port. |
| `NODE_ENV` | `development` | Runtime environment (`development`, `test`, `production`). |
| `MONGO_URI` | `mongodb://localhost:27017/reality-snap` | Primary MongoDB connection URI. |
| `REDIS_URL` | `redis://localhost:6379` | Redis cache connection string. |
| `JWT_SECRET` | `your_super_secret_jwt_key_here` | HMAC secret key for signing JWT tokens. |
| `JWT_EXPIRE` | `30d` | Access token lifespan. |
| `AWS_S3_BUCKET` | `reality-snap-media` | S3 bucket name for uploads. |
| `RAZORPAY_KEY_ID` | `rzp_test_xxxxxx` | Razorpay API key ID. |
| `OPENAI_API_KEY` | `sk-proj-xxxxxx` | OpenAI API key for AI valuation service. |

---

## ⚡ Database Seeding & Testing

### 1. Seeding Mock Data
Populate your local MongoDB instance with realistic users, properties, builders, projects, and magazine articles:

```bash
npm run seed
```

*Output:*
```text
[SEED] Database cleared successfully.
[SEED] Seeded 10 Users.
[SEED] Seeded 25 Properties with Geospatial Coordinates.
[SEED] Seeded 5 Builders & 8 Real Estate Projects.
[SEED] Seeding completed successfully!
```

### 2. Automated Testing Suite (`Jest`)
The test runner utilizes `mongodb-memory-server` to execute isolated unit and integration tests without polluting your live development database.

```bash
# Run full test suite with code coverage
npm test

# Run tests in watch mode during development
npx jest --watch
```

---

## 🚀 Running the Server locally

```bash
# Start server with Nodemon auto-reloading
npm run dev

# Start server in production mode
npm start
```

Once running, verify server health by requesting:
```bash
curl http://localhost:5000/health
# Response: {"status":"ok","timestamp":"2026-08-03T13:30:00.000Z"}
```

---

## 📐 Coding Standards & Conventions

### 1. Controller Async Error Pattern
Never write bare `try { ... } catch (err) { next(err); }` blocks in route controllers. Use the standard async wrapper pattern:

```javascript
// Good Practice (src/controllers/exampleController.js)
const catchAsync = require('../utils/catchAsync');
const AppError = require('../utils/appError');

exports.getExample = catchAsync(async (req, res, next) => {
  const data = await ExampleModel.findById(req.params.id);
  
  if (!data) {
    return next(new AppError('Resource not found', 404));
  }
  
  res.status(200).json({
    success: true,
    data,
  });
});
```

### 2. File Naming Conventions
- **Route Files:** camelCase (e.g. `savedSearches.js`, `propertyRoutes.js`)
- **Controller Files:** camelCase ending in `Controller.js` (e.g. `propertyController.js`)
- **Model Files:** PascalCase singular (e.g. `User.js`, `Property.js`, `Auction.js`)
- **Service Files:** camelCase ending in `Service.js` (e.g. `paymentService.js`, `aiService.js`)

---

## 📋 Pull Request (PR) Checklist

Before submitting a Pull Request, verify:

- [ ] All 21 route controllers have explicit input validation.
- [ ] No raw `req.body` instances are passed directly into Mongoose `.create()` or `.findByIdAndUpdate()` without whitelisting.
- [ ] Any new user query input converted to regular expressions is passed through `escapeRegExp()`.
- [ ] New database fields are documented in [`database-schema.md`](file:///d:/Workspace/MAD/Reality-Snap/server/docs/database-schema.md).
- [ ] All tests pass cleanly (`npm test`).
