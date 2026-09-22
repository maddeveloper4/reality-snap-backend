import dns from 'dns';
dns.setServers(['8.8.8.8', '1.1.1.1']);

import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.join(__dirname, '../.env') });

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/real_estate_marketplace';

const DEFAULT_PERMISSIONS: Record<string, string[]> = {
  admin: ['*'],
  buyer: [
    'properties:read',
    'vendors:read',
    'reviews:create',
    'reviews:read',
    'saved_searches:manage',
    'auctions:participate',
    'chats:participate',
  ],
  owner: [
    'properties:create',
    'properties:read',
    'properties:update',
    'properties:delete',
    'leads:read',
    'chats:participate',
    'auctions:create',
  ],
  agent: [
    'properties:create',
    'properties:read',
    'properties:update',
    'properties:delete',
    'leads:manage',
    'chats:participate',
    'subscriptions:manage',
    'auctions:manage',
  ],
  builder: [
    'properties:create',
    'properties:read',
    'properties:update',
    'properties:delete',
    'projects:manage',
    'leads:manage',
    'chats:participate',
    'analytics:view',
    'subscriptions:manage',
  ],
  vendor: [
    'vendors:manage_profile',
    'services:manage',
    'leads:manage',
    'reviews:respond',
    'chats:participate',
    'subscriptions:manage',
  ],
};

const SYSTEM_ROLES = [
  { name: 'Administrator', slug: 'admin', description: 'Full system administration privileges', isSystem: true },
  { name: 'Buyer', slug: 'buyer', description: 'Marketplace consumer searching for properties', isSystem: true },
  { name: 'Owner', slug: 'owner', description: 'Individual property owner', isSystem: true },
  { name: 'Agent', slug: 'agent', description: 'Certified broker/realtor', isSystem: true },
  { name: 'Builder', slug: 'builder', description: 'Real estate developer managing mega projects', isSystem: true },
  { name: 'Vendor', slug: 'vendor', description: 'Home service contractor or interior decorator', isSystem: true },
];

const DEMO_USERS = [
  {
    name: 'Demo Admin',
    email: 'admin@mailinator.com',
    password: 'Admin@123',
    role: 'admin',
    customId: 'ADM-1001',
  },
  {
    name: 'Demo Builder',
    email: 'builder@mailinator.com',
    password: 'Demo@123',
    role: 'builder',
    customId: 'BLD-1001',
  },
  {
    name: 'Demo Agent',
    email: 'agent@mailinator.com',
    password: 'Demo@123',
    role: 'agent',
    customId: 'AGT-1001',
  },
  {
    name: 'Demo Vendor',
    email: 'vendor@mailinator.com',
    password: 'Demo@123',
    role: 'vendor',
    customId: 'VND-1001',
  },
  {
    name: 'Demo Buyer',
    email: 'buyer@mailinator.com',
    password: 'Demo@123',
    role: 'buyer',
    customId: 'BYR-10001',
  },
  {
    name: 'Demo Owner',
    email: 'owner@mailinator.com',
    password: 'Demo@123',
    role: 'owner',
    customId: 'OWN-1001',
  },
  // Additional demo aliases
  {
    name: 'Demo Admin',
    email: 'admin@demo.com',
    password: 'Admin@123',
    role: 'admin',
  },
  {
    name: 'Demo Builder',
    email: 'builder@demo.com',
    password: 'Demo@123',
    role: 'builder',
  },
  {
    name: 'Demo Agent',
    email: 'agent@demo.com',
    password: 'Demo@123',
    role: 'agent',
  },
  {
    name: 'Demo Vendor',
    email: 'vendor@demo.com',
    password: 'Demo@123',
    role: 'vendor',
  },
  {
    name: 'Demo Buyer',
    email: 'buyer@demo.com',
    password: 'Demo@123',
    role: 'buyer',
  },
];

