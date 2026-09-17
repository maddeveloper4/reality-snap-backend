# 🛠️ Vendor API Specification

The Vendor API provides a comprehensive suite for real estate service providers (e.g., home inspectors, interior designers, legal advisors, architects, contractors, packers & movers) to authenticate, publish listings, manage consultation booking slots, and handle customer quotes.

---

## 📌 Base Endpoint: `/api/v1/vendors`

---

## 1. Authentication & Onboarding

### 1.1 Vendor Registration
- **Method**: `POST`
- **Path**: `/api/v1/vendors/register`
- **Rate Limit**: 500 requests / 15 mins
- **Authentication**: None (Public)
- **Request Body**:
  ```json
  {
    "name": "Acme Interior Studio",
    "email": "vendor@acmeinteriors.com",
    "password": "Password@123",
    "phone": "+919876543210"
  }
  ```
- **Response (`201 Created`)**:
  ```json
  {
    "success": true,
    "statusCode": 201,
    "message": "Vendor registered successfully",
    "data": {
      "user": {
        "_id": "650000000000000000000001",
        "customId": "VND-1001",
        "name": "Acme Interior Studio",
        "email": "vendor@acmeinteriors.com",
        "role": "vendor"
      },
      "accessToken": "eyJhbGciOi...",
      "refreshToken": "eyJhbGciOi..."
    }
  }
  ```

### 1.2 Vendor Login (Dual Identifier: Email or Vendor ID)
- **Method**: `POST`
- **Path**: `/api/v1/vendors/login`
- **Rate Limit**: 500 requests / 15 mins
- **Authentication**: None (Public)
- **Description**: Authenticates vendors using **either their email address OR their Vendor ID** (e.g. `VND-1001` or `VND-1042`).
- **Request Body (Option A: Using Standard Email)**:
  ```json
  {
    "email": "vendor@acmeinteriors.com",
    "password": "Password@123"
  }
  ```
- **Request Body (Option B: Using Vendor ID)**:
  ```json
  {
    "email": "VND-1001",
    "password": "Password@123"
  }
  ```
  *(Or: `{"identifier": "VND-1001", "password": "Password@123"}` or `{"vendorId": "VND-1001", "password": "Password@123"}`)*
- **Response (`200 OK`)**:
  ```json
  {
    "success": true,
    "statusCode": 200,
    "message": "Vendor login successful",
    "data": {
      "user": {
        "_id": "650000000000000000000001",
        "customId": "VND-1001",
        "name": "Acme Interior Studio",
        "email": "vendor@acmeinteriors.com",
        "role": "vendor"
      },
      "accessToken": "eyJhbGciOi...",
      "refreshToken": "eyJhbGciOi..."
    }
  }
  ```
  *Sets HTTP-only `refreshToken` cookie.*

### 1.3 Vendor Logout
- **Method**: `POST`
- **Path**: `/api/v1/vendors/logout`
- **Authentication**: `Bearer <token>` (Authenticated)
- **Response (`200 OK`)**:
  ```json
  {
    "success": true,
    "statusCode": 200,
    "message": "Vendor logout successful"
  }
  ```

### 1.4 Vendor KYC Document Upload
- **Method**: `POST`
- **Path**: `/api/v1/vendors/kyc`
- **Authentication**: `Bearer <token>` (Vendor)
- **Request Body**:
  ```json
  {
    "docType": "business_registration",
    "docNumber": "GSTIN36AABCU9603R1ZM",
    "documentUrl": "https://storage.realitysnap.com/kyc/gst-doc.pdf"
  }
  ```

---

## 2. Directory & Discovery Endpoints

### 2.1 List Vendors Directory
- **Method**: `GET`
- **Path**: `/api/v1/vendors`
- **Query Parameters**:
  - `category` *(optional)*: `interior_design`, `legal_advisory`, `architecture`, `home_loans`, `cleaning`, `packers_movers`, `general_maintenance`
  - `city` *(optional)*: e.g., `Hyderabad`
  - `search` *(optional)*: Text query against name & description
  - `page` *(optional, default: 1)*
  - `limit` *(optional, default: 10, max: 100)*
- **Authentication**: None (Public, Cached 300s)

### 2.2 Get Vendor Categories
- **Method**: `GET`
- **Path**: `/api/v1/vendors/categories`
- **Authentication**: None (Public, Cached 600s)
- **Response (`200 OK`)**: Returns array of supported categories.

### 2.3 Filter Vendors by Category
- **Method**: `GET`
- **Path**: `/api/v1/vendors/category/:category`
- **Authentication**: None (Public, Cached 300s)

### 2.4 Get Vendor Details by ID
- **Method**: `GET`
- **Path**: `/api/v1/vendors/:id` (Alias: `GET /api/v1/vendors/listings/:id`)
- **Authentication**: None (Public, Cached 300s)

---

## 3. Vendor Listing & Profile Management

### 3.1 Get Logged-in Vendor Profile
- **Method**: `GET`
- **Path**: `/api/v1/vendors/my-profile`
- **Authentication**: `Bearer <token>` (Vendor)

