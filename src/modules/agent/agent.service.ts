import { Agent } from './agent.model';
import { Property } from '../property/property.model';
import { User } from '../user/user.model';
import { CreateAgentInput, UpdateAgentInput, AgentQueryInput, AgentPropertiesQueryInput, AgentPortfolioItemInput } from './agent.validator';
import { AppError, createSafeSearchRegExp, sendEmail, getAgentApprovedEmail, getAgentRejectedEmail } from '../../utils';
import { Types } from 'mongoose';

export class AgentService {
  static async createAgent(userId: string, input: CreateAgentInput) {
    const existing = await Agent.findOne({ user: userId });
    if (existing) {
      throw new AppError('An agent profile already exists for this account', 409);
    }

    const operatingLocalities =
      input.operatingLocalities && input.operatingLocalities.length > 0
        ? input.operatingLocalities
        : input.serviceAreas || [];

    const serviceAreas =
      input.serviceAreas && input.serviceAreas.length > 0
        ? input.serviceAreas
        : operatingLocalities;

    const agent = await Agent.create({
      ...input,
      operatingLocalities,
      serviceAreas,
      user: new Types.ObjectId(userId),
    });

    return agent;
  }

  static async getAgents(query: AgentQueryInput) {
    const filter: Record<string, any> = {};

    const userTarget = (query as any).user || (query as any).userId;
    if (userTarget) {
      filter.user = userTarget;
    }

    if (query.city) {
      filter.city = createSafeSearchRegExp(query.city);
    }

    if (query.locality) {
      const localityRegex = createSafeSearchRegExp(query.locality);
      filter.$or = [{ operatingLocalities: localityRegex }, { serviceAreas: localityRegex }];
    }

    if (query.specialization) {
      filter.specialization = createSafeSearchRegExp(query.specialization);
    }

    if (query.search) {
      const searchRegex = createSafeSearchRegExp(query.search);
      const matchingUsers = await User.find({
        $or: [{ name: searchRegex }, { phone: searchRegex }, { email: searchRegex }],
      }).select('_id');
      const userIds = matchingUsers.map((u) => u._id);

      const searchConditions: any[] = [
        { agencyName: searchRegex },
        { city: searchRegex },
        { operatingLocalities: searchRegex },
        { serviceAreas: searchRegex },
        { specialization: searchRegex },
      ];
      if (userIds.length > 0) {
        searchConditions.push({ user: { $in: userIds } });
      }

      if (filter.$or) {
        filter.$and = [{ $or: filter.$or }, { $or: searchConditions }];
        delete filter.$or;
      } else {
        filter.$or = searchConditions;
      }
    }

    let sortOption: Record<string, any> = { rating: -1, createdAt: -1 };
    if (query.sort === 'deals') sortOption = { dealsClosed: -1, createdAt: -1 };
    else if (query.sort === 'experience') sortOption = { experienceYears: -1, createdAt: -1 };
    else if (query.sort === 'newest') sortOption = { createdAt: -1 };

    const skip = (query.page - 1) * query.limit;

    const [agents, total] = await Promise.all([
      Agent.find(filter)
        .populate('user', 'name email phone avatar customId')
        .sort(sortOption)
        .skip(skip)
        .limit(query.limit),
      Agent.countDocuments(filter),
    ]);

    const totalPages = Math.ceil(total / query.limit);

    return {
      agents,
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages,
      },
    };
  }

  static async getAgentById(id: string) {
    const agent = await Agent.findById(id).populate('user', 'name email phone avatar customId');
    if (!agent) {
      throw new AppError('Agent profile not found', 404);
    }
    return agent;
  }

  static async getAgentByUserId(userId: string) {
    const agent = await Agent.findOne({ user: userId }).populate('user', 'name email phone avatar customId');
    if (!agent) {
      throw new AppError('Agent profile not found for this user', 404);
    }
    return agent;
  }

  static async getAgentProperties(
    id: string,
    query: AgentPropertiesQueryInput,
    currentUserId?: string
  ) {
    const agent = await Agent.findById(id);
    if (!agent) {
      throw new AppError('Agent profile not found', 404);
    }

    const filter: Record<string, any> = {
      owner: agent.user,
    };

    if (query.status && query.status !== 'all') {
      filter.status = query.status;
    } else if (!query.status) {
      filter.status = 'available';
    }

    if (query.listingType) {
      filter.listingType = query.listingType;
    }

    const sortOption: Record<string, any> = {};
    switch (query.sort) {
      case 'price_asc':
        sortOption.price = 1;
        break;
      case 'price_desc':
        sortOption.price = -1;
        break;
      case 'views':
        sortOption.views = -1;
        break;
      case 'newest':
      default:
        sortOption.createdAt = -1;
        break;
    }

    const skip = (query.page - 1) * query.limit;

    let savedPropertyIds = new Set<string>();
    if (currentUserId) {
      try {
        const user = await User.findById(currentUserId).select('savedProperties').lean();
        if (user && Array.isArray(user.savedProperties)) {
          savedPropertyIds = new Set(user.savedProperties.map((pid: any) => pid.toString()));
        }
      } catch {
        // ignore lookup error
      }
    }

    const [properties, total] = await Promise.all([
      Property.find(filter)
        .populate('owner', 'name email phone avatar customId')
        .sort(sortOption)
        .skip(skip)
        .limit(query.limit)
        .lean(),
      Property.countDocuments(filter),
    ]);

    const enrichedProperties = properties.map((prop: any) => ({
      ...prop,
      isSaved: savedPropertyIds.has(prop._id.toString()),
    }));

    return {
      properties: enrichedProperties,
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit),
      },
    };
  }

  static async getAgentStats(id: string) {
    const agent = await Agent.findById(id);
    if (!agent) {
      throw new AppError('Agent profile not found', 404);
    }
    const propertiesCount = await Property.countDocuments({ owner: agent.user });
    return {
      activeListings: propertiesCount,
      experienceYears: agent.experienceYears || 0,
      rating: agent.rating || 0,
      dealsClosed: agent.dealsClosed || 0,
      reviewCount: agent.reviewCount || 0,
    };
  }

  static async updateAgent(id: string, userId: string, userRole: string, input: UpdateAgentInput) {
    const agent = await Agent.findById(id);
    if (!agent) {
      throw new AppError('Agent profile not found', 404);
    }

    if (agent.user.toString() !== userId && userRole !== 'admin') {
      throw new AppError('Unauthorized to update this agent profile', 403);
    }

    if (input.serviceAreas && !input.operatingLocalities) {
      input.operatingLocalities = input.serviceAreas;
    } else if (input.operatingLocalities && !input.serviceAreas) {
      input.serviceAreas = input.operatingLocalities;
    }

    Object.assign(agent, input);
    await agent.save();

    return agent;
  }

  static async deleteAgent(id: string, userId: string, userRole: string) {
    const agent = await Agent.findById(id);
    if (!agent) {
      throw new AppError('Agent profile not found', 404);
    }

    if (agent.user.toString() !== userId && userRole !== 'admin') {
      throw new AppError('Unauthorized to delete this agent profile', 403);
    }

    await Agent.deleteOne({ _id: id });
    return { message: 'Agent profile deleted successfully' };
  }

  static async verifyAgent(id: string, isVerified: boolean, _adminUserId: string, reason?: string) {
    const agent = await Agent.findById(id);
    if (!agent) {
      throw new AppError('Agent profile not found', 404);
    }

    agent.isVerified = isVerified;
    await agent.save();

    // Send email notification to the agent if user email exists
    if (agent.user) {
      User.findById(agent.user).then((user) => {
        if (user && user.email) {
          const emailData = isVerified
            ? getAgentApprovedEmail({
                name: user.name,
                agencyName: agent.agencyName,
              })
            : getAgentRejectedEmail({
                name: user.name,
                reason: reason || 'Agent verification criteria not fully met.',
              });

          sendEmail({
            to: user.email,
            subject: emailData.subject,
            text: emailData.text,
            html: emailData.html,
          }).catch(() => {});
        }
      }).catch(() => {});
    }

    return agent;
  }


  // --- Agent Team & Agency Hierarchy Methods ---

  static async getTeamMembers(agentId: string) {
    const agent = await Agent.findById(agentId).populate('parentAgent', 'agencyName teamName user');
    if (!agent) {
      throw new AppError('Agent profile not found', 404);
    }

    return {
      agentId: agent._id,
      agencyName: agent.agencyName,
      teamName: agent.teamName || `${agent.agencyName || 'Agency'} Team`,
      isAgencyLead: agent.isAgencyLead,
      parentAgent: agent.parentAgent,
      teamSize: agent.teamMembers?.length || 0,
      teamMembers: agent.teamMembers || [],
    };
  }

  static async addTeamMember(
    agentId: string,
    userId: string,
    userRole: string,
    input: {
      name: string;
      role?: 'associate' | 'specialist' | 'junior_agent' | 'team_lead' | 'coordinator';
      phone?: string;
      email?: string;
      designation?: string;
      dealsClosed?: number;
    }
  ) {
    const agent = await Agent.findById(agentId);
    if (!agent) {
      throw new AppError('Agent profile not found', 404);
    }

    if (agent.user.toString() !== userId && userRole !== 'admin') {
      throw new AppError('Unauthorized to modify this agent team roster', 403);
    }

    const member = {
      name: input.name.trim(),
      role: input.role || 'associate',
      phone: input.phone?.trim(),
      email: input.email?.trim().toLowerCase(),
      designation: input.designation?.trim(),
      dealsClosed: input.dealsClosed || 0,
      joinedAt: new Date(),
    };

    agent.teamMembers.push(member as any);
    if (!agent.isAgencyLead) {
      agent.isAgencyLead = true;
    }
    await agent.save();

    return {
      message: 'Team member added successfully',
      teamSize: agent.teamMembers.length,
      member: agent.teamMembers[agent.teamMembers.length - 1],
    };
  }

  static async updateTeamMember(
    agentId: string,
    memberId: string,
    userId: string,
    userRole: string,
    input: Partial<{
      name: string;
      role: 'associate' | 'specialist' | 'junior_agent' | 'team_lead' | 'coordinator';
      phone: string;
      email: string;
      designation: string;
      dealsClosed: number;
    }>
  ) {
    const agent = await Agent.findById(agentId);
    if (!agent) {
      throw new AppError('Agent profile not found', 404);
    }

    if (agent.user.toString() !== userId && userRole !== 'admin') {
      throw new AppError('Unauthorized to modify this agent team roster', 403);
    }

    const member = agent.teamMembers.find((m: any) => m._id.toString() === memberId);
    if (!member) {
      throw new AppError('Team member not found', 404);
    }

    Object.assign(member, input);
    await agent.save();

    return {
      message: 'Team member updated successfully',
      member,
    };
  }

  static async removeTeamMember(agentId: string, memberId: string, userId: string, userRole: string) {
    const agent = await Agent.findById(agentId);
    if (!agent) {
      throw new AppError('Agent profile not found', 404);
    }

    if (agent.user.toString() !== userId && userRole !== 'admin') {
      throw new AppError('Unauthorized to modify this agent team roster', 403);
    }

    const initialLength = agent.teamMembers.length;
    agent.teamMembers = agent.teamMembers.filter((m: any) => m._id.toString() !== memberId);

    if (agent.teamMembers.length === initialLength) {
      throw new AppError('Team member not found', 404);
    }

    if (agent.teamMembers.length === 0) {
      agent.isAgencyLead = false;
    }

    await agent.save();

    return {
      message: 'Team member removed successfully',
      teamSize: agent.teamMembers.length,
    };
  }

  static async addPortfolioItem(
    agentId: string,
    userId: string,
    userRole: string,
    input: AgentPortfolioItemInput
  ) {
    const agent = await Agent.findById(agentId);
    if (!agent) throw new AppError('Agent profile not found', 404);

    if (agent.user.toString() !== userId && userRole !== 'admin') {
      throw new AppError('Unauthorized: You can only manage your own agent portfolio', 403);
    }

    const portfolio = agent.portfolio || [];
    const newItem = {
      _id: new Types.ObjectId(),
      ...input,
    };
    portfolio.push(newItem as any);
    agent.portfolio = portfolio as any;
    await agent.save();

    return {
      agentId,
      portfolioItem: newItem,
      message: 'Portfolio item added successfully',
    };
  }

  static async updatePortfolioItem(
    agentId: string,
    portfolioId: string,
    userId: string,
    userRole: string,
    input: Partial<AgentPortfolioItemInput>
  ) {
    const agent = await Agent.findById(agentId);
    if (!agent) throw new AppError('Agent profile not found', 404);

    if (agent.user.toString() !== userId && userRole !== 'admin') {
      throw new AppError('Unauthorized: You can only manage your own agent portfolio', 403);
    }

    const item = agent.portfolio?.find((p) => p._id?.toString() === portfolioId);
    if (!item) throw new AppError('Portfolio item not found', 404);

    Object.assign(item, input);
    await agent.save();

    return {
      agentId,
      portfolioItem: item,
      message: 'Portfolio item updated successfully',
    };
  }

  static async deletePortfolioItem(
    agentId: string,
    portfolioId: string,
    userId: string,
    userRole: string
  ) {
    const agent = await Agent.findById(agentId);
    if (!agent) throw new AppError('Agent profile not found', 404);

    if (agent.user.toString() !== userId && userRole !== 'admin') {
      throw new AppError('Unauthorized: You can only manage your own agent portfolio', 403);
    }

    const idx = agent.portfolio?.findIndex((p) => p._id?.toString() === portfolioId) ?? -1;
    if (idx === -1) throw new AppError('Portfolio item not found', 404);

    agent.portfolio!.splice(idx, 1);
    await agent.save();

    return { message: 'Portfolio item deleted successfully' };
  }

  static calculateAgentProfileCompletion(agent: any): {
    percentage: number;
    breakdown: Record<string, number>;
    missingFields: string[];
  } {
    let score = 0;
    const missing: string[] = [];

    // Basic Profile (Max 40)
    let basic = 0;
    if (agent.agencyName) basic += 10; else missing.push('Agency Name');
    if (agent.description && agent.description.trim().length > 0) basic += 10; else missing.push('Professional Bio');
    if (agent.logo) basic += 10; else missing.push('Profile Photo');
    if (agent.coverImage) basic += 5; else missing.push('Cover Image');
    if (agent.experienceYears !== undefined && agent.experienceYears !== null) basic += 5; else missing.push('Years of Experience');
    score += basic;

    // Locality & Details (Max 40)
    let areas = 0;
    if (agent.city) areas += 10; else missing.push('Operating City');
    if (Array.isArray(agent.serviceAreas) && agent.serviceAreas.some((s: any) => typeof s === 'string' && s.trim().length > 0)) areas += 10; else missing.push('Service Areas');
    if (Array.isArray(agent.languages) && agent.languages.some((s: any) => typeof s === 'string' && s.trim().length > 0)) areas += 10; else missing.push('Languages');
    if (agent.licenseNumber) areas += 10; else missing.push('License Number');
    score += areas;

    // Social & Team (Max 20)
    let showcase = 0;
    if (Array.isArray(agent.teamMembers) && agent.teamMembers.length > 0) showcase += 10; else missing.push('Team Members');
    if (agent.socialLinks && (agent.socialLinks.linkedin || agent.socialLinks.facebook)) showcase += 10; else missing.push('Social Links');
    score += showcase;

    return {
      percentage: Math.min(100, Math.round(score)),
      breakdown: { basicInfo: basic, areasAndDetails: areas, socialAndTeam: showcase },
      missingFields: missing,
    };
  }
}


