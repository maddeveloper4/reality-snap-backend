import supertest from 'supertest';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import app from '../src/app';
import { config, connectDatabase, disconnectDatabase } from '../src/config';
import { BackupService } from '../src/modules/backup/backup.service';
import { Backup } from '../src/modules/backup/backup.model';
import { User } from '../src/modules/user/user.model';

async function testBackupPipeline() {
  console.log('====================================================');
  console.log('🧪 Starting Database Backup Subsystem Verification');
  console.log('====================================================');

  await connectDatabase();

  const request = supertest(app);

  // 1. Setup Test Users & Tokens
  let adminUser = await User.findOne({ email: 'admin.backup.test@realitysnap.com' });
  if (!adminUser) {
    adminUser = await User.create({
      name: 'Backup Admin Tester',
      email: 'admin.backup.test@realitysnap.com',
      password: 'HashedPassword123!',
      role: 'admin',
      isEmailVerified: true,
    });
  }

  let buyerUser = await User.findOne({ email: 'buyer.backup.test@realitysnap.com' });
  if (!buyerUser) {
    buyerUser = await User.create({
      name: 'Backup Buyer Tester',
      email: 'buyer.backup.test@realitysnap.com',
      password: 'HashedPassword123!',
      role: 'buyer',
      isEmailVerified: true,
    });
  }

  const adminToken = jwt.sign(
    { id: adminUser._id.toString(), email: adminUser.email, role: 'admin' },
    config.jwt.secret,
    { expiresIn: '1h' }
  );

  const buyerToken = jwt.sign(
    { id: buyerUser._id.toString(), email: buyerUser.email, role: 'buyer' },
    config.jwt.secret,
    { expiresIn: '1h' }
  );

  // 2. Test RBAC: Non-admin should get 403 Forbidden
  console.log('\n🔒 Step 1: Testing RBAC Protection (Non-Admin Access)...');
  const rbacRes = await request
    .get('/api/v1/admin/backups')
    .set('Authorization', `Bearer ${buyerToken}`);

  console.log(`RBAC status code: ${rbacRes.status} (Expected: 403)`);
  if (rbacRes.status !== 403) {
    throw new Error(`RBAC check failed! Expected 403, got ${rbacRes.status}`);
  }
  console.log('✅ RBAC Security verified: Non-admin users are strictly blocked.');

  // 3. Test Direct BackupService Execution
  console.log('\n📦 Step 2: Testing BackupService.runBackup pipeline directly...');
  const directBackup = await BackupService.runBackup({
    triggeredBy: 'manual',
    userId: adminUser._id.toString(),
  });

  console.log('Direct Backup created:', {
    id: directBackup._id.toString(),
    filename: directBackup.filename,
    s3Key: directBackup.s3Key,
    size: directBackup.sizeFormatted,
    status: directBackup.status,
    storageDriver: directBackup.storageDriver,
    collections: directBackup.collectionsCount,
    durationMs: directBackup.durationMs,
  });

  if (directBackup.status !== 'success') {
    throw new Error(`Direct backup failed with status: ${directBackup.status}`);
  }
  console.log('✅ Direct Backup Pipeline passed.');

  // 4. Test REST API: POST /api/v1/admin/backups/run
  console.log('\n🚀 Step 3: Testing POST /api/v1/admin/backups/run (HTTP API)...');
  const runRes = await request
    .post('/api/v1/admin/backups/run')
    .set('Authorization', `Bearer ${adminToken}`);

  console.log(`Run status: ${runRes.status}, Body success: ${runRes.body?.success}`);
  if (runRes.status !== 201 || !runRes.body?.data?._id) {
    throw new Error(`API backup run failed: ${JSON.stringify(runRes.body)}`);
  }
  const apiBackupId = runRes.body.data._id;
  console.log(`✅ API Backup triggered successfully, ID: ${apiBackupId}`);

  // 5. Test REST API: GET /api/v1/admin/backups
  console.log('\n📊 Step 4: Testing GET /api/v1/admin/backups (Listing & Aggregated Stats)...');
  const listRes = await request
    .get('/api/v1/admin/backups')
    .set('Authorization', `Bearer ${adminToken}`);

  console.log(`List status: ${listRes.status}`);
  const listData = listRes.body?.data;
  console.log('Backups overview metrics:', {
    bucket: listData?.bucket,
    cronSchedule: listData?.schedule,
    storageDriver: listData?.storageDriver,
    totalStorage: listData?.totalStorageFormatted,
    successfulCount: listData?.successfulCount,
    totalBackups: listData?.backups?.length,
  });
  if (listRes.status !== 200 || !listData?.backups?.length) {
    throw new Error(`Failed to list backups: ${JSON.stringify(listRes.body)}`);
  }
  console.log('✅ List Backups and Statistics API passed.');

  // 6. Test REST API: GET /api/v1/admin/backups/:id
  console.log(`\n🔍 Step 5: Testing GET /api/v1/admin/backups/${apiBackupId}...`);
  const getRes = await request
    .get(`/api/v1/admin/backups/${apiBackupId}`)
    .set('Authorization', `Bearer ${adminToken}`);

  if (getRes.status !== 200 || getRes.body?.data?.filename !== runRes.body.data.filename) {
    throw new Error(`Failed to get backup by ID: ${JSON.stringify(getRes.body)}`);
  }
  console.log('✅ Single Backup Details API passed.');

  // 7. Test REST API: GET /api/v1/admin/backups/:id/download
  console.log(`\n🔗 Step 6: Testing GET /api/v1/admin/backups/${apiBackupId}/download...`);
  const downloadRes = await request
    .get(`/api/v1/admin/backups/${apiBackupId}/download`)
    .set('Authorization', `Bearer ${adminToken}`);

  console.log('Download response:', downloadRes.body?.data);
  if (downloadRes.status !== 200 || !downloadRes.body?.data?.downloadUrl) {
    throw new Error(`Failed to generate download URL: ${JSON.stringify(downloadRes.body)}`);
  }
  console.log('✅ Pre-signed / Fallback Download URL API passed.');

  // 8. Test REST API: POST /api/v1/admin/backups/:id/restore
  console.log(`\n🔄 Step 7: Testing POST /api/v1/admin/backups/${apiBackupId}/restore...`);
  const restoreRes = await request
    .post(`/api/v1/admin/backups/${apiBackupId}/restore`)
    .set('Authorization', `Bearer ${adminToken}`);

  if (restoreRes.status !== 200 || !restoreRes.body?.data?.success) {
    throw new Error(`Failed to validate restore: ${JSON.stringify(restoreRes.body)}`);
  }
  console.log('✅ Restore Archive Validation API passed.');

  // 9. Test REST API: DELETE /api/v1/admin/backups/:id
  console.log(`\n🗑️ Step 8: Testing DELETE /api/v1/admin/backups/${apiBackupId}...`);
  const deleteRes = await request
    .delete(`/api/v1/admin/backups/${apiBackupId}`)
    .set('Authorization', `Bearer ${adminToken}`);

  if (deleteRes.status !== 200) {
    throw new Error(`Failed to delete backup: ${JSON.stringify(deleteRes.body)}`);
  }
  console.log('✅ Delete Backup API passed.');

  // Clean up direct backup
  await BackupService.deleteBackup(directBackup._id.toString());
  await User.deleteOne({ _id: adminUser._id });
  await User.deleteOne({ _id: buyerUser._id });

  console.log('\n====================================================');
  console.log('🎉 ALL BACKUP SUBSYSTEM TESTS COMPLETED SUCCESSFULLY!');
  console.log('====================================================');

  await disconnectDatabase();
  process.exit(0);
}

testBackupPipeline().catch(async (err) => {
  console.error('\n❌ Backup Pipeline Test Failed:', err);
  await disconnectDatabase().catch(() => {});
  process.exit(1);
});
