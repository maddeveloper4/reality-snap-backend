import { Schema, model, Document, Types } from 'mongoose';

export type AgentTeamRole =
  | 'associate'
  | 'specialist'
  | 'junior_agent'
  | 'team_lead'
  | 'coordinator';

export interface IAgentTeamMember {
  _id?: Types.ObjectId;
  name: string;
  role: AgentTeamRole;
  phone?: string;
  email?: string;
  designation?: string;
  dealsClosed: number;
  joinedAt: Date;
}

export interface IAgentDocument extends Document<Types.ObjectId> {
  user: Types.ObjectId;
  licenseNumber?: string;
  experienceYears?: number;
  agencyName?: string;
  teamName?: string;
  isAgencyLead: boolean;
  parentAgent?: Types.ObjectId;
  teamMembers: IAgentTeamMember[];
  city: string;
  operatingLocalities: string[];
  rating: number;
  reviewCount: number;
  dealsClosed?: number;
  isVerified: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const agentTeamMemberSchema = new Schema<IAgentTeamMember>(
  {
    name: { type: String, required: true, trim: true },
    role: {
      type: String,
      enum: ['associate', 'specialist', 'junior_agent', 'team_lead', 'coordinator'],
      default: 'associate',
    },
    phone: { type: String, trim: true },
    email: { type: String, lowercase: true, trim: true },
    designation: { type: String, trim: true },
    dealsClosed: { type: Number, default: 0, min: 0 },
    joinedAt: { type: Date, default: Date.now },
  },
  { timestamps: false }
);

const agentSchema = new Schema<IAgentDocument>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    licenseNumber: { type: String, trim: true },
    experienceYears: { type: Number, min: 0, default: 0 },
    agencyName: { type: String, trim: true },
    teamName: { type: String, trim: true },
    isAgencyLead: { type: Boolean, default: false, index: true },
    parentAgent: { type: Schema.Types.ObjectId, ref: 'Agent' },
    teamMembers: { type: [agentTeamMemberSchema], default: [] },
    city: { type: String, required: true, trim: true, index: true },
    operatingLocalities: [{ type: String, trim: true }],
    rating: { type: Number, default: 0, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0, min: 0 },
    dealsClosed: { type: Number, default: 0, min: 0 },
    isVerified: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

agentSchema.index({ city: 1, operatingLocalities: 1 });

export const Agent = model<IAgentDocument>('Agent', agentSchema);
