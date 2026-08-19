import { SupportTicket, TicketStatus } from './support.model';
import { CreateTicketInput, AddReplyInput, UpdateTicketStatusInput, TicketQueryInput } from './support.validator';
import { AppError, createSafeSearchRegExp, sendEmail } from '../../utils';
import { Types } from 'mongoose';

export class SupportService {
  private static generateTicketId(): string {
    const randomNum = Math.floor(10000 + Math.random() * 90000);
    return `TCK-${randomNum}`;
  }

  static async createTicket(userId: string | undefined, data: CreateTicketInput) {
    const ticketId = this.generateTicketId();

    const ticket = await SupportTicket.create({
      ticketId,
      user: userId ? new Types.ObjectId(userId) : undefined,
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
    });

    if (ticket.email) {
      sendEmail({
        to: ticket.email,
        subject: `Support Ticket Received [${ticketId}]: ${ticket.subject}`,
        text: `Hello ${ticket.name || 'Customer'},\n\nWe have received your support request #${ticketId}.\nOur customer support team will review your ticket and reply shortly.\n\nSummary:\n"${ticket.message}"`,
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
    ticket.responses.push({
      sender: userId ? new Types.ObjectId(userId) : undefined,
      senderType: isAdmin ? 'admin' : 'user',
      senderName: userName || (isAdmin ? 'Support Staff' : 'Customer'),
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
      sendEmail({
        to: ticket.email,
        subject: `Update on Support Ticket [${ticket.ticketId}]: ${ticket.subject}`,
        text: `Hello ${ticket.name || 'Customer'},\n\nA support team member has replied to your ticket #${ticket.ticketId}:\n\n"${data.message}"\n\nYou can view and reply to this ticket directly from your Reality Snap dashboard.`,
      }).catch(() => {});
    }

    return ticket;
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
}
