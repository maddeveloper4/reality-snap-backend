const fs = require('fs');
const path = require('path');

// Load Postman requests
const postmanReqs = JSON.parse(fs.readFileSync(path.resolve(__dirname, 'postman_requests_detailed.json'), 'utf8'));

// Route modules mapping based on server/src/routes/index.ts
const routeMounts = [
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
  { prefix: '/api/v1/search', file: 'modules/search/search.routes.ts' },
  { prefix: '/api/v1/saved-searches', file: 'modules/search/savedSearch.routes.ts' },
  { prefix: '/api/v1/comparisons', file: 'modules/search/comparison.routes.ts' },
  { prefix: '/api/v1/analytics', file: 'modules/analytics/analytics.routes.ts' },
  { prefix: '/api/v1/upload', file: 'modules/upload/upload.routes.ts' },
  { prefix: '/api/v1/uploads', file: 'modules/upload/upload.routes.ts' },
  { prefix: '/api/v1/newsletter', file: 'modules/newsletter/newsletter.routes.ts' },
  { prefix: '/api/v1/support', file: 'modules/support/support.routes.ts' },
  { prefix: '/api/v1/chat', file: 'modules/chat/chat.routes.ts' },
  { prefix: '/api/v1/ads', file: 'modules/ad/ad.routes.ts' },
  { prefix: '/api/v1/backups', file: 'modules/backup/backup.routes.ts' },
];

// Let's verify each file exists
const verifiedMounts = [];
for (const m of routeMounts) {
  let resolved = path.resolve(__dirname, '../src', m.file);
  if (!fs.existsSync(resolved)) {
    // try index.ts
    const idx = path.resolve(__dirname, '../src', m.file.replace(/\.routes\.ts$/, '/index.ts'));
    if (fs.existsSync(idx)) {
      resolved = idx;
    } else {
      console.log('File not found:', m.file);
      continue;
    }
  }
  verifiedMounts.push({ ...m, fullPath: resolved });
}

console.log('Verified route mounts:', verifiedMounts.length);

function extractRoutesFromFile(filePath) {
  const content = fs.readFileSync(filePath, 'utf8');
  // Match router.get, post, put, patch, delete
  // Also router.route('/path').get(...).post(...)
  const routes = [];
  
  // Standard router.<method>('path', ...)
  const stdRegex = /router\.(get|post|put|patch|delete)\s*\(\s*(['"`][^'"`]+['"`])/g;
  let match;
  while ((match = stdRegex.exec(content)) !== null) {
    const method = match[1].toUpperCase();
    const rawSubpath = match[2].slice(1, -1);
    
    // Look at the context around the line to see if validateRequest is present
    const sliceEnd = Math.min(content.length, match.index + 400);
    const context = content.slice(match.index, sliceEnd);
    const hasAuth = context.includes('authenticate');
    const hasAdmin = context.includes("authorizeRoles('admin')") || context.includes('requireAdmin');
    const validateMatch = context.match(/validateRequest\s*\(\s*\{([^}]+)\}/);
    
    routes.push({
      method,
      subpath: rawSubpath,
      contextSnippet: context.slice(0, 150).replace(/\s+/g, ' '),
      hasAuth,
      hasAdmin,
      validation: validateMatch ? validateMatch[1].trim() : null
    });
  }

  // Chained router.route('path').get().post()
  const chainedRegex = /router\.route\s*\(\s*(['"`][^'"`]+['"`])\s*\)([\s\S]*?)(?=(router\.|\n\nexport|$))/g;
  while ((match = chainedRegex.exec(content)) !== null) {
    const subpath = match[1].slice(1, -1);
    const body = match[2];
    const subMethodRegex = /\.(get|post|put|patch|delete)\s*\(/g;
    let sm;
    while ((sm = subMethodRegex.exec(body)) !== null) {
      routes.push({
        method: sm[1].toUpperCase(),
        subpath,
        contextSnippet: body.slice(sm.index, sm.index + 100).replace(/\s+/g, ' '),
        hasAuth: body.includes('authenticate'),
        hasAdmin: body.includes('admin'),
        validation: null
      });
    }
  }

  return routes;
}

const allBackendEndpoints = [];

for (const m of verifiedMounts) {
  const routes = extractRoutesFromFile(m.fullPath);
  for (const r of routes) {
    let cleanSub = r.subpath === '/' ? '' : (r.subpath.startsWith('/') ? r.subpath : '/' + r.subpath);
    let fullUrl = `${m.prefix}${cleanSub}`;
    allBackendEndpoints.push({
      prefix: m.prefix,
      moduleFile: path.relative(path.resolve(__dirname, '..'), m.fullPath),
      method: r.method,
      subpath: r.subpath,
      fullUrl,
      hasAuth: r.hasAuth,
      hasAdmin: r.hasAdmin,
      validation: r.validation
    });
  }
}

console.log('Total extracted backend endpoints across mounts:', allBackendEndpoints.length);

// Compare against Postman
function normalizeForComparison(url) {
  return url
    .replace(/^https?:\/\/[^\/]+/, '')
    .replace('{{baseUrl}}', '/api/v1')
    .split('?')[0]
    .replace(/\/\{\{[^}]+\}\}/g, '/:param')
    .replace(/\/:[a-zA-Z0-9_-]+/g, '/:param')
    .replace(/\/$/, '');
}

const postmanSet = new Map();
for (const p of postmanReqs) {
  const norm = `${p.method} ${normalizeForComparison(p.rawUrl)}`;
  if (!postmanSet.has(norm)) {
    postmanSet.set(norm, []);
  }
  postmanSet.get(norm).push(p);
}

const missingFromPostman = [];
const matched = [];

for (const b of allBackendEndpoints) {
  const norm = `${b.method} ${normalizeForComparison(b.fullUrl)}`;
  if (postmanSet.has(norm)) {
    matched.push({ backend: b, postman: postmanSet.get(norm) });
  } else {
    missingFromPostman.push(b);
  }
}

console.log('Matched endpoints in Postman:', matched.length);
console.log('Missing endpoints from Postman:', missingFromPostman.length);

fs.writeFileSync(path.resolve(__dirname, 'missing_endpoints.json'), JSON.stringify(missingFromPostman, null, 2));
console.log('Saved missing_endpoints.json');
