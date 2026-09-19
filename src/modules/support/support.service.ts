import { SupportTicket, TicketPriority, TicketStatus } from './support.model';
import { User } from '../user/user.model';
import {
  CreateTicketInput,
  AddReplyInput,
  UpdateTicketStatusInput,
  EscalateTicketInput,
  TicketQueryInput,
} from './support.validator';
import { AppError, createSafeSearchRegExp, sendEmail, getNewTicketReceivedEmail, getTicketReplyEmail } from '../../utils';
import { Types } from 'mongoose';

export class SupportService {
  private static async resolveSenderName(
    userId: string | undefined,
    userName: string | undefined,
    isAdmin: boolean,
    ticketCustomerName?: string
  ): Promise<string> {
    const trimmed = (userName || '').trim();
    if (trimmed && trimmed !== 'undefined undefined' && trimmed !== 'undefined') {
      return trimmed;
    }
    if (userId) {
      try {
        const user = await User.findById(userId).select('name').lean();
        if (user?.name) {
          return user.name;
        }
      } catch {
        // Silently continue to fallback if DB lookup fails
      }
    }
    return isAdmin ? 'Support Staff' : (ticketCustomerName || 'Customer');
  }

  private static generateTicketId(): string {
    const timestamp = Date.now().toString(36).toUpperCase();
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    return `TCK-${timestamp}-${randomSuffix}`;
  }

  private static calculateSlaDue(priority: TicketPriority): Date {
    const now = new Date();
    switch (priority) {
      case 'urgent':
        return new Date(now.getTime() + 2 * 60 * 60 * 1000); // 2 hours
      case 'high':
        return new Date(now.getTime() + 6 * 60 * 60 * 1000); // 6 hours
      case 'medium':
        return new Date(now.getTime() + 24 * 60 * 60 * 1000); // 24 hours
      case 'low':
      default:
        return new Date(now.getTime() + 48 * 60 * 60 * 1000); // 48 hours
    }
  }

  static async createTicket(userId: string | undefined, data: CreateTicketInput, userRole?: string) {
    const ticketId = this.generateTicketId();
    const slaDueAt = this.calculateSlaDue(data.priority);

    let resolvedRole = userRole;
    if (!resolvedRole && userId) {
      try {
        const user = await User.findById(userId).select('role').lean();
        if (user?.role) resolvedRole = user.role;
      } catch {
        // Continue if lookup fails
      }
    }

    const ticket = await SupportTicket.create({
      ticketId,
      user: userId ? new Types.ObjectId(userId) : undefined,
      userRole: resolvedRole,
      name: data.name,
      email: data.email,
      phone: data.phone,
      subject: data.subject,
      category: data.category,
      priority: data.priority,
      message: data.message,
      attachments: data.attachments || [],
      responses: [],
      status: 'open',
      slaDueAt,
      isEscalated: false,
      escalationLevel: 0,
    });


    if (ticket.email) {
      const emailData = getNewTicketReceivedEmail({
        recipientName: ticket.name,
        ticketId: ticketId,
        subject: ticket.subject,
        message: ticket.message,
        category: ticket.category,
        priority: ticket.priority,
      });

      sendEmail({
        to: ticket.email,
        subject: emailData.subject,
        text: emailData.text,
        html: emailData.html,
      }).catch(() => {});
    }

    return ticket;
  }

