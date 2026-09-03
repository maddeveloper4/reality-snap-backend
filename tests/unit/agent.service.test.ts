import { AgentService } from '../../src/modules/agent/agent.service';
import { Agent } from '../../src/modules/agent/agent.model';
import { AppError } from '../../src/utils';
import { Types } from 'mongoose';

jest.mock('../../src/modules/agent/agent.model');

describe('Unit: AgentService', () => {
  const validUserId = new Types.ObjectId().toString();
  const otherUserId = new Types.ObjectId().toString();
  const validAgentId = new Types.ObjectId().toString();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('createAgent', () => {
    it('should throw 409 if agent profile already exists', async () => {
      (Agent.findOne as jest.Mock).mockResolvedValue({ _id: validAgentId });

      await expect(
        AgentService.createAgent(validUserId, { city: 'Hyderabad', operatingLocalities: [] })
      ).rejects.toThrow(AppError);
    });

    it('should create new agent profile', async () => {
      (Agent.findOne as jest.Mock).mockResolvedValue(null);
      (Agent.create as jest.Mock).mockResolvedValue({
        _id: validAgentId,
        user: validUserId,
        city: 'Hyderabad',
      });

      const agent = await AgentService.createAgent(validUserId, {
        city: 'Hyderabad',
        agencyName: 'Prime Properties',
        specialization: 'Commercial Leasing',
        operatingLocalities: ['Gachibowli'],
      });

      expect(agent.city).toBe('Hyderabad');
      expect(Agent.create).toHaveBeenCalledWith(
        expect.objectContaining({
          city: 'Hyderabad',
          agencyName: 'Prime Properties',
          specialization: 'Commercial Leasing',
        })
      );
    });
  });

  describe('deleteAgent', () => {
    it('should throw 404 if agent not found', async () => {
      (Agent.findById as jest.Mock).mockResolvedValue(null);

      await expect(
        AgentService.deleteAgent(validAgentId, validUserId, 'agent')
      ).rejects.toThrow(AppError);
    });

    it('should throw 403 if non-owner and non-admin attempts delete', async () => {
      (Agent.findById as jest.Mock).mockResolvedValue({
        _id: validAgentId,
        user: otherUserId,
      });

      await expect(
        AgentService.deleteAgent(validAgentId, validUserId, 'agent')
      ).rejects.toThrow(AppError);
    });

    it('should delete agent if owner or admin', async () => {
      (Agent.findById as jest.Mock).mockResolvedValue({
        _id: validAgentId,
        user: validUserId,
      });
      (Agent.deleteOne as jest.Mock).mockResolvedValue({ deletedCount: 1 });

      const result = await AgentService.deleteAgent(validAgentId, validUserId, 'agent');
      expect(result.message).toContain('deleted successfully');
      expect(Agent.deleteOne).toHaveBeenCalledWith({ _id: validAgentId });
    });
  });

  describe('verifyAgent', () => {
    it('should toggle verification status', async () => {
      const mockAgent = {
        _id: validAgentId,
        isVerified: false,
        save: jest.fn().mockResolvedValue(true),
      };
      (Agent.findById as jest.Mock).mockResolvedValue(mockAgent);

      const result = await AgentService.verifyAgent(validAgentId, true, 'adminId');
      expect(mockAgent.isVerified).toBe(true);
      expect(mockAgent.save).toHaveBeenCalled();
      expect(result.isVerified).toBe(true);
    });
  });
});
