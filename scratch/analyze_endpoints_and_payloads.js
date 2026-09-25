const fs = require('fs');
const path = require('path');

const rootCol = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../../Reality_Snap_Postman_Collection.json'), 'utf8'));

// Helper to flatten Postman items
function getPostmanMap(items, parentName = '') {
  let map = new Map();
  for (const it of items) {
    const currentName = parentName ? `${parentName} > ${it.name}` : it.name;
    if (it.request) {
      let rawUrl = '';
      if (typeof it.request.url === 'string') rawUrl = it.request.url;
      else if (it.request.url && it.request.url.raw) rawUrl = it.request.url.raw;
      
      let clean = rawUrl.replace(/^https?:\/\/[^\/]+/, '').replace('{{baseUrl}}', '/api/v1').split('?')[0];
      // Normalize path params
      const norm = clean
        .replace(/\/\{\{[a-zA-Z0-9_-]+\}\}/g, '/:param')
        .replace(/\/:[a-zA-Z0-9_-]+/g, '/:param')
        .replace(/\/$/, '');
      const key = `${(it.request.method || 'GET').toUpperCase()} ${norm}`;
      
      if (!map.has(key)) map.set(key, []);
      map.get(key).push({
        name: it.name,
        folderPath: parentName,
        method: (it.request.method || 'GET').toUpperCase(),
        rawUrl,
        clean,
        norm,
        query: it.request.url?.query || [],
        variable: it.request.url?.variable || [],
        hasBody: !!(it.request.body && (it.request.body.raw || it.request.body.formdata)),
        body: it.request.body,
        auth: it.request.auth,
        itemRef: it
      });
    }
    if (it.item) {
      const subMap = getPostmanMap(it.item, currentName);
      for (const [k, v] of subMap.entries()) {
        if (!map.has(k)) map.set(k, []);
        map.get(k).push(...v);
      }
    }
  }
  return map;
}

const postmanMap = getPostmanMap(rootCol.item);
console.log('Unique Postman endpoints (by method + normalized path):', postmanMap.size);

// Scan all modules
const moduleMap = [
  { prefix: '/api/v1/health', file: 'modules/health/health.routes.ts' },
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
  { prefix: '/api/v1/qa', file: 'modules/qa/qa.routes.ts' },
  { prefix: '/api/v1/content', file: 'modules/content/content.routes.ts' },
  { prefix: '/api/v1/magazine', file: 'modules/content/content.routes.ts' },
  { prefix: '/api/v1/notifications', file: 'modules/notification/notification.routes.ts' },
  { prefix: '/api/v1/admin', file: 'modules/admin/admin.routes.ts' },
  { prefix: '/api/v1/admin/backups', file: 'modules/backup/backup.routes.ts' },
  { prefix: '/api/v1/ai', file: 'modules/ai/ai.routes.ts' },
  { prefix: '/api/v1/search', file: 'modules/search/search.routes.ts', routerName: 'searchRoutes' },
  { prefix: '/api/v1/saved-searches', file: 'modules/search/search.routes.ts', routerName: 'savedSearchRoutes' },
  { prefix: '/api/v1/comparisons', file: 'modules/search/search.routes.ts', routerName: 'comparisonRoutes' },
  { prefix: '/api/v1/analytics', file: 'modules/analytics/analytics.routes.ts' },
  { prefix: '/api/v1/upload', file: 'modules/upload/upload.routes.ts' },
  { prefix: '/api/v1/uploads', file: 'modules/upload/upload.routes.ts' },
  { prefix: '/api/v1/newsletter', file: 'modules/newsletter/newsletter.routes.ts' },
  { prefix: '/api/v1/support', file: 'modules/support/support.routes.ts' },
  { prefix: '/api/v1/chat', file: 'modules/chat/chat.routes.ts' },
  { prefix: '/api/v1/ads', file: 'modules/ad/ad.routes.ts' },
  { prefix: '/api/v1/backups', file: 'modules/backup/backup.routes.ts' },
];

function normalizePath(p) {
  return p
    .split('?')[0]
    .replace(/\/\{\{[a-zA-Z0-9_-]+\}\}/g, '/:param')
    .replace(/\/:[a-zA-Z0-9_-]+/g, '/:param')
    .replace(/\/$/, '');
}

const missingReport = [];
const payloadIssues = [];

moduleMap.forEach(mod => {
  const filePath = path.resolve(__dirname, '../src', mod.file);
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, 'utf8');

  // Match all router method calls
  // (router|searchRoutes|savedSearchRoutes|comparisonRoutes).(get|post|put|patch|delete)('...', ...)
  const rName = mod.routerName || '[a-zA-Z0-9_]+';
  const regex = new RegExp(`(?:${rName})\\.(get|post|put|patch|delete)\\s*\\(\\s*(['"\`][^'"\`]+['"\`])([\\s\\S]*?)(?=(?:${rName})\\.(?:get|post|put|patch|delete)|export|$)`, 'g');
  
  let match;
  while ((match = regex.exec(content)) !== null) {
    const method = match[1].toUpperCase();
    const subpath = match[2].slice(1, -1);
    const middleCode = match[3];

    let fullPath = `${mod.prefix}${subpath === '/' ? '' : (subpath.startsWith('/') ? subpath : '/' + subpath)}`;
    const norm = `${method} ${normalizePath(fullPath)}`;

    // Check if Postman has this
    const postmanMatches = postmanMap.get(norm);
    if (!postmanMatches || postmanMatches.length === 0) {
      missingReport.push({
        method,
        fullPath,
        normalized: norm,
        module: mod.prefix,
        file: mod.file,
        snippet: middleCode.slice(0, 150).replace(/\s+/g, ' ')
      });
    } else {
      // Check payload issues
      const pm = postmanMatches[0];
      const hasValBody = middleCode.includes('body:');
      if (['POST', 'PUT', 'PATCH'].includes(method)) {
        if (!pm.hasBody) {
          payloadIssues.push({
            endpoint: norm,
            postmanName: pm.name,
            issue: 'Method requires body or has validator, but Postman has no body or empty body',
            hasValidatorBody: hasValBody
          });
        }
      }
    }
  }
});

console.log('Total Missing Endpoints:', missingReport.length);
console.log('Total Payload / Param Potential Issues:', payloadIssues.length);

fs.writeFileSync(path.resolve(__dirname, 'missing_detailed.json'), JSON.stringify(missingReport, null, 2));
fs.writeFileSync(path.resolve(__dirname, 'payload_issues.json'), JSON.stringify(payloadIssues, null, 2));
console.log('Saved reports.');
