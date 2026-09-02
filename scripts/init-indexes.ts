import mongoose from 'mongoose';
import { config } from '../src/config/env.config';
import { logger } from '../src/config/logger.config';
import { Property } from '../src/modules/property/property.model';
import { Auction } from '../src/modules/auction/auction.model';
import { User } from '../src/modules/user/user.model';
import { Project } from '../src/modules/project/project.model';
import { Builder } from '../src/modules/builder/builder.model';
import { Vendor } from '../src/modules/vendor/vendor.model';
import { Lead } from '../src/modules/lead/lead.model';
import { Transaction } from '../src/modules/payment/transaction.model';
import { Ad } from '../src/modules/ad/ad.model';
import { Review } from '../src/modules/review/review.model';

export async function initProductionIndexes(): Promise<void> {
  try {
    logger.info('Connecting to MongoDB to initialize and sync production indexes...');
    await mongoose.connect(config.mongodb.uri);
    logger.info('Connected to MongoDB successfully.');

    const models = [
      { name: 'Property', model: Property },
      { name: 'Auction', model: Auction },
      { name: 'User', model: User },
      { name: 'Project', model: Project },
      { name: 'Builder', model: Builder },
      { name: 'Vendor', model: Vendor },
      { name: 'Lead', model: Lead },
      { name: 'Transaction', model: Transaction },
      { name: 'Ad', model: Ad },
      { name: 'Review', model: Review },
    ];

    for (const { name, model } of models) {
      logger.info(`Building and syncing indexes for collection: ${name}...`);
      await model.syncIndexes();
      const indexes = await model.collection.indexes();
      logger.info(`Collection ${name} active indexes (${indexes.length}):`, indexes.map((idx) => idx.name));
    }

    // Explicit verification for 2dsphere geospatial indexes on Property
    logger.info('Verifying geospatial 2dsphere indexes on Property model...');
    await Property.collection.createIndex({ location: '2dsphere' }, { background: true });
    await Property.collection.createIndex({ parcelPolygon: '2dsphere' }, { background: true, sparse: true });
    
    // Explicit verification for Auction search index
    logger.info('Verifying Auction compound indexes...');
    await Auction.collection.createIndex({ auctionId: 1, status: 1 }, { background: true, sparse: true });

    logger.info('✅ All production database indexes successfully initialized and verified!');
  } catch (error: any) {
    logger.error('Failed to initialize database indexes:', error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
    logger.info('Disconnected from MongoDB.');
  }
}

if (require.main === module) {
  initProductionIndexes();
}
