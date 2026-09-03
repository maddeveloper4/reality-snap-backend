import {
  VENDOR_CATEGORIES,
  vendorQuerySchema,
  createVendorSchema,
  normalizeVendorCategory,
} from '../../src/modules/vendor/vendor.validator';
import {
  createAgentSchema,
  agentPropertiesQuerySchema,
} from '../../src/modules/agent/agent.validator';
import {
  createBuilderSchema,
} from '../../src/modules/builder/builder.validator';
import {
  createLeadSchema,
  leadQuerySchema,
} from '../../src/modules/lead/lead.validator';
import {
  propertyQuerySchema,
} from '../../src/modules/property/property.validator';

describe('Unit: Phase 1 Figma Gap Endpoints & Schema Extensions', () => {
  describe('Vendor Categories & Aliasing (Gap 1)', () => {
    it('should support all new Figma vendor categories', () => {
      const newCategories = [
        'electrical',
        'plumbing',
        'furniture',
        'renovation',
        'home_vastu',
        'property_management',
        'landscaping',
      ] as const;

      for (const cat of newCategories) {
        expect(VENDOR_CATEGORIES).toContain(cat);
      }
    });

    it('should normalize vendor category aliases', () => {
      expect(normalizeVendorCategory('interiors')).toBe('interior_design');
      expect(normalizeVendorCategory('interior')).toBe('interior_design');
      expect(normalizeVendorCategory('vastu')).toBe('home_vastu');
      expect(normalizeVendorCategory('loans')).toBe('home_loans');
      expect(normalizeVendorCategory('electrical')).toBe('electrical');
      expect(normalizeVendorCategory('plumbing')).toBe('plumbing');
    });

    it('should preprocess and normalize category in vendorQuerySchema', () => {
      const parsed = vendorQuerySchema.parse({ category: 'interiors' });
      expect(parsed.category).toBe('interior_design');

      const parsedVastu = vendorQuerySchema.parse({ category: 'vastu' });
      expect(parsedVastu.category).toBe('home_vastu');

      const parsedElectrical = vendorQuerySchema.parse({ category: 'electrical' });
      expect(parsedElectrical.category).toBe('electrical');
    });

    it('should parse createVendorSchema with new category', () => {
      const payload = {
        name: 'Spark Electricians',
        category: 'electrical',
        phone: '+919876543210',
        email: 'spark@example.com',
        city: 'Hyderabad',
      };
      const parsed = createVendorSchema.parse(payload);
      expect(parsed.category).toBe('electrical');
    });
  });

  describe('Agent Active Listings & whyChooseMe (Gap 2)', () => {
    it('should accept whyChooseMe bullet points in createAgentSchema', () => {
      const payload = {
        city: 'Hyderabad',
        agencyName: 'Skyline Realty',
        whyChooseMe: [
          'In-depth local market knowledge',
          'Honest advice & transparent deals',
          'Complete support till property registration',
        ],
      };
      const parsed = createAgentSchema.parse(payload);
      expect(parsed.whyChooseMe).toHaveLength(3);
      expect(parsed.whyChooseMe?.[0]).toBe('In-depth local market knowledge');
    });

    it('should validate agentPropertiesQuerySchema', () => {
      const parsed = agentPropertiesQuerySchema.parse({
        listingType: 'sale',
        status: 'available',
        page: '2',
        limit: '15',
        sort: 'price_asc',
      });
      expect(parsed.listingType).toBe('sale');
      expect(parsed.status).toBe('available');
      expect(parsed.page).toBe(2);
      expect(parsed.limit).toBe(15);
      expect(parsed.sort).toBe('price_asc');
    });

    it('should validate agentId in propertyQuerySchema', () => {
      const parsed = propertyQuerySchema.parse({
        agentId: '650000000000000000000006',
        city: 'Hyderabad',
      });
      expect(parsed.agentId).toBe('650000000000000000000006');
    });
  });

  describe('Builder Direct Inquiries, Metrics & Lead System (Gap 3)', () => {
    it('should accept happyCustomers and services in createBuilderSchema', () => {
      const payload = {
        name: 'Prestige Group',
        city: 'Hyderabad',
        happyCustomers: 10000,
        services: [
          'Residential Projects',
          'Commercial Projects',
          'Luxury Villas',
          'Townships',
        ],
      };
      const parsed = createBuilderSchema.parse(payload);
      expect(parsed.happyCustomers).toBe(10000);
      expect(parsed.services).toHaveLength(4);
      expect(parsed.services).toContain('Luxury Villas');
    });

    it('should allow direct agent inquiry in createLeadSchema', () => {
      const leadPayload = {
        agent: '650000000000000000000006',
        name: 'Priya Sharma',
        email: 'priya@example.com',
        phone: '+919876543210',
        message: 'Looking for 3BHK listings in Kondapur',
      };
      const parsed = createLeadSchema.parse(leadPayload);
      expect(parsed.agent).toBe('650000000000000000000006');
      expect(parsed.name).toBe('Priya Sharma');
    });

    it('should allow direct builder inquiry in createLeadSchema', () => {
      const leadPayload = {
        builder: '650000000000000000000003',
        name: 'Rahul Verma',
        email: 'rahul@example.com',
        phone: '+919123456780',
        message: 'Requesting brochure for upcoming residential township',
      };
      const parsed = createLeadSchema.parse(leadPayload);
      expect(parsed.builder).toBe('650000000000000000000003');
    });

    it('should support agent and builder filters in leadQuerySchema', () => {
      const parsed = leadQuerySchema.parse({
        agent: '650000000000000000000006',
        builder: '650000000000000000000003',
      });
      expect(parsed.agent).toBe('650000000000000000000006');
      expect(parsed.builder).toBe('650000000000000000000003');
    });

    it('should reject createLeadSchema if no property, project, agent, builder, or marketplace flag is provided', () => {
      const invalidLead = {
        name: 'John Doe',
        email: 'john@example.com',
        phone: '+919876543210',
        message: 'General message with no target',
      };
      expect(() => createLeadSchema.parse(invalidLead)).toThrow();
    });
  });
});
