# Reality-Snap Database Models & Data Schema Guide

This document specifies the MongoDB database schema, Mongoose ODM models, data types, indexes, and entity relationships in the **Reality-Snap Backend**.

---

## 📐 Entity-Relationship (ER) Overview

```mermaid
erDiagram
    USER ||--o{ PROPERTY : "owns / lists"
    USER ||--o{ SUBSCRIPTION : "subscribes to"
    USER ||--o{ LEAD : "submits"
    USER ||--o{ REVIEW : "writes"
    USER ||--o{ SAVEDSEARCH : "configures"
    USER ||--o{ MESSAGE : "sends / receives"
    
    PROPERTY ||--o{ LEAD : "receives"
    PROPERTY ||--o{ REVIEW : "receives"
    PROPERTY ||--o| AUCTION : "auctioned in"

    BUILDER ||--o{ PROJECT : "develops"
    PROJECT ||--o{ PROPERTY : "contains"
    
    AGENT ||--o{ PROPERTY : "manages"
    VENDOR ||--o{ REVIEW : "receives"
```

---

## 🗄️ Detailed Mongoose Model Specifications

### 1. User Model (`src/models/User.js`)
Stores system users, credentials, role assignments, profile metadata, and saved favorites.

| Field Name | Type | Options / Constraints | Description |
| :--- | :--- | :--- | :--- |
| `name` | String | Required, Trim | Full user name. |
| `email` | String | Required, Unique, Lowercase | Primary account email. |
| `password` | String | Required, Select: false | bcrypt hashed password. |
| `phone` | String | Optional, Trim | Mobile contact number. |
| `role` | String | Enum: `['buyer', 'agent', 'owner', 'vendor', 'builder', 'moderator', 'content_manager', 'admin']` | Authorization access level (Default: `'buyer'`). |
| `avatar` | String | URL | Profile image S3 link. |
| `isVerified` | Boolean | Default: `false` | Account identity verification badge status. |
| `savedProperties` | `[ObjectId]` | Ref: `'Property'` | Array of favorited property ObjectIds. |
| `createdAt` | Date | Default: `Date.now` | Registration timestamp. |

---

### 2. Property Model (`src/models/Property.js`)
Central real estate listing model supporting residential, commercial, and land listings.

| Field Name | Type | Options / Constraints | Description |
| :--- | :--- | :--- | :--- |
| `title` | String | Required, Trim | Listing header title. |
| `slug` | String | Unique, Index | URL-friendly slugified string. |
| `description` | String | Required | Comprehensive listing text. |
| `propertyType` | String | Enum: `['apartment', 'villa', 'house', 'plot', 'commercial', 'office']` | Category of property. |
| `listingType` | String | Enum: `['sale', 'rent', 'lease']` | Listing transaction mode. |
| `price` | Number | Required, Min: 0 | Listing cost in INR. |
| `area` | Number | Required | Built-up area in Sq. Ft. |
| `bedrooms` | Number | Default: 0 | Number of bedrooms. |
| `bathrooms` | Number | Default: 0 | Number of bathrooms. |
| `location` | Object | `2dsphere` GeoJSON Index | Coordinates `{ type: 'Point', coordinates: [lng, lat] }`. |
| `address` | Object | `{ street, city, state, pincode }` | Physical address details. |
| `images` | `[String]` | Array of S3 URLs | Photo gallery links. |
| `owner` | ObjectId | Ref: `'User'`, Required | Listing creator user ID. |
| `project` | ObjectId | Ref: `'Project'` | Optional parent housing project. |
| `listingTier` | String | Enum: `['basic', 'featured', 'premium']` | Promotional visibility tier. |
| `status` | String | Enum: `['pending', 'active', 'sold', 'rejected']` | Moderation approval status. |
| `views` | Number | Default: 0 | Aggregate page view counter. |

---

### 3. Project Model (`src/models/Project.js`)
Multi-unit real estate project developments created by builders.

| Field Name | Type | Options / Constraints | Description |
| :--- | :--- | :--- | :--- |
| `name` | String | Required, Unique | Name of residential/commercial project. |
| `builder` | ObjectId | Ref: `'Builder'`, Required | Project developer profile reference. |
| `location` | Object | `2dsphere` GeoJSON | Geolocation point of project site. |
| `totalUnits` | Number | Required | Total inventory count. |
| `launchDate` | Date | Optional | Groundbreaking date. |
| `possessionDate` | Date | Optional | Expected handover date. |
| `amenities` | `[String]` | Array | Master amenities (Clubhouse, Pool, Gym). |

