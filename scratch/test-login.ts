import dns from 'dns';
dns.setServers(['8.8.8.8', '1.1.1.1']);
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: 'e:/Workspace/MAD/Reality-Snap/server/.env' });

import { AuthService } from '../src/modules/auth/auth.service';
import { User } from '../src/modules/user/user.model';

async function testLogin() {
  await mongoose.connect(process.env.MONGODB_URI as string);
  console.log('Connected to DB');

  try {
    console.log('Testing login for agent@mailinator.com...');
    const res = await AuthService.login({
      email: 'agent@mailinator.com',
      password: 'Demo@123',
    });
    console.log('Login success for agent@mailinator.com!', res.user.email, res.user.role);
  } catch (err: any) {
    console.error('Login error for agent@mailinator.com:', {
      name: err.name,
      message: err.message,
      statusCode: err.statusCode,
      errors: err.errors,
      stack: err.stack,
    });
  }

  // Also test other agents or registering as agent or login as agent with AGT-xxxx
  try {
    console.log('\nTesting login with AGT-1002...');
    const res = await AuthService.login({
      email: 'AGT-1002',
      password: 'Demo@123',
    });
    console.log('Login success for AGT-1002!', res.user.email, res.user.role);
  } catch (err: any) {
    console.error('Login error for AGT-1002:', {
      name: err.name,
      message: err.message,
      statusCode: err.statusCode,
      errors: err.errors,
    });
  }

  // Check all users who have role or email like agent
  const agents = await User.find({ email: /agent/i }).select('+password');
  console.log('\nFound agents:', agents.map(a => ({ email: a.email, role: a.role, customId: a.customId })));

  // Also check if there are users with string role in DB:
  const rawUsers = await mongoose.connection.db!.collection('users').find({}).toArray();
  const stringRoleUsers = rawUsers.filter(u => typeof u.role === 'string');
  console.log(`\nTotal users: ${rawUsers.length}, Users with STRING role: ${stringRoleUsers.length}`);
  if (stringRoleUsers.length > 0) {
    console.log('Sample string role users:', stringRoleUsers.slice(0, 5).map(u => ({ email: u.email, role: u.role })));
  }

  await mongoose.disconnect();
}

testLogin().catch(console.error);
