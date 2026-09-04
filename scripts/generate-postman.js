const fs = require('fs');
const path = require('path');

const collection = {
  info: {
    name: "Reality Snap Backend API - Production Collection",
    description: "Industry-level Postman collection covering 100% of all API endpoints for Reality Snap property platform, module-wise numbered from 01 to 24. Includes pre-request scripts, automated token persistence test scripts, complete query parameters, path variables, and sample JSON payloads matching Zod validation schemas.",
    schema: "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
  },
  variable: [
    { key: "baseUrl", value: "http://localhost:5000/api/v1", type: "string" },
    { key: "authToken", value: "", type: "string" },
    { key: "refreshToken", value: "", type: "string" },
    { key: "adminToken", value: "", type: "string" },
    { key: "userId", value: "650000000000000000000001", type: "string" },
    { key: "propertyId", value: "650000000000000000000002", type: "string" },
    { key: "builderId", value: "650000000000000000000003", type: "string" },
    { key: "projectId", value: "650000000000000000000004", type: "string" },
    { key: "vendorId", value: "650000000000000000000005", type: "string" },
    { key: "agentId", value: "650000000000000000000006", type: "string" },
    { key: "leadId", value: "650000000000000000000007", type: "string" },
    { key: "auctionId", value: "650000000000000000000008", type: "string" },
    { key: "ticketId", value: "650000000000000000000009", type: "string" },
    { key: "conversationId", value: "650000000000000000000010", type: "string" },
    { key: "articleId", value: "650000000000000000000011", type: "string" },
    { key: "savedSearchId", value: "650000000000000000000012", type: "string" },
    { key: "subscriptionId", value: "650000000000000000000013", type: "string" },
    { key: "sessionId", value: "sess_123456789", type: "string" },
    { key: "addressId", value: "addr_123456789", type: "string" },
    { key: "kycId", value: "650000000000000000000099", type: "string" },
    { key: "adId", value: "650000000000000000000090", type: "string" },
    { key: "awardId", value: "650000000000000000000088", type: "string" },
    { key: "accreditationId", value: "650000000000000000000089", type: "string" }
  ],
  auth: {
    type: "bearer",
    bearer: [
      { key: "token", value: "{{authToken}}", type: "string" }
    ]
  },
  event: [
    {
      listen: "prerequest",
      script: {
        type: "text/javascript",
        exec: [
          "// Collection level pre-request script",
          "pm.request.headers.add({ key: 'Accept', value: 'application/json' });"
        ]
      }
    },
    {
      listen: "test",
      script: {
        type: "text/javascript",
        exec: [
          "// Global response validation",
          "pm.test('Response status code is valid', function () {",
          "    pm.expect(pm.response.code).to.be.oneOf([200, 201, 204, 400, 401, 403, 404, 409, 422, 429]);",
          "});",
          "pm.test('Response header is application/json', function () {",
          "    if (pm.response.code !== 204) {",
          "        pm.expect(pm.response.headers.get('Content-Type')).to.include('application/json');",
          "    }",
          "});"
        ]
      }
    }
  ],
  item: []
};

