# 🔐 Auth API Specification

The Auth API manages user registration, authentication, JWT dual-token issuance, session persistence, password recovery, verification, and logout mechanisms.

---

## 📌 Base Endpoint: `/api/v1/auth`

### 1. Register User
Registers a new user account on the platform.

- **Method**: `POST`
- **Path**: `/api/v1/auth/register`
- **Authentication**: None Required (Public)
- **Rate Limit**: Auth Rate Limiter (10 req/15min)

> [!SECURITY]
> **Privilege Escalation Guard**: The `role` field strictly accepts public roles: `'buyer' | 'agent' | 'owner' | 'builder' | 'vendor'`. Registration with `role: 'admin'` is strictly blocked. Administrator accounts are provisioned exclusively via internal secure database seeders or super-admin management.

#### Request Body
```json
{
  "name": "Jane Doe",
  "email": "jane.doe@example.com",
  "password": "SecurePassword123!",
  "phone": "+919876543210",
  "role": "buyer"
}
```

#### Response `201 Created`
```json
{
  "success": true,
  "statusCode": 201,
  "message": "User registered successfully",
  "data": {
    "user": {
      "_id": "650000000000000000000001",
      "customId": "BYR-10001",
      "name": "Jane Doe",
      "email": "jane.doe@example.com",
      "phone": "+919876543210",
      "role": "buyer",
      "isEmailVerified": false,
      "isPhoneVerified": false
    },
    "tokens": {
      "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6...",
      "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6..."
    }
  }
}
```

---

### 2. Login (Dual Identifier: Email or Custom Role ID)
Authenticates credentials using **either standard email OR custom role ID** (e.g., `VND-1042`, `AGT-1001`, `BYR-10001`, `BLD-1001`, `OWN-1001`, `ADM-1001`), returns JWT tokens in JSON, and sets `refreshToken` in `HttpOnly` cookie.

- **Method**: `POST`
- **Path**: `/api/v1/auth/login`
- **Authentication**: None Required
- **Rate Limit**: Auth Rate Limiter (10 req/15min)

> [!TIP]
> **Flexible Login Identifiers**: The `email` property accepts either a standard email (`"user@example.com"`) or any valid Custom Role ID (`"VND-1042"`). Alternatively, clients can pass `"identifier": "VND-1042"` or `"customId": "VND-1042"`. Identifiers are case-insensitive (e.g. `vnd-1042` resolves automatically to `VND-1042`).

#### Request Body (Option A: Using Standard Email)
```json
{
  "email": "jane.doe@example.com",
  "password": "SecurePassword123!"
}
```

#### Request Body (Option B: Using Custom Role ID)
```json
{
  "email": "VND-1042",
  "password": "SecurePassword123!"
}
```
*(Or alternatively: `{"identifier": "VND-1042", "password": "SecurePassword123!"}`)*

#### Response `200 OK`
- **Set-Cookie Header**: `refreshToken=eyJhbG...; Path=/; HttpOnly; Secure; SameSite=Lax`

```json
{
  "success": true,
  "statusCode": 200,
  "message": "Login successful",
  "data": {
    "user": {
      "_id": "650000000000000000000001",
      "customId": "VND-1042",
      "name": "Apex Interiors",
      "email": "vendor@apex.com",
      "role": "vendor"
    },
    "tokens": {
      "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6...",
      "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6..."
    }
  }
}
```

---

### 3. Google OAuth 2.0 Social Login
Authenticates an existing user or automatically provisions a new buyer account via Google ID Token (`credential`), issuing dual JWT tokens.

- **Method**: `POST`
- **Path**: `/api/v1/auth/google`
- **Authentication**: None Required (Public)
- **Rate Limit**: Auth Rate Limiter (10 req/15min)

#### Request Body
```json
{
  "credential": "eyJhbGciOiJSUzI1NiIsImtpZCI6...",
  "role": "buyer"
}
```

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Google authentication successful",
  "data": {
    "user": {
      "_id": "650000000000000000000001",
      "name": "Jane Doe",
      "email": "jane.doe@gmail.com",
      "avatar": "https://lh3.googleusercontent.com/a/...",
      "role": "buyer",
      "isEmailVerified": true
    },
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6..."
  }
}
```

---

### 4. Refresh Token
Exchanges a valid Refresh Cookie or header for a new JWT Access & Refresh Token pair.

- **Method**: `POST`
- **Path**: `/api/v1/auth/refresh`
- **Authentication**: Cookie or Request Body (`refreshToken`)

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Tokens refreshed successfully",
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6..."
  }
}
```

> [!NOTE]
> **JWT Claims & Dynamic RBAC Payload**:
> The decoded `accessToken` contains user identity along with granular role metadata:
> ```json
> {
>   "id": "650000000000000000000001",
>   "customId": "BYR-10001",
>   "email": "jane.doe@example.com",
>   "name": "Jane Doe",
>   "role": "buyer",
>   "roleId": "650000000000000000000002",
>   "permissions": ["properties:read", "projects:read", "vendors:read", "agents:read", "leads:write", "reviews:write", "qa:read", "qa:write", "saved:manage"]
> }
> ```

---

### 5. Get Current User Profile (`GET /api/v1/auth/me`)
Retrieves the currently authenticated user profile from verified JWT credentials or session store.

