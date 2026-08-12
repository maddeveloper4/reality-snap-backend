# 🚢 Deployment & Operational Playbook

This document details production build compilation, Docker container deployment, Pino structured logging, process monitoring, and graceful shutdown procedures.

---

## 📦 Production Compilation & Execution

To compile TypeScript source files to production JavaScript:

```bash
# Build TypeScript output to dist/
npm run build

# Start production node process
npm start
```

---

## 🐳 Docker Deployment

### Production Dockerfile Pattern
```dockerfile
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY package*.json ./
RUN npm ci --only=production
COPY --from=builder /app/dist ./dist

EXPOSE 5001
CMD ["node", "dist/server.js"]
```

---

## 🪵 Pino Structured Logging

- Development mode formats logs using `pino-pretty`.
- Production mode outputs raw JSON formatted log strings directly to `stdout`, enabling log aggregators (e.g. Datadog, AWS CloudWatch, ELK) to ingest metrics seamlessly.

---

## 🛑 Graceful Shutdown Sequence

When receiving termination signals (`SIGINT`, `SIGTERM`), the server performs ordered cleanup:
1. Closes HTTP listener to stop accepting new requests.
2. Closes Socket.io gateway connections (`closeSocketGateway`).
3. Clears scheduled background cron job timers (`stopScheduledJobs`).
4. Disconnects Redis client (`disconnectRedis`).
5. Closes Mongoose MongoDB connection pool (`disconnectDB`).
6. Exits Node.js process with code `0`.
