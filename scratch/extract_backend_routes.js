const fs = require('fs');
const path = require('path');

// Extract all endpoints from server router files
const routesIndexPath = path.resolve(__dirname, '../src/routes/index.ts');
const routesIndexContent = fs.readFileSync(routesIndexPath, 'utf8');

// Read all route files in server/src/modules
function getRouteFiles(dir) {
  let files = [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files = files.concat(getRouteFiles(fullPath));
    } else if (entry.name.endsWith('.routes.ts') || entry.name === 'index.ts' && dir.includes('modules')) {
      files.push(fullPath);
    }
  }
  return files;
}

const modulesDir = path.resolve(__dirname, '../src/modules');
const routeFiles = getRouteFiles(modulesDir);
console.log('Found route files in modules:', routeFiles.length);

// Let's also inspect all route definitions with regex
const routePattern = /router\.(get|post|put|patch|delete)\s*\(\s*['"`]([^'"`]+)['"`]/g;

let serverEndpoints = [];

routeFiles.forEach(file => {
  const content = fs.readFileSync(file, 'utf8');
  let match;
  while ((match = routePattern.exec(content)) !== null) {
    const method = match[1].toUpperCase();
    const routePath = match[2];
    serverEndpoints.push({
      file: path.relative(path.resolve(__dirname, '..'), file),
      method,
      path: routePath
    });
  }
});

console.log('Found raw router method calls in modules:', serverEndpoints.length);
fs.writeFileSync(path.resolve(__dirname, 'server_raw_routes.json'), JSON.stringify(serverEndpoints, null, 2));
