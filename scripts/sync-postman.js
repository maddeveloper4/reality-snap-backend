const fs = require('fs');
const path = require('path');

const collectionPath = path.join(__dirname, '..', 'Reality_Snap_Postman_Collection.json');
const rootCollectionPath = path.join(__dirname, '..', '..', 'Reality_Snap_Postman_Collection.json');

const collection = JSON.parse(fs.readFileSync(collectionPath, 'utf8'));

function createRequest(name, method, urlPath, body = null, description = '', authType = 'bearer') {
  const pathParts = urlPath.split('/').filter(Boolean);
  const reqObj = {
    name,
    request: {
      method,
      header: [
        {
          key: 'Content-Type',
          value: 'application/json',
          type: 'text',
        },
      ],
      url: {
        raw: '{{baseUrl}}/' + urlPath,
        host: ['{{baseUrl}}'],
        path: pathParts,
      },
      description,
    },
    response: [],
  };

  if (body) {
    reqObj.request.body = {
      mode: 'raw',
      raw: JSON.stringify(body, null, 2),
      options: {
        raw: {
          language: 'json',
        },
      },
    };
  }

  if (authType === 'bearer') {
    reqObj.request.auth = {
      type: 'bearer',
      bearer: [
        {
          key: 'token',
          value: '{{authToken}}',
          type: 'string',
        },
      ],
    };
  } else if (authType === 'admin') {
    reqObj.request.auth = {
      type: 'bearer',
      bearer: [
        {
          key: 'token',
          value: '{{adminToken}}',
          type: 'string',
        },
      ],
    };
  }

  return reqObj;
}

function findFolder(name) {
  return collection.item.find((f) => f.name.toLowerCase().includes(name.toLowerCase()));
}

// 1. Auth Folder
const authFolder = findFolder('Authentication');
if (authFolder) {
  authFolder.item.push(
    createRequest('Forgot Password (Alias)', 'POST', 'auth/forgot-password', { email: 'jane.doe@example.com' }, 'Alias endpoint for forgot password', 'none'),
    createRequest('Reset Password (Alias)', 'POST', 'auth/reset-password', { email: 'jane.doe@example.com', otp: '123456', newPassword: 'NewPassword123!' }, 'Alias endpoint for reset password', 'none'),
    createRequest('Send Phone OTP (Alias)', 'POST', 'auth/send-phone-otp', { phone: '+919876543210' }, 'Alias for requesting phone verification OTP', 'none'),
    createRequest('Verify Phone OTP (Alias)', 'POST', 'auth/verify-phone', { phone: '+919876543210', otp: '1234' }, 'Alias for phone OTP verification', 'none'),
    createRequest('Verify Email (Alias)', 'POST', 'auth/verify-email', { otp: '1234' }, 'Alias for email OTP verification', 'bearer'),
    createRequest('Change Password (PUT Alias)', 'PUT', 'auth/change-password', { currentPassword: 'Password123!', newPassword: 'NewPassword123!' }, 'Alias for changing password via PUT', 'bearer'),
    createRequest('Update Profile (PUT Alias)', 'PUT', 'auth/update-profile', { name: 'Jane Updated', phone: '+919876543210', preferences: { language: 'en', theme: 'dark' } }, 'Alias for updating user profile and preferences', 'bearer')
  );
}

// 2. Builders Folder
const builderFolder = findFolder('Builders');
if (builderFolder) {
  builderFolder.item.push(
    createRequest('Get My Builder Profile', 'GET', 'builders/my-profile', null, 'Returns the authenticated builder profile', 'bearer'),
    createRequest('Get Builder Projects', 'GET', 'builders/{{builderId}}/projects', null, 'Returns all development projects by builder ID', 'none'),
    createRequest('Update Builder Profile (PUT)', 'PUT', 'builders/{{builderId}}', { name: 'Prestige Group Updated', city: 'Bangalore' }, 'Update builder via PUT', 'bearer')
  );
}

// 3. Projects Folder
const projectFolder = findFolder('Projects');
if (projectFolder) {
  projectFolder.item.push(
    createRequest('Get My Projects', 'GET', 'projects/my-projects', null, 'Returns projects belonging to authenticated builder', 'bearer'),
    createRequest('Get Project Stats', 'GET', 'projects/stats', null, 'Returns total, upcoming, ongoing, and completed project counts', 'none'),
    createRequest('Get Comparable Projects', 'GET', 'projects/{{projectId}}/comparable', null, 'Returns nearby comparable projects', 'none'),
    createRequest('Update Project (PUT)', 'PUT', 'projects/{{projectId}}', { name: 'Updated Project Name' }, 'Update project via PUT', 'bearer')
  );
}

