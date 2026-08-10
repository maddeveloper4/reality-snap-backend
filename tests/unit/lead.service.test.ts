import { LeadService } from '../../src/modules/lead/lead.service';
import { Lead } from '../../src/modules/lead/lead.model';
import { Property } from '../../src/modules/property/property.model';
import { AppError } from '../../src/utils';

jest.mock('../../src/modules/lead/lead.model');
jest.mock('../../src/modules/property/property.model');

describe('Unit: LeadService', () => {
  const validBuyerId = '507f1f77bcf86cd799439011';
  const validPropId = '507f1f77bcf86cd799439022';
  const validOwnerId = '507f1f77bcf86cd799439033';
  const validLeadId = '507f1f77bcf86cd799439044';

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('createLead', () => {
    it('should throw AppError 400 if neither property nor project is provided', async () => {
      await expect(
        LeadService.createLead(validBuyerId, {
          name: 'John Doe',
          email: 'john@example.com',
          phone: '9876543210',
        })
      ).rejects.toThrow(AppError);
    });

    it('should create lead successfully when property exists', async () => {
      const mockProperty = { _id: validPropId, owner: validOwnerId };
      (Property.findById as jest.Mock).mockResolvedValue(mockProperty);

      const fakeLead = { _id: validLeadId, name: 'John Doe', status: 'new' };
      (Lead.create as jest.Mock).mockResolvedValue(fakeLead);

      const result = await LeadService.createLead(validBuyerId, {
        property: validPropId,
        name: 'John Doe',
        email: 'john@example.com',
        phone: '9876543210',
      });

      expect(Property.findById).toHaveBeenCalledWith(validPropId);
      expect(Lead.create).toHaveBeenCalled();
      expect(result).toEqual(fakeLead);
    });
  });

  describe('updateLeadStatus', () => {
    it('should update status and append notes', async () => {
      const fakeLead = {
        _id: validLeadId,
        assignedTo: validOwnerId,
        status: 'new',
        notes: 'Initial note',
        save: jest.fn().mockResolvedValue(true),
      };
      (Lead.findById as jest.Mock).mockResolvedValue(fakeLead);

      const updated = await LeadService.updateLeadStatus(validLeadId, validOwnerId, 'agent', {
        status: 'contacted',
        notes: 'Called buyer, scheduled visit.',
      });

      expect(fakeLead.status).toBe('contacted');
      expect(fakeLead.notes).toContain('Called buyer');
      expect(fakeLead.save).toHaveBeenCalled();
      expect(updated).toEqual(fakeLead);
    });
  });
});
