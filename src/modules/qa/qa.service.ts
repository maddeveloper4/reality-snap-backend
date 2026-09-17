import { Types } from 'mongoose';
import { Question, IQuestionDocument, IAnswer, QATargetType } from './qa.model';
import { Builder } from '../builder/builder.model';
import { Agent } from '../agent/agent.model';
import { Project } from '../project/project.model';
import { Property } from '../property/property.model';
import { User } from '../user/user.model';
import { NotificationService } from '../notification/notification.service';
import {
  CreateQuestionInput,
  UpdateQuestionInput,
  QuestionQueryInput,
  CreateAnswerInput,
  UpdateAnswerInput,
} from './qa.validator';
import {
  AppError,
  createSafeSearchRegExp,
  cacheInvalidateNamespace,
  sendEmail,
  getNewQuestionReceivedEmail,
  getQuestionAnsweredEmail,
} from '../../utils';
import { logger } from '../../config/logger.config';

export class QAService {
  /**
   * Helper to verify target existence and fetch target entity details
   */
  private static async getTargetEntity(targetType: QATargetType, targetId: Types.ObjectId) {
    if (targetType === 'builder') {
      const builder = await Builder.findById(targetId).populate('owner', 'name email');
      if (!builder) throw new AppError('Builder not found', 404);
      return {
        entity: builder,
        name: builder.name,
        ownerUserId: builder.owner ? (builder.owner as any)._id?.toString() || (builder.owner as any).toString() : null,
        ownerEmail: (builder.owner as any)?.email,
        ownerName: (builder.owner as any)?.name,
      };
    } else if (targetType === 'agent') {
      const agent = await Agent.findById(targetId).populate('user', 'name email');
      if (!agent) throw new AppError('Agent not found', 404);
      return {
        entity: agent,
        name: agent.agencyName || (agent.user as any)?.name || 'Agent',
        ownerUserId: (agent.user as any)?._id?.toString() || (agent.user as any)?.toString() || null,
        ownerEmail: (agent.user as any)?.email,
        ownerName: (agent.user as any)?.name,
      };
    } else if (targetType === 'property') {
      const property = await Property.findById(targetId).populate('owner', 'name email');
      if (!property) throw new AppError('Property not found', 404);
      return {
        entity: property,
        name: property.title,
        ownerUserId: property.owner ? (property.owner as any)._id?.toString() || (property.owner as any).toString() : null,
        ownerEmail: (property.owner as any)?.email,
        ownerName: (property.owner as any)?.name,
      };
    } else if (targetType === 'vendor') {
      const { Vendor } = await import('../vendor/vendor.model');
      const vendor = await Vendor.findById(targetId).populate('owner', 'name email');
      if (!vendor) throw new AppError('Vendor not found', 404);
      return {
        entity: vendor,
        name: vendor.name,
        ownerUserId: vendor.owner ? (vendor.owner as any)._id?.toString() || (vendor.owner as any).toString() : null,
        ownerEmail: (vendor.owner as any)?.email,
        ownerName: (vendor.owner as any)?.name,
      };
    } else {
      throw new AppError('Invalid target type', 400);
    }
  }

  /**
   * Helper to check if a user is the owner/manager of the target entity
   */
  private static isTargetOwner(targetOwnerUserId: string | null, userId: string, role?: string): boolean {
    if (role === 'admin') return true;
    if (!targetOwnerUserId) return false;
    return targetOwnerUserId === userId;
  }

