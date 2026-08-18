import { ChatService } from '../../src/modules/chat/chat.service';
import { Conversation, Message } from '../../src/modules/chat/chat.model';
import { AppError } from '../../src/utils';
import { Types } from 'mongoose';

jest.mock('../../src/modules/chat/chat.model');

describe('Unit: ChatService', () => {
  const user1Id = new Types.ObjectId().toString();
  const user2Id = new Types.ObjectId().toString();
  const user3Id = new Types.ObjectId().toString();
  const conversationId = new Types.ObjectId().toString();
  const messageId = new Types.ObjectId().toString();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('startConversation', () => {
    it('should throw AppError 400 when sender attempts to start conversation with self', async () => {
      await expect(
        ChatService.startConversation(user1Id, { recipientId: user1Id })
      ).rejects.toThrow(AppError);
    });

    it('should return existing conversation if one already exists', async () => {
      const mockPopulate = jest.fn().mockResolvedValue({
        _id: conversationId,
        participants: [{ _id: user1Id, name: 'Alice' }, { _id: user2Id, name: 'Bob' }],
      });
      const mockExistingConv = {
        _id: conversationId,
        populate: mockPopulate,
      };

      (Conversation.findOne as jest.Mock).mockResolvedValue(mockExistingConv);

      const result = await ChatService.startConversation(user1Id, { recipientId: user2Id });
      expect(Conversation.findOne).toHaveBeenCalled();
      expect(mockPopulate).toHaveBeenCalledWith(
        expect.arrayContaining([
          expect.objectContaining({ path: 'participants', select: 'name email avatar role' }),
        ])
      );
      expect(result).toBeDefined();
    });

    it('should create new conversation and initial message when provided', async () => {
      (Conversation.findOne as jest.Mock).mockResolvedValue(null);

      const mockUnreadCounts = new Map<string, number>();
      const mockSave = jest.fn().mockResolvedValue(true);
      const mockPopulate = jest.fn().mockResolvedValue({
        _id: conversationId,
        participants: [{ _id: user1Id, name: 'Alice' }, { _id: user2Id, name: 'Bob' }],
      });

      const mockCreatedConv = {
        _id: conversationId,
        unreadCounts: mockUnreadCounts,
        save: mockSave,
        populate: mockPopulate,
        lastMessage: undefined,
        lastMessageAt: undefined,
      };

      (Conversation.create as any) = jest.fn().mockResolvedValue(mockCreatedConv);
      (Message.create as any) = jest.fn().mockResolvedValue({
        _id: messageId,
        content: 'Hello Bob!',
      });



      const result = await ChatService.startConversation(user1Id, {
        recipientId: user2Id,
        initialMessage: 'Hello Bob!',
      });

      expect(Conversation.create).toHaveBeenCalled();
      expect(Message.create).toHaveBeenCalled();
      expect(mockSave).toHaveBeenCalled();
      expect(mockPopulate).toHaveBeenCalledWith(
        expect.arrayContaining([
          expect.objectContaining({ path: 'participants', select: 'name email avatar role' }),
        ])
      );
      expect(result).toBeDefined();
    });
  });

  describe('getUserConversations', () => {
    it('should return paginated conversations for a user', async () => {
      const mockConversations = [
        { _id: conversationId, participants: [{ name: 'Alice' }, { name: 'Bob' }] },
      ];

      (Conversation.find as jest.Mock).mockReturnValue({
        sort: jest.fn().mockReturnValue({
          skip: jest.fn().mockReturnValue({
            limit: jest.fn().mockReturnValue({
              populate: jest.fn().mockReturnValue({
                lean: jest.fn().mockResolvedValue(mockConversations),
              }),
            }),
          }),
        }),
      });
      (Conversation.countDocuments as jest.Mock).mockResolvedValue(1);

      const result = await ChatService.getUserConversations(user1Id, { page: 1, limit: 20 });

      expect(result.conversations).toEqual(mockConversations);
      expect(result.meta.total).toBe(1);
      expect(result.meta.page).toBe(1);
    });
  });

  describe('getConversationById', () => {
    it('should throw AppError 404 if conversation does not exist', async () => {
      (Conversation.findById as jest.Mock).mockReturnValue({
        populate: jest.fn().mockResolvedValue(null),
      });

      await expect(ChatService.getConversationById(user1Id, conversationId)).rejects.toThrow(
        AppError
      );
    });

    it('should throw AppError 403 if user is not a participant in the conversation', async () => {
      (Conversation.findById as jest.Mock).mockReturnValue({
        populate: jest.fn().mockResolvedValue({
          _id: conversationId,
          participants: [{ _id: new Types.ObjectId(user2Id) }, { _id: new Types.ObjectId(user3Id) }],
        }),
      });

      await expect(ChatService.getConversationById(user1Id, conversationId)).rejects.toThrow(
        AppError
      );
    });

    it('should return conversation when user is a valid participant', async () => {
      const mockConv = {
        _id: conversationId,
        participants: [{ _id: new Types.ObjectId(user1Id), name: 'Alice' }, { _id: new Types.ObjectId(user2Id), name: 'Bob' }],
      };

      (Conversation.findById as jest.Mock).mockReturnValue({
        populate: jest.fn().mockResolvedValue(mockConv),
      });

      const result = await ChatService.getConversationById(user1Id, conversationId);
      expect(result).toEqual(mockConv);
    });
  });

  describe('getMessages', () => {
    it('should return messages list in chronological order', async () => {
      // Mock membership
      (Conversation.findById as jest.Mock).mockReturnValue({
        populate: jest.fn().mockResolvedValue({
          _id: conversationId,
          participants: [{ _id: new Types.ObjectId(user1Id) }, { _id: new Types.ObjectId(user2Id) }],
        }),
      });

      const mockMessages = [
        { _id: 'msg2', content: 'Second message' },
        { _id: 'msg1', content: 'First message' },
      ];

      (Message.find as jest.Mock).mockReturnValue({
        sort: jest.fn().mockReturnValue({
          skip: jest.fn().mockReturnValue({
            limit: jest.fn().mockReturnValue({
              populate: jest.fn().mockReturnValue({
                lean: jest.fn().mockResolvedValue(mockMessages),
              }),
            }),
          }),
        }),
      });
      (Message.countDocuments as jest.Mock).mockResolvedValue(2);

      const result = await ChatService.getMessages(user1Id, conversationId, { page: 1, limit: 50 });

      expect(result.messages).toEqual([
        { _id: 'msg1', content: 'First message' },
        { _id: 'msg2', content: 'Second message' },
      ]);
      expect(result.meta.total).toBe(2);
    });
  });

  describe('sendMessage', () => {
    it('should create message, update unread count for recipient, and populate sender name and avatar', async () => {
      const unreadMap = new Map<string, number>([
        [user1Id, 0],
        [user2Id, 0],
      ]);
      const mockSave = jest.fn().mockResolvedValue(true);

      (Conversation.findById as jest.Mock).mockReturnValue({
        populate: jest.fn().mockResolvedValue({
          _id: conversationId,
          participants: [{ _id: new Types.ObjectId(user1Id) }, { _id: new Types.ObjectId(user2Id) }],
          unreadCounts: unreadMap,
          save: mockSave,
        }),
      });

      const mockPopulate = jest.fn().mockResolvedValue({
        _id: messageId,
        content: 'Hi there!',
        sender: { name: 'Alice', avatar: 'https://example.com/avatar.jpg' },
      });

      (Message.create as jest.Mock).mockResolvedValue({
        _id: messageId,
        content: 'Hi there!',
        populate: mockPopulate,
      });

      const result = await ChatService.sendMessage(user1Id, conversationId, {
        content: 'Hi there!',
      });

      expect(Message.create).toHaveBeenCalled();
      expect(mockSave).toHaveBeenCalled();
      expect(unreadMap.get(user2Id)).toBe(1);
      expect(mockPopulate).toHaveBeenCalledWith('sender', 'name avatar');
      expect(result).toBeDefined();
    });
  });

  describe('markAsRead', () => {
    it('should reset unread count and add user to message readBy array', async () => {
      const unreadMap = new Map<string, number>([
        [user1Id, 3],
        [user2Id, 0],
      ]);
      const mockSave = jest.fn().mockResolvedValue(true);

      (Conversation.findById as jest.Mock).mockReturnValue({
        populate: jest.fn().mockResolvedValue({
          _id: conversationId,
          participants: [{ _id: new Types.ObjectId(user1Id) }, { _id: new Types.ObjectId(user2Id) }],
          unreadCounts: unreadMap,
          save: mockSave,
        }),
      });

      (Message.updateMany as jest.Mock).mockResolvedValue({ modifiedCount: 3 });

      const result = await ChatService.markAsRead(user1Id, conversationId);

      expect(unreadMap.get(user1Id)).toBe(0);
      expect(mockSave).toHaveBeenCalled();
      expect(Message.updateMany).toHaveBeenCalledWith(
        expect.objectContaining({ conversation: conversationId }),
        expect.objectContaining({ $addToSet: { readBy: expect.any(Types.ObjectId) } })
      );
      expect(result).toEqual({ success: true });
    });
  });
});
