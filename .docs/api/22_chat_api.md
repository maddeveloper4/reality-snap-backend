# 💬 Chat HTTP API Specification

The Chat API provides REST endpoints for initializing direct buyer-agent conversations, loading message history, thread summaries, and marking messages as read.

---

## 📌 Base Endpoint: `/api/v1/chat`

- **Authentication**: Bearer Token required (`authenticate`)

---

### 1. Chat Endpoints
- `POST /api/v1/chat/conversations`: Create or retrieve existing conversation thread with recipient (`recipientId`, `propertyId`).
- `GET /api/v1/chat/conversations`: List active chat conversations with recent message snippets and unread badge counts.
- `GET /api/v1/chat/conversations/:id`: Retrieve single conversation thread metadata.
- `GET /api/v1/chat/conversations/:id/messages`: Paginated message history for a conversation thread.
- `POST /api/v1/chat/conversations/:id/messages`: Send HTTP fallback text/media message in conversation.
- `PATCH /api/v1/chat/conversations/:id/read`: Mark all messages in conversation as read.