- **Method**: `GET`
- **Path**: `/api/v1/auth/me`
- **Authentication**: Bearer Token (`authenticate`)

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "User profile retrieved successfully",
  "data": {
    "user": {
      "_id": "650000000000000000000001",
      "customId": "BYR-10001",
      "name": "Jane Doe",
      "email": "jane.doe@example.com",
      "phone": "+919876543210",
      "role": "buyer",
      "isEmailVerified": true,
      "isPhoneVerified": true
    }
  }
}
```

---

### 6. Logout
Revokes current session in database and clears the `refreshToken` cookie.

- **Method**: `POST`
- **Path**: `/api/v1/auth/logout`
- **Authentication**: None / Cookie

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Logged out successfully"
}
```

---

### 7. Forgot Password
Sends a 6-digit password reset OTP code wrapped in a branded HTML email template (valid for 10 minutes).

- **Method**: `POST`
- **Paths**: `/api/v1/auth/password/forgot` (Primary), `/api/v1/auth/forgot-password` (Alias)
- **Rate Limit**: Auth Rate Limiter (10 req/15min)
- **Email Delivery**: Dispatches branded Reality Snap HTML email (`getPasswordResetEmail`) containing bold OTP code box, expiry badge, and security disclaimer.


#### Request Body
```json
{
  "email": "jane.doe@example.com"
}
```

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "If that email address exists in our database, we will send an OTP."
}
```

---

### 6. Reset Password
Resets account password using verified OTP code.

- **Method**: `POST`
- **Paths**: `/api/v1/auth/password/reset` (Primary), `/api/v1/auth/reset-password` (Alias)
- **Rate Limit**: Auth Rate Limiter (10 req/15min)

#### Request Body
```json
{
  "email": "jane.doe@example.com",
  "otp": "123456",
  "newPassword": "NewSecurePassword456!"
}
```

---

### 7. Change Password
Changes password for authenticated user.

- **Method**: `POST` or `PUT`
- **Paths**: `/api/v1/auth/password/change` (Primary), `/api/v1/auth/change-password` (Alias)
- **Authentication**: Bearer Token (`authenticate`)

#### Request Body
```json
{
  "currentPassword": "SecurePassword123!",
  "newPassword": "NewSecurePassword456!"
}
```

---

### 8. OTP Request & Verification
- `POST /api/v1/auth/otp/request` & `POST /api/v1/auth/send-phone-otp`: Request OTP via Email or Phone (Accepts `{ identifier, type }` or `{ phone }` or `{ email }`).
- `POST /api/v1/auth/otp/verify` & `POST /api/v1/auth/verify-phone`: Verify received OTP code.
- `POST /api/v1/auth/email/verify` & `POST /api/v1/auth/verify-email`: Verify registration OTP for email address.

---

### 9. Profile Update Alias
- `PUT /api/v1/auth/update-profile` & `PATCH /api/v1/auth/update-profile`: Update user profile details and preferences (alias to `/users/profile`).

---

### 10. Session Management & Global Logout
- `GET /api/v1/auth/sessions`: List active login sessions for authenticated user (`authenticate`).
- `DELETE /api/v1/auth/sessions/:sessionId`: Revoke specific session ID (`authenticate`).
- `POST /api/v1/auth/logout-all`: Invalidate all active sessions for current user (`authenticate`).

---

### 11. Biometric Authentication & Session Refresh (Mobile Apps)

Enables mobile users (iOS FaceID / Android Biometrics) to pair their device, sign in cryptographically, and refresh sessions with single-use rotating tokens.

#### 11.1. Enable Biometric on Device
- **Method**: `POST`
- **Path**: `/api/v1/auth/biometric/enable`
- **Authentication**: Bearer Token (`authenticate`)
- **Request Body**:
  ```json
  {
    "deviceId": "iphone-15-pro-device-id",
    "deviceName": "My iPhone 15 Pro",
    "publicKey": "optional-device-public-key"
  }
  ```
- **Response `200 OK`**:
  ```json
  {
    "success": true,
    "statusCode": 200,
    "message": "Biometric authentication enabled successfully on this device",
    "data": {
      "deviceId": "iphone-15-pro-device-id",
      "biometricToken": "7f8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b"
    }
  }
  ```

#### 11.2. Biometric Login & Token Rotation
- **Method**: `POST`
- **Path**: `/api/v1/auth/biometric/login`
- **Authentication**: None (Public / Rate Limited)
- **Request Body**:
  ```json
  {
    "deviceId": "iphone-15-pro-device-id",
    "biometricToken": "7f8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b"
  }
  ```
- **Response `200 OK`**:
  ```json
  {
    "success": true,
    "statusCode": 200,
    "message": "Biometric login successful",
    "data": {
      "user": {
        "id": "650000000000000000000001",
        "name": "Jane Doe",
        "email": "jane.doe@example.com",
        "role": "buyer"
      },
      "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6...",
      "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6...",
      "biometricToken": "9a0b1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e6f7a8b7f8b9c0d1e2f3a4b5c6d7e8f"
    }
  }
  ```

#### 11.3. Disable Biometric on Device
- **Method**: `POST`
- **Path**: `/api/v1/auth/biometric/disable`
- **Authentication**: Bearer Token (`authenticate`)
- **Request Body**:
  ```json
  {
    "deviceId": "iphone-15-pro-device-id"
  }
  ```

