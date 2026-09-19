import dns from 'dns';
dns.setServers(['8.8.8.8', '1.1.1.1']);

import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.join(__dirname, '../.env') });

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/real_estate_marketplace';

export async function backfillSubdocumentIds() {
  console.log('================================================================');
  console.log('🔄 REALITY-SNAP: SUBDOCUMENT _ID BACKFILL & MIGRATION');
  console.log('================================================================');

  console.log('[Migration] Connecting to MongoDB...');
  await mongoose.connect(MONGODB_URI);
  console.log('[Migration] Connected successfully.\n');

  const db = mongoose.connection.db!;

  // 1. Backfill Builders (awards, accreditations, portfolio)
  const buildersColl = db.collection('builders');
  const builders = await buildersColl.find({}).toArray();
  let updatedBuilders = 0;

  for (const builder of builders) {
    let modified = false;
    const updateFields: Record<string, any> = {};

    if (Array.isArray(builder.awards)) {
      const updatedAwards = builder.awards.map((a: any) => {
        if (!a._id) {
          modified = true;
          return { ...a, _id: new mongoose.Types.ObjectId() };
        }
        return a;
      });
      if (modified) {
        updateFields.awards = updatedAwards;
      }
    }

    if (Array.isArray(builder.accreditations)) {
      let accredModified = false;
      const updatedAccreditations = builder.accreditations.map((acc: any) => {
        if (!acc._id) {
          accredModified = true;
          return { ...acc, _id: new mongoose.Types.ObjectId() };
        }
        return acc;
      });
      if (accredModified) {
        modified = true;
        updateFields.accreditations = updatedAccreditations;
      }
    }

    if (Array.isArray(builder.portfolio)) {
      let portModified = false;
      const updatedPortfolio = builder.portfolio.map((p: any) => {
        if (!p._id) {
          portModified = true;
          return { ...p, _id: new mongoose.Types.ObjectId() };
        }
        return p;
      });
      if (portModified) {
        modified = true;
        updateFields.portfolio = updatedPortfolio;
      }
    }

    if (modified) {
      await buildersColl.updateOne(
        { _id: builder._id },
        { $set: { ...updateFields, updatedAt: new Date() } }
      );
      updatedBuilders++;
      console.log(`✓ Updated builder "${builder.name}" (${builder._id}) with persistent subdocument IDs.`);
    }
  }

  console.log(`\n[Builders] Total builders backfilled: ${updatedBuilders} of ${builders.length}`);

  // 2. Backfill Vendors (portfolio)
  const vendorsColl = db.collection('vendors');
  const vendors = await vendorsColl.find({}).toArray();
  let updatedVendors = 0;

  for (const vendor of vendors) {
    if (Array.isArray(vendor.portfolio)) {
      let modified = false;
      const updatedPortfolio = vendor.portfolio.map((p: any) => {
        if (!p._id) {
          modified = true;
          return { ...p, _id: new mongoose.Types.ObjectId() };
        }
        return p;
      });

      if (modified) {
        await vendorsColl.updateOne(
          { _id: vendor._id },
          { $set: { portfolio: updatedPortfolio, updatedAt: new Date() } }
        );
        updatedVendors++;
      }
    }
  }
  console.log(`[Vendors] Total vendors backfilled: ${updatedVendors} of ${vendors.length}`);

  // 3. Backfill Agents (portfolio)
  const agentsColl = db.collection('agents');
  const agents = await agentsColl.find({}).toArray();
  let updatedAgents = 0;

  for (const agent of agents) {
    if (Array.isArray(agent.portfolio)) {
      let modified = false;
      const updatedPortfolio = agent.portfolio.map((p: any) => {
        if (!p._id) {
          modified = true;
          return { ...p, _id: new mongoose.Types.ObjectId() };
        }
        return p;
      });

      if (modified) {
        await agentsColl.updateOne(
          { _id: agent._id },
          { $set: { portfolio: updatedPortfolio, updatedAt: new Date() } }
        );
        updatedAgents++;
      }
    }
  }
  console.log(`[Agents] Total agents backfilled: ${updatedAgents} of ${agents.length}`);

  await mongoose.disconnect();
  console.log('\n[Migration] Disconnected from MongoDB. Backfill complete!\n');
}

if (require.main === module) {
  backfillSubdocumentIds().catch((err) => {
    console.error('Migration failed with error:', err);
    process.exit(1);
  });
}
