import { Schema, model, Document, Types } from 'mongoose';

export type TicketCategory = 'general' | 'technical' | 'billing' | 'property' | 'auction' | 'other';
export type TicketPriority = 'low' | 'medium' | 'high' | 'urgent';
export type TicketStatus = 'open' | 'in_progress' | 'resolved' | 'closed';

export interface ITicketResponse {
  sender?: Types.ObjectId;
  senderType: 'user' | 'admin';
  senderRole?: string;
  senderName: string;
  message: string;
  attachments?: string[];
  createdAt: Date;
}

export interface ISupportTicketDocument extends Document<Types.ObjectId> {
  ticketId: string;
  user?: Types.ObjectId;
  userRole?: string;
  name: string;
  email: string;
  phone?: string;
  subject: string;
  category: TicketCategory;
  priority: TicketPriority;
  status: TicketStatus;
  message: string;
  attachments?: string[];
  responses: ITicketResponse[];
  slaDueAt?: Date;
  isEscalated: boolean;
  escalationLevel: number;
  escalatedAt?: Date;
  escalationReason?: string;
  createdAt: Date;
  updatedAt: Date;
}

const ticketResponseSchema = new Schema<ITicketResponse>(
  {
    sender: { type: Schema.Types.ObjectId, ref: 'User' },
    senderType: { type: String, enum: ['user', 'admin'], required: true },
    senderRole: { type: String, trim: true },
    senderName: { type: String, required: true },
    message: { type: String, required: true, trim: true },
    attachments: [{ type: String }],
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const supportTicketSchema = new Schema<ISupportTicketDocument>(
  {
    ticketId: { type: String, required: true, unique: true, index: true },
    user: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    userRole: {
      type: String,
      enum: ['buyer', 'agent', 'owner', 'builder', 'vendor', 'admin'],
      index: true,
    },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true, index: true },
    phone: { type: String, trim: true },
    subject: { type: String, required: true, trim: true, minlength: 3, maxlength: 200 },
    category: {
      type: String,
      enum: ['general', 'technical', 'billing', 'property', 'auction', 'other'],

      default: 'general',
      index: true,
    },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high', 'urgent'],
      default: 'medium',
      index: true,
    },
    status: {
      type: String,
      enum: ['open', 'in_progress', 'resolved', 'closed'],
      default: 'open',
      index: true,
    },
    message: { type: String, required: true, trim: true, minlength: 10, maxlength: 4000 },
    attachments: [{ type: String }],
    responses: [ticketResponseSchema],
    slaDueAt: { type: Date, index: true },
    isEscalated: { type: Boolean, default: false, index: true },
    escalationLevel: { type: Number, default: 0, min: 0, max: 3 },
    escalatedAt: { type: Date },
    escalationReason: { type: String, trim: true },
  },
  { timestamps: true }
);

export const SupportTicket = model<ISupportTicketDocument>('SupportTicket', supportTicketSchema);
