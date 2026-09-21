import dns from 'dns';
dns.setServers(['8.8.8.8', '1.1.1.1']);
import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config({ path: 'e:/Workspace/MAD/Reality-Snap/server/.env' });

import { User } from '../src/modules/user/user.model';
import { AuthService } from '../src/modules/auth/auth.service';

async function testAllUsers() {
  await mongoose.connect(process.env.MONGODB_URI as string);
  console.log('Connected to DB');

  const users = await User.find({}).select('+password');
  console.log(`Found ${users.length} users in DB`);

  let errorCount = 0;
  for (const user of users) {
    try {
      // Test user.save() which validates Mongoose schema and pre-save hooks
      user.lastLogin = new Date();
      await user.save();
    } catch (err: any) {
      errorCount++;
      console.error(`❌ Validation / Save Error for user: ${user.email} (role: ${user.role}, customId: ${user.customId})`);
      console.error(`   Error Name: ${err.name}, Message: ${err.message}`);
      if (err.errors) {
        console.error('   Sub-errors:', Object.keys(err.errors).map(k => `${k}: ${err.errors[k].message}`));
      }
    }
  }

  if (errorCount === 0) {
    console.log('✅ All users in database passed user.save() validation without error!');
  } else {
    console.log(`⚠️ Total users with save/validation errors: ${errorCount}`);
  }

  await mongoose.disconnect();
}

testAllUsers().catch(console.error);
