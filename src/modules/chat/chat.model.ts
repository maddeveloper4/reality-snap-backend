import { Schema, model, Document, Types } from 'mongoose';

export interface IConversationDocument extends Document<Types.ObjectId> {
  participants: Types.ObjectId[];
  property?: Types.ObjectId;
  lastMessage?: Types.ObjectId;
  lastMessageAt: Date;
  unreadCounts: Map<string, number>;
  createdAt: Date;
  updatedAt: Date;
}

export interface IMessageAttachment {
  url: string;
  fileType?: string;
  fileName?: string;
}

export interface IMessageDocument extends Document<Types.ObjectId> {
  conversation: Types.ObjectId;
  sender: Types.ObjectId;
  content: string;
  attachments?: IMessageAttachment[];
  readBy: Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

const conversationSchema = new Schema<IConversationDocument>(
  {
    participants: [{ type: Schema.Types.ObjectId, ref: 'User', required: true }],
    property: { type: Schema.Types.ObjectId, ref: 'Property', sparse: true },
    lastMessage: { type: Schema.Types.ObjectId, ref: 'Message' },
    lastMessageAt: { type: Date, default: Date.now, index: true },
    unreadCounts: {
      type: Map,
      of: Number,
      default: {},
    },
  },
  { timestamps: true }
);

conversationSchema.index({ participants: 1 });

const messageSchema = new Schema<IMessageDocument>(
  {
    conversation: { type: Schema.Types.ObjectId, ref: 'Conversation', required: true, index: true },
    sender: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    content: { 
      type: String, 
      required: function() {
        return !this.attachments || this.attachments.length === 0;
      }, 
      trim: true, 
      maxlength: 5000 
    },
    attachments: [
      {
        url: { type: String, required: true },
        fileType: { type: String },
        fileName: { type: String },
      },
    ],
    readBy: [{ type: Schema.Types.ObjectId, ref: 'User' }],
  },
  { timestamps: true }
);

messageSchema.index({ conversation: 1, createdAt: -1 });

export const Conversation = model<IConversationDocument>('Conversation', conversationSchema);
export const Message = model<IMessageDocument>('Message', messageSchema);
