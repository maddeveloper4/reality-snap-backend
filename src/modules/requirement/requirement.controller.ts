import { Request, Response } from 'express';
import { Requirement } from './requirement.model';
import { AppError } from '../../utils/app-error.utils';
import { CreateRequirementInput, UpdateRequirementInput, RequirementQueryInput } from './requirement.validator';
import { Conversation, Message } from '../chat/chat.model';

export const createRequirement = async (req: Request<{}, {}, CreateRequirementInput>, res: Response) => {
  const requirement = await Requirement.create({
    ...req.body,
    user: (req as any).user?.id || undefined,
  });

  res.status(201).json({
    status: 'success',
    data: requirement,
  });
};

export const getRequirements = async (req: Request<{}, {}, {}, RequirementQueryInput>, res: Response) => {
  const { page, limit, purpose, propertyType, city, locality, minBudget, maxBudget, bedrooms, status } = req.query;
  const skip = (page - 1) * limit;

  const query: any = {};
  if (status) query.status = status;
  if (purpose) query.purpose = purpose;
  if (propertyType) query.propertyType = propertyType;
  if (city) query.city = city;
  if (locality) query.localities = { $in: [locality] };
  if (minBudget) query.budgetMin = { $gte: minBudget };
  if (maxBudget) query.budgetMax = { $lte: maxBudget };
  if (bedrooms) query.bedrooms = bedrooms;

  const requirements = await Requirement.find(query)
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .populate('user', 'name email phone avatar');

  const total = await Requirement.countDocuments(query);

  res.status(200).json({
    status: 'success',
    results: requirements.length,
    data: {
      requirements,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  });
};

export const getMyRequirements = async (req: Request<{}, {}, {}, { page?: number; limit?: number }>, res: Response) => {
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 10;
  const skip = (page - 1) * limit;

  const requirements = await Requirement.find({ user: req.user?.id })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .populate('user', 'name email phone avatar');

  const total = await Requirement.countDocuments({ user: req.user?.id });

  res.status(200).json({
    status: 'success',
    data: {
      requirements,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
};

export const updateRequirement = async (req: Request, res: Response) => {
  const requirement = await Requirement.findOneAndUpdate(
    { _id: req.params.id, user: req.user?.id },
    req.body,
    { new: true, runValidators: true }
  );

  if (!requirement) {
    throw new AppError('Requirement not found or you do not have permission', 404);
  }

  res.status(200).json({
    status: 'success',
    data: requirement,
  });
};

export const deleteRequirement = async (req: Request, res: Response) => {
  const requirement = await Requirement.findOneAndDelete({ _id: req.params.id, user: req.user?.id });

  if (!requirement) {
    throw new AppError('Requirement not found or you do not have permission', 404);
  }

  res.status(204).json({
    status: 'success',
    data: null,
  });
};

export const pitchRequirement = async (req: Request, res: Response) => {
  const requirement = await Requirement.findById(req.params.id).populate('user');
  if (!requirement) throw new AppError('Requirement not found', 404);
  if (requirement.user && (requirement.user as any)._id?.toString() === req.user?.id?.toString()) {
    throw new AppError('Cannot pitch to your own requirement', 400);
  }

  // Create a chat conversation if registered user
  let conversationId: any = null;
  if (requirement.user) {
    let conversation = await Conversation.findOne({
      participants: { $all: [req.user?.id, (requirement.user as any)._id] },
      relatedProperty: req.body.propertyId || undefined
    });

    if (!conversation) {
      conversation = await Conversation.create({
        participants: [req.user?.id, (requirement.user as any)._id],
        relatedProperty: req.body.propertyId || undefined
      });
    }

    const pitchMessage = requirement.purpose === 'sell'
      ? `Regarding your listing/requirement to sell a ${requirement.propertyType} in ${requirement.city}: ${req.body.message}`
      : `I saw your requirement for a ${requirement.propertyType} in ${requirement.city}. ${req.body.message}`;
    const message = await Message.create({
      conversation: conversation._id,
      sender: req.user?.id,
      content: pitchMessage,
    });

    conversation.lastMessage = message._id as any;
    conversation.updatedAt = new Date();
    await conversation.save();
    conversationId = conversation._id;
  }

  requirement.pitchCount = (requirement.pitchCount || 0) + 1;
  await requirement.save();

  res.status(200).json({
    status: 'success',
    message: requirement.user ? 'Pitch sent via chat' : 'Pitch recorded for buyer inquiry',
    data: { conversation: conversationId }
  });
};
