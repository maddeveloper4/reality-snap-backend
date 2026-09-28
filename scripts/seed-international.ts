import dns from 'dns';
dns.setServers(['8.8.8.8', '1.1.1.1']);

import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.join(__dirname, '../.env') });

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/real_estate_marketplace';

const NEW_LOCATIONS = [
  { city: 'Mumbai', state: 'Maharashtra', country: 'India', localities: ['Bandra West', 'Andheri East'] },
  { city: 'Pune', state: 'Maharashtra', country: 'India', localities: ['Koregaon Park', 'Viman Nagar'] },
  { city: 'Chennai', state: 'Tamil Nadu', country: 'India', localities: ['Adyar', 'T Nagar'] },
  { city: 'Bangalore', state: 'Karnataka', country: 'India', localities: ['Indiranagar', 'Koramangala'] },
  { city: 'New York', state: 'NY', country: 'USA', localities: ['Manhattan', 'Brooklyn'] },
  { city: 'Columbus', state: 'Ohio', country: 'USA', localities: ['Downtown Columbus', 'German Village'] },
  { city: 'Los Angeles', state: 'California', country: 'USA', localities: ['Beverly Hills', 'Santa Monica'] },
];

async function seedInternational() {
  console.log('Connecting to MongoDB...');
  await mongoose.connect(MONGODB_URI);
  console.log('Connected.');

  const db = mongoose.connection;
  const PropertyColl = db.collection('properties');
  const UserColl = db.collection('users');

  // Try to find a user to assign as owner
  const user = await UserColl.findOne({});
  const ownerId = user ? user._id : new mongoose.Types.ObjectId();

  const propertiesToInsert = [];

  for (const loc of NEW_LOCATIONS) {
    for (const locality of loc.localities) {
      propertiesToInsert.push({
        title: `Luxury Apartment in ${locality}`,
        slug: `luxury-apartment-${locality.toLowerCase().replace(/ /g, '-')}-${Date.now()}`,
        description: `Experience the best of ${loc.city} living in this beautiful property located in ${locality}.`,
        price: Math.floor(Math.random() * 50000000) + 10000000,
        listingType: 'sale',
        propertyType: 'apartment',
        status: 'available',
        listingTier: 'premium',
        address: {
          line1: `123 Main St`,
          locality: locality,
          city: loc.city,
          state: loc.state,
          country: loc.country,
          pincode: '100000'
        },
        location: {
          type: 'Point',
          coordinates: [0, 0]
        },
        features: {
          bedrooms: 3,
          bathrooms: 3,
          areaSqFt: 2000,
          furnishing: 'fully-furnished',
          parking: 2,
        },
        amenities: ['Pool', 'Gym', 'Security'],
        media: [
          { url: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1600&q=80', caption: 'Exterior', order: 0 }
        ],
        ownerId: ownerId,
        views: 0,
        isVerified: true,
        isFeatured: false,
        createdAt: new Date(),
        updatedAt: new Date()
      });
      
      propertiesToInsert.push({
        title: `Modern Office Space in ${locality}`,
        slug: `modern-office-${locality.toLowerCase().replace(/ /g, '-')}-${Date.now()}`,
        description: `Premium commercial space in the heart of ${locality}, ${loc.city}.`,
        price: Math.floor(Math.random() * 100000) + 50000,
        listingType: 'rent',
        propertyType: 'office',
        status: 'available',
        listingTier: 'featured',
        address: {
          line1: `456 Business Blvd`,
          locality: locality,
          city: loc.city,
          state: loc.state,
          country: loc.country,
          pincode: '100000'
        },
        location: {
          type: 'Point',
          coordinates: [0, 0]
        },
        features: {
          areaSqFt: 5000,
          furnishing: 'semi-furnished',
          parking: 5,
        },
        amenities: ['Conference Room', 'Cafeteria', '24/7 Access'],
        media: [
          { url: 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1600&q=80', caption: 'Office Space', order: 0 }
        ],
        ownerId: ownerId,
        views: 0,
        isVerified: true,
        isFeatured: false,
        createdAt: new Date(),
        updatedAt: new Date()
      });
    }
  }

  console.log(`Inserting ${propertiesToInsert.length} international properties...`);
  await PropertyColl.insertMany(propertiesToInsert);
  console.log('Successfully inserted properties!');

  process.exit(0);
}

seedInternational().catch(err => {
  console.error(err);
  process.exit(1);
});
