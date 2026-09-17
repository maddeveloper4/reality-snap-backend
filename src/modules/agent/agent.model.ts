import { Schema, model, Document, Types } from 'mongoose';
import { IdGeneratorService } from '../../services/id-generator.service';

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

export interface IAgentPortfolioItem {
  _id?: Types.ObjectId;
  title: string;
  description?: string;
  images?: string[];
  videoUrls?: string[];
  virtualTourUrl?: string;
  completionYear?: number;
  location?: string;
}

export interface IAgentDocument extends Document<Types.ObjectId> {
  user: Types.ObjectId;
  agentId?: string;
  licenseNumber?: string;
  experienceYears?: number;
  agencyName?: string;
  specialization?: string;
  teamName?: string;
  logo?: string;
  coverImage?: string;
  description?: string;
  whyChooseMe?: string[];
  serviceAreas?: string[];
  languages?: string[];
  socialLinks?: {
    linkedin?: string;
    facebook?: string;
    twitter?: string;
    instagram?: string;
    youtube?: string;
    website?: string;
    [key: string]: any;
  };
  isAgencyLead: boolean;
  parentAgent?: Types.ObjectId;
  teamMembers: IAgentTeamMember[];
  city: string;
  operatingLocalities: string[];
  rating: number;
  reviewCount: number;
  dealsClosed?: number;
  isVerified: boolean;
  portfolio?: IAgentPortfolioItem[];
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
    agentId: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
      index: true,
    },
    licenseNumber: { type: String, trim: true },
    experienceYears: { type: Number, min: 0, default: 0 },
    agencyName: { type: String, trim: true },
    specialization: { type: String, trim: true, default: 'Residential Sales' },
    teamName: { type: String, trim: true },
    logo: { type: String, trim: true },
    coverImage: { type: String, trim: true },
    description: { type: String, trim: true, maxlength: 5000 },
    whyChooseMe: [{ type: String, trim: true }],
    serviceAreas: [{ type: String, trim: true }],
    languages: [{ type: String, trim: true }],
    socialLinks: {
      linkedin: { type: String, trim: true },
      facebook: { type: String, trim: true },
      twitter: { type: String, trim: true },
      instagram: { type: String, trim: true },
      youtube: { type: String, trim: true },
      website: { type: String, trim: true },
    },
    isAgencyLead: { type: Boolean, default: false, index: true },
    parentAgent: { type: Schema.Types.ObjectId, ref: 'Agent' },
    teamMembers: { type: [agentTeamMemberSchema], default: [] },
    city: { type: String, required: true, trim: true, index: true },
    operatingLocalities: [{ type: String, trim: true }],
    rating: { type: Number, default: 0, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0, min: 0 },
    dealsClosed: { type: Number, default: 0, min: 0 },
    isVerified: { type: Boolean, default: false, index: true },
    portfolio: [
      {
        title: { type: String, required: true },
        description: { type: String },
        images: [{ type: String }],
        videoUrls: [{ type: String }],
        virtualTourUrl: { type: String, trim: true },
        completionYear: { type: Number },
        location: { type: String, trim: true },
      },
    ],
  },
  { timestamps: true }
);

agentSchema.pre('validate', async function (next) {
  if (this.isNew && !this.agentId) {
    try {
      if (this.user) {
        const userObj: any = await model('User').findById(this.user).select('customId');
        if (userObj && userObj.customId) {
          this.agentId = userObj.customId;
          return next();
        }
      }
      this.agentId = await IdGeneratorService.getNextId('agent');
    } catch (err: any) {
      return next(err);
    }
  }
  next();
});

agentSchema.index({ city: 1, operatingLocalities: 1 });
agentSchema.index({ city: 1, serviceAreas: 1 });

export const Agent = model<IAgentDocument>('Agent', agentSchema);