async function cleanupData() {
  console.log('====================================================');
  console.log('🧹 Reality-Snap: Database Cleanup & Normalization');
  console.log('====================================================');

  console.log(`[Connecting] Connecting to database...`);
  await mongoose.connect(MONGODB_URI);
  console.log(`[Connected] Connected to: ${mongoose.connection.name}\n`);

  const db = mongoose.connection.db;
  if (!db) throw new Error('Database handle is undefined');

  const rolesColl = db.collection('roles');
  const usersColl = db.collection('users');
  const sessionsColl = db.collection('sessions');

  // 1. Verify & Sync System Roles
  console.log('[Step 1/4] Verifying system roles in `roles` collection...');
  const roleMap = new Map<string, mongoose.Types.ObjectId>();

  for (const sysRole of SYSTEM_ROLES) {
    const existing = await rolesColl.findOne({ slug: sysRole.slug });
    const permissions = DEFAULT_PERMISSIONS[sysRole.slug] || [];

    if (!existing) {
      const inserted = await rolesColl.insertOne({
        name: sysRole.name,
        slug: sysRole.slug,
        description: sysRole.description,
        isSystem: true,
        permissions,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      roleMap.set(sysRole.slug, inserted.insertedId);
      console.log(`  ➕ Created missing role: ${sysRole.name} (${sysRole.slug})`);
    } else {
      await rolesColl.updateOne(
        { _id: existing._id },
        {
          $set: {
            name: sysRole.name,
            isSystem: true,
            permissions: existing.permissions?.length ? existing.permissions : permissions,
            updatedAt: new Date(),
          },
        }
      );
      roleMap.set(sysRole.slug, existing._id);
      console.log(`  ✓ Verified role: ${sysRole.name} (${sysRole.slug}) -> ID: ${existing._id}`);
    }
  }

  // 2. Clean Up and Synchronize Demo Users with Dynamic Role ObjectIds
  console.log('\n[Step 2/4] Normalizing demo user accounts with Dynamic Role ObjectIds...');
  for (const demo of DEMO_USERS) {
    const hashedPassword = await bcrypt.hash(demo.password, 10);
    const existingUser = await usersColl.findOne({ email: demo.email.toLowerCase() });
    const targetRoleId = roleMap.get(demo.role) || demo.role;

    if (existingUser) {
      const updateDoc: any = {
        role: targetRoleId, // Dynamic Role ObjectId reference
        password: hashedPassword,
        isActive: true,
        isBanned: false,
        isEmailVerified: true,
        isPhoneVerified: true,
        updatedAt: new Date(),
      };

      // Ensure customId is only set if unique
      if (demo.customId && (!existingUser.customId || existingUser.customId === demo.customId)) {
        const idClash = await usersColl.findOne({
          customId: demo.customId,
          _id: { $ne: existingUser._id },
        });
        if (!idClash) {
          updateDoc.customId = demo.customId;
        }
      }

      await usersColl.updateOne({ _id: existingUser._id }, { $set: updateDoc });
      console.log(`  ✓ Updated demo user: ${demo.email} (dynamic role: '${demo.role}' [${targetRoleId}], password: '${demo.password}')`);
    } else {
      const newDoc: any = {
        name: demo.name,
        email: demo.email.toLowerCase(),
        password: hashedPassword,
        role: targetRoleId,
        isActive: true,
        isBanned: false,
        isEmailVerified: true,
        isPhoneVerified: true,
        savedProperties: [],
        savedAddresses: [],
        savedSearches: [],
        searchHistory: [],
        deviceTokens: [],
        preferences: { notifications: true, currency: 'INR', language: 'en' },
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      if (demo.customId) {
        const clash = await usersColl.findOne({ customId: demo.customId });
        if (!clash) {
          newDoc.customId = demo.customId;
        }
      }

      await usersColl.insertOne(newDoc);
      console.log(`  ➕ Created demo user: ${demo.email} (dynamic role: '${demo.role}' [${targetRoleId}])`);
    }
  }

  // 3. Link all users to their valid Dynamic Role ObjectIds
  console.log('\n[Step 3/4] Linking all existing users in database to Dynamic Role ObjectIds...');
  const cursor = usersColl.find({});
  let totalUsers = 0;
  let linkedUsers = 0;

  const defaultBuyerRoleId = roleMap.get('buyer')!;

  while (await cursor.hasNext()) {
    const user = await cursor.next();
    if (!user) continue;
    totalUsers++;

    let targetRoleId: mongoose.Types.ObjectId | undefined;

    if (typeof user.role === 'string') {
      const slug = user.role.toLowerCase().trim();
      targetRoleId = roleMap.get(slug);
      if (!targetRoleId && user.role.length === 24) {
        // Maybe it's an ObjectId string
        for (const [, id] of roleMap.entries()) {
          if (id.toString() === user.role) {
            targetRoleId = id;
            break;
          }
        }
      }
    } else if (user.role instanceof mongoose.Types.ObjectId) {
      const exists = await rolesColl.findOne({ _id: user.role });
      if (exists) {
        targetRoleId = user.role;
      }
    }

    if (!targetRoleId) {
      targetRoleId = defaultBuyerRoleId;
    }

    if (!user.role || user.role.toString() !== targetRoleId.toString()) {
      await usersColl.updateOne({ _id: user._id }, { $set: { role: targetRoleId } });
      linkedUsers++;
    }
  }
  console.log(`  Total users scanned: ${totalUsers}`);
  console.log(`  Users linked to Dynamic Role ObjectIds: ${linkedUsers}`);

  // 4. Purge expired sessions
  console.log('\n[Step 4/4] Purging expired sessions...');
  const sessionResult = await sessionsColl.deleteMany({
    expiresAt: { $lt: new Date() },
  });
  console.log(`  Purged ${sessionResult.deletedCount} expired session(s).`);

  console.log('\n====================================================');
  console.log('✅ DATABASE CLEANUP COMPLETE');
  console.log('====================================================\n');

  await mongoose.disconnect();
}

cleanupData().catch((err) => {
  console.error('❌ Cleanup failed:', err);
  process.exit(1);
});