// Helper function to build postman item
function createRequestItem({ name, method, urlPath, query = [], pathVars = [], body = null, headers = [], isFormData = false, formDataFields = [], testScripts = [], auth = null }) {
  const itemHeaders = [...headers];
  let reqBody = undefined;

  if (body && !isFormData) {
    if (!itemHeaders.some(h => h.key.toLowerCase() === 'content-type')) {
      itemHeaders.push({ key: 'Content-Type', value: 'application/json', type: 'text' });
    }
    reqBody = {
      mode: 'raw',
      raw: JSON.stringify(body, null, 2),
      options: {
        raw: { language: 'json' }
      }
    };
  } else if (isFormData) {
    reqBody = {
      mode: 'formdata',
      formdata: formDataFields.map(f => ({
        key: f.key,
        type: f.type || 'file',
        src: f.src || '',
        value: f.value || '',
        description: f.description || ''
      }))
    };
  }

  const urlSegments = urlPath.replace(/^\//, '').split('/');
  const postmanUrl = {
    raw: `{{baseUrl}}/${urlSegments.join('/')}${query.length ? '?' + query.map(q => `${q.key}=${q.value}`).join('&') : ''}`,
    host: ["{{baseUrl}}"],
    path: urlSegments,
    query: query.map(q => ({ key: q.key, value: String(q.value), description: q.description || '', disabled: q.disabled || false })),
    variable: pathVars.map(p => ({ key: p.key, value: String(p.value), description: p.description || '' }))
  };

  const item = {
    name,
    request: {
      method,
      header: itemHeaders,
      url: postmanUrl
    }
  };

  if (auth !== null) {
    item.request.auth = auth;
  }

  if (reqBody) {
    item.request.body = reqBody;
  }

  if (testScripts && testScripts.length > 0) {
    item.event = [
      {
        listen: "test",
        script: {
          type: "text/javascript",
          exec: testScripts
        }
      }
    ];
  }

  return item;
}

// -------------------------------------------------------------
// MODULE 01: HEALTH
// -------------------------------------------------------------
const healthModule = {
  name: "01. Health",
  description: "API Health and Status endpoints",
  item: [
    createRequestItem({
      name: "Check Health Status",
      method: "GET",
      urlPath: "health",
      auth: { type: "noauth" },
      testScripts: [
        "pm.test('Health status is OK', function () {",
        "    pm.response.to.have.status(200);",
        "    var res = pm.response.json();",
        "    pm.expect(res.status).to.be.oneOf(['ok', 'success', true]);",
        "});"
      ]
    })
  ]
};

// -------------------------------------------------------------
// MODULE 02: AUTHENTICATION
// -------------------------------------------------------------
const authModule = {
  name: "02. Authentication",
  description: "User Registration, Authentication, Password & Session Management",
  item: [
    createRequestItem({
      name: "Register User",
      method: "POST",
      urlPath: "auth/register",
      auth: { type: "noauth" },
      body: {
        name: "John Doe",
        email: "john.doe@example.com",
        password: "Password123!",
        phone: "+919876543210",
        role: "buyer"
      },
      testScripts: [
        "pm.test('User registration successful', function () {",
        "    pm.expect(pm.response.code).to.be.oneOf([200, 201]);",
        "    var jsonData = pm.response.json();",
        "    if (jsonData.data && jsonData.data.accessToken) {",
        "        pm.collectionVariables.set('authToken', jsonData.data.accessToken);",
        "    }",
        "    if (jsonData.data && jsonData.data.refreshToken) {",
        "        pm.collectionVariables.set('refreshToken', jsonData.data.refreshToken);",
        "    }",
        "    if (jsonData.data && jsonData.data.user && jsonData.data.user._id) {",
        "        pm.collectionVariables.set('userId', jsonData.data.user._id);",
        "    }",
        "});"
      ]
    }),
    createRequestItem({
      name: "Login User",
      method: "POST",
      urlPath: "auth/login",
      auth: { type: "noauth" },
      body: {
        email: "john.doe@example.com",
        password: "Password123!"
      },
      testScripts: [
        "pm.test('Login successful and tokens persisted', function () {",
        "    pm.response.to.have.status(200);",
        "    var jsonData = pm.response.json();",
        "    if (jsonData.data && jsonData.data.accessToken) {",
        "        pm.collectionVariables.set('authToken', jsonData.data.accessToken);",
        "    }",
        "    if (jsonData.data && jsonData.data.refreshToken) {",
        "        pm.collectionVariables.set('refreshToken', jsonData.data.refreshToken);",
        "    }",
        "    if (jsonData.data && jsonData.data.user && jsonData.data.user._id) {",
        "        pm.collectionVariables.set('userId', jsonData.data.user._id);",
        "    }",
        "});"
      ]
    }),
    createRequestItem({
      name: "Forgot Password - Request OTP",
      method: "POST",
      urlPath: "auth/password/forgot",
      auth: { type: "noauth" },
      body: {
        email: "john.doe@example.com"
      }
    }),
    createRequestItem({
      name: "Reset Password with OTP",
      method: "POST",
      urlPath: "auth/password/reset",
      auth: { type: "noauth" },
      body: {
        email: "john.doe@example.com",
        otp: "123456",
        newPassword: "NewSecurePassword123!"
      }
    }),
    createRequestItem({
      name: "Request OTP (Email / Phone)",
      method: "POST",
      urlPath: "auth/otp/request",
      auth: { type: "noauth" },
      body: {
        identifier: "john.doe@example.com",
        type: "email"
      }
    }),
    createRequestItem({
      name: "Verify OTP",
      method: "POST",
      urlPath: "auth/otp/verify",
      auth: { type: "noauth" },
      body: {
        identifier: "john.doe@example.com",
        otp: "123456",
        type: "email"
      }
    }),
    createRequestItem({
      name: "Refresh Access Token",
      method: "POST",
      urlPath: "auth/refresh",
      auth: { type: "noauth" },
      body: {
        refreshToken: "{{refreshToken}}"
      },
      testScripts: [
        "pm.test('Token refreshed successfully', function () {",
        "    pm.response.to.have.status(200);",
        "    var jsonData = pm.response.json();",
        "    if (jsonData.data && jsonData.data.accessToken) {",
        "        pm.collectionVariables.set('authToken', jsonData.data.accessToken);",
        "    }",
        "});"
      ]
    }),
    createRequestItem({
      name: "Get Authenticated User Profile (Me)",
      method: "GET",
      urlPath: "auth/me"
    }),
    createRequestItem({
      name: "Change Password (Authenticated)",
      method: "POST",
      urlPath: "auth/password/change",
      body: {
        currentPassword: "Password123!",
        newPassword: "NewSecurePassword123!"
      }
    }),
    createRequestItem({
      name: "Verify Email with OTP (Authenticated)",
      method: "POST",
      urlPath: "auth/email/verify",
      body: {
        otp: "123456"
      }
    }),
    createRequestItem({
      name: "List Active User Sessions",
      method: "GET",
      urlPath: "auth/sessions"
    }),
    createRequestItem({
      name: "Revoke Specific Session",
      method: "DELETE",
      urlPath: "auth/sessions/:sessionId",
      pathVars: [{ key: "sessionId", value: "{{sessionId}}", description: "ID of session to revoke" }]
    }),
    createRequestItem({
      name: "Logout Everywhere (Revoke All Sessions)",
      method: "POST",
      urlPath: "auth/logout-all"
    }),
    createRequestItem({
      name: "Logout User",
      method: "POST",
      urlPath: "auth/logout"
    })
  ]
};

// -------------------------------------------------------------
// MODULE 03: USER MANAGEMENT
// -------------------------------------------------------------
const userModule = {
  name: "03. User Management",
  description: "User Profile, Address Book, Search History, Preferences & Admin Controls",
  item: [
    createRequestItem({
      name: "Get User Profile",
      method: "GET",
      urlPath: "users/profile"
    }),
    createRequestItem({
      name: "Update User Profile",
      method: "PATCH",
      urlPath: "users/profile",
      body: {
        name: "John Updated Doe",
        phone: "+919876543211",
        avatar: "https://example.com/images/avatar.jpg"
      }
    }),
    createRequestItem({
      name: "Delete My Account",
      method: "DELETE",
      urlPath: "users/me"
    }),
    createRequestItem({
      name: "Change Password (User Route)",
      method: "POST",
      urlPath: "users/change-password",
      body: {
        currentPassword: "Password123!",
        newPassword: "NewSecurePassword123!"
      }
    }),
    createRequestItem({
      name: "Toggle Save Property",
      method: "POST",
      urlPath: "users/save-property/:propertyId",
      pathVars: [{ key: "propertyId", value: "{{propertyId}}", description: "ID of property to save/unsave" }]
    }),
    createRequestItem({
      name: "Save Search Criteria",
      method: "POST",
      urlPath: "users/save-search",
      body: {
        title: "3BHK Apartments in Gachibowli",
        query: {
          city: "Hyderabad",
          locality: "Gachibowli",
          bedrooms: 3,
          propertyType: "apartment"
        }
      }
    }),
    createRequestItem({
      name: "Get Saved Addresses",
      method: "GET",
      urlPath: "users/addresses"
    }),
    createRequestItem({
      name: "Add Saved Address",
      method: "POST",
      urlPath: "users/addresses",
      body: {
        label: "home",
        line1: "Flat 402, Highrise Heights",
        landmark: "Near Cyber Towers",
        locality: "HITECH City",
        city: "Hyderabad",
        state: "Telangana",
        pincode: "500081",
        isDefault: true,
        lat: 17.4435,
        lng: 78.3772
      }
    }),
    createRequestItem({
      name: "Delete Saved Address",
      method: "DELETE",
      urlPath: "users/addresses/:addressId",
      pathVars: [{ key: "addressId", value: "{{addressId}}", description: "ID of saved address to remove" }]
    }),
    createRequestItem({
      name: "Update Preferences",
      method: "PUT",
      urlPath: "users/preferences",
      body: {
        notifications: true,
        currency: "INR",
        language: "en"
      }
    }),
    createRequestItem({
      name: "Get Search History",
      method: "GET",
      urlPath: "users/search-history"
    }),
    createRequestItem({
      name: "Submit KYC Document",
      method: "POST",
      urlPath: "users/kyc",
      body: {
        docType: "aadhaar",
        docNumberMasked: "XXXXXXXX1234",
        frontImageUrl: "https://cdn.realitysnap.com/documents/kyc-front.jpg",
        backImageUrl: "https://cdn.realitysnap.com/documents/kyc-back.jpg"
      }
    }),
    createRequestItem({
      name: "Get KYC Verification Status",
      method: "GET",
      urlPath: "users/kyc/status"
    }),
    createRequestItem({
      name: "List Users (Admin Only)",
      method: "GET",
      urlPath: "users",

      query: [
        { key: "page", value: "1", description: "Page number" },
        { key: "limit", value: "20", description: "Results per page" },
        { key: "search", value: "john", description: "Name/email keyword" },
        { key: "role", value: "buyer", description: "Filter by role" },
        { key: "isBanned", value: "false", description: "Filter banned users" }
      ]
    }),
    createRequestItem({
      name: "Get User By ID (Admin Only)",
      method: "GET",
      urlPath: "users/:id",
      pathVars: [{ key: "id", value: "{{userId}}", description: "Target User ID" }]
    }),
    createRequestItem({
      name: "Update User (Admin Only)",
      method: "PATCH",
      urlPath: "users/:id",
      pathVars: [{ key: "id", value: "{{userId}}", description: "Target User ID" }],
      body: {
        name: "John Admin Update",
        phone: "+919876543210",
        role: "agent",
        isBanned: false,
        isActive: true
      }
    }),
    createRequestItem({
      name: "Ban User (Admin Only)",
      method: "POST",
      urlPath: "users/:id/ban",
      pathVars: [{ key: "id", value: "{{userId}}", description: "Target User ID" }],
      body: {
        reason: "Violation of terms of service"
      }
    }),
    createRequestItem({
      name: "Unban User (Admin Only)",
      method: "POST",
      urlPath: "users/:id/unban",
      pathVars: [{ key: "id", value: "{{userId}}", description: "Target User ID" }]
    }),
    createRequestItem({
      name: "Delete User (Admin Only)",
      method: "DELETE",
      urlPath: "users/:id",
      pathVars: [{ key: "id", value: "{{userId}}", description: "Target User ID" }]
    })
  ]
};

// -------------------------------------------------------------
// MODULE 04: PROPERTIES
// -------------------------------------------------------------
const propertyModule = {
  name: "04. Properties",
  description: "Property Catalogues, Spatial & Geospatial Search, Listings Management & Analytics",
  item: [
    createRequestItem({
      name: "Get Properties List (Catalogue with Filters)",
      method: "GET",
      urlPath: "properties",
      auth: { type: "noauth" },
      query: [
        { key: "city", value: "Hyderabad", description: "City filter" },
        { key: "locality", value: "Gachibowli", description: "Locality filter" },
        { key: "listingType", value: "sale", description: "sale | rent | lease" },
        { key: "propertyType", value: "apartment", description: "apartment | villa | plot | commercial | office | land | house | factory | industrial_plot | cold_storage | hotel_resort | serviced_apartment | builder_floor" },
        { key: "minPrice", value: "5000000", description: "Minimum price in INR" },
        { key: "maxPrice", value: "25000000", description: "Maximum price in INR" },
        { key: "bedrooms", value: "3", description: "BHK bedroom count" },
        { key: "search", value: "luxury", description: "Search keyword" },
        { key: "nearLat", value: "17.4401", description: "Geospatial latitude" },
        { key: "nearLng", value: "78.3489", description: "Geospatial longitude" },
        { key: "radiusKm", value: "10", description: "Search radius in km" },
        { key: "page", value: "1", description: "Page number" },
        { key: "limit", value: "10", description: "Page limit" },
        { key: "sort", value: "newest", description: "price_asc | price_desc | newest | views" }
      ]
    }),
    createRequestItem({
      name: "Get Featured Properties",
      method: "GET",
      urlPath: "properties/featured",
      auth: { type: "noauth" }
    }),
    createRequestItem({
      name: "Get Nearby Properties",
      method: "GET",
      urlPath: "properties/nearby",
      auth: { type: "noauth" },
      query: [
        { key: "lat", value: "17.4401", description: "Latitude" },
        { key: "lng", value: "78.3489", description: "Longitude" },
        { key: "maxDistanceKm", value: "10", description: "Radius limit" }
      ]
    }),
    createRequestItem({
      name: "Get Properties in Map Bounding Box",
      method: "GET",
      urlPath: "properties/map",
      auth: { type: "noauth" },
      query: [
        { key: "swLat", value: "17.4000", description: "South-West Lat" },
        { key: "swLng", value: "78.3000", description: "South-West Lng" },
        { key: "neLat", value: "17.5000", description: "North-East Lat" },
        { key: "neLng", value: "78.4000", description: "North-East Lng" }
      ]
    }),
    createRequestItem({
      name: "Compare Properties by Query IDs",
      method: "GET",
      urlPath: "properties/compare",
      auth: { type: "noauth" },
      query: [
        { key: "ids", value: "650000000000000000000002,650000000000000000000099", description: "Comma separated property IDs" }
      ]
    }),
    createRequestItem({
      name: "Get Locality Statistics",
      method: "GET",
      urlPath: "properties/locality-stats",
      auth: { type: "noauth" }
    }),
    createRequestItem({
      name: "Get My Listings (Seller / Agent)",
      method: "GET",
      urlPath: "properties/my-listings"
    }),
    createRequestItem({
      name: "Get My Saved Properties (Paginated with Category Stats)",
      method: "GET",
      urlPath: "properties/saved",
      query: [
        { key: "page", value: "1", description: "Page number" },
        { key: "limit", value: "10", description: "Results per page (max 100)" },
        { key: "search", value: "", description: "Keyword search in title, address, description" },
        { key: "category", value: "all", description: "all | buy | rent | new_projects | commercial" },
        { key: "sortBy", value: "newest", description: "newest | price_asc | price_desc | views" }
      ]
    }),
    createRequestItem({
      name: "Get Property Details by ID",
      method: "GET",
      urlPath: "properties/:id",
      auth: { type: "noauth" },
      pathVars: [{ key: "id", value: "{{propertyId}}", description: "Property ID" }]
    }),
    createRequestItem({
      name: "Create New Property Listing",
      method: "POST",
      urlPath: "properties",
      body: {
        title: "Luxurious 3BHK Apartment in Gachibowli",
        description: "Spacious 3 BHK apartment with high-end amenities, club house, and 24/7 security.",
        price: 12500000,
        listingType: "sale",
        propertyType: "apartment",
        propertySubType: "penthouse",
        address: {
          line1: "Flat 501, Oak Tower",
          locality: "Gachibowli",
          city: "Hyderabad",
          state: "Telangana",
          pincode: "500032",
          country: "India"
        },
        location: {
          type: "Point",
          coordinates: [78.3489, 17.4401]
        },
        features: {
          bedrooms: 3,
          bathrooms: 3,
          balconies: 2,
          areaSqFt: 1850,
          furnishing: "semi-furnished",
          parking: 2,
          floor: 5,
          floorNumber: 5,
          totalFloors: 15,
          facing: "north_east",
          age: "1_to_3",
          possessionStatus: "ready_to_move"
        },
        amenities: ["Swimming Pool", "Gym", "Clubhouse", "24x7 Power Backup", "Security"],
        media: [
          {
            url: "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00",
            thumbnailUrl: "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=200",
            caption: "Living Room View",
            order: 1
          }
        ],
        videoUrl: "https://www.youtube.com/watch?v=sample",
        builder: "{{builderId}}",
        project: "{{projectId}}"
      },
      testScripts: [
        "pm.test('Property created successfully', function () {",
        "    pm.expect(pm.response.code).to.be.oneOf([200, 201]);",
        "    var jsonData = pm.response.json();",
        "    if (jsonData.data && jsonData.data._id) {",
        "        pm.collectionVariables.set('propertyId', jsonData.data._id);",
        "    }",
        "});"
      ]
    }),
    createRequestItem({
      name: "Update Property Listing (Full - PUT)",
      method: "PUT",
      urlPath: "properties/:id",
      pathVars: [{ key: "id", value: "{{propertyId}}", description: "Property ID" }],
      body: {
        title: "Updated Luxury 3BHK Apartment in Gachibowli",
        price: 13000000,
        features: {
          bedrooms: 3,
          bathrooms: 3,
          areaSqFt: 1850,
          furnishing: "fully-furnished",
          floorNumber: 5,
          facing: "north_east",
          age: "1_to_3",
          possessionStatus: "ready_to_move"
        }
      }
    }),
    createRequestItem({
      name: "Update Property Listing (Partial - PATCH)",
      method: "PATCH",
      urlPath: "properties/:id",
      pathVars: [{ key: "id", value: "{{propertyId}}", description: "Property ID" }],
      body: {
        title: "Updated Luxury 3BHK Apartment",
        price: 13000000
      }
    }),
    createRequestItem({
      name: "Delete Property Listing",
      method: "DELETE",
      urlPath: "properties/:id",
      pathVars: [{ key: "id", value: "{{propertyId}}", description: "Property ID" }]
    }),
    createRequestItem({
      name: "Get Property Listing Analytics",
      method: "GET",
      urlPath: "properties/:id/analytics",
      pathVars: [{ key: "id", value: "{{propertyId}}", description: "Property ID" }]
    }),
    createRequestItem({
      name: "Update Listing Status (Available/Sold/Rented)",
      method: "PUT",
      urlPath: "properties/:id/status",
      pathVars: [{ key: "id", value: "{{propertyId}}", description: "Property ID" }],
      body: {
        status: "available"
      }
    }),
    createRequestItem({
      name: "Upgrade Listing Tier (Basic/Featured/Premium)",
      method: "PUT",
      urlPath: "properties/:id/upgrade",
      pathVars: [{ key: "id", value: "{{propertyId}}", description: "Property ID" }],
      body: {
        listingTier: "featured"
      }
    }),
    createRequestItem({
      name: "Report Listing (Spam/Fraud)",
      method: "POST",
      urlPath: "properties/:id/report",
      pathVars: [{ key: "id", value: "{{propertyId}}", description: "Property ID" }],
      body: {
        reason: "Incorrect price information",
        description: "The quoted price is different from actual site visit quote."
      }
    }),
    createRequestItem({
      name: "Get Similar Properties",
      method: "GET",
      urlPath: "properties/:id/similar",
      auth: { type: "noauth" },
      pathVars: [{ key: "id", value: "{{propertyId}}", description: "Property ID or slug" }],
      query: [
        { key: "limit", value: "6", description: "Number of similar properties to return" }
      ]
    }),
    createRequestItem({
      name: "Download Property Brochure (PDF)",
      method: "GET",
      urlPath: "properties/:id/brochure",
      auth: { type: "noauth" },
      pathVars: [{ key: "id", value: "{{propertyId}}", description: "Property ID or slug" }]
    })
  ]
};

// -------------------------------------------------------------
// MODULE 05: BUILDERS
// -------------------------------------------------------------
const builderModule = {
  name: "05. Builders",
  description: "Real Estate Developer / Builder Profiles, Projects, Awards & Accreditations",
  item: [
    createRequestItem({
      name: "Get Builders List",
      method: "GET",
      urlPath: "builders",
      auth: { type: "noauth" },
      query: [
        { key: "city", value: "Hyderabad", description: "City filter" },
        { key: "search", value: "Prestige", description: "Search keyword" },
        { key: "isVerified", value: "true", description: "Filter verified builders" },
        { key: "page", value: "1", description: "Page" },
        { key: "limit", value: "10", description: "Limit" }
      ]
    }),
    createRequestItem({
      name: "Get My Builder Profile",
      method: "GET",
      urlPath: "builders/my-profile",
      testScripts: [
        "pm.test('My builder profile retrieved', function () {",
        "    pm.expect(pm.response.code).to.be.oneOf([200, 404]);",
        "    var jsonData = pm.response.json();",
        "    if (jsonData.data && jsonData.data._id) {",
        "        pm.collectionVariables.set('builderId', jsonData.data._id);",
        "    }",
        "});"
      ]
    }),
    createRequestItem({
      name: "Get Builder Details by ID",
      method: "GET",
      urlPath: "builders/:id",
      auth: { type: "noauth" },
      pathVars: [{ key: "id", value: "{{builderId}}", description: "Builder ID or Slug" }]
    }),
    createRequestItem({
      name: "Direct Builder Inquiry",
      method: "POST",
      urlPath: "builders/:id/inquire",
      auth: { type: "noauth" },
      pathVars: [{ key: "id", value: "{{builderId}}", description: "Builder ID or Slug" }],
      body: {
        name: "Rahul Verma",
        email: "rahul.verma@example.com",
        phone: "+919123456780",
        message: "Hello, I am interested in your ongoing projects in Hyderabad. Please share current pricing and brochures."
      }
    }),
    createRequestItem({
      name: "Get Projects by Builder",
      method: "GET",
      urlPath: "builders/:id/projects",
      auth: { type: "noauth" },
      pathVars: [{ key: "id", value: "{{builderId}}", description: "Builder ID or Slug" }],
      query: [
        { key: "page", value: "1", description: "Page number" },
        { key: "limit", value: "20", description: "Projects per page" }
      ]
    }),
    createRequestItem({
      name: "Create Builder Profile",
      method: "POST",
      urlPath: "builders",
      body: {
        name: "Aparna Constructions",
        logo: "https://example.com/logos/aparna.png",
        description: "Leading real estate builder in South India with over 25 years of experience.",
        establishedYear: 1996,
        contactEmail: "info@aparnaconstructions.com",
        contactPhone: "+914023351484",
        website: "https://www.aparnaconstructions.com",
        city: "Hyderabad"
      },
      testScripts: [
        "pm.test('Builder created', function () {",
        "    pm.expect(pm.response.code).to.be.oneOf([200, 201]);",
        "    var jsonData = pm.response.json();",
        "    if (jsonData.data && jsonData.data._id) {",
        "        pm.collectionVariables.set('builderId', jsonData.data._id);",
        "    }",
        "});"
      ]
    }),
    createRequestItem({
      name: "Update Builder Profile",
      method: "PATCH",
      urlPath: "builders/:id",
      pathVars: [{ key: "id", value: "{{builderId}}", description: "Builder ID" }],
      body: {
        description: "Updated description for Aparna Constructions with new portfolio details.",
        contactPhone: "+914023351485"
      }
    }),
    createRequestItem({
      name: "Verify Builder Badge (Admin Only)",
      method: "PATCH",
      urlPath: "builders/:id/verify",
      pathVars: [{ key: "id", value: "{{builderId}}", description: "Builder ID" }],
      body: {
        isVerified: true
      }
    }),
    createRequestItem({
      name: "Add Builder Award",
      method: "POST",
      urlPath: "builders/:id/awards",
      pathVars: [{ key: "id", value: "{{builderId}}", description: "Builder ID" }],
      body: {
        title: "CREDAI Real Estate Excellence Award 2025",
        issuedBy: "CREDAI National Conclave",
        year: 2025,
        category: "architecture",
        certificateUrl: "https://example.com/certificates/credai-2025.pdf"
      },
      testScripts: [
        "pm.test('Award added', function () {",
        "    pm.expect(pm.response.code).to.be.oneOf([200, 201]);",
        "    var jsonData = pm.response.json();",
        "    if (jsonData.data && jsonData.data.award && jsonData.data.award._id) {",
        "        pm.collectionVariables.set('awardId', jsonData.data.award._id);",
        "    }",
        "});"
      ]
    }),
    createRequestItem({
      name: "Verify Builder Award (Admin Only)",
      method: "PATCH",
      urlPath: "builders/:id/awards/:awardId/verify",
      pathVars: [
        { key: "id", value: "{{builderId}}", description: "Builder ID" },
        { key: "awardId", value: "{{awardId}}", description: "Award ID" }
      ],
      body: {
        isVerified: true
      }
    }),
    createRequestItem({
      name: "Remove Builder Award",
      method: "DELETE",
      urlPath: "builders/:id/awards/:awardId",
      pathVars: [
        { key: "id", value: "{{builderId}}", description: "Builder ID" },
        { key: "awardId", value: "{{awardId}}", description: "Award ID" }
      ]
    }),
    createRequestItem({
      name: "Add Builder Accreditation",
      method: "POST",
      urlPath: "builders/:id/accreditations",
      pathVars: [{ key: "id", value: "{{builderId}}", description: "Builder ID" }],
      body: {
        name: "CREDAI National Member",
        body: "CREDAI India",
        certificateUrl: "https://example.com/certificates/credai.pdf"
      },
      testScripts: [
        "pm.test('Accreditation added', function () {",
        "    pm.expect(pm.response.code).to.be.oneOf([200, 201]);",
        "    var jsonData = pm.response.json();",
        "    if (jsonData.data && jsonData.data.accreditation && jsonData.data.accreditation._id) {",
        "        pm.collectionVariables.set('accreditationId', jsonData.data.accreditation._id);",
        "    }",
        "});"
      ]
    }),
    createRequestItem({
      name: "Verify Builder Accreditation (Admin Only)",
      method: "PATCH",
      urlPath: "builders/:id/accreditations/:accreditationId/verify",
      pathVars: [
        { key: "id", value: "{{builderId}}", description: "Builder ID" },
        { key: "accreditationId", value: "{{accreditationId}}", description: "Accreditation ID" }
      ],
      body: {
        isVerified: true
      }
    }),
    createRequestItem({
      name: "Remove Builder Accreditation",
      method: "DELETE",
      urlPath: "builders/:id/accreditations/:accreditationId",
      pathVars: [
        { key: "id", value: "{{builderId}}", description: "Builder ID" },
        { key: "accreditationId", value: "{{accreditationId}}", description: "Accreditation ID" }
      ]
    }),
    createRequestItem({
      name: "Delete Builder Profile",
      method: "DELETE",
      urlPath: "builders/:id",
      pathVars: [{ key: "id", value: "{{builderId}}", description: "Builder ID" }]
    })
  ]
};


// -------------------------------------------------------------
// MODULE 06: PROJECTS
// -------------------------------------------------------------
const projectModule = {
  name: "06. Projects",
  description: "Gated Communities, Townships & Mega Project Developments",
  item: [
    createRequestItem({
      name: "Get Projects List",
      method: "GET",
      urlPath: "projects",
      auth: { type: "noauth" },
      query: [
        { key: "builder", value: "{{builderId}}", description: "Builder ID filter" },
        { key: "city", value: "Hyderabad", description: "City filter" },
        { key: "locality", value: "Nallagandla", description: "Locality filter" },
        { key: "projectType", value: "residential", description: "residential | commercial | mixed" },
        { key: "status", value: "under_construction", description: "upcoming | under_construction | ready_to_move" },
        { key: "minPrice", value: "5000000", description: "Min unit price in INR" },
        { key: "maxPrice", value: "20000000", description: "Max unit price in INR" },
        { key: "isFeatured", value: "true", description: "Filter featured projects" },
        { key: "search", value: "Zenith", description: "Search keyword" },
        { key: "sort", value: "newest", description: "newest | oldest | price_asc | price_desc | name_asc | name_desc | featured" },
        { key: "page", value: "1", description: "Page" },
        { key: "limit", value: "10", description: "Limit" }
      ]
    }),
    createRequestItem({
      name: "Get Project Details by Slug",
      method: "GET",
      urlPath: "projects/slug/:slug",
      auth: { type: "noauth" },
      pathVars: [{ key: "slug", value: "aparna-zenith-4a9f", description: "Project SEO Slug" }]
    }),
    createRequestItem({
      name: "Get Project Details by ID",
      method: "GET",
      urlPath: "projects/:id",
      auth: { type: "noauth" },
      pathVars: [{ key: "id", value: "{{projectId}}", description: "Project ID" }]
    }),
    createRequestItem({
      name: "Get Project Properties / Units",
      method: "GET",
      urlPath: "projects/:id/properties",
      auth: { type: "noauth" },
      pathVars: [{ key: "id", value: "{{projectId}}", description: "Project ID or Slug" }],
      query: [
        { key: "page", value: "1", description: "Page" },
        { key: "limit", value: "10", description: "Limit" }
      ]
    }),
    createRequestItem({
      name: "Create Project Development",
      method: "POST",
      urlPath: "projects",
      body: {
        name: "Aparna Zenith",
        builder: "{{builderId}}",
        description: "Ultra-luxury residential project located at Nallagandla with world-class amenities.",
        projectType: "residential",
        status: "under_construction",
        possessionDate: "2027-12-31",
        reraNumber: "P02400001234",
        location: {
          type: "Point",
          coordinates: [78.3123, 17.4721]
        },
        address: {
          locality: "Nallagandla",
          city: "Hyderabad",
          state: "Telangana",
          pincode: "500019"
        },
        amenities: ["Swimming Pool", "Tennis Court", "Supermarket", "Pharmacy", "Clubhouse"],
        unitConfigurations: [
          {
            name: "2 BHK Deluxe",
            minAreaSqFt: 1250,
            maxAreaSqFt: 1350,
            minPrice: 8500000,
            maxPrice: 9500000
          },
          {
            name: "3 BHK Premium",
            minAreaSqFt: 1850,
            maxAreaSqFt: 2150,
            minPrice: 13500000,
            maxPrice: 16000000
          }
        ],
        media: [
          {
            url: "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00",
            caption: "Project Elevation Render",
            order: 1
          }
        ],
        isFeatured: true
      },
      testScripts: [
        "pm.test('Project created', function () {",
        "    pm.expect(pm.response.code).to.be.oneOf([200, 201]);",
        "    var jsonData = pm.response.json();",
        "    if (jsonData.data && jsonData.data._id) {",
        "        pm.collectionVariables.set('projectId', jsonData.data._id);",
        "    }",
        "});"
      ]
    }),
    createRequestItem({
      name: "Update Project Development",
      method: "PATCH",
      urlPath: "projects/:id",
      pathVars: [{ key: "id", value: "{{projectId}}", description: "Project ID" }],
      body: {
        status: "ready_to_move",
        description: "Project ready for possession ahead of schedule with occupancy certificate."
      }
    }),
    createRequestItem({
      name: "Delete Project Development",
      method: "DELETE",
      urlPath: "projects/:id",
      pathVars: [{ key: "id", value: "{{projectId}}", description: "Project ID" }]
    })
  ]
};


// -------------------------------------------------------------
// MODULE 07: VENDORS
// -------------------------------------------------------------
const vendorModule = {
  name: "07. Vendors",
  description: "Home Improvement & Allied Service Providers (Interior, Legal, Architecture, Movers)",
  item: [
    createRequestItem({
      name: "Get Vendors Directory",
      method: "GET",
      urlPath: "vendors",
      auth: { type: "noauth" },
      query: [
        { key: "category", value: "interior_design", description: "interior_design | legal_advisory | architecture | home_loans | cleaning | packers_movers | general_maintenance" },
        { key: "city", value: "Hyderabad", description: "City filter" },
        { key: "search", value: "Designers", description: "Search term" },
        { key: "page", value: "1", description: "Page" },
        { key: "limit", value: "10", description: "Limit" }
      ]
    }),
    createRequestItem({
      name: "Get Vendor Details by ID",
      method: "GET",
      urlPath: "vendors/:id",
      auth: { type: "noauth" },
      pathVars: [{ key: "id", value: "{{vendorId}}", description: "Vendor ID" }]
    }),
    createRequestItem({
      name: "Create Vendor Profile",
      method: "POST",
      urlPath: "vendors",
      body: {
        name: "Livspace Interiors Hyderabad",
        category: "interior_design",
        description: "Complete modular kitchen and turnkey home interior solutions.",
        phone: "+919876543210",
        email: "hyderabad@livspace.com",
        website: "https://www.livspace.com",
        city: "Hyderabad",
        address: "Road No 36, Jubilee Hills, Hyderabad",
        portfolio: [
          {
            title: "Modern 3BHK Interior at Financial District",
            url: "https://example.com/portfolio/livspace-1.jpg"
          }
        ]
      },
      testScripts: [
        "pm.test('Vendor created', function () {",
        "    pm.expect(pm.response.code).to.be.oneOf([200, 201]);",
        "    var jsonData = pm.response.json();",
        "    if (jsonData.data && jsonData.data._id) {",
        "        pm.collectionVariables.set('vendorId', jsonData.data._id);",
        "    }",
        "});"
      ]
    }),
    createRequestItem({
      name: "Update Vendor Profile",
      method: "PATCH",
      urlPath: "vendors/:id",
      pathVars: [{ key: "id", value: "{{vendorId}}", description: "Vendor ID" }],
      body: {
        description: "Award-winning modular kitchen and luxury interiors.",
        phone: "+919876543299"
      }
    }),
    createRequestItem({
      name: "Delete Vendor Profile",
      method: "DELETE",
      urlPath: "vendors/:id",
      pathVars: [{ key: "id", value: "{{vendorId}}", description: "Vendor ID" }]
    }),
    createRequestItem({
      name: "Verify Vendor Profile (Admin Badge)",
      method: "PATCH",
      urlPath: "vendors/:id/verify",
      pathVars: [{ key: "id", value: "{{vendorId}}", description: "Vendor ID" }],
      auth: {
        type: "bearer",
        bearer: [{ key: "token", value: "{{adminToken}}", type: "string" }]
      },
      body: {
        isVerified: true
      }
    })
  ]
};

// -------------------------------------------------------------
// MODULE 08: AGENTS
// -------------------------------------------------------------
const agentModule = {
  name: "08. Agents",
  description: "Real Estate Brokers & Licensed Agents Directory",
  item: [
    createRequestItem({
      name: "Get Agents Directory",
      method: "GET",
      urlPath: "agents",
      auth: { type: "noauth" },
      query: [
        { key: "city", value: "Hyderabad", description: "City filter" },
        { key: "locality", value: "Kondapur", description: "Locality filter" },
        { key: "page", value: "1", description: "Page" },
        { key: "limit", value: "10", description: "Limit" }
      ]
    }),
    createRequestItem({
      name: "Get Agent Details by ID",
      method: "GET",
      urlPath: "agents/:id",
      auth: { type: "noauth" },
      pathVars: [{ key: "id", value: "{{agentId}}", description: "Agent ID" }]
    }),
    createRequestItem({
      name: "Get Agent Active Listings",
      method: "GET",
      urlPath: "agents/:id/properties",
      auth: { type: "noauth" },
      pathVars: [{ key: "id", value: "{{agentId}}", description: "Agent ID" }],
      query: [
        { key: "listingType", value: "sale", description: "Filter by listing type (sale, rent, lease, buy)" },
        { key: "status", value: "available", description: "Filter by status" },
        { key: "page", value: "1", description: "Page number" },
        { key: "limit", value: "10", description: "Items per page" }
      ]
    }),
    createRequestItem({
      name: "Direct Agent Inquiry",
      method: "POST",
      urlPath: "agents/:id/inquire",
      auth: { type: "noauth" },
      pathVars: [{ key: "id", value: "{{agentId}}", description: "Agent ID" }],
      body: {
        name: "Priya Sharma",
        email: "priya.sharma@example.com",
        phone: "+919876543210",
        message: "Hi Neha, I am looking for a 3BHK villa in Gachibowli under 2.5 Cr. Please connect with me."
      }
    }),
    createRequestItem({
      name: "Create Agent Profile",
      method: "POST",
      urlPath: "agents",
      body: {
        licenseNumber: "TS-RERA-AGT-2023-0042",
        experienceYears: 8,
        agencyName: "RE/MAX Premier Realty",
        city: "Hyderabad",
        operatingLocalities: ["Gachibowli", "Kondapur", "HITECH City", "Financial District"]
      },
      testScripts: [
        "pm.test('Agent created', function () {",
        "    pm.expect(pm.response.code).to.be.oneOf([200, 201]);",
        "    var jsonData = pm.response.json();",
        "    if (jsonData.data && jsonData.data._id) {",
        "        pm.collectionVariables.set('agentId', jsonData.data._id);",
        "    }",
        "});"
      ]
    }),
    createRequestItem({
      name: "Update Agent Profile",
      method: "PATCH",
      urlPath: "agents/:id",
      pathVars: [{ key: "id", value: "{{agentId}}", description: "Agent ID" }],
      body: {
        experienceYears: 9,
        operatingLocalities: ["Gachibowli", "Kondapur", "HITECH City", "Financial District", "Tellapur"]
      }
    }),
    createRequestItem({
      name: "Delete Agent Profile",
      method: "DELETE",
      urlPath: "agents/:id",
      pathVars: [{ key: "id", value: "{{agentId}}", description: "Agent ID" }]
    }),
    createRequestItem({
      name: "Verify Agent Profile (Admin Badge)",
      method: "PATCH",
      urlPath: "agents/:id/verify",
      pathVars: [{ key: "id", value: "{{agentId}}", description: "Agent ID" }],
      auth: {
        type: "bearer",
        bearer: [{ key: "token", value: "{{adminToken}}", type: "string" }]
      },
      body: {
        isVerified: true
      }
    })
  ]
};

// -------------------------------------------------------------
// MODULE 09: LEADS & MARKETPLACE
// -------------------------------------------------------------
const leadModule = {
  name: "09. Leads & Marketplace",
  description: "Property & Project Inquiries, Pipeline Status Management, and Subscription-Protected Marketplace Leads",
  item: [
    createRequestItem({
      name: "Submit Lead / Property Inquiry",
      method: "POST",
      urlPath: "leads",
      auth: { type: "noauth" },
      body: {
        property: "{{propertyId}}",
        name: "Alice Smith",
        email: "alice.smith@example.com",
        phone: "+919876500001",
        message: "I am interested in scheduling a site visit this weekend for this 3BHK flat."
      },
      testScripts: [
        "pm.test('Lead created successfully', function () {",
        "    pm.expect(pm.response.code).to.be.oneOf([200, 201]);",
        "    var jsonData = pm.response.json();",
        "    if (jsonData.data && jsonData.data._id) {",
        "        pm.collectionVariables.set('leadId', jsonData.data._id);",
        "    }",
        "});"
      ]
    }),
    createRequestItem({
      name: "Submit Project Lead Inquiry",
      method: "POST",
      urlPath: "leads",
      auth: { type: "noauth" },
      body: {
        project: "{{projectId}}",
        name: "Bob Jones",
        email: "bob.jones@example.com",
        phone: "+919876500002",
        message: "Requesting master floor plans and payment schedule for 3BHK units."
      }
    }),
    createRequestItem({
      name: "Get My Assigned / Purchased Leads",
      method: "GET",
      urlPath: "leads",
      query: [
        { key: "status", value: "new", description: "new | contacted | qualified | closed | rejected" },
        { key: "city", value: "Hyderabad", description: "City filter" },
        { key: "page", value: "1", description: "Page" },
        { key: "limit", value: "10", description: "Limit" }
      ]
    }),
    createRequestItem({
      name: "Get Marketplace Leads Pool (Masked PII)",
      method: "GET",
      urlPath: "leads/marketplace",
      query: [
        { key: "city", value: "Hyderabad", description: "Filter by city" },
        { key: "locality", value: "Kondapur", description: "Filter by locality" },
        { key: "minPrice", value: "5000000", description: "Min price range" },
        { key: "maxPrice", value: "15000000", description: "Max price range" },
        { key: "page", value: "1", description: "Page" },
        { key: "limit", value: "20", description: "Limit" }
      ]
    }),
    createRequestItem({
      name: "Purchase / Unlock Marketplace Lead",
      method: "POST",
      urlPath: "leads/marketplace/:id/purchase",
      pathVars: [{ key: "id", value: "{{leadId}}", description: "Marketplace Lead ID" }]
    }),
    createRequestItem({
      name: "Get Lead Details by ID",
      method: "GET",
      urlPath: "leads/:id",
      pathVars: [{ key: "id", value: "{{leadId}}", description: "Lead ID" }]
    }),
    createRequestItem({
      name: "Update Lead Pipeline Status & Notes",
      method: "PATCH",
      urlPath: "leads/:id/status",
      pathVars: [{ key: "id", value: "{{leadId}}", description: "Lead ID" }],
      body: {
        status: "contacted",
        notes: "Called buyer. Scheduled physical site visit on Saturday 11 AM."
      }
    }),
    createRequestItem({
      name: "Delete Lead Record",
      method: "DELETE",
      urlPath: "leads/:id",
      pathVars: [{ key: "id", value: "{{leadId}}", description: "Lead ID" }]
    })
  ]
};

// -------------------------------------------------------------
// MODULE 10: AUCTIONS
// -------------------------------------------------------------
const auctionModule = {
  name: "10. Auctions",
  description: "Live Real Estate Auctions, Reverse Bidding, Deposit Validation & Real-time Settlement",
  item: [
    createRequestItem({
      name: "List Auctions (Upcoming / Active / Completed)",
      method: "GET",
      urlPath: "auctions",
      auth: { type: "noauth" },
      query: [
        { key: "status", value: "active", description: "upcoming | active | completed | cancelled" },
        { key: "page", value: "1", description: "Page" },
        { key: "limit", value: "10", description: "Limit" }
      ]
    }),
    createRequestItem({
      name: "Get Auction Details by ID",
      method: "GET",
      urlPath: "auctions/:id",
      auth: { type: "noauth" },
      pathVars: [{ key: "id", value: "{{auctionId}}", description: "Auction ID" }]
    }),
    createRequestItem({
      name: "Create Auction Listing",
      method: "POST",
      urlPath: "auctions",
      body: {
        property: "{{propertyId}}",
        title: "Prime Commercial Land Auction - Gachibowli",
        startingBid: 25000000,
        reservePrice: 30000000,
        minBidIncrement: 500000,
        startTime: new Date(Date.now() + 86400000).toISOString(),
        endTime: new Date(Date.now() + 86400000 * 3).toISOString(),
        terms: "10% earnest money deposit required before bidding. Balance in 30 days."
      },
      testScripts: [
        "pm.test('Auction created', function () {",
        "    pm.expect(pm.response.code).to.be.oneOf([200, 201]);",
        "    var jsonData = pm.response.json();",
        "    if (jsonData.data && jsonData.data._id) {",
        "        pm.collectionVariables.set('auctionId', jsonData.data._id);",
        "    }",
        "});"
      ]
    }),
    createRequestItem({
      name: "Register for Live Auction (EMD Deposit)",
      method: "POST",
      urlPath: "auctions/:id/register",
      pathVars: [{ key: "id", value: "{{auctionId}}", description: "Auction ID" }],
      body: {
        depositAmount: 2500000,
        depositTransactionId: "tx_emd_sample123"
      }
    }),
    createRequestItem({
      name: "Place Live Bid (HTTP Endpoint)",
      method: "POST",
      urlPath: "auctions/:id/bid",
      pathVars: [{ key: "id", value: "{{auctionId}}", description: "Auction ID" }],
      body: {
        amount: 25500000
      }
    })
  ]
};

// -------------------------------------------------------------
// MODULE 11: PAYMENTS & SUBSCRIPTIONS
// -------------------------------------------------------------
const paymentModule = {
  name: "11. Payments & Subscriptions",
  description: "Razorpay Order Creation, Verification, Webhook Handling & Subscription Tier Lifecycle",
  item: [
    createRequestItem({
      name: "Create Subscription Order",
      method: "POST",
      urlPath: "payments/subscription/order",
      body: {
        plan: "gold",
        billingCycle: "monthly"
      }
    }),
    createRequestItem({
      name: "Verify Subscription Payment",
      method: "POST",
      urlPath: "payments/subscription/verify",
      body: {
        razorpayOrderId: "order_sample123",
        razorpayPaymentId: "pay_sample456",
        razorpaySignature: "sample_signature_hash",
        plan: "gold",
        billingCycle: "monthly"
      }
    }),
    createRequestItem({
      name: "Upgrade Listing Tier via Payment",
      method: "POST",
      urlPath: "payments/upgrade-listing",
      body: {
        propertyId: "{{propertyId}}",
        tier: "featured"
      }
    }),
    createRequestItem({
      name: "Get My Active Subscription",
      method: "GET",
      urlPath: "payments/subscription"
    }),
    createRequestItem({
      name: "Get My Subscription Details (Alias)",
      method: "GET",
      urlPath: "payments/subscription/my"
    }),
    createRequestItem({
      name: "Get Billing & Transaction History",
      method: "GET",
      urlPath: "payments/subscription/history"
    }),
    createRequestItem({
      name: "Cancel Active Subscription",
      method: "PUT",
      urlPath: "payments/subscription/:id/cancel",
      pathVars: [{ key: "id", value: "{{subscriptionId}}", description: "Subscription ID" }]
    }),
    createRequestItem({
      name: "Razorpay Webhook Handler",
      method: "POST",
      urlPath: "payments/webhook",
      auth: { type: "noauth" },
      headers: [
        { key: "x-razorpay-signature", value: "mock_webhook_signature", description: "HMAC-SHA256 Signature" }
      ],
      body: {
        event: "payment.captured",
        payload: {
          payment: {
            entity: {
              id: "pay_sample123",
              order_id: "order_sample456"
            }
          }
        }
      }
    })
  ]
};


// -------------------------------------------------------------
// MODULE 12: REVIEWS & RATINGS
// -------------------------------------------------------------
const reviewModule = {
  name: "12. Reviews & Ratings",
  description: "User Reviews and Star Ratings for Properties, Builders, Vendors & Agents with Official Owner Replies",
  item: [
    createRequestItem({
      name: "Get Reviews List",
      method: "GET",
      urlPath: "reviews",
      auth: { type: "noauth" },
      query: [
        { key: "targetType", value: "agent", description: "property | builder | vendor | agent" },
        { key: "targetId", value: "{{agentId}}", description: "ID of property/builder/vendor/agent" },
        { key: "page", value: "1", description: "Page" },
        { key: "limit", value: "10", description: "Limit" }
      ]
    }),
    createRequestItem({
      name: "Post Review & Rating",
      method: "POST",
      urlPath: "reviews",
      body: {
        targetType: "agent",
        targetId: "{{agentId}}",
        rating: 5,
        title: "Outstanding Support & Professionalism",
        comment: "Excellent support, highly professional guidance throughout the process!"
      }
    }),
    createRequestItem({
      name: "Post Guest Review & Rating",
      method: "POST",
      urlPath: "reviews",
      auth: { type: "noauth" },
      body: {
        targetType: "agent",
        targetId: "{{agentId}}",
        rating: 5,
        title: "Smooth Deal Closing with Neha",
        comment: "Found a wonderful apartment in Jubilee Hills. Very responsive and polite!",
        reviewerName: "Rahul Sharma",
        reviewerEmail: "rahul.sharma@example.com"
      }
    }),
    createRequestItem({
      name: "Reply to Review (Entity Owner / Admin)",
      method: "POST",
      urlPath: "reviews/:id/reply",
      pathVars: [{ key: "id", value: "650000000000000000000099", description: "Review ID" }],
      body: {
        message: "Thank you for your valuable review and feedback!"
      }
    })
  ]
};


// -------------------------------------------------------------
// MODULE 13: CONTENT & ARTICLES
// -------------------------------------------------------------
const contentModule = {
  name: "13. Content & Articles",
  description: "Real Estate News, Guides, Location Suggestions & Digital Magazine",
  item: [
    createRequestItem({
      name: "Location Suggestions (Autocomplete)",
      method: "GET",
      urlPath: "content/locations/suggest",
      auth: { type: "noauth" },
      query: [
        { key: "q", value: "Gachi", description: "Location search keyword" }
      ]
    }),
    createRequestItem({
      name: "Get Popular Localities",
      method: "GET",
      urlPath: "content/locations/popular",
      auth: { type: "noauth" }
    }),
    createRequestItem({
      name: "Get Magazine Categories",
      method: "GET",
      urlPath: "content/categories",
      auth: { type: "noauth" }
    }),
    createRequestItem({
      name: "Get Articles List",
      method: "GET",
      urlPath: "content",
      auth: { type: "noauth" },
      query: [
        { key: "category", value: "market_trends", description: "news | buying_guide | market_trends | magazine_edition | market_reports | investment_tips | area_insights" },
        { key: "search", value: "Hyderabad", description: "Search keyword" },
        { key: "page", value: "1", description: "Page" },
        { key: "limit", value: "10", description: "Limit" }
      ]
    }),
    createRequestItem({
      name: "Get Article by Slug",
      method: "GET",
      urlPath: "content/:slug",
      auth: { type: "noauth" },
      pathVars: [{ key: "slug", value: "hyderabad-real-estate-trends-2026", description: "Article slug string" }]
    }),
    createRequestItem({
      name: "Create Article (Admin Only)",
      method: "POST",
      urlPath: "content",
      body: {
        title: "Hyderabad Real Estate Market Forecast 2026",
        content: "Detailed analysis on price appreciation across Financial District, Neopolis, and Kokapet...",
        summary: "Discover top performing localities in Hyderabad real estate market.",
        coverImage: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab",
        category: "magazine_edition",
        status: "published",
        pdfUrl: "https://example.com/editions/reality-snap-issue-42.pdf",
        digitalEditionUrl: "https://example.com/flipbook/issue-42",
        totalPages: 48,
        edition: "Issue #42 — Q3 2026"
      },
      testScripts: [
        "pm.test('Article created', function () {",
        "    pm.expect(pm.response.code).to.be.oneOf([200, 201]);",
        "    var jsonData = pm.response.json();",
        "    if (jsonData.data && jsonData.data._id) {",
        "        pm.collectionVariables.set('articleId', jsonData.data._id);",
        "    }",
        "});"
      ]
    }),
    createRequestItem({
      name: "Publish Article (Admin Only)",
      method: "POST",
      urlPath: "content/:id/publish",
      pathVars: [{ key: "id", value: "{{articleId}}", description: "Article ID" }]
    }),
    createRequestItem({
      name: "Update Article (Admin Only)",
      method: "PATCH",
      urlPath: "content/:id",
      pathVars: [{ key: "id", value: "{{articleId}}", description: "Article ID" }],
      body: {
        summary: "Updated market report summary for 2026."
      }
    }),
    createRequestItem({
      name: "Delete Article (Admin Only)",
      method: "DELETE",
      urlPath: "content/:id",
      pathVars: [{ key: "id", value: "{{articleId}}", description: "Article ID" }]
    })
  ]
};


// -------------------------------------------------------------
// MODULE 14: NOTIFICATIONS
// -------------------------------------------------------------
const notificationModule = {
  name: "14. Notifications",
  description: "User Notifications & Read/Unread Status Management",
  item: [
    createRequestItem({
      name: "Get User Notifications",
      method: "GET",
      urlPath: "notifications"
    }),
    createRequestItem({
      name: "Mark All Notifications as Read",
      method: "PATCH",
      urlPath: "notifications/read-all"
    }),
    createRequestItem({
      name: "Mark Notification as Read by ID",
      method: "PATCH",
      urlPath: "notifications/:id/read",
      pathVars: [{ key: "id", value: "650000000000000000000099", description: "Notification ID" }]
    })
  ]
};

// -------------------------------------------------------------
// MODULE 15: ADMIN MANAGEMENT
// -------------------------------------------------------------
const adminModule = {
  name: "15. Admin Management",
  description: "Admin Operations, Generic Entity CRUD, Dashboard Stats, Listing Verification & Revenue Reports",
  item: [
    createRequestItem({
      name: "List Generic Entities (properties, projects, builders, vendors, users, leads)",
      method: "GET",
      urlPath: "admin/entities/:type",
      pathVars: [{ key: "type", value: "{{entityType}}", description: "properties | projects | builders | vendors | users | leads" }],
      query: [
        { key: "page", value: "1", description: "Page number" },
        { key: "limit", value: "25", description: "Limit per page" },
        { key: "q", value: "", description: "Search query keyword" }
      ]
    }),
    createRequestItem({
      name: "Get Generic Entity By ID",
      method: "GET",
      urlPath: "admin/entities/:type/:id",
      pathVars: [
        { key: "type", value: "{{entityType}}", description: "Entity Type" },
        { key: "id", value: "{{entityId}}", description: "Entity ID" }
      ]
    }),
    createRequestItem({
      name: "Update Generic Entity By ID",
      method: "PUT",
      urlPath: "admin/entities/:type/:id",
      pathVars: [
        { key: "type", value: "{{entityType}}", description: "Entity Type" },
        { key: "id", value: "{{entityId}}", description: "Entity ID" }
      ],
      body: {
        isVerified: true
      }
    }),
    createRequestItem({
      name: "Delete Generic Entity By ID",
      method: "DELETE",
      urlPath: "admin/entities/:type/:id",
      pathVars: [
        { key: "type", value: "{{entityType}}", description: "Entity Type" },
        { key: "id", value: "{{entityId}}", description: "Entity ID" }
      ]
    }),
    createRequestItem({
      name: "Get Admin Dashboard Statistics",
      method: "GET",
      urlPath: "admin/dashboard-stats"
    }),
    createRequestItem({
      name: "Get Moderation Queue (Pending Listings)",
      method: "GET",
      urlPath: "admin/moderation-queue"
    }),
    createRequestItem({
      name: "Verify / Approve Property Listing",
      method: "PATCH",
      urlPath: "admin/properties/:propertyId/verify",
      pathVars: [{ key: "propertyId", value: "{{propertyId}}", description: "Property ID" }],
      body: {
        status: "verified",
        reason: "All property documents and physical inspection passed."
      }
    }),
    createRequestItem({
      name: "Toggle User Verification Badge",
      method: "PUT",
      urlPath: "admin/users/:userId/verify-badge",
      pathVars: [{ key: "userId", value: "{{userId}}", description: "User ID" }]
    }),
    createRequestItem({
      name: "Bulk Approve Properties",
      method: "POST",
      urlPath: "admin/bulk-approve",
      body: {
        propertyIds: ["{{propertyId}}"]
      }
    }),
    createRequestItem({
      name: "Get Pending KYC Submissions",
      method: "GET",
      urlPath: "admin/kyc/pending"
    }),
    createRequestItem({
      name: "Approve KYC Submission",
      method: "PATCH",
      urlPath: "admin/kyc/:id/approve",
      pathVars: [{ key: "id", value: "{{kycId}}", description: "KYC ID" }],
      body: {
        remarks: "Documents verified against national registry"
      }
    }),
    createRequestItem({
      name: "Reject KYC Submission",
      method: "PATCH",
      urlPath: "admin/kyc/:id/reject",
      pathVars: [{ key: "id", value: "{{kycId}}", description: "KYC ID" }],
      body: {
        reason: "Document image is unclear or expired"
      }
    }),
    createRequestItem({
      name: "Get Revenue Report Analytics",
      method: "GET",
      urlPath: "admin/revenue"
    }),
    createRequestItem({
      name: "Get System Export Data",
      method: "GET",
      urlPath: "admin/export"
    }),
    createRequestItem({
      name: "Get System Audit Logs",
      method: "GET",
      urlPath: "admin/audit-logs"
    })
  ]
};

// -------------------------------------------------------------
// MODULE 16: AI SERVICES
// -------------------------------------------------------------
const aiModule = {
  name: "16. AI Services",
  description: "AI Investment Score, Growth Prediction, Valuation, EMI & Virtual Staging",
  item: [
    createRequestItem({
      name: "Get Property Investment Score",
      method: "GET",
      urlPath: "ai/investment-score/:propertyId",
      auth: { type: "noauth" },
      pathVars: [{ key: "propertyId", value: "{{propertyId}}", description: "Property ID" }]
    }),
    createRequestItem({
      name: "Get Price Growth Prediction",
      method: "GET",
      urlPath: "ai/growth-prediction/:propertyId",
      auth: { type: "noauth" },
      pathVars: [{ key: "propertyId", value: "{{propertyId}}", description: "Property ID" }]
    }),
    createRequestItem({
      name: "Get AI Legal Analysis Report",
      method: "GET",
      urlPath: "ai/legal-analysis/:propertyId",
      auth: { type: "noauth" },
      pathVars: [{ key: "propertyId", value: "{{propertyId}}", description: "Property ID" }]
    }),
    createRequestItem({
      name: "Predict Property Valuation",
      method: "POST",
      urlPath: "ai/valuation",
      auth: { type: "noauth" },
      body: {
        locality: "Gachibowli",
        city: "Hyderabad",
        areaSqFt: 1850,
        bedrooms: 3,
        propertyType: "apartment"
      }
    }),
    createRequestItem({
      name: "Get Locality Market Trends",
      method: "GET",
      urlPath: "ai/market-trends",
      auth: { type: "noauth" },
      query: [
        { key: "locality", value: "Gachibowli", description: "Locality name" },
        { key: "city", value: "Hyderabad", description: "City name" }
      ]
    }),
    createRequestItem({
      name: "Generate AI Property Description",
      method: "POST",
      urlPath: "ai/generate-description",
      auth: { type: "noauth" },
      body: {
        title: "3 BHK Flat in Gachibowli",
        propertyType: "apartment",
        locality: "Gachibowli",
        city: "Hyderabad",
        bedrooms: 3,
        amenities: ["Swimming Pool", "Gym", "Clubhouse"]
      }
    }),
    createRequestItem({
      name: "Generate AI Virtual Staging",
      method: "POST",
      urlPath: "ai/staging/:propertyId",
      pathVars: [{ key: "propertyId", value: "{{propertyId}}", description: "Property ID (Optional)" }],
      body: {
        roomDescription: "Empty living room with large glass windows overlooking skyline",
        style: "scandinavian_modern"
      }
    }),
    createRequestItem({
      name: "Calculate Home Loan EMI",
      method: "GET",
      urlPath: "ai/emi-calculator",
      auth: { type: "noauth" },
      query: [
        { key: "principal", value: "8000000", description: "Loan principal amount" },
        { key: "rateOfInterest", value: "8.5", description: "Annual interest rate %" },
        { key: "tenureYears", value: "20", description: "Loan tenure in years" }
      ]
    }),
    createRequestItem({
      name: "Calculate Home Affordability",
      method: "GET",
      urlPath: "ai/affordability",
      auth: { type: "noauth" },
      query: [
        { key: "monthlyIncome", value: "200000", description: "Monthly gross income" },
        { key: "existingEmi", value: "20000", description: "Existing monthly obligations" },
        { key: "downPayment", value: "2000000", description: "Available down payment" },
        { key: "rateOfInterest", value: "8.5", description: "Interest rate %" },
        { key: "tenureYears", value: "20", description: "Tenure in years" }
      ]
    })
  ]
};

// -------------------------------------------------------------
// MODULE 17: GLOBAL SEARCH
// -------------------------------------------------------------
const searchModule = {
  name: "17. Global Search",
  description: "Unified Multi-Entity Global Search and Autocomplete Engine",
  item: [
    createRequestItem({
      name: "Global Multi-Entity Search",
      method: "GET",
      urlPath: "search",
      auth: { type: "noauth" },
      query: [
        { key: "q", value: "Gachibowli", description: "Search query keyword" },
        { key: "type", value: "properties", description: "properties | projects | builders | vendors | agents" }
      ]

    }),
    createRequestItem({
      name: "Autocomplete Search Suggestions",
      method: "GET",
      urlPath: "search/autocomplete",
      auth: { type: "noauth" },
      query: [
        { key: "q", value: "Apar", description: "Search prefix" }
      ]
    })
  ]
};

// -------------------------------------------------------------
// MODULE 18: SAVED SEARCHES
// -------------------------------------------------------------
const savedSearchModule = {
  name: "18. Saved Searches",
  description: "User Saved Search Filters & Email Alerts",
  item: [
    createRequestItem({
      name: "Get User Saved Searches",
      method: "GET",
      urlPath: "saved-searches"
    }),
    createRequestItem({
      name: "Create Saved Search",
      method: "POST",
      urlPath: "saved-searches",
      body: {
        title: "2BHK Apartments in Kondapur under 80L",
        filters: {
          city: "Hyderabad",
          locality: "Kondapur",
          maxPrice: 8000000,
          bedrooms: 2
        },
        notifyEmail: true,
        frequency: "daily"
      },
      testScripts: [
        "pm.test('Saved search created', function () {",
        "    pm.expect(pm.response.code).to.be.oneOf([200, 201]);",
        "    var jsonData = pm.response.json();",
        "    if (jsonData.data && jsonData.data._id) {",
        "        pm.collectionVariables.set('savedSearchId', jsonData.data._id);",
        "    }",
        "});"
      ]
    }),
    createRequestItem({
      name: "Update Saved Search",
      method: "PATCH",
      urlPath: "saved-searches/:id",
      pathVars: [{ key: "id", value: "{{savedSearchId}}", description: "Saved Search ID" }],
      body: {
        title: "Updated 2BHK Search Alert",
        frequency: "weekly"
      }
    }),
    createRequestItem({
      name: "Delete Saved Search",
      method: "DELETE",
      urlPath: "saved-searches/:id",
      pathVars: [{ key: "id", value: "{{savedSearchId}}", description: "Saved Search ID" }]
    })
  ]
};

// -------------------------------------------------------------
// MODULE 19: PROPERTY COMPARISONS
// -------------------------------------------------------------
const comparisonModule = {
  name: "19. Property Comparisons",
  description: "Side-by-side Multi-Property Specification Comparison",
  item: [
    createRequestItem({
      name: "Compare Multiple Properties",
      method: "POST",
      urlPath: "comparisons",
      auth: { type: "noauth" },
      body: {
        propertyIds: [
          "{{propertyId}}",
          "650000000000000000000099"
        ]
      }
    })
  ]
};

// -------------------------------------------------------------
// MODULE 20: ANALYTICS
// -------------------------------------------------------------
const analyticsModule = {
  name: "20. Analytics",
  description: "User Dashboard Analytics & Listing Performance Summary",
  item: [
    createRequestItem({
      name: "Get User Dashboard Analytics",
      method: "GET",
      urlPath: "analytics/dashboard"
    })
  ]
};

// -------------------------------------------------------------
// MODULE 21: FILE UPLOADS
// -------------------------------------------------------------
const uploadModule = {
  name: "21. File Uploads",
  description: "Media Uploads (Images, Videos, Documents, Brochures & Profile Avatars)",
  item: [
    createRequestItem({
      name: "Upload Property Images (Multipart)",
      method: "POST",
      urlPath: "uploads/property-images",
      isFormData: true,
      formDataFields: [
        { key: "images", type: "file", description: "Select JPEG / PNG / WEBP property image files" }
      ]
    }),
    createRequestItem({
      name: "Upload Property Videos (MP4)",
      method: "POST",
      urlPath: "uploads/property-videos",
      isFormData: true,
      formDataFields: [
        { key: "videos", type: "file", description: "Select MP4 property video files" }
      ]
    }),
    createRequestItem({
      name: "Upload Documents / Floorplans",
      method: "POST",
      urlPath: "uploads/documents",
      isFormData: true,
      formDataFields: [
        { key: "documents", type: "file", description: "Select PDF / JPEG floorplan document files" }
      ]
    }),
    createRequestItem({
      name: "Upload Project Brochures",
      method: "POST",
      urlPath: "uploads/brochures",
      isFormData: true,
      formDataFields: [
        { key: "brochures", type: "file", description: "Select PDF / JPEG project brochure files" }
      ]
    }),
    createRequestItem({
      name: "Upload User Profile Image",
      method: "POST",
      urlPath: "uploads/profile-image",
      isFormData: true,
      formDataFields: [
        { key: "image", type: "file", description: "Select avatar JPEG / PNG file" }
      ]
    })
  ]
};

// -------------------------------------------------------------
// MODULE 22: NEWSLETTER
// -------------------------------------------------------------
const newsletterModule = {
  name: "22. Newsletter",
  description: "Email Newsletter Subscription Management",
  item: [
    createRequestItem({
      name: "Subscribe to Newsletter",
      method: "POST",
      urlPath: "newsletter/subscribe",
      auth: { type: "noauth" },
      body: {
        email: "subscriber@example.com",
        preferences: ["magazine", "market_updates"]
      }
    }),
    createRequestItem({
      name: "Unsubscribe from Newsletter",
      method: "POST",
      urlPath: "newsletter/unsubscribe",
      auth: { type: "noauth" },
      body: {
        email: "subscriber@example.com"
      }
    }),
    createRequestItem({
      name: "List Subscribers (Admin Only)",
      method: "GET",
      urlPath: "newsletter/subscribers",
      query: [
        { key: "status", value: "subscribed", description: "subscribed | unsubscribed" },
        { key: "page", value: "1", description: "Page" },
        { key: "limit", value: "20", description: "Limit" }
      ]
    })
  ]
};

// -------------------------------------------------------------
// MODULE 23: SUPPORT & TICKETING
// -------------------------------------------------------------
const supportModule = {
  name: "23. Support & Ticketing",
  description: "Customer Support Desk, Ticket Submissions & Admin Moderation",
  item: [
    createRequestItem({
      name: "Create Support Ticket (Guest / User)",
      method: "POST",
      urlPath: "support/tickets",
      auth: { type: "noauth" },
      body: {
        name: "Jane Doe",
        email: "jane.doe@example.com",
        phone: "+919876543210",
        subject: "Issue with payment verification",
        category: "billing",
        priority: "high",
        message: "My Razorpay payment succeeded but subscription status did not update automatically.",
        attachments: ["https://example.com/receipts/payment-receipt.pdf"]
      },
      testScripts: [
        "pm.test('Ticket created', function () {",
        "    pm.expect(pm.response.code).to.be.oneOf([200, 201]);",
        "    var jsonData = pm.response.json();",
        "    if (jsonData.data && jsonData.data._id) {",
        "        pm.collectionVariables.set('ticketId', jsonData.data._id);",
        "    }",
        "});"
      ]
    }),
    createRequestItem({
      name: "Get My Support Tickets",
      method: "GET",
      urlPath: "support/tickets/my-tickets",
      query: [
        { key: "status", value: "open", description: "open | in_progress | resolved | closed" },
        { key: "category", value: "billing", description: "Category filter" },
        { key: "page", value: "1", description: "Page" },
        { key: "limit", value: "10", description: "Limit" }
      ]
    }),
    createRequestItem({
      name: "Get Ticket Details by ID",
      method: "GET",
      urlPath: "support/tickets/:id",
      auth: { type: "noauth" },
      pathVars: [{ key: "id", value: "{{ticketId}}", description: "Ticket ID" }]
    }),
    createRequestItem({
      name: "Add Reply to Ticket",
      method: "POST",
      urlPath: "support/tickets/:id/reply",
      auth: { type: "noauth" },
      pathVars: [{ key: "id", value: "{{ticketId}}", description: "Ticket ID" }],
      body: {
        message: "Here is the Razorpay Payment ID pay_Kxyz987654 for reference.",
        attachments: ["https://example.com/receipts/screenshot.png"]
      }
    }),
    createRequestItem({
      name: "Update Support Ticket Status",
      method: "PATCH",
      urlPath: "support/tickets/:id/status",
      pathVars: [{ key: "id", value: "{{ticketId}}", description: "Ticket ID" }],
      body: {
        status: "in_progress"
      }
    }),
    createRequestItem({
      name: "Get All Support Tickets (Admin Only)",
      method: "GET",
      urlPath: "support/admin/tickets",
      query: [
        { key: "status", value: "open", description: "Filter by status" },
        { key: "priority", value: "high", description: "Filter by priority" },
        { key: "page", value: "1", description: "Page" },
        { key: "limit", value: "10", description: "Limit" }
      ]
    })
  ]
};

// -------------------------------------------------------------
// MODULE 24: REAL-TIME CHAT
// -------------------------------------------------------------
const chatModule = {
  name: "24. Real-time Chat",
  description: "User-to-User & Buyer-to-Agent Messaging System",
  item: [
    createRequestItem({
      name: "Start Conversation",
      method: "POST",
      urlPath: "chat/conversations",
      body: {
        recipientId: "650000000000000000000006",
        propertyId: "{{propertyId}}",
        initialMessage: "Hi, is this 3BHK flat still available for site visit?"
      },
      testScripts: [
        "pm.test('Conversation started', function () {",
        "    pm.expect(pm.response.code).to.be.oneOf([200, 201]);",
        "    var jsonData = pm.response.json();",
        "    if (jsonData.data && jsonData.data._id) {",
        "        pm.collectionVariables.set('conversationId', jsonData.data._id);",
        "    }",
        "});"
      ]
    }),
    createRequestItem({
      name: "Get User Active Conversations",
      method: "GET",
      urlPath: "chat/conversations",
      query: [
        { key: "page", value: "1", description: "Page" },
        { key: "limit", value: "20", description: "Limit" }
      ]
    }),
    createRequestItem({
      name: "Get Conversation Details by ID",
      method: "GET",
      urlPath: "chat/conversations/:id",
      pathVars: [{ key: "id", value: "{{conversationId}}", description: "Conversation ID" }]
    }),
    createRequestItem({
      name: "Get Message History for Conversation",
      method: "GET",
      urlPath: "chat/conversations/:id/messages",
      pathVars: [{ key: "id", value: "{{conversationId}}", description: "Conversation ID" }],
      query: [
        { key: "page", value: "1", description: "Page" },
        { key: "limit", value: "50", description: "Limit" }
      ]
    }),
    createRequestItem({
      name: "Send Message in Conversation",
      method: "POST",
      urlPath: "chat/conversations/:id/messages",
      pathVars: [{ key: "id", value: "{{conversationId}}", description: "Conversation ID" }],
      body: {
        content: "Yes, it is available! Would Saturday 11 AM work for you?",
        attachments: [
          {
            url: "https://example.com/docs/brochure.pdf",
            fileType: "application/pdf",
            fileName: "Brochure.pdf"
          }
        ]
      }
    }),
    createRequestItem({
      name: "Mark Conversation as Read",
      method: "PATCH",
      urlPath: "chat/conversations/:id/read",
      pathVars: [{ key: "id", value: "{{conversationId}}", description: "Conversation ID" }]
    })
  ]
};

// -------------------------------------------------------------
// MODULE 25: ADVERTISEMENTS & MONETIZATION
// -------------------------------------------------------------
const adModule = {
  name: "25. Advertisements & Monetization",
  description: "Banner Ad Campaigns, Slot Targeting, Impression & Click Tracking, and Performance Analytics",
  item: [
    createRequestItem({
      name: "Get Active Advertisements",
      method: "GET",
      urlPath: "ads/active",
      auth: { type: "noauth" },
      query: [
        { key: "placement", value: "hero_banner", description: "hero_banner | search_sidebar | mobile_interstitial | locality_top" }
      ]
    }),
    createRequestItem({
      name: "Record Ad Impression",
      method: "POST",
      urlPath: "ads/:id/impression",
      auth: { type: "noauth" },
      pathVars: [{ key: "id", value: "{{adId}}", description: "Advertisement ID" }]
    }),
    createRequestItem({
      name: "Record Batch Ad Impressions",
      method: "POST",
      urlPath: "ads/impressions/batch",
      auth: { type: "noauth" },
      body: {
        adIds: ["{{adId}}"]
      }
    }),
    createRequestItem({
      name: "Record Ad Click (Redirect URL)",
      method: "POST",
      urlPath: "ads/:id/click",
      auth: { type: "noauth" },
      pathVars: [{ key: "id", value: "{{adId}}", description: "Advertisement ID" }]
    }),
    createRequestItem({
      name: "Get My Advertisements",
      method: "GET",
      urlPath: "ads/my-ads",
      query: [
        { key: "status", value: "active", description: "active | paused | expired" },
        { key: "placement", value: "hero_banner", description: "Filter by placement" },
        { key: "page", value: "1", description: "Page" },
        { key: "limit", value: "10", description: "Limit" }
      ]
    }),
    createRequestItem({
      name: "Get Advertisement Details by ID",
      method: "GET",
      urlPath: "ads/:id",
      pathVars: [{ key: "id", value: "{{adId}}", description: "Advertisement ID" }]
    }),
    createRequestItem({
      name: "Get Advertisement Analytics (CTR)",
      method: "GET",
      urlPath: "ads/:id/analytics",
      pathVars: [{ key: "id", value: "{{adId}}", description: "Advertisement ID" }]
    }),
    createRequestItem({
      name: "Create Advertisement Campaign",
      method: "POST",
      urlPath: "ads",
      body: {
        title: "Luxury Penthouse Pre-Launch Campaign",
        placement: "hero_banner",
        imageUrl: "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9",
        targetUrl: "https://realitysnap.com/projects/{{projectId}}",
        startDate: "2026-08-15T00:00:00.000Z",
        endDate: "2026-09-15T23:59:59.000Z",
        tier: "premium"
      },
      testScripts: [
        "pm.test('Ad campaign created', function () {",
        "    pm.expect(pm.response.code).to.be.oneOf([200, 201]);",
        "    var jsonData = pm.response.json();",
        "    if (jsonData.data && jsonData.data._id) {",
        "        pm.collectionVariables.set('adId', jsonData.data._id);",
        "    }",
        "});"
      ]
    }),
    createRequestItem({
      name: "Update Advertisement Campaign",
      method: "PATCH",
      urlPath: "ads/:id",
      pathVars: [{ key: "id", value: "{{adId}}", description: "Advertisement ID" }],
      body: {
        title: "Updated Luxury Penthouse Campaign"
      }
    }),
    createRequestItem({
      name: "Update Advertisement Status",
      method: "PATCH",
      urlPath: "ads/:id/status",
      pathVars: [{ key: "id", value: "{{adId}}", description: "Advertisement ID" }],
      body: {
        status: "paused"
      }
    }),
    createRequestItem({
      name: "Delete Advertisement Campaign",
      method: "DELETE",
      urlPath: "ads/:id",
      pathVars: [{ key: "id", value: "{{adId}}", description: "Advertisement ID" }]
    })
  ]
};

// Assemble all 25 modules into the collection
collection.item.push(
  healthModule,
  authModule,
  userModule,
  propertyModule,
  builderModule,
  projectModule,
  vendorModule,
  agentModule,
  leadModule,
  auctionModule,
  paymentModule,
  reviewModule,
  contentModule,
  notificationModule,
  adminModule,
  aiModule,
  searchModule,
  savedSearchModule,
  comparisonModule,
  analyticsModule,
  uploadModule,
  newsletterModule,
  supportModule,
  chatModule,
  adModule
);

const serverOutputPath = path.resolve(__dirname, '..', 'Reality_Snap_Postman_Collection.json');
const docsOutputPath = path.resolve(__dirname, '..', '.docs', 'Reality_Snap_v1.json');

fs.writeFileSync(serverOutputPath, JSON.stringify(collection, null, 2), 'utf-8');
if (fs.existsSync(path.dirname(docsOutputPath))) {
  fs.writeFileSync(docsOutputPath, JSON.stringify(collection, null, 2), 'utf-8');
}

console.log(`Successfully generated Postman Collection at:\n- ${serverOutputPath}\n- ${docsOutputPath}`);
console.log(`Total Modules: ${collection.item.length}`);
const totalRequests = collection.item.reduce((sum, mod) => sum + mod.item.length, 0);
console.log(`Total Endpoints extracted & included: ${totalRequests}`);