### 3.2 Get Logged-in Vendor Listings
- **Method**: `GET`
- **Path**: `/api/v1/vendors/my-listings` (Alias: `GET /api/v1/vendors/listings`)
- **Authentication**: `Bearer <token>` (Vendor)

### 3.3 Create Vendor Business Listing
- **Method**: `POST`
- **Path**: `/api/v1/vendors` (Alias: `POST /api/v1/vendors/listings`)
- **Authentication**: `Bearer <token>` (Vendor with **Approved KYC**)
- **Request Body**:
  ```json
  {
    "name": "Livspace Interiors Hyderabad",
    "category": "interior_design",
    "description": "Complete modular kitchen and turnkey home interior solutions.",
    "phone": "+919876543210",
    "email": "hyderabad@livspace.com",
    "website": "https://www.livspace.com",
    "city": "Hyderabad",
    "serviceAreas": ["Banjara Hills", "Jubilee Hills", "Gachibowli", "Hitec City"],
    "pricing": "Starting from ₹1,50,000",
    "experience": 8,
    "address": "Road No 36, Jubilee Hills, Hyderabad",
    "portfolio": [
      {
        "title": "Modern 3BHK Interior at Financial District",
        "url": "https://example.com/portfolio/livspace-1.jpg"
      }
    ]
  }
  ```

### 3.4 Update Vendor Profile
- **Method**: `PATCH` / `PUT`
- **Path**: `/api/v1/vendors/:id` (Alias: `PUT /api/v1/vendors/listings/:id`)
- **Authentication**: `Bearer <token>` (Owner Vendor or Admin)

### 3.5 Delete Vendor Profile
- **Method**: `DELETE`
- **Path**: `/api/v1/vendors/:id` (Alias: `DELETE /api/v1/vendors/listings/:id`)
- **Authentication**: `Bearer <token>` (Owner Vendor or Admin)

### 3.6 Verify Vendor Profile (Admin Badge)
- **Method**: `PATCH`
- **Path**: `/api/v1/vendors/:id/verify`
- **Authentication**: `Bearer <token>` (Admin Only)
- **Request Body**:
  ```json
  {
    "isVerified": true
  }
  ```

---

## 4. Consultation Booking Slots & Appointments

### 4.1 Query Available Booking Slots
- **Method**: `GET`
- **Path**: `/api/v1/vendors/:id/slots`
- **Query Parameters**: `date` *(YYYY-MM-DD, optional)*
- **Authentication**: None (Public)

### 4.2 Add Available Booking Slots
- **Method**: `POST`
- **Path**: `/api/v1/vendors/:id/slots`
- **Authentication**: `Bearer <token>` (Vendor Owner or Admin)
- **Request Body**:
  ```json
  {
    "slots": [
      { "date": "2026-09-15", "timeSlot": "10:00 AM - 11:00 AM" },
      { "date": "2026-09-15", "timeSlot": "02:00 PM - 03:00 PM" }
    ]
  }
  ```

### 4.3 Book a Consultation Slot
- **Method**: `POST`
- **Path**: `/api/v1/vendors/:id/book-slot`
- **Authentication**: `Bearer <token>` (Authenticated User)
- **Request Body**:
  ```json
  {
    "slotId": "650000000000000000000099",
    "clientName": "Jane Doe",
    "clientPhone": "+919876543210",
    "clientEmail": "jane@example.com",
    "userNotes": "Need interior design consultation for 3BHK luxury flat"
  }
  ```

### 4.4 Update Slot Status
- **Method**: `PATCH`
- **Path**: `/api/v1/vendors/:id/slots/:slotId`
- **Authentication**: `Bearer <token>` (Vendor Owner or Admin)
- **Request Body**:
  ```json
  {
    "status": "available"
  }
  ```

### 4.5 Delete a Booking Slot
- **Method**: `DELETE`
- **Path**: `/api/v1/vendors/:id/slots/:slotId`
- **Authentication**: `Bearer <token>` (Vendor Owner or Admin)
- **Response (`200 OK`)**:
  ```json
  {
    "success": true,
    "statusCode": 200,
    "message": "Booking slot deleted successfully"
  }
  ```

---

## 5. Quotes & Leads

### 5.1 Request Vendor Quote
- **Method**: `POST`
- **Path**: `/api/v1/vendors/:id/quote`
- **Authentication**: None / Optional
- **Request Body**:
  ```json
  {
    "name": "Alex Smith",
    "email": "alex@example.com",
    "phone": "+919876543210",
    "message": "Looking for turnkey kitchen renovation estimate."
  }
  ```

### 5.2 Get Received Inquiries / Leads
- **Method**: `GET`
- **Path**: `/api/v1/vendors/inquiries`
- **Authentication**: `Bearer <token>` (Vendor)

---

## 6. Saved / Favorite Vendors

Users can bookmark vendors to their personal favorites list via the User API:
- **Save Vendor**: `POST /api/v1/users/saved-vendors/:vendorId`
- **Unsave Vendor**: `DELETE /api/v1/users/saved-vendors/:vendorId`
- **List Saved Vendors**: `GET /api/v1/users/saved-vendors`

*(See [03_user_api.md](03_user_api.md) for full request/response schemas and pagination support).*