  /**
   * Create a new question targeting a builder or agent
   */
  static async createQuestion(userId: string, input: CreateQuestionInput) {
    const targetObjId = new Types.ObjectId(input.targetId);
    const targetInfo = await this.getTargetEntity(input.targetType, targetObjId);

    // Validate optional contextual references
    if (input.project) {
      const projectExists = await Project.findById(input.project);
      if (!projectExists) throw new AppError('Referenced project not found', 404);
    }
    if (input.property) {
      const propertyExists = await Property.findById(input.property);
      if (!propertyExists) throw new AppError('Referenced property not found', 404);
    }

    const question = await Question.create({
      asker: new Types.ObjectId(userId),
      targetType: input.targetType,
      targetId: targetObjId,
      project: input.project ? new Types.ObjectId(input.project) : undefined,
      property: input.property ? new Types.ObjectId(input.property) : undefined,
      title: input.title,
      content: input.content,
      category: input.category || 'general',
      isPrivate: input.isPrivate || false,
      tags: input.tags || [],
    });

    cacheInvalidateNamespace('qa:list');
    cacheInvalidateNamespace(`qa:${input.targetType}:${input.targetId}`);

    // Asynchronously dispatch in-app notification and email to target owner
    if (targetInfo.ownerUserId) {
      User.findById(userId).select('name email').then(async (asker) => {
        const askerName = asker?.name || 'A Property Seeker';

        NotificationService.createNotification(targetInfo.ownerUserId!, {
          title: `New Question for ${targetInfo.name}`,
          message: `${askerName} asked: "${input.title}"`,
          type: 'qa',
          link: `/qa/questions/${question._id}`,
        }).catch(() => {});

        if (targetInfo.ownerEmail) {
          try {
            const emailTemplate = getNewQuestionReceivedEmail({
              recipientName: targetInfo.ownerName,
              askerName,
              targetType: input.targetType,
              targetName: targetInfo.name,
              questionTitle: input.title,
              questionContent: input.content,
              questionId: question._id.toString(),
            });
            await sendEmail({
              to: targetInfo.ownerEmail,
              subject: emailTemplate.subject,
              html: emailTemplate.html,
              text: emailTemplate.text,
            });
          } catch (err) {
            // Email failure should not disrupt API flow
          }
        }
      }).catch((err) => {
        logger.error({ err }, '[QA] Failed to dispatch new question notifications');
      });
    }

    return question;
  }

