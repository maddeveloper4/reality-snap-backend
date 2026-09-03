# 🔔 Notification & Push API Specification

The Notification API provides in-app alert tracking, unread counters, FCM multi-device push token management, multi-channel notification toggles (Push, Email, SMS, WhatsApp), and delivery digest frequency configuration (`instant`, `daily`, `weekly`, `muted`).

---

## 📌 Base Endpoint: `/api/v1/notifications`
- **Authentication**: `Bearer <token>` (Required for all notification endpoints)

---

## 📡 Endpoints

### 1. Retrieve In-App Notification Feed (`GET /api/v1/notifications`)
- Retrieves the chronological feed of in-app notifications for the authenticated user.

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Notifications retrieved",
  "data": [
    {
      "_id": "650000000000000000000050",
      "user": "650000000000000000000001",
      "title": "New Lead Inquiry",
      "message": "Alice Buyer inquired about Luxury 3BHK Villa",
      "type": "lead",
      "isRead": false,
      "link": "/leads/650000000000000000000012",
      "createdAt": "2026-08-19T10:00:00.000Z"
    }
  ]
}
```

---

### 2. Mark All Notifications as Read (`PATCH /api/v1/notifications/read-all`)
- Resets all unread notification items to read status.
- **Response**: `200 OK`

---

### 3. Mark Single Notification as Read (`PATCH /api/v1/notifications/:id/read`)
- **Response**: `200 OK`

---

### 4. Delete Notification (`DELETE /api/v1/notifications/:id`)
- **Response**: `200 OK`

---

### 5. Get Notification Preferences (`GET /api/v1/notifications/preferences`)
- Retrieves the user's multi-channel delivery configuration and digest frequency settings.

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Notification preferences retrieved",
  "data": {
    "_id": "650000000000000000000070",
    "user": "650000000000000000000001",
    "channels": {
      "push": true,
      "email": true,
      "sms": true,
      "whatsapp": false
    },
    "categories": {
      "leads": true,
      "propertyAlerts": true,
      "auctionUpdates": true,
      "marketing": false
    },
    "frequency": "instant",
    "createdAt": "2026-08-19T10:00:00.000Z",
    "updatedAt": "2026-08-19T10:00:00.000Z"
  }
}
```

---

### 6. Update Notification Preferences (`PUT` / `PATCH /api/v1/notifications/preferences`)
- **Method**: `PUT` or `PATCH`
- **Request Body**:
```json
{
  "channels": {
    "whatsapp": true,
    "email": false
  },
  "categories": {
    "marketing": false
  },
  "frequency": "daily"
}
```
- **Response**: `200 OK` with updated preference object.

---

### 7. Register FCM Push Device Token (`POST /api/v1/notifications/push-token` & `/fcm-token`)
- **Request Body**:
```json
{
  "token": "eX_fcm_token_device_abc123",
  "platform": "android"
}
```
- **Response**: `200 OK`

---

### 8. Remove FCM Push Device Token (`DELETE /api/v1/notifications/push-token`)
- **Request Body**:
```json
{
  "token": "eX_fcm_token_device_abc123"
}
```
- **Response**: `200 OK`
