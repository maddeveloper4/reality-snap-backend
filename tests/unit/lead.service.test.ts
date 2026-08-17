import { LeadService } from '../../src/modules/lead/lead.service';
import { Lead } from '../../src/modules/lead/lead.model';
import { Property } from '../../src/modules/property/property.model';
import { Project } from '../../src/modules/project/project.model';
import { Subscription } from '../../src/modules/payment/subscription.model';
import { Transaction } from '../../src/modules/payment/transaction.model';
import { AppError } from '../../src/utils';
import { Types } from 'mongoose';

jest.mock('../../src/modules/lead/lead.model');
jest.mock('../../src/modules/property/property.model');
jest.mock('../../src/modules/project/project.model');
jest.mock('../../src/modules/payment/subscription.model');
jest.mock('../../src/modules/payment/transaction.model');

describe('Unit: LeadService', () => {
  const validBuyerId = new Types.ObjectId().toString();
  const validOwnerId = new Types.ObjectId().toString();
  const competitorOwnerId = new Types.ObjectId().toString();
  const validPropId = new Types.ObjectId().toString();
  const validProjId = new Types.ObjectId().toString();
  const validLeadId = new Types.ObjectId().toString();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('createLead', () => {
    it('should throw AppError 400 if neither property, project, nor marketplace flag is provided', async () => {
      await expect(
        LeadService.createLead(validBuyerId, {
          name: 'John Doe',
          email: 'john@example.com',
          phone: '9876543210',
        } as any)
      ).rejects.toThrow(AppError);
    });

    it('should throw AppError 404 if property not found', async () => {
      (Property.findById as jest.Mock).mockResolvedValue(null);

      await expect(
        LeadService.createLead(validBuyerId, {
          property: validPropId,
          name: 'John Doe',
          email: 'john@example.com',
          phone: '9876543210',
        })
      ).rejects.toThrow(AppError);
    });

    it('should create property lead and route assignedTo to property owner and auto-populate city', async () => {
      const mockProperty = {
        _id: new Types.ObjectId(validPropId),
        owner: new Types.ObjectId(validOwnerId),
        address: { city: 'Hyderabad', locality: 'Gachibowli' },
      };
      (Property.findById as jest.Mock).mockResolvedValue(mockProperty);

      const fakeLead = {
        _id: validLeadId,
        name: 'John Doe',
        assignedTo: mockProperty.owner,
        city: 'Hyderabad',
      };
      (Lead.create as jest.Mock).mockResolvedValue(fakeLead);

      const result = await LeadService.createLead(validBuyerId, {
        property: validPropId,
        name: 'John Doe',
        email: 'john@example.com',
        phone: '9876543210',
      });

      expect(Property.findById).toHaveBeenCalledWith(validPropId);
      expect(Lead.create).toHaveBeenCalledWith(
        expect.objectContaining({
          city: 'Hyderabad',
          locality: 'Gachibowli',
          assignedTo: mockProperty.owner,
        })
      );
      expect(result).toEqual(fakeLead);
    });

    it('should create project lead and route assignedTo to project builder owner', async () => {
      const mockProject = {
        _id: new Types.ObjectId(validProjId),
        builder: {
          owner: new Types.ObjectId(validOwnerId),
        },
        address: { city: 'Bangalore', locality: 'Whitefield' },
      };
      (Project.findById as jest.Mock).mockReturnValue({
        populate: jest.fn().mockResolvedValue(mockProject),
      });

      const fakeLead = {
        _id: validLeadId,
        name: 'Buyer B',
        assignedTo: mockProject.builder.owner,
        city: 'Bangalore',
      };
      (Lead.create as jest.Mock).mockResolvedValue(fakeLead);

      const result = await LeadService.createLead(validBuyerId, {
        project: validProjId,
        name: 'Buyer B',
        email: 'buyerb@example.com',
        phone: '9876543211',
      });

      expect(Lead.create).toHaveBeenCalledWith(
        expect.objectContaining({
          city: 'Bangalore',
          locality: 'Whitefield',
          assignedTo: mockProject.builder.owner,
        })
      );
      expect(result).toEqual(fakeLead);
    });
  });

  describe('getLeads', () => {
    it('should filter leads by assigned user for non-admin', async () => {
      const mockLeads = [{ _id: validLeadId, name: 'Lead 1' }];
      (Lead.find as jest.Mock).mockReturnValue({
        populate: jest.fn().mockReturnThis(),
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValue(mockLeads),
      });
      (Lead.countDocuments as jest.Mock).mockResolvedValue(1);

      const result = await LeadService.getLeads(validOwnerId, 'agent', { page: 1, limit: 10 });
      expect(result.leads).toEqual(mockLeads);
      expect(result.meta.total).toBe(1);
    });
  });

  describe('getLeadById', () => {
    it('should throw AppError 403 if competitor attempts to view lead details (IDOR)', async () => {
      const mockLead = {
        _id: validLeadId,
        assignedTo: { _id: new Types.ObjectId(validOwnerId) },
        purchasedBy: null,
        buyer: null,
      };
      const mockQuery: any = {
        populate: jest.fn().mockImplementation(() => mockQuery),
        then: (resolve: any) => Promise.resolve(mockLead).then(resolve),
        catch: (reject: any) => Promise.resolve(mockLead).catch(reject),
      };
      (Lead.findById as jest.Mock).mockReturnValue(mockQuery);

      await expect(
        LeadService.getLeadById(validLeadId, competitorOwnerId, 'agent')
      ).rejects.toThrow(AppError);
    });

    it('should return lead if caller is the assigned owner', async () => {
      const mockLead = {
        _id: validLeadId,
        assignedTo: { _id: new Types.ObjectId(validOwnerId) },
        purchasedBy: null,
        buyer: null,
        name: 'Lead 1',
      };
      const mockQuery: any = {
        populate: jest.fn().mockImplementation(() => mockQuery),
        then: (resolve: any) => Promise.resolve(mockLead).then(resolve),
        catch: (reject: any) => Promise.resolve(mockLead).catch(reject),
      };
      (Lead.findById as jest.Mock).mockReturnValue(mockQuery);

      const result = await LeadService.getLeadById(validLeadId, validOwnerId, 'agent');
      expect(result).toEqual(mockLead);
    });
  });

  describe('getMarketplaceLeads', () => {
    it('should return marketplace leads with masked phone and email', async () => {
      const unmaskedLeads = [
        {
          _id: validLeadId,
          name: 'Jane Doe',
          phone: '9876543210',
          email: 'jane.doe@example.com',
          isMarketplaceEligible: true,
          isPurchased: false,
        },
      ];
      (Lead.find as jest.Mock).mockReturnValue({
        populate: jest.fn().mockReturnThis(),
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        lean: jest.fn().mockResolvedValue(unmaskedLeads),
      });
      (Lead.countDocuments as jest.Mock).mockResolvedValue(1);

      const result = await LeadService.getMarketplaceLeads({ page: 1, limit: 20 });
      expect(result.leads[0].phone).toContain('******');
      expect(result.leads[0].email).toContain('***');
    });
  });

  describe('purchaseLead', () => {
    it('should throw AppError 403 if role is buyer', async () => {
      await expect(
        LeadService.purchaseLead(validLeadId, validBuyerId, 'buyer')
      ).rejects.toThrow(AppError);
    });

    it('should throw AppError 400 if lead is already purchased', async () => {
      const mockLead = {
        _id: validLeadId,
        isPurchased: true,
      };
      (Lead.findById as jest.Mock).mockResolvedValue(mockLead);

      await expect(
        LeadService.purchaseLead(validLeadId, validOwnerId, 'agent')
      ).rejects.toThrow('already been purchased');
    });

    it('should throw AppError 403 if agent does not have an active paid subscription', async () => {
      const mockLead = {
        _id: validLeadId,
        isPurchased: false,
      };
      (Lead.findById as jest.Mock).mockResolvedValue(mockLead);
      (Subscription.findOne as jest.Mock).mockResolvedValue(null);

      await expect(
        LeadService.purchaseLead(validLeadId, validOwnerId, 'agent')
      ).rejects.toThrow('active paid subscription');
    });

    it('should unlock and assign lead to subscribed agent and create transaction', async () => {
      const mockLead: any = {
        _id: validLeadId,
        isPurchased: false,
        price: 499,
        purchasedBy: undefined,
        assignedTo: undefined,
        save: jest.fn().mockResolvedValue(true),
      };
      (Lead.findById as jest.Mock).mockResolvedValue(mockLead);
      (Subscription.findOne as jest.Mock).mockResolvedValue({
        status: 'active',
        endDate: new Date(Date.now() + 86400000 * 30),
      });
      (Transaction.create as jest.Mock).mockResolvedValue({ _id: 'tx_123' });

      const result = await LeadService.purchaseLead(validLeadId, validOwnerId, 'agent');

      expect(mockLead.isPurchased).toBe(true);
      expect(mockLead.purchasedBy).toEqual(new Types.ObjectId(validOwnerId));
      expect(mockLead.assignedTo).toEqual(new Types.ObjectId(validOwnerId));
      expect(mockLead.save).toHaveBeenCalled();
      expect(Transaction.create).toHaveBeenCalledWith(
        expect.objectContaining({
          user: new Types.ObjectId(validOwnerId),
          amount: 499,
          purpose: 'lead_purchase',
        })
      );
      expect(result).toBe(mockLead);
    });
  });

  describe('updateLeadStatus', () => {
    it('should throw AppError 403 if competitor tries to update lead status (IDOR)', async () => {
      const mockLead = {
        _id: validLeadId,
        assignedTo: new Types.ObjectId(validOwnerId),
      };
      (Lead.findById as jest.Mock).mockResolvedValue(mockLead);

      await expect(
        LeadService.updateLeadStatus(validLeadId, competitorOwnerId, 'agent', {
          status: 'contacted',
        })
      ).rejects.toThrow(AppError);
    });

    it('should update status and append timestamped notes for assigned owner', async () => {
      const mockLead = {
        _id: validLeadId,
        assignedTo: new Types.ObjectId(validOwnerId),
        status: 'new',
        notes: 'Existing note',
        save: jest.fn().mockResolvedValue(true),
      };
      (Lead.findById as jest.Mock).mockResolvedValue(mockLead);

      const result = await LeadService.updateLeadStatus(validLeadId, validOwnerId, 'agent', {
        status: 'contacted',
        notes: 'Discussed pricing.',
      });

      expect(mockLead.status).toBe('contacted');
      expect(mockLead.notes).toContain('Discussed pricing');
      expect(mockLead.save).toHaveBeenCalled();
      expect(result).toBe(mockLead);
    });
  });

  describe('deleteLead', () => {
    it('should throw AppError 403 if competitor tries to delete lead (IDOR)', async () => {
      const mockLead = {
        _id: validLeadId,
        assignedTo: new Types.ObjectId(validOwnerId),
      };
      (Lead.findById as jest.Mock).mockResolvedValue(mockLead);

      await expect(
        LeadService.deleteLead(validLeadId, competitorOwnerId, 'agent')
      ).rejects.toThrow(AppError);
    });

    it('should delete lead for assigned owner', async () => {
      const mockLead = {
        _id: validLeadId,
        assignedTo: new Types.ObjectId(validOwnerId),
      };
      (Lead.findById as jest.Mock).mockResolvedValue(mockLead);
      (Lead.deleteOne as jest.Mock).mockResolvedValue({ deletedCount: 1 });

      const result = await LeadService.deleteLead(validLeadId, validOwnerId, 'agent');
      expect(Lead.deleteOne).toHaveBeenCalledWith({ _id: validLeadId });
      expect(result.message).toContain('deleted successfully');
    });
  });
});
