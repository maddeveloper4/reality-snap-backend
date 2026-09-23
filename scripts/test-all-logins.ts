const testAccounts = [
  { label: 'Admin (mailinator)', email: 'admin@mailinator.com', password: 'Admin@123', expectedRole: 'admin' },
  { label: 'Builder (mailinator)', email: 'builder@mailinator.com', password: 'Demo@123', expectedRole: 'builder' },
  { label: 'Agent (mailinator)', email: 'agent@mailinator.com', password: 'Demo@123', expectedRole: 'agent' },
  { label: 'Vendor (mailinator)', email: 'vendor@mailinator.com', password: 'Demo@123', expectedRole: 'vendor' },
  { label: 'Buyer (mailinator)', email: 'buyer@mailinator.com', password: 'Demo@123', expectedRole: 'buyer' },
  { label: 'Owner (mailinator)', email: 'owner@mailinator.com', password: 'Demo@123', expectedRole: 'owner' },
  { label: 'Admin (demo)', email: 'admin@demo.com', password: 'Admin@123', expectedRole: 'admin' },
  { label: 'Builder (demo)', email: 'builder@demo.com', password: 'Demo@123', expectedRole: 'builder' },
  { label: 'Agent (demo)', email: 'agent@demo.com', password: 'Demo@123', expectedRole: 'agent' },
  { label: 'Vendor (demo)', email: 'vendor@demo.com', password: 'Demo@123', expectedRole: 'vendor' },
  { label: 'Buyer (demo)', email: 'buyer@demo.com', password: 'Demo@123', expectedRole: 'buyer' },
  // Test by custom ID
  { label: 'Admin by CustomID', email: 'ADM-1001', password: 'Admin@123', expectedRole: 'admin' },
  { label: 'Builder by CustomID', email: 'BLD-1001', password: 'Demo@123', expectedRole: 'builder' },
  { label: 'Agent by CustomID', email: 'AGT-1001', password: 'Demo@123', expectedRole: 'agent' },
  { label: 'Vendor by CustomID', email: 'VND-1001', password: 'Demo@123', expectedRole: 'vendor' },
  { label: 'Buyer by CustomID', email: 'BYR-10002', password: 'Demo@123', expectedRole: 'buyer' },
  { label: 'Owner by CustomID', email: 'OWN-1001', password: 'Demo@123', expectedRole: 'owner' },
];

async function runTests() {
  console.log('================================================================');
  console.log('🧪 Testing Login Across All Demo & Custom ID Accounts');
  console.log('Target API: http://localhost:5001/api/v1/auth/login');
  console.log('================================================================\n');

  const results: any[] = [];

  for (const acc of testAccounts) {
    try {
      const startTime = Date.now();
      const res = await fetch('http://localhost:5001/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: acc.email, password: acc.password }),
      });
      const duration = Date.now() - startTime;
      const data = await res.json();

      if (res.status === 200 && data.success) {
        const userObj = data.data?.user || data.user;
        const accessToken = data.data?.accessToken || data.tokens?.accessToken;
        results.push({
          Account: acc.label,
          Identifier: acc.email,
          Status: '✅ 200 OK',
          Role: userObj?.role || 'N/A',
          RoleId: userObj?.roleId || 'N/A',
          CustomId: userObj?.customId || 'N/A',
          Permissions: (userObj?.permissions || []).length,
          Token: accessToken ? '✓' : '✗',
          Time: `${duration}ms`,
        });
      } else {
        results.push({
          Account: acc.label,
          Identifier: acc.email,
          Status: `❌ ${res.status}`,
          Role: 'FAILED',
          RoleId: 'N/A',
          Permissions: 0,
          Token: '✗',
          Time: `${duration}ms`,
          Error: data.message || JSON.stringify(data.errors || data),
        });
      }
    } catch (err: any) {
      results.push({
        Account: acc.label,
        Identifier: acc.email,
        Status: '❌ Network Error',
        Role: 'ERR',
        RoleId: 'N/A',
        Permissions: 0,
        Token: '✗',
        Time: '0ms',
        Error: err.message,
      });
    }
  }

  console.table(results);
  const successCount = results.filter((r) => r.Status.includes('200')).length;
  console.log(`\nResults: ${successCount}/${testAccounts.length} accounts authenticated successfully.`);

  if (successCount === testAccounts.length) {
    console.log('🎉 ALL LOGIN TESTS PASSED PERFECTLY!');
  } else {
    console.log('⚠️ Some accounts failed login. See details above.');
  }
}

runTests();
