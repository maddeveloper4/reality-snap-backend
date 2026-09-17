import dns from 'dns';
dns.setServers(['8.8.8.8', '1.1.1.1']);

import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.join(__dirname, '../.env') });

import { Property, PROPERTY_EXPIRY_DAYS } from '../src/modules/property/property.model';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/real_estate_marketplace';

async function runExpiryBackfill() {
  console.log('================================================================');
  console.log('🔄 REALITY-SNAP: 45-DAY PROPERTY EXPIRY BACKFILL & MIGRATION');
  console.log('================================================================');

  console.log('[Migration] Connecting to MongoDB...');
  await mongoose.connect(MONGODB_URI);
  console.log('[Migration] Connected successfully.\n');

  const now = new Date();
  const propertiesWithoutExpiry = await Property.find({
    $or: [
      { expiresAt: null },
      { expiresAt: { $exists: false } },
    ],
  });

  console.log(`[Migration] Found ${propertiesWithoutExpiry.length} properties missing expiresAt timestamp.`);

  let updatedCount = 0;
  let alreadyElapsedCount = 0;

  for (const property of propertiesWithoutExpiry) {
    const createdAtTime = property.createdAt ? new Date(property.createdAt).getTime() : Date.now();
    const calculatedExpiry = new Date(createdAtTime + PROPERTY_EXPIRY_DAYS * 24 * 60 * 60 * 1000);

    property.expiresAt = calculatedExpiry;

    // If 45 days have already elapsed and property was still marked available, retire it
    if (calculatedExpiry <= now && property.status === 'available') {
      property.status = 'expired';
      alreadyElapsedCount++;
    }

    await property.save();
    updatedCount++;
  }

  console.log(`\n================================================================`);
  console.log(`✅ Backfill complete!`);
  console.log(`- Total properties updated with 45-day expiresAt: ${updatedCount}`);
  console.log(`- Stale listings transitioned to 'expired':        ${alreadyElapsedCount}`);
  console.log(`================================================================\n`);

  await mongoose.disconnect();
}

runExpiryBackfill().catch((err) => {
  console.error('[Migration] Error during backfill:', err);
  process.exit(1);
});
