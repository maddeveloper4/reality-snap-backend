import {
  IdGeneratorService,
  ROLE_SEQUENCE_CONFIGS,
} from '../../src/services/id-generator.service';
import { Counter } from '../../src/modules/common/counter.model';

describe('Unit: IdGeneratorService & Role Custom Identifiers', () => {
  describe('Configuration & Pattern Specifications', () => {
    it('should define correct prefixes, base offsets, and padding for all roles', () => {
      expect(ROLE_SEQUENCE_CONFIGS.vendor).toEqual({ prefix: 'VND', startSeq: 1000, padding: 4 });
      expect(ROLE_SEQUENCE_CONFIGS.agent).toEqual({ prefix: 'AGT', startSeq: 1000, padding: 4 });
      expect(ROLE_SEQUENCE_CONFIGS.builder).toEqual({ prefix: 'BLD', startSeq: 1000, padding: 4 });
      expect(ROLE_SEQUENCE_CONFIGS.owner).toEqual({ prefix: 'OWN', startSeq: 1000, padding: 4 });
      expect(ROLE_SEQUENCE_CONFIGS.buyer).toEqual({ prefix: 'BYR', startSeq: 10000, padding: 5 });
      expect(ROLE_SEQUENCE_CONFIGS.admin).toEqual({ prefix: 'ADM', startSeq: 1000, padding: 4 });
    });

    it('should validate canonical role-based custom IDs with isValidId', () => {
      // Vendor
      expect(IdGeneratorService.isValidId('VND-1042', 'vendor')).toBe(true);
      expect(IdGeneratorService.isValidId('VND-1001', 'vendor')).toBe(true);
      expect(IdGeneratorService.isValidId('VND-9999', 'vendor')).toBe(true);
      expect(IdGeneratorService.isValidId('VND-10000', 'vendor')).toBe(true); // Dynamic expansion
      expect(IdGeneratorService.isValidId('VND-12', 'vendor')).toBe(false); // Too short
      expect(IdGeneratorService.isValidId('AGT-1042', 'vendor')).toBe(false); // Mismatched prefix

      // Agent
      expect(IdGeneratorService.isValidId('AGT-1008', 'agent')).toBe(true);
      expect(IdGeneratorService.isValidId('AGT-0001', 'agent')).toBe(true);
      expect(IdGeneratorService.isValidId('AGT-ABC', 'agent')).toBe(false);

      // Builder
      expect(IdGeneratorService.isValidId('BLD-1015', 'builder')).toBe(true);

      // Owner
      expect(IdGeneratorService.isValidId('OWN-1029', 'owner')).toBe(true);

      // Buyer (5-digit padded)
      expect(IdGeneratorService.isValidId('BYR-10254', 'buyer')).toBe(true);
      expect(IdGeneratorService.isValidId('BYR-10001', 'buyer')).toBe(true);
      expect(IdGeneratorService.isValidId('BYR-999', 'buyer')).toBe(false);

      // Admin
      expect(IdGeneratorService.isValidId('ADM-1005', 'admin')).toBe(true);
    });

    it('should support generic identifier validation', () => {
      expect(IdGeneratorService.isValidId('VND-1042')).toBe(true);
      expect(IdGeneratorService.isValidId('PROP-10042')).toBe(true);
      expect(IdGeneratorService.isValidId('invalid')).toBe(false);
      expect(IdGeneratorService.isValidId('')).toBe(false);
    });
  });

  describe('Database Atomic Generation Mock Tests', () => {
    afterEach(() => {
      jest.restoreAllMocks();
    });

    it('should format first vendor ID as VND-1001 when counter is initialized', async () => {
      let counterState = 1000;
      (jest.spyOn(Counter, 'findOneAndUpdate') as any).mockImplementation((query: any, update: any) => {
        if (update.$inc) {
          counterState += update.$inc.seq;
        }
        if (update.$set) {
          counterState = update.$set.seq;
        }
        return Promise.resolve({
          _id: query._id,
          seq: counterState,
          prefix: 'VND',
          padding: 4,
        });
      });

      const nextId = await IdGeneratorService.getNextId('vendor');
      expect(nextId).toBe('VND-1001');
    });

    it('should format first buyer ID as BYR-10001', async () => {
      let counterState = 10000;
      (jest.spyOn(Counter, 'findOneAndUpdate') as any).mockImplementation((query: any, update: any) => {
        if (update.$inc) {
          counterState += update.$inc.seq;
        }
        if (update.$set) {
          counterState = update.$set.seq;
        }
        return Promise.resolve({
          _id: query._id,
          seq: counterState,
          prefix: 'BYR',
          padding: 5,
        });
      });

      const nextId = await IdGeneratorService.getNextId('buyer');
      expect(nextId).toBe('BYR-10001');
    });

    it('should dynamically expand when counter exceeds 4 digits without errors', async () => {
      let counterState = 9999;
      (jest.spyOn(Counter, 'findOneAndUpdate') as any).mockImplementation((query: any, update: any) => {
        if (update.$inc) {
          counterState += update.$inc.seq;
        }
        return Promise.resolve({
          _id: query._id,
          seq: counterState,
          prefix: 'VND',
          padding: 4,
        });
      });

      const nextId = await IdGeneratorService.getNextId('vendor');
      expect(nextId).toBe('VND-10000'); // Clean 5 digits
    });

    it('should generate unique IDs under concurrent requests without duplicates', async () => {
      let currentSequence = 1040;
      (jest.spyOn(Counter, 'findOneAndUpdate') as any).mockImplementation((query: any, update: any) => {
        currentSequence += update.$inc?.seq || 1;
        return Promise.resolve({
          _id: query._id,
          seq: currentSequence,
          prefix: 'VND',
          padding: 4,
        });
      });

      // Simulate 50 simultaneous registrations
      const tasks = Array.from({ length: 50 }, () => IdGeneratorService.getNextId('vendor'));
      const generatedIds = await Promise.all(tasks);

      // Verify all 50 IDs are strictly unique
      const uniqueIds = new Set(generatedIds);
      expect(uniqueIds.size).toBe(50);
      expect(generatedIds[0]).toMatch(/^VND-\d{4,}$/);
      expect(generatedIds[49]).toMatch(/^VND-\d{4,}$/);
    });

    it('should generate correct IDs for all platform roles', async () => {
      const rolePrefixMap: Record<string, string> = {
        vendor: 'VND',
        agent: 'AGT',
        builder: 'BLD',
        owner: 'OWN',
        buyer: 'BYR',
        admin: 'ADM',
      };

      for (const [role, prefix] of Object.entries(rolePrefixMap)) {
        let seq = role === 'buyer' ? 10000 : 1000;
        (jest.spyOn(Counter, 'findOneAndUpdate') as any).mockImplementation((query: any, update: any) => {
          seq += update.$inc?.seq || 1;
          return Promise.resolve({
            _id: query._id,
            seq,
            prefix,
            padding: role === 'buyer' ? 5 : 4,
          });
        });

        const id = await IdGeneratorService.getNextId(role);
        expect(id.startsWith(`${prefix}-`)).toBe(true);
        expect(IdGeneratorService.isValidId(id, role)).toBe(true);
      }
    });
  });
});
