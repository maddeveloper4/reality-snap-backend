const fs = require('fs');
const path = require('path');

const rootColPath = path.resolve(__dirname, '../../Reality_Snap_Postman_Collection.json');
const col = JSON.parse(fs.readFileSync(rootColPath, 'utf8'));

// Extract all Postman requests
const postmanReqs = [];
function walk(item, folderPath = []) {
  if (item.request) {
    let urlStr = '';
    if (typeof item.request.url === 'string') {
      urlStr = item.request.url;
    } else if (item.request.url && item.request.url.raw) {
      urlStr = item.request.url.raw;
    }

    // normalize url: replace {{baseUrl}} with /api/v1
    let normalizedPath = urlStr.replace(/^https?:\/\/[^\/]+/, '').replace('{{baseUrl}}', '/api/v1');
    // strip query params for route matching
    const [cleanPath, queryString] = normalizedPath.split('?');
    // normalize path params like :id, {{propertyId}}, {{id}} to :param
    const pathPattern = cleanPath
      .replace(/\/\{\{[a-zA-Z0-9_-]+\}\}/g, '/:id')
      .replace(/\/:[a-zA-Z0-9_-]+/g, '/:id')
      .replace(/\/$/, '');

    postmanReqs.push({
      folder: folderPath.join(' > '),
      name: item.name,
      method: (item.request.method || 'GET').toUpperCase(),
      rawUrl: urlStr,
      cleanPath,
      pathPattern,
      hasBody: !!item.request.body && (!!item.request.body.raw || (item.request.body.formdata && item.request.body.formdata.length > 0)),
      bodyMode: item.request.body?.mode,
      bodyRaw: item.request.body?.raw,
      auth: item.request.auth
    });
  }
  if (item.item) {
    for (const sub of item.item) {
      walk(sub, [...folderPath, item.name]);
    }
  }
}

for (const folder of col.item) {
  walk(folder, []);
}

console.log('Total Postman Requests found:', postmanReqs.length);

// Let's inspect the mounted routes in server
// We will trace the route modules
const routeMounts = [
  { prefix: '/api/v1/health', file: 'modules/health' },
  { prefix: '/api/v1/auth', file: 'modules/auth/auth.routes.ts' },
  { prefix: '/api/v1/users', file: 'modules/user/user.routes.ts' },
  { prefix: '/api/v1/roles', file: 'modules/role/role.routes.ts' },
  { prefix: '/api/v1/admin/roles', file: 'modules/role/role.routes.ts' },
  { prefix: '/api/v1/properties', file: 'modules/property/property.routes.ts' },
  { prefix: '/api/v1/builders', file: 'modules/builder/builder.routes.ts' },
  { prefix: '/api/v1/projects', file: 'modules/project/project.routes.ts' },
  { prefix: '/api/v1/vendors', file: 'modules/vendor/vendor.routes.ts' },
  { prefix: '/api/v1/agents', file: 'modules/agent/agent.routes.ts' },
  { prefix: '/api/v1/leads', file: 'modules/lead/lead.routes.ts' },
  { prefix: '/api/v1/auctions', file: 'modules/auction/auction.routes.ts' },
  { prefix: '/api/v1/payments', file: 'modules/payment/payment.routes.ts' },
  { prefix: '/api/v1/reviews', file: 'modules/review/review.routes.ts' },
  { prefix: '/api/v1/qa', file: 'modules/qa' },
  { prefix: '/api/v1/content', file: 'modules/content/content.routes.ts' },
  { prefix: '/api/v1/notifications', file: 'modules/notification/notification.routes.ts' },
  { prefix: '/api/v1/admin', file: 'modules/admin/admin.routes.ts' },
  { prefix: '/api/v1/admin/backups', file: 'modules/backup/backup.routes.ts' },
  { prefix: '/api/v1/ai', file: 'modules/ai/ai.routes.ts' },
  { prefix: '/api/v1/search', file: 'modules/search/search.routes.ts' },
  { prefix: '/api/v1/saved-searches', file: 'modules/search/search.routes.ts' },
  { prefix: '/api/v1/comparisons', file: 'modules/search/search.routes.ts' },
  { prefix: '/api/v1/analytics', file: 'modules/analytics/analytics.routes.ts' },
  { prefix: '/api/v1/upload', file: 'modules/upload/upload.routes.ts' },
  { prefix: '/api/v1/uploads', file: 'modules/upload/upload.routes.ts' },
  { prefix: '/api/v1/newsletter', file: 'modules/newsletter' },
  { prefix: '/api/v1/support', file: 'modules/support' },
  { prefix: '/api/v1/chat', file: 'modules/chat' },
  { prefix: '/api/v1/ads', file: 'modules/ad/ad.routes.ts' },
  { prefix: '/api/v1/backups', file: 'modules/backup/backup.routes.ts' },
];

fs.writeFileSync(path.resolve(__dirname, 'postman_requests_detailed.json'), JSON.stringify(postmanReqs, null, 2));
console.log('Wrote postman_requests_detailed.json');
