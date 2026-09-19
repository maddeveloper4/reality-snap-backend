import { SupportService } from '../../src/modules/support/support.service';
import { SupportTicket } from '../../src/modules/support/support.model';
import { AppError } from '../../src/utils';
import { Types } from 'mongoose';

jest.mock('../../src/modules/support/support.model');

describe('Unit: SupportService', () => {
  const userId = new Types.ObjectId().toString();
  const otherUserId = new Types.ObjectId().toString();
  const ticketMongoId = new Types.ObjectId().toString();
  const ticketId = 'TCK-12345';

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('createTicket', () => {
    it('should create a support ticket with generated ticket ID, userRole, and open status', async () => {
      const mockTicket = {
        _id: ticketMongoId,
        ticketId,
        subject: 'Payment failed',
        status: 'open',
        userRole: 'builder',
      };
      (SupportTicket.create as jest.Mock).mockResolvedValue(mockTicket);

      const result = await SupportService.createTicket(
        userId,
        {
          name: 'John Doe',
          email: 'john@example.com',
          subject: 'Payment failed',
          category: 'billing',
          priority: 'high',
          message: 'My card was charged but subscription is inactive',
        },
        'builder'
      );

      expect(SupportTicket.create).toHaveBeenCalledWith(
        expect.objectContaining({
          subject: 'Payment failed',
          category: 'billing',
          status: 'open',
          userRole: 'builder',
        })
      );
      expect(result).toBeDefined();
    });
  });

  describe('getUserTickets', () => {
    it('should return paginated tickets for the user', async () => {
      const mockTickets = [{ _id: ticketMongoId, ticketId, subject: 'Payment failed' }];
      (SupportTicket.find as jest.Mock).mockReturnValue({
        sort: jest.fn().mockReturnValue({
          skip: jest.fn().mockReturnValue({
            limit: jest.fn().mockReturnValue({
              lean: jest.fn().mockResolvedValue(mockTickets),
            }),
          }),
        }),
      });
      (SupportTicket.countDocuments as jest.Mock).mockResolvedValue(1);

      const result = await SupportService.getUserTickets(userId, { page: 1, limit: 10 });
      expect(result.tickets.length).toBe(1);
      expect(result.meta.total).toBe(1);
    });
  });

  describe('getTicketById', () => {
    it('should throw 404 if ticket not found', async () => {
      (SupportTicket.findOne as jest.Mock).mockResolvedValue(null);
      await expect(SupportService.getTicketById('TCK-99999')).rejects.toThrow(AppError);
    });

    it('should throw 403 if user is not ticket owner and not admin', async () => {
      const mockTicket = {
        _id: ticketMongoId,
        ticketId,
        user: new Types.ObjectId(otherUserId),
      };
      (SupportTicket.findOne as jest.Mock).mockResolvedValue(mockTicket);

      await expect(
        SupportService.getTicketById(ticketId, userId, 'buyer')
      ).rejects.toThrow(AppError);
    });

    it('should return ticket if caller is ticket owner or admin', async () => {
      const mockTicket = {
        _id: ticketMongoId,
        ticketId,
        user: new Types.ObjectId(userId),
      };
      (SupportTicket.findOne as jest.Mock).mockResolvedValue(mockTicket);

      const result = await SupportService.getTicketById(ticketId, userId, 'buyer');
      expect(result).toBeDefined();
    });
  });

  describe('updateTicketStatus', () => {
    it('should throw 403 if user role is not admin or agent', async () => {
      await expect(
        SupportService.updateTicketStatus(ticketId, userId, 'buyer', { status: 'closed' })
      ).rejects.toThrow(AppError);
    });

    it('should update ticket status if role is admin or agent', async () => {
      const mockSave = jest.fn().mockResolvedValue(true);
      const mockTicket = {
        _id: ticketMongoId,
        ticketId,
        status: 'open',
        user: new Types.ObjectId(userId),
        save: mockSave,
      };
      (SupportTicket.findOne as jest.Mock).mockResolvedValue(mockTicket);

      const result = await SupportService.updateTicketStatus(ticketId, userId, 'admin', {
        status: 'resolved',
      });

      expect(mockTicket.status).toBe('resolved');
      expect(mockSave).toHaveBeenCalled();
      expect(result).toBeDefined();
    });
  });

  describe('getAllTickets', () => {
    it('should query tickets with sanitized regex for ReDoS safety and filter by userRole', async () => {
      const mockTickets = [{ _id: ticketMongoId, ticketId, subject: 'Payment query', userRole: 'vendor' }];
      (SupportTicket.find as jest.Mock).mockReturnValue({
        populate: jest.fn().mockReturnValue({
          sort: jest.fn().mockReturnValue({
            skip: jest.fn().mockReturnValue({
              limit: jest.fn().mockReturnValue({
                lean: jest.fn().mockResolvedValue(mockTickets),
              }),
            }),
          }),
        }),
      });
      (SupportTicket.countDocuments as jest.Mock).mockResolvedValue(1);

      const result = await SupportService.getAllTickets({
        search: 'test*+?(unsafe)',
        role: 'vendor',
        page: 1,
        limit: 10,
      });

      expect(SupportTicket.find).toHaveBeenCalledWith(
        expect.objectContaining({
          userRole: 'vendor',
          $or: expect.arrayContaining([
            expect.objectContaining({ ticketId: expect.any(RegExp) }),
          ]),
        })
      );
      expect(result.tickets.length).toBe(1);
    });
  });


  describe('addReply & escalateTicket senderName resolution', () => {
    it('should sanitize "undefined undefined" and fallback to ticket name for user replies', async () => {
      const mockSave = jest.fn().mockResolvedValue(true);
      const mockTicket = {
        _id: ticketMongoId,
        ticketId,
        name: 'Lucian Nash',
        status: 'open',
        user: new Types.ObjectId(userId),
        responses: [] as any[],
        save: mockSave,
      };
      (SupportTicket.findOne as jest.Mock).mockResolvedValue(mockTicket);

      await SupportService.addReply(ticketId, userId, 'undefined undefined', 'buyer', {
        message: 'Hello support',
      });

      expect(mockTicket.responses.length).toBe(1);
      expect(mockTicket.responses[0].senderName).not.toBe('undefined undefined');
      expect(mockTicket.responses[0].senderName).toBe('Lucian Nash');
    });

    it('should fallback to "Support Staff" for admin escalation when userName is empty or undefined string', async () => {
      const mockSave = jest.fn().mockResolvedValue(true);
      const mockTicket: any = {
        _id: ticketMongoId,
        ticketId,
        name: 'Lucian Nash',
        status: 'open',
        user: new Types.ObjectId(userId),
        responses: [] as any[],
        isEscalated: false,
        priority: 'medium',
        escalationLevel: 0,
        save: mockSave,
      };
      (SupportTicket.findOne as jest.Mock).mockResolvedValue(mockTicket);

      await SupportService.escalateTicket(ticketId, userId, '', 'admin', {
        reason: 'Urgent priority issue',
        level: 1,
      });

      expect(mockTicket.responses.length).toBe(1);
      expect(mockTicket.responses[0].senderName).toBe('Support Staff');
      expect(mockTicket.isEscalated).toBe(true);
      expect(mockTicket.priority).toBe('urgent');
    });
  });
});
