import dns from 'dns';
dns.setServers(['8.8.8.8', '1.1.1.1']);

import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.join(__dirname, '../.env') });

import { USERS_DATA } from './data/users.data';
import { BUILDERS_DATA } from './data/builders.data';
import { PROJECTS_DATA } from './data/projects.data';
import { PROPERTIES_DATA } from './data/properties.data';
import { AUCTIONS_DATA } from './data/auctions.data';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/real_estate_marketplace';

async function seedProperties() {
  console.log('================================================================');
  console.log('🏠 REALITY-SNAP: PROPERTIES & AUCTION SEED SCRIPT');
  console.log('================================================================');
  console.log('[Seeder] Connecting to MongoDB...');
  await mongoose.connect(MONGODB_URI);
  console.log('[Seeder] Connected successfully.');

  const db = mongoose.connection;
  const UserColl = db.collection('users');
  const BuilderColl = db.collection('builders');
  const ProjectColl = db.collection('projects');
  const PropertyColl = db.collection('properties');
  const AuctionColl = db.collection('auctions');

  const userMap = new Map<string, mongoose.Types.ObjectId>();
  const builderMap = new Map<string, mongoose.Types.ObjectId>();
  const projectMap = new Map<string, mongoose.Types.ObjectId>();
  const propertyMap = new Map<string, mongoose.Types.ObjectId>();

  // 1. Ensure Users Exist for Owners / Agents / Builders
  console.log('\n[1/4] Ensuring associated user profiles exist...');
  for (const u of USERS_DATA) {
    const hashedPassword = await bcrypt.hash(u.password, 12);
    let existing = await UserColl.findOne({ email: u.email });
    let userId: mongoose.Types.ObjectId;

    if (existing) {
      userId = existing._id as mongoose.Types.ObjectId;
      await UserColl.updateOne(
        { _id: userId },
        {
          $set: {
            name: u.name,
            role: u.role,
            phone: u.phone,
            avatar: u.avatar,
            isEmailVerified: true,
            isPhoneVerified: true,
            isActive: true,
            updatedAt: new Date(),
          },
        }
      );
    } else {
      const res = await UserColl.insertOne({
        name: u.name,
        email: u.email,
        password: hashedPassword,
        role: u.role,
        phone: u.phone,
        avatar: u.avatar,
        isEmailVerified: true,
        isPhoneVerified: true,
        isActive: true,
        isBanned: false,
        savedProperties: [],
        savedAddresses: u.savedAddresses || [],
        savedSearches: [],
        searchHistory: [],
        deviceTokens: [],
        preferences: { notifications: true, currency: 'INR', language: 'en' },
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      userId = res.insertedId as unknown as mongoose.Types.ObjectId;
    }
    userMap.set(u.email, userId);
  }
  console.log(`✓ Resolved ${userMap.size} user accounts.`);

  // 2. Ensure Builders Exist
  console.log('\n[2/4] Ensuring builders and developers exist...');
  for (const b of BUILDERS_DATA) {
    const ownerId = userMap.get(b.userEmail) || userMap.get('builder@mailinator.com');
    const existing = await BuilderColl.findOne({ slug: b.slug });
    let builderId: mongoose.Types.ObjectId;

    const payload = {
      name: b.name,
      slug: b.slug,
      logo: b.logo,
      description: b.description,
      establishedYear: b.establishedYear,
      totalProjects: b.totalProjects,
      completedProjects: b.completedProjects,
      ongoingProjects: b.ongoingProjects,
      rating: b.rating,
      contactEmail: b.contactEmail,
      contactPhone: b.contactPhone,
      website: b.website,
      city: b.city,
      isVerified: b.isVerified,
      owner: ownerId,
      awards: (b.awards || []).map((award: any, idx: number) => ({
        ...award,
        _id: existing?.awards?.[idx]?._id || new mongoose.Types.ObjectId(),
      })),
      accreditations: (b.accreditations || []).map((acc: any, idx: number) => ({
        ...acc,
        _id: existing?.accreditations?.[idx]?._id || new mongoose.Types.ObjectId(),
      })),
      updatedAt: new Date(),
    };

    if (existing) {
      builderId = existing._id as mongoose.Types.ObjectId;
      await BuilderColl.updateOne({ _id: builderId }, { $set: payload });
    } else {
      const res = await BuilderColl.insertOne({ ...payload, createdAt: new Date() });
      builderId = res.insertedId as unknown as mongoose.Types.ObjectId;
    }
    builderMap.set(b.slug, builderId);
  }
  console.log(`✓ Resolved ${builderMap.size} builders.`);

  // 3. Ensure Flagship Projects Exist
  for (const p of PROJECTS_DATA) {
    const builderId = builderMap.get(p.builderSlug) || builderMap.values().next().value;
    const existing = await ProjectColl.findOne({ slug: p.slug });
    let projectId: mongoose.Types.ObjectId;

    const payload = {
      name: p.name,
      slug: p.slug,
      builder: builderId,
      description: p.description,
      projectType: p.projectType,
      status: p.status,
      possessionDate: p.possessionDate,
      reraNumber: p.reraNumber,
      reraDetails: p.reraDetails,
      totalUnits: p.totalUnits,
      availableUnits: p.availableUnits,
      priceRange: p.priceRange,
      location: p.location,
      parcelPolygon: p.parcelPolygon,
      parcelAreaSqFt: p.parcelAreaSqFt,
      address: p.address,
      amenities: p.amenities,
      unitConfigurations: p.unitConfigurations,
      floorPlans: p.floorPlans,
      milestones: p.milestones,
      bankPartners: p.bankPartners,
      documents: p.documents,
      media: p.media,
      virtualTourUrl: p.virtualTourUrl,
      videoWalkthroughUrl: p.videoWalkthroughUrl,
      masterPlanUrl: p.masterPlanUrl,
      viewsCount: p.viewsCount,
      inquiriesCount: p.inquiriesCount,
      siteVisitsCount: p.siteVisitsCount,
      rating: p.rating,
      reviewCount: p.reviewCount,
      isFeatured: p.isFeatured,
      updatedAt: new Date(),
    };

    if (existing) {
      projectId = existing._id as mongoose.Types.ObjectId;
      await ProjectColl.updateOne({ _id: projectId }, { $set: payload });
    } else {
      const res = await ProjectColl.insertOne({ ...payload, createdAt: new Date() });
      projectId = res.insertedId as unknown as mongoose.Types.ObjectId;
    }
    projectMap.set(p.slug, projectId);
  }

  // 4. Seed Properties
  console.log('\n[3/4] Seeding Properties & Real Estate Listings...');
  const BATCH_SIZE = 250;
  for (let i = 0; i < PROPERTIES_DATA.length; i += BATCH_SIZE) {
    const batch = PROPERTIES_DATA.slice(i, i + BATCH_SIZE);
    const operations = batch.map((pr) => {
      const ownerId = userMap.get(pr.ownerEmail) || userMap.get('agent@mailinator.com');
      const projId = pr.projectSlug ? projectMap.get(pr.projectSlug) : undefined;
      const payload: Record<string, any> = {
        title: pr.title,
        slug: pr.slug,
        description: pr.description,
        price: pr.price,
        listingType: pr.listingType,
        propertyType: pr.propertyType,
        propertySubType: pr.propertySubType,
        status: pr.status,
        listingTier: pr.listingTier,
        address: pr.address,
        location: pr.location,
        parcelPolygon: pr.parcelPolygon,
        parcelAreaSqFt: pr.parcelAreaSqFt,
        features: pr.features,
        amenities: pr.amenities,
        media: pr.media,
        videoUrl: pr.videoUrl,
        videoUrls: pr.videoUrls || (pr.videoUrl ? [pr.videoUrl] : []),
        virtualTourUrl: pr.virtualTourUrl,
        owner: ownerId,
        project: projId,
        reraNumber: pr.reraNumber,
        views: pr.views,
        isVerified: pr.isVerified,
        isFeatured: pr.isFeatured,
        updatedAt: new Date(),
      };
      return {
        updateOne: {
          filter: { slug: pr.slug },
          update: {
            $set: payload,
            $setOnInsert: { createdAt: new Date() },
          },
          upsert: true,
        },
      };
    });
    await PropertyColl.bulkWrite(operations, { ordered: false });
    process.stdout.write(`  Processed ${Math.min(i + BATCH_SIZE, PROPERTIES_DATA.length)} / ${PROPERTIES_DATA.length} properties...\r`);
  }
  console.log(`\n✓ Seeded ${PROPERTIES_DATA.length} properties successfully.`);

  // Populate propertyMap for auctions
  const allProps = await PropertyColl.find({}, { projection: { slug: 1 } }).toArray();
  for (const p of allProps) {
    propertyMap.set(p.slug, p._id as mongoose.Types.ObjectId);
  }

  // 5. Seed Auctions
  console.log('\n[4/4] Seeding E-Auctions...');
  for (const a of AUCTIONS_DATA) {
    const propId = propertyMap.get(a.propertySlug) || propertyMap.values().next().value;
    const existing = await AuctionColl.findOne({ title: a.title });

    const payload = {
      property: propId,
      title: a.title,
      startingBid: a.startingBid,
      reservePrice: a.reservePrice,
      minBidIncrement: a.minBidIncrement,
      currentHighestBid: a.startingBid + a.minBidIncrement,
      highestBidder: userMap.get('buyer@mailinator.com'),
      status: a.status,
      startTime: a.startTime,
      endTime: a.endTime,
      terms: a.terms,
      brochureUrl: a.brochureUrl,
      images: a.images,
      documents: a.documents,
      bankDetails: a.bankDetails,
      updatedAt: new Date(),
    };

    if (existing) {
      await AuctionColl.updateOne({ _id: existing._id }, { $set: payload });
    } else {
      await AuctionColl.insertOne({
        ...payload,
        createdAt: new Date(),
      });
    }
  }
  console.log(`✓ Seeded ${AUCTIONS_DATA.length} e-auctions.`);

  console.log('\n================================================================');
  console.log('📋 SUMMARY OF SEEDED PROPERTIES:');
  console.log('================================================================');
  const localityCounts: Record<string, number> = {};
  const typeCounts: Record<string, number> = {};
  PROPERTIES_DATA.forEach((p) => {
    localityCounts[p.address.locality] = (localityCounts[p.address.locality] || 0) + 1;
    typeCounts[p.propertyType] = (typeCounts[p.propertyType] || 0) + 1;
  });

  console.log('📍 Breakdown by Locality:');
  Object.entries(localityCounts).forEach(([loc, count]) => {
    console.log(`   • ${loc.padEnd(22, ' ')}: ${count} properties`);
  });
  console.log('\n🏷️  Breakdown by Property Type:');
  Object.entries(typeCounts).forEach(([type, count]) => {
    console.log(`   • ${type.padEnd(22, ' ')}: ${count} properties`);
  });
  console.log(`\n✨ Total Seeded Properties: ${PROPERTIES_DATA.length}`);

  console.log('\n================================================================');
  console.log('🎉 PROPERTIES & AUCTIONS SEED COMPLETED!');
  console.log('================================================================');
  await mongoose.disconnect();
}

seedProperties().catch((err) => {
  console.error('[Seeder] Fatal error during property seeding:', err);
  process.exit(1);
});
