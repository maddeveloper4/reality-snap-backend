import {
  PROPERTY_TYPES,
  createPropertySchema,
  propertyQuerySchema,
} from '../../src/modules/property/property.validator';
import { Property } from '../../src/modules/property/property.model';
import { PropertyService } from '../../src/modules/property/property.service';

describe('Unit: Phase 3 Figma Gap Endpoints & Schema Extensions', () => {
  describe('Commercial & Specialized Property Types (Gap 7)', () => {
    it('should include all new commercial & specialized property types in PROPERTY_TYPES', () => {
      const newTypes = [
        'factory',
        'industrial_plot',
        'cold_storage',
        'hotel_resort',
        'serviced_apartment',
        'builder_floor',
      ] as const;

      for (const t of newTypes) {
        expect(PROPERTY_TYPES).toContain(t);
      }
      expect(PROPERTY_TYPES).toHaveLength(24);
    });

    it('should parse createPropertySchema with new specialized types', () => {
      const basePayload = {
        title: 'Prime Industrial Factory Space for Lease',
        description: 'Heavy machinery compatible factory space with high-tension power connection.',
        price: 15000000,
        listingType: 'lease',
        address: {
          locality: 'Patancheru Industrial Area',
          city: 'Hyderabad',
          state: 'Telangana',
        },
        features: {
          areaSqFt: 15000,
        },
      };

      const factoryParsed = createPropertySchema.parse({
        ...basePayload,
        propertyType: 'factory',
      });
      expect(factoryParsed.propertyType).toBe('factory');

      const coldStorageParsed = createPropertySchema.parse({
        ...basePayload,
        title: 'Temperature Controlled Cold Storage Facility',
        propertyType: 'cold_storage',
      });
      expect(coldStorageParsed.propertyType).toBe('cold_storage');

      const resortParsed = createPropertySchema.parse({
        ...basePayload,
        title: 'Eco Luxury Hotel & Resort Land Parcel',
        propertyType: 'hotel_resort',
      });
      expect(resortParsed.propertyType).toBe('hotel_resort');

      const builderFloorParsed = createPropertySchema.parse({
        ...basePayload,
        title: 'Exclusive Luxury Builder Floor in Jubilee Hills',
        listingType: 'sale',
        propertyType: 'builder_floor',
      });
      expect(builderFloorParsed.propertyType).toBe('builder_floor');
    });

    it('should accept new types in propertyQuerySchema', () => {
      const query1 = propertyQuerySchema.parse({ propertyType: 'factory' });
      expect(query1.propertyType).toBe('factory');

      const query2 = propertyQuerySchema.parse({ propertyType: 'industrial_plot' });
      expect(query2.propertyType).toBe('industrial_plot');

      const query3 = propertyQuerySchema.parse({ propertyType: 'serviced_apartment' });
      expect(query3.propertyType).toBe('serviced_apartment');
    });

    it('should have all 24 types in Property Mongoose schema enum', () => {
      const typePath = Property.schema.path('propertyType') as any;
      expect(typePath.enumValues).toContain('factory');
      expect(typePath.enumValues).toContain('industrial_plot');
      expect(typePath.enumValues).toContain('cold_storage');
      expect(typePath.enumValues).toContain('hotel_resort');
      expect(typePath.enumValues).toContain('serviced_apartment');
      expect(typePath.enumValues).toContain('builder_floor');
      expect(typePath.enumValues).toHaveLength(24);
    });
  });

  describe('Property Brochure Generator (Gap 6.2)', () => {
    it('should generate a valid PDF 1.4 brochure stream for a property', async () => {
      const mockProperty = {
        _id: '650000000000000000000002',
        title: 'Luxury 3BHK Penthouse in Financial District',
        slug: 'luxury-3bhk-penthouse-in-financial-district',
        price: 18500000,
        listingType: 'sale',
        propertyType: 'apartment',
        status: 'available',
        listingTier: 'premium',
        description: 'Breathtaking panoramic sunset view with expansive private terrace.',
        address: {
          locality: 'Financial District',
          city: 'Hyderabad',
          state: 'Telangana',
          pincode: '500032',
        },
        features: {
          bedrooms: 3,
          bathrooms: 3,
          balconies: 2,
          areaSqFt: 2450,
          furnishing: 'fully-furnished',
          floorNumber: 15,
          totalFloors: 20,
          facing: 'north_east',
        },
        amenities: ['Clubhouse', 'Infinity Pool', '24x7 Security', 'Valet Parking'],
        owner: {
          name: 'Nisha Verma',
          email: 'nisha@example.com',
          phone: '+919876543210',
        },
      };

      jest.spyOn(Property, 'findOne').mockReturnValue({
        populate: jest.fn().mockReturnThis(),
        exec: jest.fn().mockResolvedValue(mockProperty),
        then: jest.fn().mockImplementation((cb) => Promise.resolve(cb(mockProperty))),
      } as any);

      const { buffer, filename } = await PropertyService.generateBrochure('650000000000000000000002');
      expect(filename).toBe('luxury-3bhk-penthouse-in-financial-district_brochure.pdf');
      expect(Buffer.isBuffer(buffer)).toBe(true);

      const pdfHeader = buffer.slice(0, 8).toString('utf-8');
      expect(pdfHeader).toContain('%PDF-1.4');

      const pdfText = buffer.toString('utf-8');
      expect(pdfText).toContain('REALITY SNAP -- OFFICIAL PROPERTY BROCHURE');
      expect(pdfText).toContain('FINANCIAL DISTRICT');
      expect(pdfText).toContain('1,85,00,000');
    });

    it('should throw 404 when property is not found for brochure generation', async () => {
      jest.spyOn(Property, 'findOne').mockReturnValue({
        populate: jest.fn().mockReturnThis(),
        exec: jest.fn().mockResolvedValue(null),
        then: jest.fn().mockImplementation((cb) => Promise.resolve(cb(null))),
      } as any);

      await expect(PropertyService.generateBrochure('650000000000000000000099')).rejects.toThrow(
        'Property not found for brochure generation'
      );
    });
  });

  describe('Similar Properties Matching Endpoint (Gap 6.1)', () => {
    it('should query comparable properties matching same city, listingType, and propertyType', async () => {
      const mockTarget = {
        _id: '650000000000000000000002',
        title: 'Target 3BHK Penthouse',
        slug: 'target-3bhk-penthouse',
        price: 18000000,
        listingType: 'sale',
        propertyType: 'apartment',
        status: 'available',
        address: {
          city: 'Hyderabad',
          locality: 'Financial District',
        },
      };

      const mockSimilar = [
        {
          _id: '650000000000000000000010',
          title: 'Comparable 3BHK Apartment',
          slug: 'comparable-3bhk-apartment',
          price: 17500000,
          listingType: 'sale',
          propertyType: 'apartment',
          status: 'available',
          address: { city: 'Hyderabad', locality: 'Financial District' },
          toObject: () => ({
            _id: '650000000000000000000010',
            title: 'Comparable 3BHK Apartment',
            price: 17500000,
          }),
        },
        {
          _id: '650000000000000000000011',
          title: 'Another 3BHK in Kokapet',
          slug: 'another-3bhk-in-kokapet',
          price: 18500000,
          listingType: 'sale',
          propertyType: 'apartment',
          status: 'available',
          address: { city: 'Hyderabad', locality: 'Kokapet' },
          toObject: () => ({
            _id: '650000000000000000000011',
            title: 'Another 3BHK in Kokapet',
            price: 18500000,
          }),
        },
        {
          _id: '650000000000000000000012',
          title: 'Luxury 3BHK in Gachibowli',
          slug: 'luxury-3bhk-in-gachibowli',
          price: 19000000,
          listingType: 'sale',
          propertyType: 'apartment',
          status: 'available',
          address: { city: 'Hyderabad', locality: 'Gachibowli' },
          toObject: () => ({
            _id: '650000000000000000000012',
            title: 'Luxury 3BHK in Gachibowli',
            price: 19000000,
          }),
        },
      ];

      jest.spyOn(Property, 'findOne').mockResolvedValue(mockTarget as any);
      jest.spyOn(Property, 'find').mockReturnValue({
        sort: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        populate: jest.fn().mockReturnThis(),
        exec: jest.fn().mockResolvedValue(mockSimilar),
        then: jest.fn().mockImplementation((cb) => Promise.resolve(cb(mockSimilar))),
      } as any);

      const results = await PropertyService.getSimilarProperties('650000000000000000000002', 6);
      expect(results).toHaveLength(3);
      expect(results[0]._id).toBe('650000000000000000000010');
      expect(results[1]._id).toBe('650000000000000000000011');
      expect(results[2]._id).toBe('650000000000000000000012');
    });

    it('should throw 404 when target property is not found', async () => {
      jest.spyOn(Property, 'findOne').mockResolvedValue(null);

      await expect(PropertyService.getSimilarProperties('invalid-id')).rejects.toThrow(
        'Target property not found'
      );
    });
  });
});