// 4. Vendors Folder
const vendorFolder = findFolder('Vendors');
if (vendorFolder) {
  vendorFolder.item.push(
    createRequest('Register Vendor Account', 'POST', 'vendors/register', { name: 'Apex Interiors', email: 'apex@example.com', password: 'SecurePassword123!', phone: '+919876543210' }, 'Public vendor registration endpoint', 'none'),
    createRequest('Get Vendor Categories', 'GET', 'vendors/categories', null, 'Returns list of supported vendor service categories', 'none'),
    createRequest('Get Vendors by Category', 'GET', 'vendors/category/interior_designer', null, 'Returns vendors filtered by category slug', 'none'),
    createRequest('Get My Vendor Profile', 'GET', 'vendors/my-profile', null, 'Returns the authenticated vendor profile', 'bearer'),
    createRequest('Create Vendor Listing (Alias)', 'POST', 'vendors/listings', { name: 'Modern Living Interiors', category: 'interior_designer', phone: '+919876543210', email: 'modern@example.com', city: 'Hyderabad' }, 'Create listing alias', 'bearer'),
    createRequest('Update Vendor Listing (PUT)', 'PUT', 'vendors/listings/{{vendorId}}', { name: 'Updated Studio Name' }, 'Update listing alias', 'bearer'),
    createRequest('Delete Vendor Listing (Alias)', 'DELETE', 'vendors/listings/{{vendorId}}', null, 'Delete listing alias', 'bearer')
  );
}

// 5. Leads Folder
const leadFolder = findFolder('Leads');
if (leadFolder) {
  leadFolder.item.push(
    createRequest('Export Leads (CSV/JSON)', 'GET', 'leads/export?format=csv', null, 'Exports all leads for agent/admin in CSV or JSON', 'bearer')
  );
}

// 6. Auctions Folder
const auctionFolder = findFolder('Auctions');
if (auctionFolder) {
  auctionFolder.item.push(
    createRequest('Get Upcoming Auctions', 'GET', 'auctions/upcoming', null, 'Returns upcoming real estate property auctions', 'none')
  );
}

// 7. Reviews Folder
const reviewFolder = findFolder('Reviews');
if (reviewFolder) {
  reviewFolder.item.push(
    createRequest('Update Review (PUT)', 'PUT', 'reviews/{{reviewId}}', { rating: 5, comment: 'Updated review comment!' }, 'Update existing review', 'bearer'),
    createRequest('Delete Review', 'DELETE', 'reviews/{{reviewId}}', null, 'Delete existing review', 'bearer'),
    createRequest('Mark Review as Helpful', 'POST', 'reviews/{{reviewId}}/helpful', null, 'Increment review helpfulness count', 'bearer')
  );
}

// 8. Notifications Folder
const notificationFolder = findFolder('Notifications');
if (notificationFolder) {
  notificationFolder.item.push(
    createRequest('Mark All Notifications Read (PUT)', 'PUT', 'notifications/read-all', null, 'Mark all read via PUT', 'bearer'),
    createRequest('Mark Single Notification Read (PUT)', 'PUT', 'notifications/{{notificationId}}/read', null, 'Mark single read via PUT', 'bearer'),
    createRequest('Delete Notification', 'DELETE', 'notifications/{{notificationId}}', null, 'Delete notification item', 'bearer'),
    createRequest('Register FCM Push Token (Alias)', 'POST', 'notifications/fcm-token', { token: 'fcm_device_token_example', platform: 'web' }, 'Register FCM push device token', 'bearer')
  );
}

// 9. Admin Folder
const adminFolder = findFolder('Admin');
if (adminFolder) {
  adminFolder.item.push(
    createRequest('Get All Subscriptions', 'GET', 'admin/subscriptions', null, 'Lists active user subscription plans and expiration dates', 'admin'),
    createRequest('Manage Promotional Banners', 'POST', 'admin/banners', { banners: [{ title: 'Grand Festive Offer', imageUrl: 'https://cdn.example.com/banner.jpg', link: '/properties' }] }, 'Update promotional hero banners', 'admin'),
    createRequest('Manage Global SEO Settings', 'POST', 'admin/seo', { title: 'Reality Snap Real Estate', defaultMetaDescription: 'Find luxury homes and commercial spaces' }, 'Update global SEO meta settings', 'admin')
  );
}

// 10. AI Services Folder
const aiFolder = findFolder('AI Services');
if (aiFolder) {
  aiFolder.item.push(
    createRequest('Get AI Property Recommendations (GET)', 'GET', 'ai/recommendations?city=Hyderabad&budget=15000000', null, 'Retrieve smart recommendations via query params', 'none'),
    createRequest('Get AI Project Investment Report', 'GET', 'ai/project-report/{{projectId}}', null, 'Generates deep investment, growth, and compliance report for development project', 'none')
  );
}

// 11. Search & Saved Searches Folder
const searchFolder = findFolder('Global Search');
if (searchFolder) {
  searchFolder.item.push(
    createRequest('Search Properties', 'GET', 'search/properties?city=Hyderabad&propertyType=apartment', null, 'Direct property search alias endpoint', 'none')
  );
}

const savedSearchFolder = findFolder('Saved Searches');
if (savedSearchFolder) {
  savedSearchFolder.item.push(
    createRequest('Update Saved Search (PUT)', 'PUT', 'saved-searches/{{savedSearchId}}', { title: 'Updated Search Alert', alertEnabled: true, alertFrequency: 'instant' }, 'Update saved search alert settings via PUT', 'bearer')
  );
}

// 12. Analytics Folder
const analyticsFolder = findFolder('Analytics');
if (analyticsFolder) {
  analyticsFolder.item.push(
    createRequest('Get Analytics Root', 'GET', 'analytics', null, 'Root dashboard analytics endpoint alias', 'bearer')
  );
}

fs.writeFileSync(collectionPath, JSON.stringify(collection, null, 2), 'utf8');
fs.writeFileSync(rootCollectionPath, JSON.stringify(collection, null, 2), 'utf8');
console.log('Postman collection successfully synchronized and written to both server and root directories!');
