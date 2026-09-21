import dns from 'dns';
dns.setServers(['8.8.8.8', '1.1.1.1']);
import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config({ path: 'e:/Workspace/MAD/Reality-Snap/server/.env' });
import request from 'supertest';
import app from '../src/app';

async function testRegistration() {
  await mongoose.connect(process.env.MONGODB_URI as string);
  console.log('Connected to DB');

  const random = Math.floor(Math.random() * 10000);
  const testUsers = [
    { name: 'Test Agent', email: `testagent${random}@mailinator.com`, password: 'Password@123', role: 'agent' },
    { name: 'Test Builder', email: `testbuilder${random}@mailinator.com`, password: 'Password@123', role: 'builder' },
    { name: 'Test Vendor', email: `testvendor${random}@mailinator.com`, password: 'Password@123', role: 'vendor' },
  ];

  for (const u of testUsers) {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send(u);

    console.log(`[Register ${u.role}] status: ${res.status}, body:`, res.body);
  }

  await mongoose.disconnect();
}

testRegistration().catch(console.error);
