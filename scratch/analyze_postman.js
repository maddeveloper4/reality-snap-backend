const fs = require('fs');
const path = require('path');

const rootColPath = path.resolve(__dirname, '../../Reality_Snap_Postman_Collection.json');
const col = JSON.parse(fs.readFileSync(rootColPath, 'utf8'));

function countRequests(item, list = []) {
  if (item.request) {
    const rawUrl = typeof item.request.url === 'string' ? item.request.url : (item.request.url?.raw || '');
    list.push({
      name: item.name,
      method: item.request.method,
      url: rawUrl
    });
    return;
  }
  if (item.item) {
    for (const sub of item.item) {
      countRequests(sub, list);
    }
  }
}

console.log('Collection Name:', col.info.name);
console.log('Top level folders count:', col.item.length);

let allReqs = [];
col.item.forEach((folder, i) => {
  const reqs = [];
  countRequests(folder, reqs);
  allReqs.push(...reqs);
  console.log(`${i + 1}. ${folder.name} -> ${reqs.length} requests`);
});
console.log('Total requests in collection:', allReqs.length);

fs.writeFileSync(path.resolve(__dirname, 'postman_endpoints_summary.json'), JSON.stringify(allReqs, null, 2));
