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
import { AGENTS_DATA } from './data/agents.data';
import { VENDORS_DATA, generateVendorSlots } from './data/vendors.data';
import { ARTICLES_DATA } from './data/articles.data';
import { REVIEWS_DATA } from './data/reviews.data';
import { ADS_DATA } from './data/ads.data';
import { LEADS_DATA } from './data/leads.data';
import { Role } from '../src/modules/role/role.model';
import { DEFAULT_ROLE_PERMISSIONS } from '../src/constants/permissions.constant';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/real_estate_marketplace';

async function seedAll() {
  console.log('================================================================');
  console.log('🚀 REALITY-SNAP: MASTER REAL-WORLD DATA & MULTIMEDIA SEEDER');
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
  const AgentColl = db.collection('agents');
  const VendorColl = db.collection('vendors');
  const ArticleColl = db.collection('articles');
  const ReviewColl = db.collection('reviews');
  const AdColl = db.collection('advertisements');
  const LeadColl = db.collection('leads');
  const KYCColl = db.collection('kycsubmissions');

  // In-memory maps for relational ID resolution
  const roleMap = new Map<string, mongoose.Types.ObjectId>();
  const userMap = new Map<string, mongoose.Types.ObjectId>();
  const builderMap = new Map<string, mongoose.Types.ObjectId>();
  const projectMap = new Map<string, mongoose.Types.ObjectId>();
  const propertyMap = new Map<string, mongoose.Types.ObjectId>();
  const vendorMap = new Map<string, mongoose.Types.ObjectId>();

  // ============================================================================
  // 1. SEED SYSTEM ROLES, USERS & KYC
  // ============================================================================
  console.log('\n[1/10] Seeding System Roles, Users and Approved KYC...');
  const SYSTEM_ROLES = [
    { name: 'Administrator', slug: 'admin', isSystem: true, permissions: DEFAULT_ROLE_PERMISSIONS.admin || ['*'] },
    { name: 'Buyer', slug: 'buyer', isSystem: true, permissions: DEFAULT_ROLE_PERMISSIONS.buyer },
    { name: 'Owner', slug: 'owner', isSystem: true, permissions: DEFAULT_ROLE_PERMISSIONS.owner },
    { name: 'Agent', slug: 'agent', isSystem: true, permissions: DEFAULT_ROLE_PERMISSIONS.agent },
    { name: 'Builder', slug: 'builder', isSystem: true, permissions: DEFAULT_ROLE_PERMISSIONS.builder },
    { name: 'Vendor', slug: 'vendor', isSystem: true, permissions: DEFAULT_ROLE_PERMISSIONS.vendor },
  ];

  for (const sr of SYSTEM_ROLES) {
    let roleDoc = await Role.findOne({ slug: sr.slug });
    if (!roleDoc) {
      roleDoc = await Role.create(sr);
    }
    roleMap.set(sr.slug, roleDoc._id);
  }

  for (const u of USERS_DATA) {
    const roleId = roleMap.get(u.role) || roleMap.get('buyer')!;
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
            password: hashedPassword,
            role: roleId,
            phone: u.phone,
            avatar: u.avatar,
            isEmailVerified: true,
            isPhoneVerified: true,
            isActive: true,
            isBanned: false,
            savedAddresses: u.savedAddresses || [],
            updatedAt: new Date(),
          },
        }
      );
    } else {
      const res = await UserColl.insertOne({
        name: u.name,
        email: u.email,
        password: hashedPassword,
        role: roleId,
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

    // Auto-approve KYC for professional roles (vendor, builder, agent)
    if (['vendor', 'builder', 'agent'].includes(u.role)) {
      await KYCColl.updateOne(
        { user: userId },
        {
          $set: {
            user: userId,
            documentType: 'business_registration',
            documentNumber: `REG-${u.role.toUpperCase()}-2024-8899`,
            documentUrls: ['https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf'],
            status: 'approved',
            reviewedAt: new Date(),
            notes: 'Auto-verified official corporate credential during onboarding.',
            updatedAt: new Date(),
          },
          $setOnInsert: { createdAt: new Date() },
        },
        { upsert: true }
      );
    }
  }
  console.log(`✓ Seeded ${USERS_DATA.length} users with KYC approvals.`);

  // ============================================================================
  // 2. SEED BUILDERS & DEVELOPERS
  // ============================================================================
  console.log('\n[2/10] Seeding Top Builders & Developers...');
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
      reviewCount: b.reviewCount || 0,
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
      const res = await BuilderColl.insertOne({
        ...payload,
        createdAt: new Date(),
      });
      builderId = res.insertedId as unknown as mongoose.Types.ObjectId;
    }
    builderMap.set(b.slug, builderId);
  }
  console.log(`✓ Seeded ${BUILDERS_DATA.length} premium builders.`);

  // ============================================================================
  // 3. SEED MASTER PROJECTS
  // ============================================================================
  console.log('\n[3/10] Seeding Master Projects & Enclaves...');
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
      const res = await ProjectColl.insertOne({
        ...payload,
        createdAt: new Date(),
      });
      projectId = res.insertedId as unknown as mongoose.Types.ObjectId;
    }
    projectMap.set(p.slug, projectId);
  }
  console.log(`✓ Seeded ${PROJECTS_DATA.length} flagship projects.`);

  // ============================================================================
  // 4. SEED PROPERTIES & LISTINGS
  // ============================================================================
  console.log('\n[4/10] Seeding Properties & Real Estate Listings...');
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
  console.log(`\n✓ Seeded ${PROPERTIES_DATA.length} verified properties.`);

  // Populate propertyMap for auctions and buyer saved properties
  const allProps = await PropertyColl.find({}, { projection: { slug: 1 } }).toArray();
  for (const p of allProps) {
    propertyMap.set(p.slug, p._id as mongoose.Types.ObjectId);
  }

  // Link property IDs into buyer's savedProperties
  const buyerId = userMap.get('buyer@mailinator.com');
  if (buyerId) {
    const samplePropertyIds = Array.from(propertyMap.values()).slice(0, 3);
    await UserColl.updateOne(
      { _id: buyerId },
      { $set: { savedProperties: samplePropertyIds } }
    );
  }

  // ============================================================================
  // 5. SEED AUCTIONS
  // ============================================================================
  console.log('\n[5/10] Seeding Live & Upcoming E-Auctions...');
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
  console.log(`✓ Seeded ${AUCTIONS_DATA.length} active/upcoming e-auctions.`);

  // ============================================================================
  // 6. SEED AGENTS & BROKERAGES
  // ============================================================================
  console.log('\n[6/10] Seeding Certified Agents & Broker Teams...');
  for (const ag of AGENTS_DATA) {
    const userId = userMap.get(ag.userEmail);
    if (!userId) continue;

    const existing = await AgentColl.findOne({ user: userId });
    const payload = {
      user: userId,
      licenseNumber: ag.licenseNumber,
      experienceYears: ag.experienceYears,
      agencyName: ag.agencyName,
      specialization: ag.specialization || 'Residential Sales',
      teamName: ag.teamName,
      isAgencyLead: ag.isAgencyLead,
      city: ag.city,
      operatingLocalities: ag.operatingLocalities,
      rating: ag.rating,
      reviewCount: ag.reviewCount,
      dealsClosed: ag.dealsClosed,
      isVerified: ag.isVerified,
      teamMembers: ag.teamMembers,
      updatedAt: new Date(),
    };

    if (existing) {
      await AgentColl.updateOne({ _id: existing._id }, { $set: payload });
    } else {
      await AgentColl.insertOne({
        ...payload,
        createdAt: new Date(),
      });
    }
  }
  console.log(`✓ Seeded ${AGENTS_DATA.length} certified agent desks.`);

  // ============================================================================
  // 7. SEED SERVICE VENDORS & BOOKING SLOTS
  // ============================================================================
  console.log('\n[7/10] Seeding Verified Service Vendors & Booking Slots...');
  for (const v of VENDORS_DATA) {
    const ownerId = userMap.get(v.ownerEmail) || userMap.get('vendor@mailinator.com');
    const existing = await VendorColl.findOne({ slug: v.slug });
    let vendorId: mongoose.Types.ObjectId;

    const slots = generateVendorSlots(14);
    const payload = {
      name: v.name,
      slug: v.slug,
      category: v.category,
      description: v.description,
      phone: v.phone,
      email: v.email,
      website: v.website,
      city: v.city,
      address: v.address,
      rating: v.rating,
      reviewCount: v.reviewCount,
      isVerified: v.isVerified,
      yearsInOperation: v.yearsInOperation,
      completedProjects: v.completedProjects ?? 0,
      teamSize: v.teamSize,
      cities: v.cities,
      availability: v.availability,
      whatsappNumber: v.whatsappNumber,
      pricing: v.pricing,
      logo: v.logo,
      coverImage: v.coverImage,
      portfolio: v.portfolio,
      workingDays: v.workingDays,
      workingHours: v.workingHours,
      bookingSlots: slots,
      owner: ownerId,
      updatedAt: new Date(),
    };

    if (existing) {
      vendorId = existing._id as mongoose.Types.ObjectId;
      await VendorColl.updateOne({ _id: vendorId }, { $set: payload });
    } else {
      const res = await VendorColl.insertOne({
        ...payload,
        createdAt: new Date(),
      });
      vendorId = res.insertedId as unknown as mongoose.Types.ObjectId;
    }
    vendorMap.set(v.slug, vendorId);
  }
  console.log(`✓ Seeded ${VENDORS_DATA.length} vendors with 14-day booking slots.`);

  // ============================================================================
  // 8. SEED ARTICLES & EDITORIAL
  // ============================================================================
  console.log('\n[8/10] Seeding Editorial Articles & Buying Guides...');
  for (const art of ARTICLES_DATA) {
    const authorId = userMap.get(art.authorEmail) || userMap.get('admin@mailinator.com');
    const existing = await ArticleColl.findOne({ slug: art.slug });

    const payload = {
      title: art.title,
      slug: art.slug,
      content: art.content,
      summary: art.summary,
      coverImage: art.coverImage,
      category: art.category,
      author: authorId,
      status: art.status,
      isFeatured: art.isFeatured,
      views: art.views,
      publishedAt: art.publishedAt,
      updatedAt: new Date(),
    };

    if (existing) {
      await ArticleColl.updateOne({ _id: existing._id }, { $set: payload });
    } else {
      await ArticleColl.insertOne({
        ...payload,
        createdAt: new Date(),
      });
    }
  }
  console.log(`✓ Seeded ${ARTICLES_DATA.length} rich articles.`);

  // ============================================================================
  // 9. SEED REVIEWS & RATINGS
  // ============================================================================
  console.log('\n[9/10] Seeding Verified Buyer Reviews & Replies...');
  for (const rev of REVIEWS_DATA) {
    const userId = userMap.get(rev.userEmail);
    if (!userId) continue;

    let targetId: mongoose.Types.ObjectId | undefined;
    if (rev.targetType === 'project') targetId = projectMap.get(rev.targetSlug);
    else if (rev.targetType === 'property') targetId = propertyMap.get(rev.targetSlug);
    else if (rev.targetType === 'vendor') targetId = vendorMap.get(rev.targetSlug);
    else if (rev.targetType === 'agent') targetId = userMap.get(rev.targetSlug);
    else if (rev.targetType === 'builder') targetId = builderMap.get(rev.targetSlug);

    if (!targetId) continue;

    const replyObj = rev.reply
      ? {
          message: rev.reply.message,
          repliedAt: new Date(),
          repliedBy: userMap.get(rev.reply.repliedByEmail) || userId,
        }
      : undefined;

    const payload = {
      user: userId,
      targetType: rev.targetType,
      targetId: targetId,
      rating: rev.rating,
      comment: rev.comment,
      project: rev.project,
      completedDate: rev.completedDate,
      photos: rev.photos || [],
      isVerifiedBuyer: rev.isVerifiedBuyer,
      helpfulCount: rev.helpfulCount,
      helpfulUsers: [],
      reply: replyObj,
      updatedAt: new Date(),
    };

    await ReviewColl.updateOne(
      { user: userId, targetType: rev.targetType, targetId: targetId },
      { $set: payload, $setOnInsert: { createdAt: new Date() } },
      { upsert: true }
    );
  }
  console.log(`✓ Seeded ${REVIEWS_DATA.length} verified reviews.`);

  // ============================================================================
  // 10. SEED ADS, LEADS & INQUIRIES
  // ============================================================================
  console.log('\n[10/10] Seeding Sponsored Ads & Buyer Inquiries...');
  for (const ad of ADS_DATA) {
    const advertiserId = userMap.get(ad.advertiserEmail) || userMap.get('admin@mailinator.com');
    const projId = ad.projectSlug ? projectMap.get(ad.projectSlug) : undefined;
    const existing = await AdColl.findOne({ title: ad.title });

    const payload = {
      title: ad.title,
      placement: ad.placement,
      imageUrl: ad.imageUrl,
      targetUrl: ad.targetUrl,
      advertiser: advertiserId,
      creatives: ad.creatives,
      isABTestEnabled: ad.creatives.length > 1,
      project: projId,
      sponsoredType: ad.sponsoredType,
      targetCities: ad.targetCities,
      targetLocalities: ad.targetLocalities,
      targetPropertyTypes: ad.targetPropertyTypes,
      budget: ad.budget,
      priority: ad.priority,
      impressions: ad.impressions,
      clicks: ad.clicks,
      startDate: ad.startDate,
      endDate: ad.endDate,
      status: ad.status,
      tier: ad.tier,
      updatedAt: new Date(),
    };

    if (existing) {
      await AdColl.updateOne({ _id: existing._id }, { $set: payload });
    } else {
      await AdColl.insertOne({
        ...payload,
        createdAt: new Date(),
      });
    }
  }

  for (const lead of LEADS_DATA) {
    const assignedToId = userMap.get(lead.assignedToEmail);
    const buyerId = lead.buyerEmail ? userMap.get(lead.buyerEmail) : undefined;
    const propId = lead.propertySlug ? propertyMap.get(lead.propertySlug) : undefined;
    const projId = lead.projectSlug ? projectMap.get(lead.projectSlug) : undefined;

    const payload = {
      name: lead.name,
      email: lead.email,
      phone: lead.phone,
      message: lead.message,
      status: lead.status,
      assignedTo: assignedToId,
      buyer: buyerId,
      property: propId,
      project: projId,
      city: lead.city,
      locality: lead.locality,
      notes: lead.notes,
      isMarketplaceEligible: lead.isMarketplaceEligible ?? false,
      price: lead.price ?? 0,
      updatedAt: new Date(),
    };

    await LeadColl.updateOne(
      { email: lead.email, message: lead.message },
      { $set: payload, $setOnInsert: { createdAt: new Date() } },
      { upsert: true }
    );
  }
  console.log(`✓ Seeded ${ADS_DATA.length} ad campaigns and ${LEADS_DATA.length} buyer leads.`);

  console.log('\n================================================================');
  console.log('🎉 ALL REAL MOCK DATA & MULTIMEDIA SEEDED SUCCESSFULLY!');
  console.log('================================================================');
  await mongoose.disconnect();
}

seedAll().catch((err) => {
  console.error('[Seeder] Fatal error during data seeding:', err);
  process.exit(1);
});