  static async getUserTickets(userId: string, query: TicketQueryInput) {
    const page = query.page || 1;
    const limit = query.limit || 10;
    const skip = (page - 1) * limit;

    const filter: Record<string, any> = { user: new Types.ObjectId(userId) };
    if (query.status) filter.status = query.status;
    if (query.category) filter.category = query.category;

    const [tickets, total] = await Promise.all([
      SupportTicket.find(filter).sort({ updatedAt: -1 }).skip(skip).limit(limit).lean(),
      SupportTicket.countDocuments(filter),
    ]);

    return {
      tickets,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  static async getTicketById(ticketIdOrMongoId: string, userId?: string, role?: string) {
    const isObjectId = Types.ObjectId.isValid(ticketIdOrMongoId);
    const filter = isObjectId
      ? { _id: ticketIdOrMongoId }
      : { ticketId: ticketIdOrMongoId };

    const ticket = await SupportTicket.findOne(filter);

    if (!ticket) {
      throw new AppError('Support ticket not found', 404);
    }

    // Authorization check if user is not admin and ticket belongs to someone else
    if (role !== 'admin' && userId && ticket.user && ticket.user.toString() !== userId) {
      throw new AppError('You do not have access to view this ticket', 403);
    }

    return ticket;
  }

  static async addReply(
    ticketIdOrMongoId: string,
    userId: string | undefined,
    userName: string,
    role: string | undefined,
    data: AddReplyInput
  ) {
    const ticket = await this.getTicketById(ticketIdOrMongoId, userId, role);

    const isAdmin = role === 'admin';
    const senderName = await this.resolveSenderName(userId, userName, isAdmin, ticket.name);

    ticket.responses.push({
      sender: userId ? new Types.ObjectId(userId) : undefined,
      senderType: isAdmin ? 'admin' : 'user',
      senderRole: role || (isAdmin ? 'admin' : 'user'),
      senderName,
      message: data.message,
      attachments: data.attachments || [],
      createdAt: new Date(),
    });

    if (isAdmin && ticket.status === 'open') {
      ticket.status = 'in_progress';
    } else if (!isAdmin && (ticket.status === 'resolved' || ticket.status === 'closed')) {
      ticket.status = 'open';
    }

    await ticket.save();

    if (isAdmin && ticket.email) {
      const emailData = getTicketReplyEmail({
        recipientName: ticket.name,
        ticketId: ticket.ticketId,
        subject: ticket.subject,
        senderName: senderName,
        replyMessage: data.message,
      });

      sendEmail({
        to: ticket.email,
        subject: emailData.subject,
        text: emailData.text,
        html: emailData.html,
      }).catch(() => {});
    }


    return ticket;
  }

  static async escalateTicket(
    ticketIdOrMongoId: string,
    userId: string | undefined,
    userName: string,
    role: string | undefined,
    data: EscalateTicketInput
  ) {
    const ticket = await this.getTicketById(ticketIdOrMongoId, userId, role);

    ticket.isEscalated = true;
    ticket.escalationLevel = data.level || (ticket.escalationLevel ? Math.min(3, ticket.escalationLevel + 1) : 1);
    ticket.escalatedAt = new Date();
    ticket.escalationReason = data.reason;
    ticket.priority = 'urgent';

    // Recalculate SLA due time with urgent threshold (2 hours)
    ticket.slaDueAt = new Date(Date.now() + 2 * 60 * 60 * 1000);

    const isAdmin = role === 'admin';
    const senderName = await this.resolveSenderName(userId, userName, isAdmin, ticket.name);

    ticket.responses.push({
      sender: userId ? new Types.ObjectId(userId) : undefined,
      senderType: isAdmin ? 'admin' : 'user',
      senderName,
      message: `[ESCALATION - Level ${ticket.escalationLevel}] ${data.reason}`,
      attachments: [],
      createdAt: new Date(),
    });

    await ticket.save();
    return ticket;
  }

  static async getSlaBreachedTickets(query: TicketQueryInput) {
    const page = query.page || 1;
    const limit = query.limit || 10;
    const skip = (page - 1) * limit;

    const filter: Record<string, any> = {
      status: { $in: ['open', 'in_progress'] },
      slaDueAt: { $lt: new Date() },
    };

    const [tickets, total] = await Promise.all([
      SupportTicket.find(filter).sort({ slaDueAt: 1 }).skip(skip).limit(limit).lean(),
      SupportTicket.countDocuments(filter),
    ]);

    return {
      tickets,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  static async updateTicketStatus(
    ticketIdOrMongoId: string,
    userId: string | undefined,
    role: string | undefined,
    data: UpdateTicketStatusInput
  ) {
    if (role !== 'admin' && role !== 'agent') {
      throw new AppError('Only support staff and administrators can update ticket status', 403);
    }

    const ticket = await this.getTicketById(ticketIdOrMongoId, userId, role);
    ticket.status = data.status;
    await ticket.save();
    return ticket;
  }

  static async getAllTickets(query: TicketQueryInput) {
    const page = query.page || 1;
    const limit = query.limit || 10;
    const skip = (page - 1) * limit;

    const filter: Record<string, any> = {};
    if (query.status) filter.status = query.status;
    if (query.category) filter.category = query.category;
    if (query.priority) filter.priority = query.priority;
    const roleFilter = (query as any).role || (query as any).userRole;
    if (roleFilter) filter.userRole = roleFilter;
    if (query.search) {
      const regex = createSafeSearchRegExp(query.search.trim());
      filter.$or = [
        { ticketId: regex },
        { subject: regex },
        { email: regex },
        { name: regex },
      ];
    }

    const [tickets, total] = await Promise.all([
      SupportTicket.find(filter)
        .populate('user', 'name email role avatar customId')
        .sort({ updatedAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      SupportTicket.countDocuments(filter),
    ]);

    return {
      tickets,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
}
