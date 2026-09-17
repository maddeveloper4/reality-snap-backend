import { PropertyService } from '../../src/modules/property/property.service';
import { BuilderService } from '../../src/modules/builder/builder.service';
import { AgentService } from '../../src/modules/agent/agent.service';
import { VendorService } from '../../src/modules/vendor/vendor.service';
import { MEDIA_LIMITS } from '../../src/config/media.config';
import { createPropertySchema } from '../../src/modules/property/property.validator';
import { createVendorSchema } from '../../src/modules/vendor/vendor.validator';

describe('Requirements Audit Backend Enhancements', () => {
  describe('Requirement 9 & 12: Media Configuration & Upload Restrictions', () => {
    it('should have correct media limit constants configured', () => {
      expect(MEDIA_LIMITS.PROPERTY_MAX_IMAGES).toBe(20);
      expect(MEDIA_LIMITS.PROPERTY_MAX_VIDEOS).toBe(2);
      expect(MEDIA_LIMITS.MAX_VIDEO_DURATION_SECONDS).toBe(30);
      expect(MEDIA_LIMITS.MAX_PRICE_SHEET_SIZE_BYTES).toBe(10 * 1024 * 1024);
    });
  });

  describe('Requirement 3 & 6: Property Types & Listing Types', () => {
    it('should accept farmhouse and farm_land as valid property types', () => {
      const validFarmhouse = {
        title: 'Luxury Green Farmhouse',
        description: 'Serene farmhouse outside the city with private pool and gardens.',
        price: 25000000,
        propertyType: 'farmhouse',
        listingType: 'sale',
        city: 'Bangalore',
        address: {
          locality: 'Kanakapura Road',
          city: 'Bangalore',
          state: 'Karnataka',
        },
        features: {
          bedrooms: 4,
          bathrooms: 4,
          areaSqFt: 5000,
        },
      };

      const validFarmLand = {
        title: 'Fertile Agricultural Farm Land',
        description: 'Prime farm land with water source and road approach.',
        price: 15000000,
        propertyType: 'farm_land',
        listingType: 'sell', // Req 3: 'sell' supported alongside 'sale'
        city: 'Mysore',
        address: {
          locality: 'Nanjangud Rural',
          city: 'Mysore',
          state: 'Karnataka',
        },
        features: {
          areaSqFt: 43560,
        },
      };

      expect(createPropertySchema.parse(validFarmhouse).propertyType).toBe('farmhouse');
      expect(createPropertySchema.parse(validFarmLand).propertyType).toBe('farm_land');
      expect(createPropertySchema.parse(validFarmLand).listingType).toBe('sell');
    });

    it('should validate maintenance fee and period for rentals', () => {
      const rentalProperty = {
        title: 'Spacious 2BHK Apartment for Rent',
        description: 'Gated community apartment with clubhouse and security.',
        price: 35000,
        propertyType: 'apartment',
        listingType: 'rent',
        city: 'Bangalore',
        address: {
          locality: 'Sarjapur Road',
          city: 'Bangalore',
          state: 'Karnataka',
        },
        features: {
          bedrooms: 2,
          bathrooms: 2,
          areaSqFt: 1200,
        },
        maintenanceFee: 3500,
        maintenancePeriod: 'monthly',
      };

      const parsed = createPropertySchema.parse(rentalProperty);
      expect(parsed.maintenanceFee).toBe(3500);
      expect(parsed.maintenancePeriod).toBe('monthly');
    });
  });

  describe('Requirement 4 & 5: Vendor Categories and Alignment', () => {
    it('should validate primaryCategory, subCategory, and supportedListingTypes', () => {
      const vendorData = {
        name: 'Aura Interior Solutions',
        category: 'interior_design',
        primaryCategory: 'residential',
        subCategory: 'Modular Kitchens & Living Spaces',
        supportedListingTypes: ['sell', 'rent'],
        phone: '+919876543210',
        email: 'contact@aurainteriors.com',
        city: 'Bangalore',
      };

      const parsed = createVendorSchema.parse(vendorData);
      expect(parsed.primaryCategory).toBe('residential');
      expect(parsed.subCategory).toBe('Modular Kitchens & Living Spaces');
      expect(parsed.supportedListingTypes).toEqual(['sell', 'rent']);
    });
  });

  describe('Requirement 11: Circular Completion Calculation Engine', () => {
    it('should calculate property listing completion score accurately', () => {
      const basicProperty = {
        title: '2BHK Apartment',
        description: 'Decent apartment in a peaceful locality.',
        price: 5000000,
        propertyType: 'apartment',
        listingType: 'sale',
        city: 'Bangalore',
        address: { locality: 'Electronic City', city: 'Bangalore', state: 'Karnataka' },
        features: { bedrooms: 2, bathrooms: 2, areaSqFt: 1100 },
        images: ['https://cdn.example.com/img1.jpg', 'https://cdn.example.com/img2.jpg'],
      };

      const completion = PropertyService.calculatePropertyCompletion(basicProperty);
      expect(completion.percentage).toBeGreaterThanOrEqual(40);
      expect(completion.percentage).toBeLessThan(100);
      expect(completion.breakdown).toBeDefined();
      expect(Array.isArray(completion.missingFields)).toBe(true);
    });

    it('should calculate builder profile completion score', () => {
      const builder = {
        name: 'Prestige Builders',
        contactEmail: 'info@prestige.com',
        contactPhone: '+919876543210',
        establishedYear: 1986,
        description: 'Leading real estate developer with over 30 years of excellence.',
        logo: 'https://cdn.example.com/logo.png',
        city: 'Bangalore',
        operatingCities: ['Bangalore', 'Hyderabad'],
        portfolio: [
          { title: 'Prestige Lakeside', completionYear: 2022 },
          { title: 'Prestige Tech Cloud', completionYear: 2024 },
          { title: 'Prestige Falcon City', completionYear: 2023 },
        ],
        awards: [{ title: 'Best Developer 2023' }],
      };

      const completion = BuilderService.calculateBuilderProfileCompletion(builder);
      expect(completion.percentage).toBeGreaterThanOrEqual(80);
      expect(completion.breakdown.basicInfo).toBeGreaterThan(0);
      expect(completion.missingFields).toBeDefined();
    });

    it('should calculate agent profile completion score', () => {
      const agent = {
        agencyName: 'Apex Realty Consultants',
        description: 'Specialized in premium residential villas and luxury apartments.',
        logo: 'https://cdn.example.com/agent.jpg',
        city: 'Bangalore',
        operatingLocalities: ['Indiranagar', 'Koramangala'],
        specialization: ['luxury', 'residential'],
        portfolio: [
          { title: 'Villa in Palm Meadows' },
        ],
      };

      const completion = AgentService.calculateAgentProfileCompletion(agent);
      expect(completion.percentage).toBeGreaterThan(0);
      expect(completion.breakdown.basicInfo).toBeGreaterThan(0);
    });

    it('should calculate vendor profile completion score', () => {
      const vendor = {
        name: 'SmartHome Electricians',
        phone: '+919988776655',
        email: 'service@smarthome.in',
        category: 'electrical',
        primaryCategory: 'residential',
        description: 'Complete home electrical automation and wiring solutions.',
        city: 'Pune',
        supportedListingTypes: ['sell', 'rent'],
        portfolio: [
          { title: 'Modern Villa Lighting' },
          { title: 'Smart Home Automation' },
        ],
        isVerified: true,
      };

      const completion = VendorService.calculateVendorProfileCompletion(vendor);
      expect(completion.percentage).toBeGreaterThanOrEqual(65);
      expect(completion.breakdown.basicInfo).toBeGreaterThan(0);
      expect(completion.breakdown.capabilitiesAndPortfolio).toBeGreaterThan(0);
    });
  });
});
