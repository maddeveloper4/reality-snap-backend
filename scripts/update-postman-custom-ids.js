const fs = require('fs');
const path = require('path');

const collectionPath = path.join(__dirname, '..', 'Reality_Snap_Postman_Collection.json');
const docsCollectionPath = path.join(__dirname, '..', '.docs', 'Reality_Snap_v1.json');

console.log('[Postman Updater] Reading collection:', collectionPath);
const data = JSON.parse(fs.readFileSync(collectionPath, 'utf8'));

// 1. Add customId collection variable if missing
const vars = data.variable || [];
const varKeys = new Set(vars.map((v) => v.key));

if (!varKeys.has('customId')) {
  vars.push({
    key: 'customId',
    value: 'VND-1001',
    type: 'string',
  });
  console.log('[Postman Updater] Added "customId" collection variable.');
}
data.variable = vars;

// 2. Add "Login via Role ID (e.g. VND-1042 / AGT-1001)" under 02. Authentication
const authFolder = data.item.find((it) => it.name && it.name.includes('02. Authentication'));
if (authFolder && authFolder.item) {
  const existingAuthNames = new Set(authFolder.item.map((it) => it.name));

  if (!existingAuthNames.has('Login via Role ID (e.g. VND-1042 / AGT-1001)')) {
    const loginUserIndex = authFolder.item.findIndex((it) => it.name === 'Login User');
    const roleIdLoginItem = {
      name: 'Login via Role ID (e.g. VND-1042 / AGT-1001)',
      request: {
        method: 'POST',
        header: [
          {
            key: 'Content-Type',
            value: 'application/json',
            type: 'text',
          },
        ],
        url: {
          raw: '{{baseUrl}}/auth/login',
          host: ['{{baseUrl}}'],
          path: ['auth', 'login'],
          query: [],
          variable: [],
        },
        auth: {
          type: 'noauth',
        },
        body: {
          mode: 'raw',
          raw: JSON.stringify(
            {
              email: 'VND-1001',
              password: 'Demo@123',
            },
            null,
            2
          ),
          options: {
            raw: {
              language: 'json',
            },
          },
        },
      },
      event: [
        {
          listen: 'test',
          script: {
            type: 'text/javascript',
            exec: [
              "pm.test('Login via Custom Role ID successful and tokens persisted', function () {",
              '    pm.response.to.have.status(200);',
              '    var jsonData = pm.response.json();',
              '    if (jsonData.data && jsonData.data.user && jsonData.data.user.customId) {',
              "        pm.collectionVariables.set('customId', jsonData.data.user.customId);",
              '    }',
              '    if (jsonData.data && jsonData.data.accessToken) {',
              "        pm.collectionVariables.set('authToken', jsonData.data.accessToken);",
              '    }',
              '    if (jsonData.data && jsonData.data.refreshToken) {',
              "        pm.collectionVariables.set('refreshToken', jsonData.data.refreshToken);",
              '    }',
              '});',
            ],
          },
        },
      ],
    };

    if (loginUserIndex !== -1) {
      authFolder.item.splice(loginUserIndex + 1, 0, roleIdLoginItem);
    } else {
      authFolder.item.push(roleIdLoginItem);
    }
    console.log('[Postman Updater] Added "Login via Role ID (e.g. VND-1042 / AGT-1001)" to 02. Authentication.');
  }

  // Update existing Register User and Login User scripts to capture customId
  for (const item of authFolder.item) {
    if (item.name === 'Register User' || item.name === 'Login User') {
      const testEvent = (item.event || []).find((e) => e.listen === 'test');
      if (testEvent && testEvent.script && testEvent.script.exec) {
        const hasCustomId = testEvent.script.exec.some((line) => line.includes('customId'));
        if (!hasCustomId) {
          testEvent.script.exec.push(
            '    if (jsonData.data && jsonData.data.user && jsonData.data.user.customId) {',
            "        pm.collectionVariables.set('customId', jsonData.data.user.customId);",
            '    }'
          );
        }
      }
    }
  }
}

