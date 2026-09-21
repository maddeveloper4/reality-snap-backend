import dns from 'dns';
dns.setServers(['8.8.8.8', '1.1.1.1']);

import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.join(__dirname, '../.env') });

import { Role } from '../src/modules/role/role.model';
import { DEFAULT_ROLE_PERMISSIONS } from '../src/constants/permissions.constant';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/real_estate_marketplace';

const SYSTEM_ROLES_CONFIG = [
  {
    name: 'Administrator',
    slug: 'admin',
    description: 'Full system administration privileges with complete access across all modules',
    isSystem: true,
    permissions: DEFAULT_ROLE_PERMISSIONS.admin || ['*'],
  },
  {
    name: 'Buyer',
    slug: 'buyer',
    description: 'Marketplace consumer searching for sale and rental properties',
    isSystem: true,
    permissions: DEFAULT_ROLE_PERMISSIONS.buyer,
  },
  {
    name: 'Owner',
    slug: 'owner',
    description: 'Individual property owner listing and managing their own properties',
    isSystem: true,
    permissions: DEFAULT_ROLE_PERMISSIONS.owner,
  },
  {
    name: 'Agent',
    slug: 'agent',
    description: 'Certified broker/realtor representing buyers, sellers, and property portfolios',
    isSystem: true,
    permissions: DEFAULT_ROLE_PERMISSIONS.agent,
  },
  {
    name: 'Builder',
    slug: 'builder',
    description: 'Real estate developer managing mega projects, societies, and commercial towers',
    isSystem: true,
    permissions: DEFAULT_ROLE_PERMISSIONS.builder,
  },
  {
    name: 'Vendor',
    slug: 'vendor',
    description: 'Home service contractor or interior decorator offering service packages',
    isSystem: true,
    permissions: DEFAULT_ROLE_PERMISSIONS.vendor,
  },
];

