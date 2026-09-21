import dns from 'dns';
dns.setServers(['8.8.8.8', '1.1.1.1']);
import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config({ path: 'e:/Workspace/MAD/Reality-Snap/server/.env' });
import request from 'supertest';
import app from '../src/app';

async function testHttpLogin() {
  await mongoose.connect(process.env.MONGODB_URI as string);
  console.log('Connected to DB');

  const accounts = [
    { label: 'Admin', email: 'admin@mailinator.com', password: 'Admin@123' },
    { label: 'Agent', email: 'agent@mailinator.com', password: 'Demo@123' },
    { label: 'Builder', email: 'builder@mailinator.com', password: 'Demo@123' },
    { label: 'Vendor', email: 'vendor@mailinator.com', password: 'Demo@123' },
    { label: 'Agent by customId', email: 'AGT-1002', password: 'Demo@123' },
    { label: 'Agent wrong pass', email: 'agent@mailinator.com', password: 'wrong' },
    { label: 'Unknown agent', email: 'agent_unknown@mailinator.com', password: 'Demo@123' },
  ];

  for (const acc of accounts) {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: acc.email, password: acc.password });

    console.log(`[${acc.label}] status: ${res.status}, body:`, res.body);
  }

  await mongoose.disconnect();
}

testHttpLogin().catch(console.error);
