# 🔐 Auth API Specification

The Auth API manages user registration, authentication, JWT dual-token issuance, session persistence, password recovery, verification, and logout mechanisms.

---

## 📌 Base Endpoint: `/api/v1/auth`

### 1. Register User
Registers a new user account on the platform.

- **Method**: `POST`
- **Path**: `/api/v1/auth/register`
- **Authentication**: None Required
- **Rate Limit**: Auth Rate Limiter (10 req/15min)

#### Request Body
```json
{
  "name": "Jane Doe",
  "email": "jane.doe@example.com",
  "password": "SecurePassword123!",
  "phone": "+1234567890",
  "role": "buyer"
}
```

#### Response `201 Created`
```json
{
  "success": true,
  "statusCode": 201,
  "message": "User registered successfully. Verification email sent.",
  "data": {
    "user": {
      "id": "650000000000000000000001",
      "name": "Jane Doe",
      "email": "jane.doe@example.com",
      "role": "buyer",
      "isVerified": false
    },
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6..."
  }
}
```

---

### 2. Login
Authenticates credentials, returns an Access Token in JSON, and sets Refresh Token in `HttpOnly` cookie.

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
      "id": "650000000000000000000001",
      "name": "Jane Doe",
      "email": "jane.doe@example.com",
      "role": "buyer"
    },
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6..."
  }
}
```

---

### 3. Refresh Token
Exchanges a valid Refresh Cookie for a new JWT Access Token.

- **Method**: `POST`
- **Path**: `/api/v1/auth/refresh`
- **Headers / Cookie**: `refreshToken` cookie required
- **Authentication**: Cookie-based

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Access token refreshed",
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6..."
  }
}
```

---

### 4. Logout
Revokes current session token and clears the `refreshToken` cookie.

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

### 5. Forgot Password
Sends a password reset link to user's registered email address.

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
  "message": "Password reset instructions sent to email."
}
```

---

### 6. Reset Password
Resets account password using token delivered via email.

- **Method**: `POST`
- **Path**: `/api/v1/auth/reset-password`

#### Request Body
```json
{
  "token": "reset_token_abc123",
  "newPassword": "NewSecurePassword456!"
}
```

---

### 7. Get Current User (`/me`)
Fetches profile information for the authenticated user.

- **Method**: `GET`
- **Path**: `/api/v1/auth/me`
- **Authentication**: Bearer Token (`authenticate` middleware)

#### Response `200 OK`
```json
{
  "success": true,
  "statusCode": 200,
  "data": {
    "id": "650000000000000000000001",
    "name": "Jane Doe",
    "email": "jane.doe@example.com",
    "role": "buyer",
    "avatar": "https://cdn.realitysnap.com/avatars/user1.jpg"
  }
}
```

---

### 8. Manage Sessions
- `GET /api/v1/auth/sessions`: List active login sessions.
- `DELETE /api/v1/auth/sessions/:sessionId`: Revoke specific session.
- `POST /api/v1/auth/logout-all`: Invalidate all active sessions for current user.
