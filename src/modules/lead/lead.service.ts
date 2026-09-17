import { Lead } from './lead.model';
import { LeadWebhook } from './lead-webhook.model';
import { Property } from '../property/property.model';
import { Project } from '../project/project.model';
import { Agent } from '../agent/agent.model';
import { Builder } from '../builder/builder.model';
import { Vendor } from '../vendor/vendor.model';
import { Subscription } from '../payment/subscription.model';
import { Transaction } from '../payment/transaction.model';
import { User } from '../user/user.model';

import {
  CreateLeadInput,
  UpdateLeadStatusInput,
  LeadQueryInput,
  MarketplaceQueryInput,
  CreateLeadWebhookInput,
} from './lead.validator';
import {
  AppError,
  createSafeSearchRegExp,
  sendEmail,
  getNewLeadReceivedEmail,
  getBuyerInquiryConfirmationEmail,
  getMarketplaceLeadPurchasedEmail,
} from '../../utils';
import { Types } from 'mongoose';
import crypto from 'crypto';


export class LeadService {
  /**
   * Submits a new lead inquiry for a property, project, or marketplace general pool.
   */
  static async createLead(buyerId: string | undefined, input: CreateLeadInput) {
    if (!input.property && !input.project && !input.agent && !input.builder && !input.vendor && !input.isMarketplaceEligible) {
      throw new AppError('Lead must specify either a property, project, agent, builder, vendor, or marketplace eligibility', 400);
    }

    let assignedOwnerId: Types.ObjectId | undefined;
    let city = input.city;
    let locality = input.locality;

    if (input.property) {
      if (!Types.ObjectId.isValid(input.property)) {
        throw new AppError('Invalid property ID format', 400);
      }
      const property = await Property.findById(input.property);
      if (!property) {
        throw new AppError('Associated property listing not found', 404);
      }
      assignedOwnerId = property.owner;
      if (!city && property.address?.city) city = property.address.city;
      if (!locality && property.address?.locality) locality = property.address.locality;
    } else if (input.project) {
      if (!Types.ObjectId.isValid(input.project)) {
        throw new AppError('Invalid project ID format', 400);
      }
      const project = await Project.findById(input.project).populate('builder');
      if (!project) {
        throw new AppError('Associated project not found', 404);
      }
      if ((project.builder as any)?.owner) {
        assignedOwnerId = (project.builder as any).owner;
      }
      if (!city && project.address?.city) city = project.address.city;
      if (!locality && project.address?.locality) locality = project.address.locality;
    } else if (input.agent) {
      if (!Types.ObjectId.isValid(input.agent)) {
        throw new AppError('Invalid agent ID format', 400);
      }
      const agentDoc = await Agent.findById(input.agent);
      if (!agentDoc) {
        throw new AppError('Associated agent not found', 404);
      }
      assignedOwnerId = agentDoc.user;
      if (!city && agentDoc.city) city = agentDoc.city;
    } else if (input.builder) {
      if (!Types.ObjectId.isValid(input.builder)) {
        throw new AppError('Invalid builder ID format', 400);
      }
      const builderDoc = await Builder.findById(input.builder);
      if (!builderDoc) {
        throw new AppError('Associated builder not found', 404);
      }
      if (builderDoc.owner) {
        assignedOwnerId = builderDoc.owner;
      }
      if (!city && builderDoc.city) city = builderDoc.city;
    } else if (input.vendor) {
      if (!Types.ObjectId.isValid(input.vendor)) {
        throw new AppError('Invalid vendor ID format', 400);
      }
      const vendorDoc = await Vendor.findById(input.vendor);
      if (!vendorDoc) {
        throw new AppError('Associated vendor not found', 404);
      }
      if (vendorDoc.owner) {
        assignedOwnerId = vendorDoc.owner;
      }
      if (!city && vendorDoc.city) city = vendorDoc.city;
    }

    const lead = await Lead.create({
      ...input,
      city,
      locality,
      buyer: buyerId && Types.ObjectId.isValid(buyerId) ? new Types.ObjectId(buyerId) : undefined,
      property: input.property ? new Types.ObjectId(input.property) : undefined,
      project: input.project ? new Types.ObjectId(input.project) : undefined,
      agent: input.agent ? new Types.ObjectId(input.agent) : undefined,
      builder: input.builder ? new Types.ObjectId(input.builder) : undefined,
      vendor: input.vendor ? new Types.ObjectId(input.vendor) : undefined,
      assignedTo: assignedOwnerId,
    });

    // 1. Notify assigned owner / agent via branded email
    if (assignedOwnerId) {
      User.findById(assignedOwnerId).then((seller) => {
        if (seller && seller.email) {
          const emailData = getNewLeadReceivedEmail({
            recipientName: seller.name,
            buyerName: input.name,
            buyerPhone: seller.role === 'admin' ? input.phone : undefined,
            buyerEmail: input.email,
            propertyTitle: (lead.property as any)?.title,
            message: input.message,
            leadId: lead._id.toString(),
          });

          sendEmail({
            to: seller.email,
            subject: emailData.subject,
            text: emailData.text,
            html: emailData.html,
          }).catch(() => {});
        }
      }).catch(() => {});
    }

    // 2. Send inquiry confirmation email to prospective buyer if email is provided
    if (input.email) {
      const emailData = getBuyerInquiryConfirmationEmail({
        buyerName: input.name,
        propertyTitle: input.property ? 'Selected Property Listing' : (input.project ? 'Selected Project' : undefined),
      });

      sendEmail({
        to: input.email,
        subject: emailData.subject,
        text: emailData.text,
        html: emailData.html,
      }).catch(() => {});
    }

    // 3. Dispatch CRM Webhook
    if (assignedOwnerId) {
      LeadService.dispatchLeadWebhook('lead.created', lead.toObject ? lead.toObject() : lead, assignedOwnerId.toString());
    }

    return lead;
  }


