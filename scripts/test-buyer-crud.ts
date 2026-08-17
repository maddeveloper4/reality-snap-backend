import supertest from 'supertest';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import app from '../src/app';
import { config } from '../src/config/env.config';
import { User } from '../src/modules/user/user.model';
import { Property } from '../src/modules/property/property.model';
import { TestMongoContainer } from '../tests/helpers/mongoContainer';

async function run() {
  console.log('--- Testing Buyer Listing CRUD ---');
  await TestMongoContainer.connect();
  await TestMongoContainer.clearDatabase();

  // 1. Create Buyer 1
  const buyer1 = await User.create({
    name: 'Buyer Alice',
    email: 'alice@example.com',
    password: 'Password123!',
    role: 'buyer',
    isEmailVerified: true,
  });

  const token1 = jwt.sign(
    { id: buyer1._id.toString(), email: buyer1.email, role: 'buyer' },
    config.jwt.secret,
    { expiresIn: '1h' }
  );

  // 2. Create Buyer 2 (Attacker)
  const buyer2 = await User.create({
    name: 'Buyer Bob',
    email: 'bob@example.com',
    password: 'Password123!',
    role: 'buyer',
    isEmailVerified: true,
  });

  const token2 = jwt.sign(
    { id: buyer2._id.toString(), email: buyer2.email, role: 'buyer' },
    config.jwt.secret,
    { expiresIn: '1h' }
  );

  console.log('1. Testing Buyer 1 POST /api/v1/properties (Create Listing)...');
  const createPayload = {
    title: 'Alice 2BHK Apartment in Madhapur',
    description: 'Lovely well-lit 2BHK apartment with great connectivity.',
    price: 7500000,
    listingType: 'sale',
    propertyType: 'apartment',
    address: {
      line1: 'Flat 302, Green Heights',
      locality: 'Madhapur',
      city: 'Hyderabad',
      state: 'Telangana',
    },
    location: {
      type: 'Point',
      coordinates: [78.3888, 17.4483],
    },
    features: {
      bedrooms: 2,
      bathrooms: 2,
      areaSqFt: 1250,
      furnishing: 'semi-furnished',
      floor: 3,
      totalFloors: 6,
      facing: 'north',
      age: '1_to_3',
      possessionStatus: 'ready_to_move',
    },
    amenities: ['Power Backup', 'Lift', 'Security'],
  };

  const createRes = await supertest(app)
    .post('/api/v1/properties')
    .set('Authorization', `Bearer ${token1}`)
    .send(createPayload);

  console.log('Create Status:', createRes.status);
  if (createRes.status !== 201) {
    throw new Error(`Failed to create property: ${JSON.stringify(createRes.body)}`);
  }

  const propertyId = createRes.body.data._id;
  console.log('Created Property ID:', propertyId);

  console.log('2. Testing Buyer 1 GET /api/v1/properties/my-listings (Read Listings)...');
  const myListingsRes = await supertest(app)
    .get('/api/v1/properties/my-listings')
    .set('Authorization', `Bearer ${token1}`);

  console.log('My Listings Status:', myListingsRes.status);
  console.log('Listings Count:', myListingsRes.body.data?.length);
  if (myListingsRes.status !== 200 || myListingsRes.body.data?.length !== 1) {
    throw new Error(`Failed to fetch my listings: ${JSON.stringify(myListingsRes.body)}`);
  }

  console.log('3. Testing Buyer 1 PUT /api/v1/properties/:id (Update Listing)...');
  const updatePayload = {
    title: 'Alice 2BHK Apartment in Madhapur (Updated Price)',
    price: 7800000,
    features: {
      areaSqFt: 1250,
      floorNumber: 3,
      furnishing: 'fully-furnished',
    },
  };

  const putRes = await supertest(app)
    .put(`/api/v1/properties/${propertyId}`)
    .set('Authorization', `Bearer ${token1}`)
    .send(updatePayload);

  console.log('PUT Update Status:', putRes.status);
  console.log('Updated Title:', putRes.body.data?.title);
  console.log('Updated Price:', putRes.body.data?.price);
  if (putRes.status !== 200 || putRes.body.data?.price !== 7800000) {
    throw new Error(`Failed to update via PUT: ${JSON.stringify(putRes.body)}`);
  }

  console.log('4. Testing Buyer 1 PATCH /api/v1/properties/:id (Partial Update)...');
  const patchRes = await supertest(app)
    .patch(`/api/v1/properties/${propertyId}`)
    .set('Authorization', `Bearer ${token1}`)
    .send({ price: 7900000 });

  console.log('PATCH Update Status:', patchRes.status);
  if (patchRes.status !== 200 || patchRes.body.data?.price !== 7900000) {
    throw new Error(`Failed to update via PATCH: ${JSON.stringify(patchRes.body)}`);
  }

  console.log('5. Testing Buyer 1 PUT /api/v1/properties/:id/status (Status Update)...');
  const statusRes = await supertest(app)
    .put(`/api/v1/properties/${propertyId}/status`)
    .set('Authorization', `Bearer ${token1}`)
    .send({ status: 'sold' });

  console.log('Status Update Status:', statusRes.status);
  if (statusRes.status !== 200 || statusRes.body.data?.status !== 'sold') {
    throw new Error(`Failed to update status: ${JSON.stringify(statusRes.body)}`);
  }

  console.log("6. Testing Buyer 2 (Unauthorized user) attempting to edit Buyer 1's listing...");
  const forbiddenEditRes = await supertest(app)
    .put(`/api/v1/properties/${propertyId}`)
    .set('Authorization', `Bearer ${token2}`)
    .send({ title: 'Hacked Title' });

  console.log('Forbidden Edit Status:', forbiddenEditRes.status);
  if (forbiddenEditRes.status !== 403) {
    throw new Error(`Expected 403 Forbidden for unauthorized user, got ${forbiddenEditRes.status}`);
  }

  console.log("7. Testing Buyer 2 attempting to delete Buyer 1's listing...");
  const forbiddenDeleteRes = await supertest(app)
    .delete(`/api/v1/properties/${propertyId}`)
    .set('Authorization', `Bearer ${token2}`);

  console.log('Forbidden Delete Status:', forbiddenDeleteRes.status);
  if (forbiddenDeleteRes.status !== 403) {
    throw new Error(`Expected 403 Forbidden for unauthorized user, got ${forbiddenDeleteRes.status}`);
  }

  console.log('8. Testing Buyer 1 DELETE /api/v1/properties/:id (Delete Listing)...');
  const deleteRes = await supertest(app)
    .delete(`/api/v1/properties/${propertyId}`)
    .set('Authorization', `Bearer ${token1}`);

  console.log('Delete Status:', deleteRes.status);
  if (deleteRes.status !== 200) {
    throw new Error(`Failed to delete listing: ${JSON.stringify(deleteRes.body)}`);
  }

  const myListingsAfterDelete = await supertest(app)
    .get('/api/v1/properties/my-listings')
    .set('Authorization', `Bearer ${token1}`);

  console.log('Remaining Listings Count:', myListingsAfterDelete.body.data?.length);
  if (myListingsAfterDelete.body.data?.length !== 0) {
    throw new Error('Listing still exists after deletion');
  }

  await TestMongoContainer.disconnect();
  console.log('\n--- All Buyer CRUD Tests Passed (100% Success) ---');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