// 3. Add Vendor Registration & Vendor Login to 07. Vendors
const vendorFolder = data.item.find((it) => it.name && it.name.includes('07. Vendors'));
if (vendorFolder && vendorFolder.item) {
  const existingVendorNames = new Set(vendorFolder.item.map((it) => it.name));

  if (!existingVendorNames.has('Vendor Registration')) {
    vendorFolder.item.unshift({
      name: 'Vendor Registration',
      request: {
        method: 'POST',
        header: [
          {
            key: 'Content-Type',
            value: 'application/json',
            type: 'text',
          },
        ],
        url: {
          raw: '{{baseUrl}}/vendors/register',
          host: ['{{baseUrl}}'],
          path: ['vendors', 'register'],
          query: [],
          variable: [],
        },
        auth: {
          type: 'noauth',
        },
        body: {
          mode: 'raw',
          raw: JSON.stringify(
            {
              name: 'Apex Home Solutions',
              email: 'contact@apexsolutions.com',
              password: 'Password@123',
              phone: '+919876543210',
            },
            null,
            2
          ),
          options: {
            raw: {
              language: 'json',
            },
          },
        },
      },
      event: [
        {
          listen: 'test',
          script: {
            type: 'text/javascript',
            exec: [
              "pm.test('Vendor registered successfully with customId', function () {",
              '    pm.expect(pm.response.code).to.be.oneOf([200, 201]);',
              '    var jsonData = pm.response.json();',
              '    if (jsonData.data && jsonData.data.user && jsonData.data.user.customId) {',
              "        pm.collectionVariables.set('customId', jsonData.data.user.customId);",
              '    }',
              '    if (jsonData.data && jsonData.data.accessToken) {',
              "        pm.collectionVariables.set('authToken', jsonData.data.accessToken);",
              '    }',
              '});',
            ],
          },
        },
      ],
    });
    console.log('[Postman Updater] Added "Vendor Registration" to 07. Vendors.');
  }

  if (!existingVendorNames.has('Vendor Login via Vendor ID or Email')) {
    const regIndex = vendorFolder.item.findIndex((it) => it.name === 'Vendor Registration');
    const vendorLoginItem = {
      name: 'Vendor Login via Vendor ID or Email',
      request: {
        method: 'POST',
        header: [
          {
            key: 'Content-Type',
            value: 'application/json',
            type: 'text',
          },
        ],
        url: {
          raw: '{{baseUrl}}/vendors/login',
          host: ['{{baseUrl}}'],
          path: ['vendors', 'login'],
          query: [],
          variable: [],
        },
        auth: {
          type: 'noauth',
        },
        body: {
          mode: 'raw',
          raw: JSON.stringify(
            {
              email: 'VND-1001',
              password: 'Demo@123',
            },
            null,
            2
          ),
          options: {
            raw: {
              language: 'json',
            },
          },
        },
      },
      event: [
        {
          listen: 'test',
          script: {
            type: 'text/javascript',
            exec: [
              "pm.test('Vendor login successful', function () {",
              '    pm.response.to.have.status(200);',
              '    var jsonData = pm.response.json();',
              '    if (jsonData.data && jsonData.data.accessToken) {',
              "        pm.collectionVariables.set('authToken', jsonData.data.accessToken);",
              '    }',
              '    if (jsonData.data && jsonData.data.user && jsonData.data.user.customId) {',
              "        pm.collectionVariables.set('customId', jsonData.data.user.customId);",
              '    }',
              '});',
            ],
          },
        },
      ],
    };

    if (regIndex !== -1) {
      vendorFolder.item.splice(regIndex + 1, 0, vendorLoginItem);
    } else {
      vendorFolder.item.unshift(vendorLoginItem);
    }
    console.log('[Postman Updater] Added "Vendor Login via Vendor ID or Email" to 07. Vendors.');
  }
}

// Write out both files
fs.writeFileSync(collectionPath, JSON.stringify(data, null, 2), 'utf8');
console.log('[Postman Updater] Successfully saved:', collectionPath);

if (fs.existsSync(path.dirname(docsCollectionPath))) {
  fs.writeFileSync(docsCollectionPath, JSON.stringify(data, null, 2), 'utf8');
  console.log('[Postman Updater] Successfully saved:', docsCollectionPath);
}

console.log('[Postman Updater] All Postman collections successfully synchronized.');