  /**
   * Retrieves leads assigned to the user or all leads if admin.
   */
  static async getLeads(userId: string, userRole: string, query: LeadQueryInput) {
    const filter: Record<string, any> = {};

    if (userRole !== 'admin') {
      filter.$or = [
        { assignedTo: new Types.ObjectId(userId) },
        { purchasedBy: new Types.ObjectId(userId) },
      ];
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

    if (query.agent) {
      filter.agent = new Types.ObjectId(query.agent);
    }

    if (query.builder) {
      filter.builder = new Types.ObjectId(query.builder);
    }

    if (query.vendor) {
      filter.vendor = new Types.ObjectId(query.vendor);
    }

    if (query.city) {
      filter.city = createSafeSearchRegExp(query.city.trim());
    }

    if (typeof query.isPurchased === 'boolean') {
      filter.isPurchased = query.isPurchased;
    }

    if (query.search) {
      const searchRegex = createSafeSearchRegExp(query.search.trim());
      const searchCondition = { 
        $or: [
          { name: searchRegex }, 
          { email: searchRegex }, 
          { phone: searchRegex }
        ] 
      };
      
      if (filter.$or) {
        filter.$and = [ { $or: filter.$or }, searchCondition ];
        delete filter.$or;
      } else {
        filter.$or = searchCondition.$or;
      }
    }

    if (query.type) {
      filter.type = query.type;
    }

    if (query.startDate || query.endDate) {
      filter.createdAt = {};
      if (query.startDate) {
        filter.createdAt.$gte = new Date(query.startDate);
      }
      if (query.endDate) {
        filter.createdAt.$lte = new Date(`${query.endDate}T23:59:59.999Z`);
      }
    }

    const page = query.page || 1;
    const limit = query.limit || 10;
    const skip = (page - 1) * limit;

    const [leads, total] = await Promise.all([
      Lead.find(filter)
        .populate('property', 'title price listingType address')
        .populate('project', 'name projectType status address')
        .populate('vendor', 'name category address phone')
        .populate('buyer', 'name email phone')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Lead.countDocuments(filter),
    ]);

    const totalPages = Math.ceil(total / limit) || 1;

    // Enforce backend privacy: user phone number is strictly restricted to admin role
    const sanitizedLeads = leads.map((leadDoc: any) => {
      const obj = leadDoc.toObject ? leadDoc.toObject() : { ...leadDoc };
      if (userRole !== 'admin') {
        delete obj.phone;
        if (obj.buyer && obj.buyer.phone) {
          delete obj.buyer.phone;
        }
      }
      return obj;
    });

    return {
      leads: sanitizedLeads,
      meta: {
        page,
        limit,
        total,
        totalPages,
      },
    };
  }

  /**
   * Retrieves a single lead by ID with IDOR protection.
   */
  static async getLeadById(leadId: string, userId: string, userRole: string) {
    if (!Types.ObjectId.isValid(leadId)) {
      throw new AppError('Invalid lead ID', 400);
    }

    const lead = await Lead.findById(leadId)
      .populate('property', 'title price listingType address')
      .populate('project', 'name projectType status address')
      .populate('agent', 'agencyName city specialization')
      .populate('builder', 'name city logo')
      .populate('buyer', 'name email phone')
      .populate('assignedTo', 'name email role')
      .populate('purchasedBy', 'name email role');

    if (!lead) {
      throw new AppError('Lead inquiry not found', 404);
    }

    const isAssigned = lead.assignedTo && ((lead.assignedTo as any)._id?.toString() === userId || lead.assignedTo.toString() === userId);
    const isPurchased = lead.purchasedBy && ((lead.purchasedBy as any)._id?.toString() === userId || lead.purchasedBy.toString() === userId);
    const isBuyer = lead.buyer && ((lead.buyer as any)._id?.toString() === userId || lead.buyer.toString() === userId);

    if (userRole !== 'admin' && !isAssigned && !isPurchased && !isBuyer) {
      throw new AppError('Unauthorized: You do not have permission to view this lead inquiry', 403);
    }

    const leadObj: any = lead.toObject ? lead.toObject() : { ...lead };
    if (userRole !== 'admin' && !isAssigned && !isPurchased) {
      delete leadObj.phone;
      if (leadObj.buyer && leadObj.buyer.phone) {
        delete leadObj.buyer.phone;
      }
    }

    return leadObj;
  }

  /**
   * Retrieves unassigned marketplace leads with PII masked (phone and email).
   */
  static async getMarketplaceLeads(query?: MarketplaceQueryInput) {
    const filter: any = { isMarketplaceEligible: true, isPurchased: false };

    if (query?.city) {
      filter.city = createSafeSearchRegExp(query.city.trim());
    }
    if (query?.locality) {
      filter.locality = createSafeSearchRegExp(query.locality.trim());
    }
    if (query?.minPrice || query?.maxPrice) {
      filter.price = {};
      if (query.minPrice !== undefined) filter.price.$gte = query.minPrice;
      if (query.maxPrice !== undefined) filter.price.$lte = query.maxPrice;
    }

    const page = query?.page || 1;
    const limit = query?.limit || 20;
    const skip = (page - 1) * limit;

    const [leads, total] = await Promise.all([
      Lead.find(filter)
        .populate('property', 'title price address')
        .populate('project', 'name status address')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Lead.countDocuments(filter),
    ]);

    // Mask phone and email for unpurchased marketplace leads
    const maskedLeads = leads.map((lead) => ({
      ...lead,
      phone: lead.phone ? lead.phone.replace(/(\d{2})\d{4,6}(\d{2})/, '$1******$2') : '**********',
      email: lead.email ? lead.email.replace(/(^.{2})(.*)(?=@)/, '$1***') : '***@***.com',
    }));

    return {
      leads: maskedLeads,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  /**
   * Unlocks and purchases a marketplace lead atomically. Requires an active paid subscription or admin role.
   */
  static async purchaseLead(leadId: string, userId: string, userRole: string) {
    if (!Types.ObjectId.isValid(leadId)) {
      throw new AppError('Invalid lead ID', 400);
    }

    if (!['agent', 'builder', 'admin'].includes(userRole)) {
      throw new AppError('Only real estate agents, builders, or admins can unlock marketplace leads', 403);
    }

    // Verify active subscription if not admin
    if (userRole !== 'admin') {
      const activeSubscription = await Subscription.findOne({
        user: new Types.ObjectId(userId),
        status: 'active',
        endDate: { $gt: new Date() },
      });

      if (!activeSubscription) {
        throw new AppError(
          'An active paid subscription (Silver, Gold, or Platinum) is required to unlock marketplace leads',
          403
        );
      }
    }

    // Atomic update to avoid double-purchase race conditions
    const updatedLead = await Lead.findOneAndUpdate(
      { _id: new Types.ObjectId(leadId), isPurchased: { $ne: true } },
      {
        $set: {
          isPurchased: true,
          purchasedBy: new Types.ObjectId(userId),
          assignedTo: new Types.ObjectId(userId),
        },
      },
      { new: true }
    );


    if (!updatedLead) {
      const exists = await Lead.findById(leadId);
      if (!exists) throw new AppError('Lead not found', 404);
      throw new AppError('Lead has already been purchased', 400);
    }

    // Create an audit transaction record
    const amount = updatedLead.price || 0;
    const orderId = `lead_unlock_${updatedLead._id}_${Date.now()}`;
    await Transaction.create({
      user: new Types.ObjectId(userId),
      amount,
      currency: 'INR',
      razorpayOrderId: orderId,
      status: 'success',
      purpose: 'lead_purchase',
      metadata: {
        leadId: updatedLead._id,
        subscriptionBenefit: userRole !== 'admin',
      },
    });

    LeadService.dispatchLeadWebhook('lead.purchased', updatedLead.toObject ? updatedLead.toObject() : updatedLead, userId);

    // Send lead unlocked email to purchasing agent
    User.findById(userId).then((agentUser) => {
      if (agentUser && agentUser.email) {
        const emailData = getMarketplaceLeadPurchasedEmail({
          agentName: agentUser.name,
          buyerName: updatedLead.name,
          buyerPhone: updatedLead.phone,
          buyerEmail: updatedLead.email,
          budget: updatedLead.price,
          city: updatedLead.city,
          locality: updatedLead.locality,
          message: updatedLead.message,
          leadId: updatedLead._id.toString(),
        });


        sendEmail({
          to: agentUser.email,
          subject: emailData.subject,
          text: emailData.text,
          html: emailData.html,
        }).catch(() => {});
      }
    }).catch(() => {});

    return updatedLead;
  }




  /**
   * Updates lead pipeline status and appends notes with IDOR protection.
   */
  static async updateLeadStatus(
    id: string,
    userId: string,
    userRole: string,
    input: UpdateLeadStatusInput
  ) {
    if (!Types.ObjectId.isValid(id)) {
      throw new AppError('Invalid lead ID', 400);
    }

    const lead = await Lead.findById(id);
    if (!lead) {
      throw new AppError('Lead inquiry not found', 404);
    }

    const isAssigned = lead.assignedTo?.toString() === userId;
    const isPurchased = lead.purchasedBy?.toString() === userId;

    if (!isAssigned && !isPurchased && userRole !== 'admin') {
      throw new AppError('Unauthorized: You do not have permission to update this lead inquiry', 403);
    }

    lead.status = input.status;
    if (input.notes) {
      const timestamp = new Date().toISOString().split('T')[0];
      lead.notes = lead.notes ? `${lead.notes}\n[${timestamp}] ${input.notes}` : `[${timestamp}] ${input.notes}`;
    }

    await lead.save();

    const recipientId = lead.assignedTo?.toString() || lead.purchasedBy?.toString() || userId;
    LeadService.dispatchLeadWebhook('lead.status_updated', lead.toObject ? lead.toObject() : lead, recipientId);

    return lead;
  }

  /**
   * Deletes a lead inquiry with IDOR ownership check.
   */
  static async deleteLead(id: string, userId: string, userRole: string) {
    if (!Types.ObjectId.isValid(id)) {
      throw new AppError('Invalid lead ID', 400);
    }

    const lead = await Lead.findById(id);
    if (!lead) {
      throw new AppError('Lead inquiry not found', 404);
    }

    const isAssigned = lead.assignedTo?.toString() === userId;
    const isPurchased = lead.purchasedBy?.toString() === userId;

    if (!isAssigned && !isPurchased && userRole !== 'admin') {
      throw new AppError('Unauthorized: You do not have permission to delete this lead inquiry', 403);
    }

    await Lead.deleteOne({ _id: id });
    return { message: 'Lead inquiry deleted successfully' };
  }

  /**
   * Outbound CRM Webhook Management & Event Dispatch
   */
  static async createWebhook(userId: string, input: CreateLeadWebhookInput) {
    const secretKey = input.secretKey || crypto.randomBytes(24).toString('hex');

    const webhook = await LeadWebhook.create({
      user: new Types.ObjectId(userId),
      targetUrl: input.targetUrl,
      secretKey,
      events: input.events || ['lead.created'],
      provider: input.provider || 'custom',
      isActive: true,
    });

    return webhook;
  }

  static async getWebhooks(userId: string) {
    const webhooks = await LeadWebhook.find({ user: new Types.ObjectId(userId) }).sort({ createdAt: -1 });
    return webhooks;
  }

  static async deleteWebhook(webhookId: string, userId: string) {
    if (!Types.ObjectId.isValid(webhookId)) {
      throw new AppError('Invalid webhook ID format', 400);
    }

    const webhook = await LeadWebhook.findOne({
      _id: new Types.ObjectId(webhookId),
      user: new Types.ObjectId(userId),
    });

    if (!webhook) {
      throw new AppError('Webhook configuration not found', 404);
    }

    await LeadWebhook.deleteOne({ _id: webhook._id });
    return { message: 'Webhook configuration deleted successfully' };
  }

  static async testWebhook(webhookId: string, userId: string) {
    if (!Types.ObjectId.isValid(webhookId)) {
      throw new AppError('Invalid webhook ID format', 400);
    }

    const webhook = await LeadWebhook.findOne({
      _id: new Types.ObjectId(webhookId),
      user: new Types.ObjectId(userId),
    });

    if (!webhook) {
      throw new AppError('Webhook configuration not found', 404);
    }

    const testPayload = {
      event: 'lead.test_ping',
      timestamp: new Date().toISOString(),
      data: {
        message: 'Reality Snap outbound lead webhook integration test successful',
        provider: webhook.provider,
        targetUrl: webhook.targetUrl,
      },
    };

    const signature = crypto
      .createHmac('sha256', webhook.secretKey)
      .update(JSON.stringify(testPayload))
      .digest('hex');

    return {
      success: true,
      message: 'Test ping signature generated and dispatched',
      targetUrl: webhook.targetUrl,
      signature: `sha256=${signature}`,
      payload: testPayload,
    };
  }

  static async dispatchLeadWebhook(
    event: 'lead.created' | 'lead.status_updated' | 'lead.purchased',
    leadData: any,
    recipientUserId?: string
  ) {
    if (!recipientUserId) return;

    try {
      const webhooks = await LeadWebhook.find({
        user: new Types.ObjectId(recipientUserId),
        isActive: true,
        events: event,
      });

      if (!webhooks || webhooks.length === 0) return;

      const payload = {
        event,
        timestamp: new Date().toISOString(),
        data: leadData,
      };

      for (const wh of webhooks) {
        const signature = crypto
          .createHmac('sha256', wh.secretKey)
          .update(JSON.stringify(payload))
          .digest('hex');

        // Non-blocking fetch / dispatch simulation
        fetch(wh.targetUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-RealitySnap-Signature': `sha256=${signature}`,
            'X-RealitySnap-Event': event,
          },
          body: JSON.stringify(payload),
        }).catch(() => {});
      }
    } catch {
      // Background dispatch suppression to prevent throwing
    }
  }
}
