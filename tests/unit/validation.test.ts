import { registerSchema, loginSchema, PUBLIC_REGISTER_ROLES } from '../../src/modules/auth/auth.validator';
import { createPropertySchema, propertyQuerySchema, PROPERTY_TYPES } from '../../src/modules/property/property.validator';

describe('Unit: Schema Validation Audit Tests', () => {
  describe('Issue 1: Privilege Escalation Prevention in Auth Validator', () => {
    it('should NOT contain admin in PUBLIC_REGISTER_ROLES', () => {
      expect(PUBLIC_REGISTER_ROLES).not.toContain('admin');
      expect(PUBLIC_REGISTER_ROLES).toEqual(['buyer', 'agent', 'owner', 'builder', 'vendor']);
    });

    it('should reject registration payload attempting role: admin', () => {
      const payload = {
        name: 'Attacker Admin',
        email: 'attacker@example.com',
        password: 'SecurePassword123!',
        role: 'admin',
      };

      const result = registerSchema.safeParse(payload);
      expect(result.success).toBe(false);
      if (!result.success) {
        const roleError = result.error.errors.find((e) => e.path.includes('role'));
        expect(roleError).toBeDefined();
      }
    });

    it('should accept valid public roles', () => {
      for (const role of ['buyer', 'agent', 'owner', 'builder', 'vendor']) {
        const payload = {
          name: 'Valid User',
          email: `${role}@example.com`,
          password: 'SecurePassword123!',
          role,
        };
        const result = registerSchema.safeParse(payload);
        expect(result.success).toBe(true);
      }
    });
  });

  describe('Dual Login Validator Support (Email and Custom Role ID)', () => {
    it('should accept valid email in email field', () => {
      const res = loginSchema.safeParse({ email: 'user@example.com', password: 'Password123' });
      expect(res.success).toBe(true);
      if (res.success) {
        expect(res.data.email).toBe('user@example.com');
      }
    });

    it('should accept custom role ID in email field', () => {
      for (const id of ['VND-1042', 'AGT-1001', 'BYR-10001', 'BLD-1001', 'ADM-1001', 'OWN-1001']) {
        const res = loginSchema.safeParse({ email: id, password: 'Password123' });
        expect(res.success).toBe(true);
        if (res.success) {
          expect(res.data.email).toBe(id);
        }
      }
    });

    it('should accept identifier or customId and map to email', () => {
      const res1 = loginSchema.safeParse({ identifier: 'VND-1042', password: 'Password123' });
      expect(res1.success).toBe(true);
      if (res1.success) {
        expect(res1.data.email).toBe('VND-1042');
      }

      const res2 = loginSchema.safeParse({ customId: 'AGT-1001', password: 'Password123' });
      expect(res2.success).toBe(true);
      if (res2.success) {
        expect(res2.data.email).toBe('AGT-1001');
      }
    });

    it('should reject missing or empty email/identifier and password', () => {
      expect(loginSchema.safeParse({ email: '', password: 'Password123' }).success).toBe(false);
      expect(loginSchema.safeParse({ email: 'user@example.com', password: '' }).success).toBe(false);
      expect(loginSchema.safeParse({}).success).toBe(false);
    });
  });

  describe('Issue 2: Real Estate Fields in Property Validator (facing, age, possessionStatus)', () => {
    it('should accept and retain facing, age, and possessionStatus in features', () => {
      const payload = {
        title: 'Spacious 3 BHK in Jubilee Hills',
        description: 'A luxurious property with great view and modern amenities.',
        price: 15000000,
        listingType: 'sale',
        propertyType: 'apartment',
        address: {
          locality: 'Jubilee Hills',
          city: 'Hyderabad',
          state: 'Telangana',
        },
        features: {
          bedrooms: 3,
          bathrooms: 3,
          areaSqFt: 2200,
          facing: 'north_east',
          age: '1_to_3',
          possessionStatus: 'ready_to_move',
        },
      };

      const result = createPropertySchema.safeParse(payload);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.features.facing).toBe('north_east');
        expect(result.data.features.age).toBe('1_to_3');
        expect(result.data.features.possessionStatus).toBe('ready_to_move');
      }
    });
  });

  describe('Issue 3: Expanded Property Types & Subtypes', () => {
    it('should accept standard granular property types natively without 400 Bad Request', () => {
      const typesToTest = [
        'penthouse',
        'independent_house',
        'warehouse',
        'agricultural_land',
        'studio',
        'shop',
        'residential_plot',
        'commercial_plot',
        'apartment',
        'villa',
        'plot',
        'commercial',
        'office',
        'land',
        'house',
      ];

      for (const propType of typesToTest) {
        const payload = {
          title: `Sample Title for ${propType}`,
          description: 'A quality property listing for testing granular property types.',
          price: 10000000,
          listingType: 'sale',
          propertyType: propType,
          address: {
            locality: 'Banjara Hills',
            city: 'Hyderabad',
            state: 'Telangana',
          },
          features: {
            areaSqFt: 1500,
          },
        };

        const result = createPropertySchema.safeParse(payload);
        expect(result.success).toBe(true);
        if (result.success) {
          expect(result.data.propertyType).toBe(propType);
        }
      }
    });

    it('should accept optional propertySubType in createPropertySchema and propertyQuerySchema', () => {
      const payload = {
        title: 'High-rise Luxury Flat',
        description: 'Modern high-rise with skyline views.',
        price: 8500000,
        listingType: 'sale',
        propertyType: 'apartment',
        propertySubType: 'penthouse',
        address: {
          locality: 'Madhapur',
          city: 'Hyderabad',
          state: 'Telangana',
        },
        features: {
          areaSqFt: 1800,
        },
      };

      const result = createPropertySchema.safeParse(payload);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.propertySubType).toBe('penthouse');
      }

      const queryResult = propertyQuerySchema.safeParse({
        propertyType: 'apartment',
        propertySubType: 'penthouse',
      });
      expect(queryResult.success).toBe(true);
    });
  });

  describe('Issue 4: Floor and FloorNumber Key Support', () => {
    it('should accept features with floor and/or floorNumber', () => {
      const payloadWithFloor = {
        title: 'Floor Field Test Property',
        description: 'Testing floor attribute without schema rejection.',
        price: 9000000,
        listingType: 'sale',
        propertyType: 'apartment',
        address: {
          locality: 'Gachibowli',
          city: 'Hyderabad',
          state: 'Telangana',
        },
        features: {
          areaSqFt: 1400,
          floor: 7,
          totalFloors: 14,
        },
      };

      const result = createPropertySchema.safeParse(payloadWithFloor);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.features.floor).toBe(7);
      }
    });
  });
});
