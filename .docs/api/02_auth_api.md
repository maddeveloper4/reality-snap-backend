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

### 2. Login
Authenticates credentials, returns JWT tokens in JSON and sets `refreshToken` in `HttpOnly` cookie.

- **Method**: `POST`
- **Path**: `/api/v1/auth/login`
- **Authentication**: None Required
- **Rate Limit**: Auth Rate Limiter (10 req/15min)

#### Request Body
```json
{
  "email": "jane.doe@example.com",
  "password": "SecurePassword123!"
}
```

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
      "name": "Jane Doe",
      "email": "jane.doe@example.com",
      "role": "buyer"
    },
    "tokens": {
      "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6...",
      "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6..."
    }
  }
}
```

---

### 3. Refresh Token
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

---

### 4. Logout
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

### 5. Forgot Password & OTP
Sends a 6-digit verification code / password reset OTP to email.

- **Method**: `POST`
- **Path**: `/api/v1/auth/forgot-password`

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
- **Path**: `/api/v1/auth/reset-password`

#### Request Body
```json
{
  "email": "jane.doe@example.com",
  "otp": "123456",
  "newPassword": "NewSecurePassword456!"
}
```

---

### 7. OTP Request & Verification
- `POST /api/v1/auth/otp/request`: Request OTP via Email or SMS (`identifier`, `type: 'email' | 'phone' | 'password_reset'`).
- `POST /api/v1/auth/otp/verify`: Verify received OTP code.
- `POST /api/v1/auth/verify-email`: Verify registration OTP for email address.

---

### 8. Session Management & Global Logout
- `GET /api/v1/auth/sessions`: List active login sessions for authenticated user (`authenticate`).
- `DELETE /api/v1/auth/sessions/:sessionId`: Revoke specific session ID (`authenticate`).
- `POST /api/v1/auth/logout-everywhere`: Invalidate all active sessions for current user (`authenticate`).
