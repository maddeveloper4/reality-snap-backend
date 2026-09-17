import dns from 'dns';
dns.setServers(['8.8.8.8', '1.1.1.1']);

import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.join(__dirname, '../.env') });

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/real_estate_marketplace';

const demoUsers = [
  {
    name: 'Demo Buyer',
    email: 'buyer@mailinator.com',
    password: 'Demo@123',
    role: 'buyer',
    customId: 'BYR-10001',
    isEmailVerified: true,
    isPhoneVerified: true,
    isActive: true,
  },
  {
    name: 'Demo Agent',
    email: 'agent@mailinator.com',
    password: 'Demo@123',
    role: 'agent',
    customId: 'AGT-1001',
    isEmailVerified: true,
    isPhoneVerified: true,
    isActive: true,
  },
  {
    name: 'Demo Admin',
    email: 'admin@mailinator.com',
    password: 'Admin@123',
    role: 'admin',
    customId: 'ADM-1001',
    isEmailVerified: true,
    isPhoneVerified: true,
    isActive: true,
  },
  {
    name: 'Demo Vendor',
    email: 'vendor@mailinator.com',
    password: 'Demo@123',
    role: 'vendor',
    customId: 'VND-1001',
    isEmailVerified: true,
    isPhoneVerified: true,
    isActive: true,
  },
  {
    name: 'Demo Builder',
    email: 'builder@mailinator.com',
    password: 'Demo@123',
    role: 'builder',
    customId: 'BLD-1001',
    isEmailVerified: true,
    isPhoneVerified: true,
    isActive: true,
  },
  {
    name: 'Demo Owner',
    email: 'owner@mailinator.com',
    password: 'Demo@123',
    role: 'owner',
    customId: 'OWN-1001',
    isEmailVerified: true,
    isPhoneVerified: true,
    isActive: true,
  },
];

async function seed() {
  console.log('[Seeder] Connecting to MongoDB at:', MONGODB_URI.replace(/:([^:@]+)@/, ':****@'));
  await mongoose.connect(MONGODB_URI);

  const UserCollection = mongoose.connection.collection('users');

  for (const user of demoUsers) {
    const hashedPassword = await bcrypt.hash(user.password, 12);
    const existing = await UserCollection.findOne({ email: user.email });

    if (existing) {
      await UserCollection.updateOne(
        { email: user.email },
        {
          $set: {
            password: hashedPassword,
            role: user.role,
            customId: user.customId,
            isEmailVerified: true,
            isPhoneVerified: true,
            isActive: true,
            isBanned: false,
            updatedAt: new Date(),
          },
        }
      );
      console.log(`[Seeder] Updated demo user: ${user.email} (${user.role} - ${user.customId})`);
    } else {
      await UserCollection.insertOne({
        name: user.name,
        email: user.email,
        password: hashedPassword,
        role: user.role,
        customId: user.customId,
        isEmailVerified: true,
        isPhoneVerified: true,
        isActive: true,
        isBanned: false,
        savedProperties: [],
        savedAddresses: [],
        savedSearches: [],
        searchHistory: [],
        deviceTokens: [],
        preferences: { notifications: true, currency: 'INR', language: 'en' },
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      console.log(`[Seeder] Created demo user: ${user.email} (${user.role} - ${user.customId})`);
    }
  }

  console.log('[Seeder] Demo users seeding completed successfully!');
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('[Seeder] Failed to seed demo users:', err);
  process.exit(1);
});
