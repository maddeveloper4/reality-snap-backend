import { Lead } from './lead.model';
import { Property } from '../property/property.model';
import { CreateLeadInput, UpdateLeadStatusInput, LeadQueryInput } from './lead.validator';
import { AppError } from '../../utils';
import { Types } from 'mongoose';

export class LeadService {
  static async createLead(buyerId: string | undefined, input: CreateLeadInput) {
    if (!input.property && !input.project) {
      throw new AppError('Lead must specify either a property or a project ID', 400);
    }

    let assignedOwnerId: Types.ObjectId | undefined;

    if (input.property) {
      const property = await Property.findById(input.property);
      if (!property) {
        throw new AppError('Associated property listing not found', 404);
      }
      assignedOwnerId = property.owner;
    }

    const lead = await Lead.create({
      ...input,
      buyer: buyerId ? new Types.ObjectId(buyerId) : undefined,
      property: input.property ? new Types.ObjectId(input.property) : undefined,
      project: input.project ? new Types.ObjectId(input.project) : undefined,
      assignedTo: assignedOwnerId,
    });

    return lead;
  }

  static async getLeads(userId: string, userRole: string, query: LeadQueryInput) {
    const filter: Record<string, any> = {};

    if (userRole !== 'admin') {
      filter.assignedTo = new Types.ObjectId(userId);
    }

    if (query.status) {
      filter.status = query.status;
    }

    if (query.property) {
      filter.property = new Types.ObjectId(query.property);
    }

    if (query.project) {
      filter.project = new Types.ObjectId(query.project);
    }

    const skip = (query.page - 1) * query.limit;

    const [leads, total] = await Promise.all([
      Lead.find(filter)
        .populate('property', 'title price listingType address')
        .populate('project', 'name projectType status address')
        .populate('buyer', 'name email phone')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(query.limit),
      Lead.countDocuments(filter),
    ]);

    const totalPages = Math.ceil(total / query.limit);

    return {
      leads,
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages,
      },
    };
  }

  static async updateLeadStatus(id: string, userId: string, userRole: string, input: UpdateLeadStatusInput) {
    const lead = await Lead.findById(id);
    if (!lead) {
      throw new AppError('Lead inquiry not found', 404);
    }

    if (lead.assignedTo?.toString() !== userId && userRole !== 'admin') {
      throw new AppError('Unauthorized to update this lead inquiry', 403);
    }

    lead.status = input.status;
    if (input.notes) {
      lead.notes = lead.notes ? `${lead.notes}\n${input.notes}` : input.notes;
    }

    await lead.save();
    return lead;
  }
}
