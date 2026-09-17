import dns from 'dns';
dns.setServers(['8.8.8.8', '1.1.1.1']);

import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.join(__dirname, '../.env') });

import { User } from '../src/modules/user/user.model';
import { Vendor } from '../src/modules/vendor/vendor.model';
import { Agent } from '../src/modules/agent/agent.model';
import { Builder } from '../src/modules/builder/builder.model';
import { Counter } from '../src/modules/common/counter.model';
import { IdGeneratorService } from '../src/services/id-generator.service';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/real_estate_marketplace';

async function runBackfill() {
  console.log('================================================================');
  console.log('🔄 REALITY-SNAP: ROLE-BASED CUSTOM ID MIGRATION & BACKFILL');
  console.log('================================================================');

  console.log('[Migration] Connecting to MongoDB...');
  await mongoose.connect(MONGODB_URI);
  console.log('[Migration] Connected successfully.\n');

  // 1. Backfill Users by Role
  const roles = ['vendor', 'agent', 'builder', 'owner', 'buyer', 'admin'] as const;
  const stats: Record<string, number> = {};

  for (const role of roles) {
    const usersWithoutId = await User.find({
      role,
      $or: [{ customId: { $exists: false } }, { customId: null }, { customId: '' }],
    }).sort({ createdAt: 1 });

    console.log(`[Users] Found ${usersWithoutId.length} ${role}(s) missing customId.`);
    let count = 0;

    for (const user of usersWithoutId) {
      const newCustomId = await IdGeneratorService.getNextId(role);
      await User.updateOne({ _id: user._id }, { $set: { customId: newCustomId } });
      count++;
    }

    stats[role] = count;
  }

  // 2. Backfill Vendors
  const vendorsWithoutId = await Vendor.find({
    $or: [{ vendorId: { $exists: false } }, { vendorId: null }, { vendorId: '' }],
  }).sort({ createdAt: 1 });

  console.log(`\n[Vendors] Found ${vendorsWithoutId.length} vendor profile(s) missing vendorId.`);
  let vendorCount = 0;
  for (const v of vendorsWithoutId) {
    let assignedId: string | null = null;
    if (v.owner) {
      const ownerUser = await User.findById(v.owner).select('customId');
      if (ownerUser && ownerUser.customId) {
        assignedId = ownerUser.customId;
      }
    }
    if (!assignedId) {
      assignedId = await IdGeneratorService.getNextId('vendor');
    }
    await Vendor.updateOne({ _id: v._id }, { $set: { vendorId: assignedId } });
    vendorCount++;
  }

  // 3. Backfill Agents
  const agentsWithoutId = await Agent.find({
    $or: [{ agentId: { $exists: false } }, { agentId: null }, { agentId: '' }],
  }).sort({ createdAt: 1 });

  console.log(`[Agents] Found ${agentsWithoutId.length} agent profile(s) missing agentId.`);
  let agentCount = 0;
  for (const a of agentsWithoutId) {
    let assignedId: string | null = null;
    if (a.user) {
      const userDoc = await User.findById(a.user).select('customId');
      if (userDoc && userDoc.customId) {
        assignedId = userDoc.customId;
      }
    }
    if (!assignedId) {
      assignedId = await IdGeneratorService.getNextId('agent');
    }
    await Agent.updateOne({ _id: a._id }, { $set: { agentId: assignedId } });
    agentCount++;
  }

  // 4. Backfill Builders
  const buildersWithoutId = await Builder.find({
    $or: [{ builderId: { $exists: false } }, { builderId: null }, { builderId: '' }],
  }).sort({ createdAt: 1 });

  console.log(`[Builders] Found ${buildersWithoutId.length} builder profile(s) missing builderId.`);
  let builderCount = 0;
  for (const b of buildersWithoutId) {
    let assignedId: string | null = null;
    if (b.owner) {
      const ownerDoc = await User.findById(b.owner).select('customId');
      if (ownerDoc && ownerDoc.customId) {
        assignedId = ownerDoc.customId;
      }
    }
    if (!assignedId) {
      assignedId = await IdGeneratorService.getNextId('builder');
    }
    await Builder.updateOne({ _id: b._id }, { $set: { builderId: assignedId } });
    builderCount++;
  }

  // 5. Display Current Counters Status
  console.log('\n================================================================');
  console.log('📊 MIGRATION SUMMARY & CURRENT COUNTERS');
  console.log('================================================================');
  console.log('Users Updated by Role:');
  for (const [r, cnt] of Object.entries(stats)) {
    console.log(`  - ${r.padEnd(10)}: ${cnt} updated`);
  }
  console.log(`Vendors Updated : ${vendorCount}`);
  console.log(`Agents Updated  : ${agentCount}`);
  console.log(`Builders Updated: ${builderCount}`);

  const allCounters = await Counter.find({});
  console.log('\nActive Sequence Counters:');
  for (const c of allCounters) {
    console.log(`  - ${c._id.padEnd(10)}: seq = ${c.seq} (prefix = ${c.prefix}, padding = ${c.padding})`);
  }

  console.log('\n[Migration] Completed successfully.');
  await mongoose.disconnect();
  process.exit(0);
}

runBackfill().catch((err) => {
  console.error('[Migration] Error running backfill:', err);
  process.exit(1);
});
