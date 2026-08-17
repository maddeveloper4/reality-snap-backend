# 🔔 Notification API Specification

The Notification API provides in-app alert tracking, unread badges, and user notification preference management.

---

## 📌 Base Endpoint: `/api/v1/notifications`

### 1. Notification Endpoints
- `GET /api/v1/notifications`: Retrieve user's in-app notification feed.
- `PATCH /api/v1/notifications/read-all`: Mark all notifications as read.
- `PATCH /api/v1/notifications/:id/read`: Mark single notification as read.
