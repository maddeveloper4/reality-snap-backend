import { TestMongoContainer } from '../helpers/mongoContainer';
import { Property } from '../../src/modules/property/property.model';
import { User } from '../../src/modules/user/user.model';
import mongoose from 'mongoose';

describe('Integration: Property Model with Real MongoDB Container', () => {
  let testUserId: mongoose.Types.ObjectId;

  beforeAll(async () => {
    await TestMongoContainer.connect();
  }, 120000);

  beforeEach(async () => {
    await TestMongoContainer.clearDatabase();
    const user = await User.create({
      name: 'Property Owner',
      email: 'owner@example.com',
      password: 'Password123!',
      role: 'owner',
    });
    testUserId = user._id;
  });

  afterAll(async () => {
    await TestMongoContainer.disconnect();
  });

  it('should create and retrieve a property listing with full real estate attributes', async () => {
    const propData = {
      title: 'Luxury 3BHK Apartment in HITEC City',
      slug: 'luxury-3bhk-apartment-in-hitec-city',
      description: 'Ultra-modern 3BHK flat near Cyber Towers with top-class amenities.',
      price: 18500000,
      listingType: 'sale' as const,
      propertyType: 'apartment' as const,
      propertySubType: 'luxury_flat',
      status: 'available' as const,
      listingTier: 'featured' as const,
      address: {
        locality: 'HITEC City',
        city: 'Hyderabad',
        state: 'Telangana',
        pincode: '500081',
      },
      features: {
        bedrooms: 3,
        bathrooms: 3,
        balconies: 2,
        areaSqFt: 2150,
        furnishing: 'fully-furnished' as const,
        parking: 2,
        floorNumber: 12,
        totalFloors: 25,
        facing: 'East',
        age: '0_to_1',
        possessionStatus: 'ready_to_move',
      },
      amenities: ['Swimming Pool', 'Gym', 'Clubhouse', '24x7 Security'],
      media: [{ url: 'https://images.example.com/flat1.jpg', order: 0 }],
      owner: testUserId,
    };

    const property = await Property.create(propData);

    expect(property._id).toBeDefined();
    expect(property.slug).toBe('luxury-3bhk-apartment-in-hitec-city');
    expect(property.features.floorNumber).toBe(12);
    expect(property.features.facing).toBe('East');
    expect(property.address.city).toBe('Hyderabad');
    expect(property.views).toBe(0);
    expect(property.isVerified).toBe(false);
  });

  it('should enforce unique index constraint on slug field', async () => {
    const prop1 = {
      title: 'Villa One in Jubilee Hills',
      slug: 'villa-one-jubilee-hills',
      description: 'First luxury villa.',
      price: 45000000,
      listingType: 'sale' as const,
      propertyType: 'villa' as const,
      address: { locality: 'Jubilee Hills', city: 'Hyderabad', state: 'Telangana' },
      features: { areaSqFt: 4500 },
      media: [{ url: 'https://images.example.com/v1.jpg', order: 0 }],
      owner: testUserId,
    };

    await Property.create(prop1);
    await Property.syncIndexes();

    await expect(
      Property.create({
        ...prop1,
        title: 'Duplicate Slug Villa',
      })
    ).rejects.toThrow();
  });

  it('should support geospatial point location queries ($nearSphere)', async () => {
    await Property.create([
      {
        title: 'Madhapur Tech Condo',
        slug: 'madhapur-tech-condo',
        description: 'Near cyber gateway.',
        price: 9500000,
        listingType: 'sale' as const,
        propertyType: 'apartment' as const,
        address: { locality: 'Madhapur', city: 'Hyderabad', state: 'Telangana' },
        location: {
          type: 'Point' as const,
          coordinates: [78.3800, 17.4485], // [lng, lat]
        },
        features: { areaSqFt: 1400 },
        media: [{ url: 'https://images.example.com/condo.jpg', order: 0 }],
        owner: testUserId,
      },
      {
        title: 'Distant Villa in Vikarabad',
        slug: 'distant-villa-vikarabad',
        description: 'Faraway farm house.',
        price: 8000000,
        listingType: 'sale' as const,
        propertyType: 'villa' as const,
        address: { locality: 'Vikarabad', city: 'Telangana', state: 'Telangana' },
        location: {
          type: 'Point' as const,
          coordinates: [77.9048, 17.3364],
        },
        features: { areaSqFt: 3000 },
        media: [{ url: 'https://images.example.com/farm.jpg', order: 0 }],
        owner: testUserId,
      },
    ]);

    await Property.syncIndexes();

    // Query within 10km (10000m) of Cyber Towers [78.3810, 17.4500]
    const nearby = await Property.find({
      location: {
        $nearSphere: {
          $geometry: {
            type: 'Point',
            coordinates: [78.3810, 17.4500],
          },
          $maxDistance: 10000,
        },
      },
    });

    expect(nearby.length).toBe(1);
    expect(nearby[0].slug).toBe('madhapur-tech-condo');
  });

  it('should store and retrieve GeoJSON polygon parcel boundaries', async () => {
    const parcelPolygon = {
      type: 'Polygon' as const,
      coordinates: [
        [
          [78.380, 17.440],
          [78.385, 17.440],
          [78.385, 17.445],
          [78.380, 17.445],
          [78.380, 17.440],
        ],
      ],
    };

    const prop = await Property.create({
      title: 'Commercial Plot in HITEC City',
      slug: 'commercial-plot-hitec',
      description: 'Prime commercial plot with registered survey boundary.',
      price: 85000000,
      listingType: 'sale' as const,
      propertyType: 'commercial_plot' as const,
      address: { locality: 'HITEC City', city: 'Hyderabad', state: 'Telangana' },
      features: { areaSqFt: 10000 },
      parcelPolygon,
      parcelAreaSqFt: 10000,
      parcelAreaSqm: 929.03,
      media: [{ url: 'https://images.example.com/plot.jpg', order: 0 }],
      owner: testUserId,
    });

    const saved = await Property.findById(prop._id);
    expect(saved?.parcelPolygon?.type).toBe('Polygon');
    expect(saved?.parcelPolygon?.coordinates[0].length).toBe(5);
    expect(saved?.parcelAreaSqFt).toBe(10000);
  });
});
