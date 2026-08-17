import { Conversation, Message } from './chat.model';
import { StartConversationInput, SendMessageInput, ConversationQueryInput, MessageQueryInput } from './chat.validator';
import { AppError } from '../../utils';
import { Types } from 'mongoose';

export class ChatService {
  static async startConversation(senderId: string, data: StartConversationInput) {
    if (senderId === data.recipientId) {
      throw new AppError('Cannot start a conversation with yourself', 400);
    }

    const senderObjId = new Types.ObjectId(senderId);
    const recipientObjId = new Types.ObjectId(data.recipientId);
    const propertyObjId = data.propertyId ? new Types.ObjectId(data.propertyId) : undefined;

    // Check for existing conversation with these participants (and property if provided)
    const query: Record<string, any> = {
      participants: { $all: [senderObjId, recipientObjId] },
    };
    if (propertyObjId) {
      query.property = propertyObjId;
    }

    let conversation = await Conversation.findOne(query);

    if (!conversation) {
      conversation = await Conversation.create({
        participants: [senderObjId, recipientObjId],
        property: propertyObjId,
        lastMessageAt: new Date(),
        unreadCounts: new Map<string, number>([
          [senderId, 0],
          [data.recipientId, 0],
        ]),
      });
    }

    // If initial message provided, create message
    if (data.initialMessage && data.initialMessage.trim().length > 0) {
      const message = await Message.create({
        conversation: conversation._id,
        sender: senderObjId,
        content: data.initialMessage,
        readBy: [senderObjId],
      });

      conversation.lastMessage = message._id as Types.ObjectId;
      conversation.lastMessageAt = new Date();
      
      const currentUnread = conversation.unreadCounts.get(data.recipientId) || 0;
      conversation.unreadCounts.set(data.recipientId, currentUnread + 1);
      await conversation.save();
    }

    return conversation.populate([
      { path: 'participants', select: 'firstName lastName email profileImage role' },
      { path: 'property', select: 'title price address media' },
      { path: 'lastMessage' },
    ]);
  }

  static async getUserConversations(userId: string, query: ConversationQueryInput) {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;

    const userObjId = new Types.ObjectId(userId);
    const filter = { participants: userObjId };

    const [conversations, total] = await Promise.all([
      Conversation.find(filter)
        .sort({ lastMessageAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate([
          { path: 'participants', select: 'firstName lastName email profileImage role' },
          { path: 'property', select: 'title price address media' },
          { path: 'lastMessage' },
        ])
        .lean(),
      Conversation.countDocuments(filter),
    ]);

    return {
      conversations,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  static async getConversationById(userId: string, conversationId: string) {
    const conversation = await Conversation.findById(conversationId).populate([
      { path: 'participants', select: 'firstName lastName email profileImage role' },
      { path: 'property', select: 'title price address media' },
      { path: 'lastMessage' },
    ]);

    if (!conversation) {
      throw new AppError('Conversation not found', 404);
    }

    const isParticipant = conversation.participants.some(
      (p: any) => p._id ? p._id.toString() === userId : p.toString() === userId
    );

    if (!isParticipant) {
      throw new AppError('You are not a participant in this conversation', 403);
    }

    return conversation;
  }

  static async getMessages(userId: string, conversationId: string, query: MessageQueryInput) {
    // Ensure user belongs to conversation
    await this.getConversationById(userId, conversationId);

    const page = query.page || 1;
    const limit = query.limit || 50;
    const skip = (page - 1) * limit;

    const convObjId = new Types.ObjectId(conversationId);
    const filter = { conversation: convObjId };

    const [messages, total] = await Promise.all([
      Message.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('sender', 'firstName lastName profileImage')
        .lean(),
      Message.countDocuments(filter),
    ]);

    return {
      messages: messages.reverse(), // return in chronological order for UI display
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  static async sendMessage(senderId: string, conversationId: string, data: SendMessageInput) {
    const conversation = await this.getConversationById(senderId, conversationId);

    const senderObjId = new Types.ObjectId(senderId);
    const message = await Message.create({
      conversation: conversation._id,
      sender: senderObjId,
      content: data.content,
      attachments: data.attachments || [],
      readBy: [senderObjId],
    });

    conversation.lastMessage = message._id as Types.ObjectId;
    conversation.lastMessageAt = new Date();

    // Increment unread count for other participants
    conversation.participants.forEach((p: any) => {
      const pId = p._id ? p._id.toString() : p.toString();
      if (pId !== senderId) {
        const currentUnread = conversation.unreadCounts.get(pId) || 0;
        conversation.unreadCounts.set(pId, currentUnread + 1);
      }
    });

    await conversation.save();

    return message.populate('sender', 'firstName lastName profileImage');
  }

  static async markAsRead(userId: string, conversationId: string) {
    const conversation = await this.getConversationById(userId, conversationId);

    conversation.unreadCounts.set(userId, 0);
    await conversation.save();

    const userObjId = new Types.ObjectId(userId);
    await Message.updateMany(
      { conversation: conversation._id, readBy: { $ne: userObjId } },
      { $addToSet: { readBy: userObjId } }
    );

    return { success: true };
  }
}
