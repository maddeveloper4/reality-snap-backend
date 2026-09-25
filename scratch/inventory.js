const fs = require('fs');
const path = require('path');

const rootCol = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../../Reality_Snap_Postman_Collection.json'), 'utf8'));

// Helper to list all requests in Postman
function getPostmanEndpoints(items, parentName = '') {
  let list = [];
  for (const it of items) {
    const currentName = parentName ? `${parentName} > ${it.name}` : it.name;
    if (it.request) {
      let rawUrl = '';
      if (typeof it.request.url === 'string') rawUrl = it.request.url;
      else if (it.request.url && it.request.url.raw) rawUrl = it.request.url.raw;
      
      let clean = rawUrl.replace(/^https?:\/\/[^\/]+/, '').replace('{{baseUrl}}', '/api/v1');
      list.push({
        folderPath: parentName,
        name: it.name,
        method: (it.request.method || 'GET').toUpperCase(),
        rawUrl,
        cleanPath: clean.split('?')[0],
        queryParams: it.request.url?.query || [],
        pathVariables: it.request.url?.variable || [],
        headers: it.request.header || [],
        hasBody: !!(it.request.body && (it.request.body.raw || it.request.body.formdata)),
        bodyMode: it.request.body?.mode,
        bodyRaw: it.request.body?.raw,
        auth: it.request.auth
      });
    }
    if (it.item) {
      list = list.concat(getPostmanEndpoints(it.item, currentName));
    }
  }
  return list;
}

const postmanReqs = getPostmanEndpoints(rootCol.item);
console.log('Total postman reqs:', postmanReqs.length);

// Let's inspect each server module
const modules = [
  { name: 'Health', prefix: '/api/v1/health', file: 'modules/health/health.routes.ts' },
  { name: 'Auth', prefix: '/api/v1/auth', file: 'modules/auth/auth.routes.ts', valFile: 'modules/auth/auth.validator.ts' },
  { name: 'Users', prefix: '/api/v1/users', file: 'modules/user/user.routes.ts', valFile: 'modules/user/user.validator.ts' },
  { name: 'Roles', prefix: '/api/v1/roles', file: 'modules/role/role.routes.ts', valFile: 'modules/role/role.validator.ts' },
  { name: 'Admin Roles', prefix: '/api/v1/admin/roles', file: 'modules/role/role.routes.ts', valFile: 'modules/role/role.validator.ts' },
  { name: 'Properties', prefix: '/api/v1/properties', file: 'modules/property/property.routes.ts', valFile: 'modules/property/property.validator.ts' },
  { name: 'Builders', prefix: '/api/v1/builders', file: 'modules/builder/builder.routes.ts', valFile: 'modules/builder/builder.validator.ts' },
  { name: 'Projects', prefix: '/api/v1/projects', file: 'modules/project/project.routes.ts', valFile: 'modules/project/project.validator.ts' },
  { name: 'Vendors', prefix: '/api/v1/vendors', file: 'modules/vendor/vendor.routes.ts', valFile: 'modules/vendor/vendor.validator.ts' },
  { name: 'Agents', prefix: '/api/v1/agents', file: 'modules/agent/agent.routes.ts', valFile: 'modules/agent/agent.validator.ts' },
  { name: 'Leads', prefix: '/api/v1/leads', file: 'modules/lead/lead.routes.ts', valFile: 'modules/lead/lead.validator.ts' },
  { name: 'Auctions', prefix: '/api/v1/auctions', file: 'modules/auction/auction.routes.ts', valFile: 'modules/auction/auction.validator.ts' },
  { name: 'Payments', prefix: '/api/v1/payments', file: 'modules/payment/payment.routes.ts', valFile: 'modules/payment/payment.validator.ts' },
  { name: 'Reviews', prefix: '/api/v1/reviews', file: 'modules/review/review.routes.ts', valFile: 'modules/review/review.validator.ts' },
  { name: 'QA', prefix: '/api/v1/qa', file: 'modules/qa/qa.routes.ts', valFile: 'modules/qa/qa.validator.ts' },
  { name: 'Content', prefix: '/api/v1/content', file: 'modules/content/content.routes.ts', valFile: 'modules/content/content.validator.ts' },
  { name: 'Magazine', prefix: '/api/v1/magazine', file: 'modules/content/content.routes.ts', valFile: 'modules/content/content.validator.ts' },
  { name: 'Notifications', prefix: '/api/v1/notifications', file: 'modules/notification/notification.routes.ts', valFile: 'modules/notification/notification.validator.ts' },
  { name: 'Admin', prefix: '/api/v1/admin', file: 'modules/admin/admin.routes.ts', valFile: 'modules/admin/admin.validator.ts' },
  { name: 'Admin Backups', prefix: '/api/v1/admin/backups', file: 'modules/backup/backup.routes.ts', valFile: 'modules/backup/backup.validator.ts' },
  { name: 'Backups', prefix: '/api/v1/backups', file: 'modules/backup/backup.routes.ts', valFile: 'modules/backup/backup.validator.ts' },
  { name: 'AI', prefix: '/api/v1/ai', file: 'modules/ai/ai.routes.ts', valFile: 'modules/ai/ai.validator.ts' },
  { name: 'Search', prefix: '/api/v1/search', file: 'modules/search/search.routes.ts', valFile: 'modules/search/search.validator.ts' },
  { name: 'Saved Searches', prefix: '/api/v1/saved-searches', file: 'modules/search/search.routes.ts', valFile: 'modules/search/search.validator.ts' },
  { name: 'Comparisons', prefix: '/api/v1/comparisons', file: 'modules/search/search.routes.ts', valFile: 'modules/search/search.validator.ts' },
  { name: 'Analytics', prefix: '/api/v1/analytics', file: 'modules/analytics/analytics.routes.ts', valFile: 'modules/analytics/analytics.validator.ts' },
  { name: 'Upload', prefix: '/api/v1/upload', file: 'modules/upload/upload.routes.ts' },
  { name: 'Uploads', prefix: '/api/v1/uploads', file: 'modules/upload/upload.routes.ts' },
  { name: 'Newsletter', prefix: '/api/v1/newsletter', file: 'modules/newsletter/newsletter.routes.ts', valFile: 'modules/newsletter/newsletter.validator.ts' },
  { name: 'Support', prefix: '/api/v1/support', file: 'modules/support/support.routes.ts', valFile: 'modules/support/support.validator.ts' },
  { name: 'Chat', prefix: '/api/v1/chat', file: 'modules/chat/chat.routes.ts', valFile: 'modules/chat/chat.validator.ts' },
  { name: 'Ads', prefix: '/api/v1/ads', file: 'modules/ad/ad.routes.ts', valFile: 'modules/ad/ad.validator.ts' },
];

fs.writeFileSync(path.resolve(__dirname, 'inventory_check.json'), JSON.stringify({ postmanReqsCount: postmanReqs.length }, null, 2));