---

### 4. Builder Model (`src/models/Builder.js`)
Developer company profiles.

| Field Name | Type | Options / Constraints | Description |
| :--- | :--- | :--- | :--- |
| `companyName` | String | Required, Unique | Registered real estate company name. |
| `licenseNumber` | String | Required, Unique | Government / RERA registration license. |
| `experienceYears` | Number | Default: 0 | Years in operation. |
| `completedProjects` | Number | Default: 0 | Count of delivered developments. |
| `rating` | Number | Min: 0, Max: 5, Default: 0 | Average customer feedback score. |

---

### 5. Vendor Model (`src/models/Vendor.js`)
Ancillary home service providers (Interiors, Legal advice, Moving services).

| Field Name | Type | Options / Constraints | Description |
| :--- | :--- | :--- | :--- |
| `businessName` | String | Required | Name of service company. |
| `category` | String | Enum: `['interior_design', 'legal', 'home_inspection', 'packers_movers']` | Service domain. |
| `serviceCities` | `[String]` | Required | Coverage cities. |
| `user` | ObjectId | Ref: `'User'`, Unique | User account attached to vendor profile. |

---

### 6. Auction Model (`src/models/Auction.js`)
Property bidding event records.

| Field Name | Type | Options / Constraints | Description |
| :--- | :--- | :--- | :--- |
| `property` | ObjectId | Ref: `'Property'`, Required | Bidded property reference. |
| `startingBid` | Number | Required | Base opening bid amount. |
| `currentBid` | Number | Default: startingBid | Current top bid price. |
| `highestBidder` | ObjectId | Ref: `'User'` | Lead bidder user ID. |
| `startTime` | Date | Required | Auction launch timestamp. |
| `endTime` | Date | Required | Auction close timestamp. |
| `status` | String | Enum: `['upcoming', 'active', 'completed', 'cancelled']` | Lifecycle state. |

---

### 7. Lead Model (`src/models/Lead.js`)
Customer inquiries generated for property listings.

| Field Name | Type | Options / Constraints | Description |
| :--- | :--- | :--- | :--- |
| `property` | ObjectId | Ref: `'Property'`, Required | Target property. |
| `name` | String | Required | Buyer name. |
| `email` | String | Required | Buyer email address. |
| `phone` | String | Required | Contact phone number. |
| `message` | String | Required | Inquiry text. |
| `assignedAgent` | ObjectId | Ref: `'User'` | Receiving agent / owner user ID. |

---

### 8. Subscription Model (`src/models/Subscription.js`)
Tracks user membership tier and payment transaction bindings.

| Field Name | Type | Options / Constraints | Description |
| :--- | :--- | :--- | :--- |
| `user` | ObjectId | Ref: `'User'`, Required | Subscribed user ID. |
| `plan` | String | Enum: `['silver', 'gold', 'platinum']` | Paid plan tier. |
| `razorpayOrderId` | String | Unique | Payment gateway order ID reference. |
| `status` | String | Enum: `['created', 'active', 'expired', 'cancelled']` | Subscription status. |
| `validUntil` | Date | Required | Plan expiration timestamp. |

---

### 9–14. Auxiliary Models Summary

- **`Magazine.js`:** Articles, news, author credits, and SEO metadata.
- **`Message.js`:** Real-time chat messages between buyers and sellers.
- **`Notification.js`:** User notification logs (type, title, payload, read state).
- **`Review.js`:** Verified ratings (1–5 stars) and written reviews for agents & builders.
- **`SavedSearch.js`:** User alert criteria (price bounds, location, property type).
- **`AuditLog.js`:** System security audit trail recording administrative role edits and financial status overrides.

---

## ⚡ Indexing Strategy

1. **Geospatial Indexing:**  
   `Property.schema.index({ 'location': '2dsphere' })` and `Project.schema.index({ 'location': '2dsphere' })` enable high-speed `$near` radius queries.
2. **Text Search Indexing:**  
   `Property.schema.index({ title: 'text', description: 'text', 'address.city': 'text' })` supports full-text search fallbacks.
3. **Compound Query Indexes:**  
   `Property.schema.index({ status: 1, listingTier: -1, createdAt: -1 })` optimizes high-volume public marketplace listings feed.