  /**
   * List questions with filtering, search, and pagination
   */
  static async getQuestions(query: QuestionQueryInput, currentUserId?: string, currentUserRole?: string) {
    const filter: any = { isFlagged: false };

    if (query.targetType) filter.targetType = query.targetType;
    if (query.targetId) filter.targetId = new Types.ObjectId(query.targetId);
    if (query.category) filter.category = query.category;
    if (query.status) filter.status = query.status;
    if (query.isPinned !== undefined) filter.isPinned = query.isPinned;

    if (query.search) {
      const searchRegex = createSafeSearchRegExp(query.search);
      filter.$or = [{ title: searchRegex }, { content: searchRegex }, { tags: searchRegex }];
    }

    // Privacy filter: Hide private questions unless caller is author, target owner, or admin
    if (currentUserRole !== 'admin') {
      if (currentUserId) {
        filter.$and = [
          {
            $or: [
              { isPrivate: false },
              { asker: new Types.ObjectId(currentUserId) },
            ],
          },
        ];
      } else {
        filter.isPrivate = false;
      }
    }

    const sortOptions: Record<string, any> = {};
    if (query.sortBy === 'helpful') {
      sortOptions.isPinned = -1;
      sortOptions.helpfulCount = -1;
      sortOptions.createdAt = -1;
    } else if (query.sortBy === 'unanswered') {
      sortOptions.isPinned = -1;
      sortOptions.answersCount = 1;
      sortOptions.createdAt = -1;
    } else if (query.sortBy === 'answers') {
      sortOptions.isPinned = -1;
      sortOptions.answersCount = -1;
      sortOptions.createdAt = -1;
    } else {
      sortOptions.isPinned = -1;
      sortOptions.createdAt = -1;
    }

    const page = query.page || 1;
    const limit = query.limit || 10;
    const skip = (page - 1) * limit;

    const [questions, total] = await Promise.all([
      Question.find(filter)
        .sort(sortOptions)
        .skip(skip)
        .limit(limit)
        .populate('asker', 'name avatar role')
        .populate('project', 'title slug city')
        .populate('property', 'title slug price')
        .lean(),
      Question.countDocuments(filter),
    ]);

    return {
      questions,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  /**
   * Get single question with full answers thread
   */
  static async getQuestionById(questionId: string, currentUserId?: string, currentUserRole?: string) {
    if (!Types.ObjectId.isValid(questionId)) {
      throw new AppError('Invalid question ID', 400);
    }

    const question = await Question.findById(questionId)
      .populate('asker', 'name avatar role')
      .populate('answers.author', 'name avatar role')
      .populate('project', 'title slug city coverImage')
      .populate('property', 'title slug price images');

    if (!question) throw new AppError('Question not found', 404);

    // Enforce privacy visibility
    if (question.isPrivate && currentUserRole !== 'admin') {
      const targetInfo = await this.getTargetEntity(question.targetType, question.targetId);
      const isAuthor = currentUserId && question.asker._id.toString() === currentUserId;
      const isOwner = currentUserId && targetInfo.ownerUserId === currentUserId;

      if (!isAuthor && !isOwner) {
        throw new AppError('This question is private and accessible only to the asker and target recipient', 403);
      }
    }

    return question;
  }

  /**
   * Update question details (asker or admin only)
   */
  static async updateQuestion(questionId: string, userId: string, userRole: string | undefined, input: UpdateQuestionInput) {
    const question = await Question.findById(questionId);
    if (!question) throw new AppError('Question not found', 404);

    if (question.asker.toString() !== userId && userRole !== 'admin') {
      throw new AppError('You are not authorized to update this question', 403);
    }

    if (input.title !== undefined) question.title = input.title;
    if (input.content !== undefined) question.content = input.content;
    if (input.category !== undefined) question.category = input.category;
    if (input.isPrivate !== undefined) question.isPrivate = input.isPrivate;
    if (input.tags !== undefined) question.tags = input.tags;

    await question.save();
    cacheInvalidateNamespace('qa:list');
    return question;
  }

  /**
   * Delete question (asker, target owner, or admin)
   */
  static async deleteQuestion(questionId: string, userId: string, userRole: string | undefined) {
    const question = await Question.findById(questionId);
    if (!question) throw new AppError('Question not found', 404);

    const targetInfo = await this.getTargetEntity(question.targetType, question.targetId);
    const isAuthor = question.asker.toString() === userId;
    const isOwner = this.isTargetOwner(targetInfo.ownerUserId, userId, userRole);

    if (!isAuthor && !isOwner && userRole !== 'admin') {
      throw new AppError('You are not authorized to delete this question', 403);
    }

    await Question.findByIdAndDelete(questionId);
    cacheInvalidateNamespace('qa:list');
    cacheInvalidateNamespace(`qa:${question.targetType}:${question.targetId}`);
  }

  /**
   * Upvote / helpful toggle on question
   */
  static async toggleHelpfulQuestion(questionId: string, userId: string) {
    const question = await Question.findById(questionId);
    if (!question) throw new AppError('Question not found', 404);

    const userObjId = new Types.ObjectId(userId);
    const hasVoted = question.helpfulUsers.some((id) => id.toString() === userId);

    if (hasVoted) {
      question.helpfulUsers = question.helpfulUsers.filter((id) => id.toString() !== userId);
      question.helpfulCount = Math.max(0, question.helpfulCount - 1);
    } else {
      question.helpfulUsers.push(userObjId);
      question.helpfulCount += 1;
    }

    await question.save();
    return { helpfulCount: question.helpfulCount, hasVoted: !hasVoted };
  }

  /**
   * Pin or unpin question on target builder/agent profile (target owner or admin only)
   */
  static async pinQuestion(questionId: string, userId: string, userRole: string | undefined, isPinned: boolean) {
    const question = await Question.findById(questionId);
    if (!question) throw new AppError('Question not found', 404);

    const targetInfo = await this.getTargetEntity(question.targetType, question.targetId);
    if (!this.isTargetOwner(targetInfo.ownerUserId, userId, userRole)) {
      throw new AppError('Only the verified builder/agent profile owner or admin can pin questions', 403);
    }

    question.isPinned = isPinned;
    await question.save();
    cacheInvalidateNamespace('qa:list');
    cacheInvalidateNamespace(`qa:${question.targetType}:${question.targetId}`);
    return question;
  }

  /**
   * Change question status: open, answered, closed (target owner or admin only)
   */
  static async updateQuestionStatus(questionId: string, userId: string, userRole: string | undefined, status: 'open' | 'answered' | 'closed') {
    const question = await Question.findById(questionId);
    if (!question) throw new AppError('Question not found', 404);

    const targetInfo = await this.getTargetEntity(question.targetType, question.targetId);
    if (!this.isTargetOwner(targetInfo.ownerUserId, userId, userRole)) {
      throw new AppError('Only the verified builder/agent profile owner or admin can change question status', 403);
    }

    question.status = status;
    await question.save();
    cacheInvalidateNamespace('qa:list');
    return question;
  }

  /**
   * Report inappropriate question
   */
  static async reportQuestion(questionId: string, userId: string, reason: string) {
    const question = await Question.findById(questionId);
    if (!question) throw new AppError('Question not found', 404);

    const userObjId = new Types.ObjectId(userId);
    if (!question.flaggedBy.some((id) => id.toString() === userId)) {
      question.flaggedBy.push(userObjId);
    }
    question.isFlagged = true;
    question.flagReason = reason;

    await question.save();
    return { message: 'Question reported successfully for administrative review' };
  }

  /**
   * Submit an answer to a question
   */
  static async addAnswer(questionId: string, userId: string, userRole: string | undefined, input: CreateAnswerInput) {
    const question = await Question.findById(questionId);
    if (!question) throw new AppError('Question not found', 404);

    if (question.status === 'closed') {
      throw new AppError('This question is closed and is no longer accepting answers', 400);
    }

    const targetInfo = await this.getTargetEntity(question.targetType, question.targetId);
    const isTargetRepresentative = this.isTargetOwner(targetInfo.ownerUserId, userId, userRole);

    let authorRole: 'builder' | 'agent' | 'user' | 'admin' | 'vendor' = 'user';
    let isOfficial = false;

    if (userRole === 'admin') {
      authorRole = 'admin';
      isOfficial = true;
    } else if (isTargetRepresentative) {
      if (question.targetType === 'builder') authorRole = 'builder';
      else if (question.targetType === 'agent') authorRole = 'agent';
      else if (question.targetType === 'vendor') authorRole = 'vendor';
      else if (question.targetType === 'property') {
        authorRole = userRole === 'agent' ? 'agent' : userRole === 'builder' ? 'builder' : 'user';
      }
      isOfficial = true;
    }

    const newAnswer: IAnswer = {
      _id: new Types.ObjectId(),
      author: new Types.ObjectId(userId),
      authorRole,
      isOfficial,
      isAccepted: false,
      content: input.content,
      helpfulCount: 0,
      helpfulUsers: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    question.answers.push(newAnswer);
    question.answersCount = question.answers.length;
    question.lastAnsweredAt = new Date();
    if (question.status === 'open') {
      question.status = 'answered';
    }

    await question.save();
    cacheInvalidateNamespace('qa:list');
    cacheInvalidateNamespace(`qa:${question.targetType}:${question.targetId}`);

    // Asynchronously notify question author
    User.findById(userId).select('name email').then(async (responder) => {
      const responderName = responder?.name || (isOfficial ? targetInfo.name : 'A Community Member');

      NotificationService.createNotification(question.asker.toString(), {
        title: isOfficial ? `Official Answer from ${targetInfo.name}` : 'New Answer on Your Question',
        message: `${responderName} answered your question: "${question.title}"`,
        type: 'qa',
        link: `/qa/questions/${question._id}`,
      }).catch(() => {});

      User.findById(question.asker).select('name email').then(async (asker) => {
        if (asker?.email) {
          try {
            const emailTemplate = getQuestionAnsweredEmail({
              recipientName: asker.name,
              responderName,
              targetName: targetInfo.name,
              isOfficial,
              questionTitle: question.title,
              answerContent: input.content,
              questionId: question._id.toString(),
            });
            await sendEmail({
              to: asker.email,
              subject: emailTemplate.subject,
              html: emailTemplate.html,
              text: emailTemplate.text,
            });
          } catch (err) {}
        }
      });
    });

    return newAnswer;
  }

  /**
   * Update an existing answer
   */
  static async updateAnswer(questionId: string, answerId: string, userId: string, userRole: string | undefined, input: UpdateAnswerInput) {
    const question = await Question.findById(questionId);
    if (!question) throw new AppError('Question not found', 404);

    const answer = question.answers.find((a) => a._id.toString() === answerId);
    if (!answer) throw new AppError('Answer not found', 404);

    if (answer.author.toString() !== userId && userRole !== 'admin') {
      throw new AppError('You are not authorized to update this answer', 403);
    }

    answer.content = input.content;
    answer.updatedAt = new Date();

    await question.save();
    cacheInvalidateNamespace('qa:list');
    return answer;
  }

  /**
   * Delete an answer
   */
  static async deleteAnswer(questionId: string, answerId: string, userId: string, userRole: string | undefined) {
    const question = await Question.findById(questionId);
    if (!question) throw new AppError('Question not found', 404);

    const answerIndex = question.answers.findIndex((a) => a._id.toString() === answerId);
    if (answerIndex === -1) throw new AppError('Answer not found', 404);

    const answer = question.answers[answerIndex];
    const targetInfo = await this.getTargetEntity(question.targetType, question.targetId);
    const isAnswerAuthor = answer.author.toString() === userId;
    const isTargetRep = this.isTargetOwner(targetInfo.ownerUserId, userId, userRole);

    if (!isAnswerAuthor && !isTargetRep && userRole !== 'admin') {
      throw new AppError('You are not authorized to delete this answer', 403);
    }

    question.answers.splice(answerIndex, 1);
    question.answersCount = question.answers.length;
    if (question.answersCount === 0 && question.status === 'answered') {
      question.status = 'open';
    }

    await question.save();
    cacheInvalidateNamespace('qa:list');
    cacheInvalidateNamespace(`qa:${question.targetType}:${question.targetId}`);
  }

  /**
   * Toggle upvote / helpful on answer
   */
  static async toggleHelpfulAnswer(questionId: string, answerId: string, userId: string) {
    const question = await Question.findById(questionId);
    if (!question) throw new AppError('Question not found', 404);

    const answer = question.answers.find((a) => a._id.toString() === answerId);
    if (!answer) throw new AppError('Answer not found', 404);

    const userObjId = new Types.ObjectId(userId);
    const hasVoted = answer.helpfulUsers.some((id) => id.toString() === userId);

    if (hasVoted) {
      answer.helpfulUsers = answer.helpfulUsers.filter((id) => id.toString() !== userId);
      answer.helpfulCount = Math.max(0, answer.helpfulCount - 1);
    } else {
      answer.helpfulUsers.push(userObjId);
      answer.helpfulCount += 1;
    }

    await question.save();
    return { helpfulCount: answer.helpfulCount, hasVoted: !hasVoted };
  }

  /**
   * Mark answer as accepted / best answer (asker or admin only)
   */
  static async acceptAnswer(questionId: string, answerId: string, userId: string, userRole: string | undefined) {
    const question = await Question.findById(questionId);
    if (!question) throw new AppError('Question not found', 404);

    if (question.asker.toString() !== userId && userRole !== 'admin') {
      throw new AppError('Only the question author or admin can mark an accepted answer', 403);
    }

    let targetAnswerFound = false;
    for (const ans of question.answers) {
      if (ans._id.toString() === answerId) {
        ans.isAccepted = true;
        targetAnswerFound = true;
      } else {
        ans.isAccepted = false;
      }
    }

    if (!targetAnswerFound) throw new AppError('Answer not found in this question', 404);

    await question.save();
    cacheInvalidateNamespace('qa:list');
    return question;
  }

  /**
   * Report an answer
   */
  static async reportAnswer(questionId: string, answerId: string, userId: string, reason: string) {
    const question = await Question.findById(questionId);
    if (!question) throw new AppError('Question not found', 404);

    const answer = question.answers.find((a) => a._id.toString() === answerId);
    if (!answer) throw new AppError('Answer not found', 404);

    answer.isFlagged = true;
    answer.flagReason = reason;

    await question.save();
    return { message: 'Answer reported successfully for moderation review' };
  }

  /**
   * Get Q&A aggregate statistics for a builder or agent
   */
  static async getQAStats(targetType: QATargetType, targetId: string) {
    if (!Types.ObjectId.isValid(targetId)) {
      throw new AppError('Invalid target ObjectId format', 400);
    }
    const targetObjId = new Types.ObjectId(targetId);
    await this.getTargetEntity(targetType, targetObjId);

    const [totalQuestions, answeredQuestions, openQuestions, officialAnswerDocs, categoryStats] = await Promise.all([
      Question.countDocuments({ targetType, targetId: targetObjId, isFlagged: false }),
      Question.countDocuments({ targetType, targetId: targetObjId, status: 'answered', isFlagged: false }),
      Question.countDocuments({ targetType, targetId: targetObjId, status: 'open', isFlagged: false }),
      Question.countDocuments({
        targetType,
        targetId: targetObjId,
        'answers.isOfficial': true,
        isFlagged: false,
      }),
      Question.aggregate([
        { $match: { targetType, targetId: targetObjId, isFlagged: false } },
        { $group: { _id: '$category', count: { $sum: 1 } } },
      ]),
    ]);

    const responseRatePercent = totalQuestions > 0 ? Math.round((answeredQuestions / totalQuestions) * 100) : 0;

    const categoriesMap: Record<string, number> = {};
    for (const item of categoryStats) {
      categoriesMap[item._id] = item.count;
    }

    return {
      targetType,
      targetId,
      totalQuestions,
      answeredQuestions,
      openQuestions,
      officialAnswersCount: officialAnswerDocs,
      responseRatePercent,
      categories: categoriesMap,
    };
  }

  /**
   * Get questions submitted by the authenticated user
   */
  static async getMyQuestions(userId: string, page = 1, limit = 10) {
    const skip = (page - 1) * limit;
    const filter = { asker: new Types.ObjectId(userId) };

    const [questions, total] = await Promise.all([
      Question.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('project', 'title slug')
        .populate('property', 'title slug')
        .lean(),
      Question.countDocuments(filter),
    ]);

    return {
      questions,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  /**
   * Get questions assigned to current builder or agent user
   */
  static async getMyAssignedQuestions(userId: string, userRole: string, page = 1, limit = 10) {
    const skip = (page - 1) * limit;
    let filter: any;

    if (userRole === 'builder') {
      const builders = await Builder.find({ owner: new Types.ObjectId(userId) }).select('_id');
      const builderIds = builders.map((b) => b._id);
      filter = { targetType: 'builder', targetId: { $in: builderIds } };
    } else if (userRole === 'agent') {
      const agent = await Agent.findOne({ user: new Types.ObjectId(userId) }).select('_id');
      if (!agent) throw new AppError('No registered agent profile found for this user', 404);
      filter = { targetType: 'agent', targetId: agent._id };
    } else if (userRole === 'vendor') {
      const { Vendor } = await import('../vendor/vendor.model');
      const vendors = await Vendor.find({ owner: new Types.ObjectId(userId) }).select('_id');
      const vendorIds = vendors.map((v) => v._id);
      filter = { targetType: 'vendor', targetId: { $in: vendorIds } };
    } else if (userRole === 'admin') {
      filter = {};
    } else {
      const properties = await Property.find({ owner: new Types.ObjectId(userId) }).select('_id');
      const propertyIds = properties.map((p) => p._id);
      filter = { targetType: 'property', targetId: { $in: propertyIds } };
    }

    const [questions, total] = await Promise.all([
      Question.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('asker', 'name avatar')
        .populate('project', 'title slug')
        .lean(),
      Question.countDocuments(filter),
    ]);

    return {
      questions,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }
}
