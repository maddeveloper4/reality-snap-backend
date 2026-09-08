import dns from 'dns';
dns.setServers(['8.8.8.8', '1.1.1.1']);

import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.join(__dirname, '../.env') });

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/real_estate_marketplace';

async function seedVendor() {
  console.log('[Seeder] Connecting to database...');
  await mongoose.connect(MONGODB_URI);

  const UserCollection = mongoose.connection.collection('users');
  const VendorCollection = mongoose.connection.collection('vendors');
  const KYCCollection = mongoose.connection.collection('kycsubmissions');

  // 1. Ensure Vendor User exists
  const vendorEmail = 'vendor@mailinator.com';
  const hashedPassword = await bcrypt.hash('Demo@123', 12);

  let user = await UserCollection.findOne({ email: vendorEmail });
  if (!user) {
    const insertResult = await UserCollection.insertOne({
      name: 'Apex Luxury Interiors',
      email: vendorEmail,
      password: hashedPassword,
      role: 'vendor',
      phone: '+919999900008',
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
    user = { _id: insertResult.insertedId };
    console.log('[Seeder] Created vendor user account:', vendorEmail);
  } else {
    await UserCollection.updateOne(
      { _id: user._id },
      { $set: { role: 'vendor', password: hashedPassword, isActive: true } }
    );
    console.log('[Seeder] Found existing vendor user account:', vendorEmail);
  }

  // 2. Ensure KYC is approved
  const existingKYC = await KYCCollection.findOne({ user: user._id });
  if (!existingKYC) {
    await KYCCollection.insertOne({
      user: user._id,
      documentType: 'gstin',
      documentNumber: '36AAAAA0000A1Z5',
      documentUrl: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c',
      status: 'approved',
      reviewedAt: new Date(),
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    console.log('[Seeder] Created and approved KYC for vendor owner.');
  }

  // 3. Create or update sample Vendor profile
  const vendorSlug = 'apex-luxury-interiors-hyderabad';
  const existingVendor = await VendorCollection.findOne({ slug: vendorSlug });

  const vendorData = {
    name: 'Apex Luxury Interiors & Architecture',
    slug: vendorSlug,
    category: 'interior_design',
    description:
      'Premier full-service luxury interior design, architectural planning, and turnkey home decor firm specializing in premium villas and high-rise apartments across Hyderabad.',
    phone: '+919876543210',
    email: 'contact@apexinteriors.com',
    website: 'https://apexinteriors.example.com',
    city: 'Hyderabad',
    address: 'Plot 42, Road No. 36, Jubilee Hills, Hyderabad, Telangana 500033',
    rating: 4.9,
    reviewCount: 28,
    isVerified: true,
    yearsInOperation: 10,
    completedProjects: 142,
    teamSize: 35,
    cities: ['Hyderabad', 'Bangalore'],
    availability: true,
    whatsappNumber: '+919876543210',
    pricing: {
      type: 'per_sqft',
      startingPrice: 1800,
      currency: 'INR',
    },
    logo: 'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?w=300',
    coverImage: 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?w=1200',
    portfolio: [
      {
        title: 'Modern Minimalist Villa - Jubilee Hills',
        description: 'Turnkey 5BHK luxury interior with Italian marble flooring and custom woodwork.',
        images: [
          'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0',
          'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c',
        ],
        videoUrls: ['https://www.youtube.com/watch?v=sample-interior'],
      },
      {
        title: 'Penthouse Modular Kitchen & Lounge - Financial District',
        description: 'Smart automated home interiors with integrated ambient lighting.',
        images: [
          'https://images.unsplash.com/photo-1600585154340-be6161a56a0c',
          'https://images.unsplash.com/photo-1600566753376-12c8ab7fb75b',
        ],
      },
    ],
    owner: user._id,
    updatedAt: new Date(),
  };

  if (existingVendor) {
    await VendorCollection.updateOne({ slug: vendorSlug }, { $set: vendorData });
    console.log('[Seeder] Updated existing vendor profile:', vendorData.name);
  } else {
    await VendorCollection.insertOne({
      ...vendorData,
      createdAt: new Date(),
    });
    console.log('[Seeder] Successfully created new vendor profile:', vendorData.name);
  }

  console.log('[Seeder] Vendor seeding completed successfully!');
  await mongoose.disconnect();
}

seedVendor().catch((err) => {
  console.error('[Seeder] Error seeding vendor:', err);
  process.exit(1);
});
