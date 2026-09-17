import { Schema, model, Document, Types } from 'mongoose';

export type QATargetType = 'builder' | 'agent' | 'property' | 'vendor';

export type QACategory =
  | 'construction_quality'
  | 'possession_timeline'
  | 'pricing_and_payment_plans'
  | 'legal_rera_approvals'
  | 'amenities_and_specifications'
  | 'maintenance_charges'
  | 'market_valuation_and_trends'
  | 'legal_and_documentation'
  | 'home_loans_and_financing'
  | 'neighborhood_and_connectivity'
  | 'brokerage_and_terms'
  | 'general';

export type QAStatus = 'open' | 'answered' | 'closed';

export interface IAnswer {
  _id: Types.ObjectId;
  author: Types.ObjectId;
  authorRole: 'builder' | 'agent' | 'user' | 'admin' | 'vendor';
  isOfficial: boolean;
  isAccepted: boolean;
  content: string;
  helpfulCount: number;
  helpfulUsers: Types.ObjectId[];
  isFlagged?: boolean;
  flagReason?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface IQuestionDocument extends Document<Types.ObjectId> {
  asker: Types.ObjectId;
  targetType: QATargetType;
  targetId: Types.ObjectId;
  project?: Types.ObjectId;
  property?: Types.ObjectId;
  title: string;
  content: string;
  category: QACategory;
  status: QAStatus;
  isPrivate: boolean;
  isPinned: boolean;
  tags: string[];
  helpfulCount: number;
  helpfulUsers: Types.ObjectId[];
  answersCount: number;
  answers: IAnswer[];
  lastAnsweredAt?: Date;
  isFlagged: boolean;
  flagReason?: string;
  flaggedBy: Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

const answerSchema = new Schema<IAnswer>(
  {
    author: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    authorRole: {
      type: String,
      enum: ['builder', 'agent', 'user', 'admin', 'vendor'],
      default: 'user',
    },
    isOfficial: { type: Boolean, default: false },
    isAccepted: { type: Boolean, default: false },
    content: { type: String, required: true, trim: true, maxlength: 5000 },
    helpfulCount: { type: Number, default: 0, min: 0 },
    helpfulUsers: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    isFlagged: { type: Boolean, default: false },
    flagReason: { type: String, trim: true },
  },
  { timestamps: true }
);

const questionSchema = new Schema<IQuestionDocument>(
  {
    asker: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    targetType: {
      type: String,
      enum: ['builder', 'agent', 'property', 'vendor'],
      required: true,
      index: true,
    },
    targetId: { type: Schema.Types.ObjectId, required: true, index: true },
    project: { type: Schema.Types.ObjectId, ref: 'Project' },
    property: { type: Schema.Types.ObjectId, ref: 'Property' },
    title: { type: String, required: true, trim: true, minlength: 5, maxlength: 250 },
    content: { type: String, required: true, trim: true, minlength: 10, maxlength: 5000 },
    category: {
      type: String,
      enum: [
        'construction_quality',
        'possession_timeline',
        'pricing_and_payment_plans',
        'legal_rera_approvals',
        'amenities_and_specifications',
        'maintenance_charges',
        'market_valuation_and_trends',
        'legal_and_documentation',
        'home_loans_and_financing',
        'neighborhood_and_connectivity',
        'brokerage_and_terms',
        'general',
      ],
      default: 'general',
      index: true,
    },
    status: {
      type: String,
      enum: ['open', 'answered', 'closed'],
      default: 'open',
      index: true,
    },
    isPrivate: { type: Boolean, default: false, index: true },
    isPinned: { type: Boolean, default: false, index: true },
    tags: [{ type: String, trim: true, lowercase: true }],
    helpfulCount: { type: Number, default: 0, min: 0 },
    helpfulUsers: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    answersCount: { type: Number, default: 0, min: 0 },
    answers: { type: [answerSchema], default: [] },
    lastAnsweredAt: { type: Date },
    isFlagged: { type: Boolean, default: false, index: true },
    flagReason: { type: String, trim: true },
    flaggedBy: [{ type: Schema.Types.ObjectId, ref: 'User' }],
  },
  { timestamps: true }
);

questionSchema.index({ targetType: 1, targetId: 1, isPinned: -1, createdAt: -1 });
questionSchema.index({ targetType: 1, targetId: 1, status: 1 });
questionSchema.index({ asker: 1, createdAt: -1 });
questionSchema.index({ title: 'text', content: 'text' });

export const Question = model<IQuestionDocument>('Question', questionSchema);