export async function migrateToDynamicRoles() {
  console.log('================================================================');
  console.log('🔄 REALITY-SNAP: DYNAMIC RBAC DATABASE MIGRATION SCRIPT');
  console.log('================================================================');

  console.log(`[Migration] Connecting to database at: ${MONGODB_URI}`);
  await mongoose.connect(MONGODB_URI);
  console.log('[Migration] Database connection established.');

  const db = mongoose.connection.db;
  if (!db) {
    throw new Error('Database connection is undefined');
  }

  const roleMap = new Map<string, mongoose.Types.ObjectId>();

  // 1. Seed or update core system roles
  console.log('\n[Step 1/3] Seeding / Verifying Core System Roles...');
  for (const r of SYSTEM_ROLES_CONFIG) {
    let roleDoc = await Role.findOne({ slug: r.slug });
    if (!roleDoc) {
      roleDoc = await Role.create(r);
      console.log(`  ➕ Created system role: ${r.name} (${r.slug})`);
    } else {
      // Ensure permissions and isSystem are updated
      roleDoc.name = r.name;
      roleDoc.isSystem = true;
      if (r.permissions && r.permissions.length > 0 && (!roleDoc.permissions || roleDoc.permissions.length === 0)) {
        roleDoc.permissions = r.permissions;
      }
      await roleDoc.save();
      console.log(`  ✓ Verified system role: ${r.name} (${r.slug})`);
    }
    roleMap.set(r.slug, roleDoc._id);
  }

  // 2. Migrate any legacy AdminRoles into custom Roles
  console.log('\n[Step 2/3] Checking for legacy AdminRole documents...');
  try {
    const adminRolesColl = db.collection('adminroles');
    const legacyAdminRoles = await adminRolesColl.find({}).toArray();

    if (legacyAdminRoles.length > 0) {
      console.log(`  Found ${legacyAdminRoles.length} legacy AdminRole document(s). Migrating...`);
      for (const lar of legacyAdminRoles) {
        const slug = (lar.slug || lar.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')).trim();
        let roleDoc = await Role.findOne({ slug });

        if (!roleDoc) {
          // Convert boolean permission matrix into flat string array
          const permissions: string[] = [];
          if (lar.permissions && typeof lar.permissions === 'object') {
            for (const [moduleName, actions] of Object.entries(lar.permissions)) {
              if (actions && typeof actions === 'object') {
                for (const [actionName, isAllowed] of Object.entries(actions as Record<string, boolean>)) {
                  if (isAllowed) {
                    permissions.push(`${moduleName}:${actionName}`);
                  }
                }
              }
            }
          }

          roleDoc = await Role.create({
            name: lar.name,
            slug,
            description: lar.description || 'Migrated from legacy AdminRole',
            isSystem: false,
            permissions,
            createdBy: lar.createdBy || null,
          });
          console.log(`  ➕ Migrated legacy admin role: ${lar.name} (${slug})`);
        }
        roleMap.set(slug, roleDoc._id);
        roleMap.set(lar._id.toString(), roleDoc._id);
      }
    } else {
      console.log('  No legacy AdminRole documents found.');
    }
  } catch (err: any) {
    console.warn(`  [Warning] Legacy admin role inspection: ${err.message}`);
  }

  // 3. Migrate Users collection
  console.log('\n[Step 3/3] Migrating Users from String Roles to Role ObjectIds...');
  const usersColl = db.collection('users');
  const cursor = usersColl.find({});
  let totalUsers = 0;
  let migratedUsers = 0;
  let alreadyValidUsers = 0;

  const defaultBuyerRoleId = roleMap.get('buyer');
  if (!defaultBuyerRoleId) {
    throw new Error('Default buyer role could not be resolved');
  }

  while (await cursor.hasNext()) {
    const user = await cursor.next();
    if (!user) continue;
    totalUsers++;

    const currentRole = user.role;
    let targetRoleId: mongoose.Types.ObjectId | undefined;

    // Check if role is string
    if (typeof currentRole === 'string') {
      const slug = currentRole.toLowerCase().trim();
      targetRoleId = roleMap.get(slug);

      // Check if user has legacy adminRole assigned
      if (user.adminRole) {
        const adminRoleIdStr = user.adminRole.toString();
        if (roleMap.has(adminRoleIdStr)) {
          targetRoleId = roleMap.get(adminRoleIdStr);
        }
      }

      if (!targetRoleId) {
        console.warn(`  ⚠️ Unknown string role '${currentRole}' for user ${user.email}. Defaulting to 'buyer'.`);
        targetRoleId = defaultBuyerRoleId;
      }

      await usersColl.updateOne(
        { _id: user._id },
        {
          $set: { role: targetRoleId },
          $unset: { adminRole: '' },
        }
      );
      migratedUsers++;
    } else if (currentRole instanceof mongoose.Types.ObjectId || (currentRole && currentRole._bsontype === 'ObjectID')) {
      // Validate that the referenced role actually exists in the roles collection
      const exists = await Role.exists({ _id: currentRole });
      if (!exists) {
        console.warn(`  ⚠️ User ${user.email} referenced orphan role ObjectId ${currentRole}. Resetting to 'buyer'.`);
        await usersColl.updateOne({ _id: user._id }, { $set: { role: defaultBuyerRoleId } });
        migratedUsers++;
      } else {
        alreadyValidUsers++;
      }
    } else {
      // Role is missing or invalid type
      console.warn(`  ⚠️ User ${user.email} had null/invalid role. Resetting to 'buyer'.`);
      await usersColl.updateOne({ _id: user._id }, { $set: { role: defaultBuyerRoleId } });
      migratedUsers++;
    }
  }

  console.log('\n================================================================');
  console.log('✅ MIGRATION COMPLETED SUCCESSFULLY');
  console.log('================================================================');
  console.log(`Total System Roles:        ${SYSTEM_ROLES_CONFIG.length}`);
  console.log(`Total Users Processed:     ${totalUsers}`);
  console.log(`Users Migrated to ObjectId: ${migratedUsers}`);
  console.log(`Users Already Valid:       ${alreadyValidUsers}`);
  console.log('================================================================\n');

  await mongoose.disconnect();
}

if (require.main === module) {
  migrateToDynamicRoles().catch((err) => {
    console.error('[Migration Failed]', err);
    process.exit(1);
  });
}
