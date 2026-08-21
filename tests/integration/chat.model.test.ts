import { TestMongoContainer } from '../helpers/mongoContainer';
import { Conversation, Message } from '../../src/modules/chat/chat.model';
import { User } from '../../src/modules/user/user.model';
import mongoose from 'mongoose';

describe('Integration: Chat & Conversation Model with Real MongoDB Container', () => {
  let user1Id: mongoose.Types.ObjectId;
  let user2Id: mongoose.Types.ObjectId;

  beforeAll(async () => {
    await TestMongoContainer.connect();
  }, 120000);

  beforeEach(async () => {
    await TestMongoContainer.clearDatabase();
    const u1 = await User.create({
      name: 'Chat Buyer',
      email: 'buyer@chat.com',
      password: 'Password123!',
      role: 'buyer',
    });
    user1Id = u1._id;

    const u2 = await User.create({
      name: 'Chat Agent',
      email: 'agent@chat.com',
      password: 'Password123!',
      role: 'agent',
    });
    user2Id = u2._id;
  });

  afterAll(async () => {
    await TestMongoContainer.disconnect();
  });

  it('should create conversation, send messages, and track unread counts', async () => {
    const unreadCounts = new Map<string, number>();
    unreadCounts.set(user1Id.toString(), 0);
    unreadCounts.set(user2Id.toString(), 1);

    const conversation = await Conversation.create({
      participants: [user1Id, user2Id],
      unreadCounts,
    });

    expect(conversation._id).toBeDefined();
    expect(conversation.participants.length).toBe(2);

    // Create message from user 1
    const message = await Message.create({
      conversation: conversation._id,
      sender: user1Id,
      content: 'Hello! Is this 3BHK flat still available for viewing?',
      attachments: [
        {
          url: 'https://cdn.example.com/attachments/doc.pdf',
          fileType: 'application/pdf',
          fileName: 'requirements.pdf',
        },
      ],
      readBy: [user1Id],
    });

    expect(message._id).toBeDefined();
    expect(message.attachments?.length).toBe(1);

    // Update conversation lastMessage
    conversation.lastMessage = message._id;
    conversation.lastMessageAt = new Date();
    await conversation.save();

    const retrieved = await Conversation.findById(conversation._id)
      .populate('participants', 'name email')
      .populate('lastMessage');

    expect(retrieved?.participants.length).toBe(2);
    expect((retrieved?.lastMessage as any).content).toContain('still available');
  });

  it('should retrieve conversation messages ordered chronologically', async () => {
    const conversation = await Conversation.create({
      participants: [user1Id, user2Id],
    });

    await Message.create({
      conversation: conversation._id,
      sender: user1Id,
      content: 'First message',
      createdAt: new Date(Date.now() - 2000),
    });

    await Message.create({
      conversation: conversation._id,
      sender: user2Id,
      content: 'Second response',
      createdAt: new Date(Date.now() - 1000),
    });

    const messages = await Message.find({ conversation: conversation._id }).sort({ createdAt: 1 });
    expect(messages.length).toBe(2);
    expect(messages[0].content).toBe('First message');
    expect(messages[1].content).toBe('Second response');
  });
});
