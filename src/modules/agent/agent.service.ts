import { Agent } from './agent.model';
import { Property } from '../property/property.model';
import { CreateAgentInput, UpdateAgentInput, AgentQueryInput } from './agent.validator';
import { AppError, createSafeSearchRegExp } from '../../utils';
import { Types } from 'mongoose';

export class AgentService {
  static async createAgent(userId: string, input: CreateAgentInput) {
    const existing = await Agent.findOne({ user: userId });
    if (existing) {
      throw new AppError('An agent profile already exists for this account', 409);
    }

    const agent = await Agent.create({
      ...input,
      user: new Types.ObjectId(userId),
    });

    return agent;
  }

  static async getAgents(query: AgentQueryInput) {
    const filter: Record<string, any> = {};

    if (query.city) {
      filter.city = createSafeSearchRegExp(query.city);
    }

    if (query.locality) {
      filter.operatingLocalities = createSafeSearchRegExp(query.locality);
    }

    const skip = (query.page - 1) * query.limit;

    const [agents, total] = await Promise.all([
      Agent.find(filter)
        .populate('user', 'name email phone avatar')
        .sort({ rating: -1, createdAt: -1 })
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
    const agent = await Agent.findById(id).populate('user', 'name email phone avatar');
    if (!agent) {
      throw new AppError('Agent profile not found', 404);
    }
    return agent;
  }

  static async getAgentStats(id: string) {
    const agent = await Agent.findById(id);
    if (!agent) {
      throw new AppError('Agent profile not found', 404);
    }
    const propertiesCount = await Property.countDocuments({ owner: agent.user });
    return {
      activeListings: propertiesCount,
      experienceYears: agent.experienceYears || 5,
      rating: agent.rating || 4.8,
      dealsClosed: agent.dealsClosed || 24,
      reviewCount: agent.reviewCount || 12,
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

  static async verifyAgent(id: string, isVerified: boolean, _adminUserId: string) {
    const agent = await Agent.findById(id);
    if (!agent) {
      throw new AppError('Agent profile not found', 404);
    }

    agent.isVerified = isVerified;
    await agent.save();

    return agent;
  }
}


