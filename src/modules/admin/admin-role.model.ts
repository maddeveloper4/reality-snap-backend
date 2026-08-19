import { Schema, model, Document, Types } from 'mongoose';

export interface IAdminRolePermissions {
  properties: {
    view: boolean;
    create: boolean;
    edit: boolean;
    delete: boolean;
    verify: boolean;
  };
  users: {
    view: boolean;
    edit: boolean;
    ban: boolean;
    verifyBadge: boolean;
  };
  kyc: {
    view: boolean;
    approve: boolean;
    reject: boolean;
  };
  finance: {
    viewRevenue: boolean;
    manageSubscriptions: boolean;
  };
  moderation: {
    reviewQueue: boolean;
    bulkApprove: boolean;
  };
  content: {
    manageBanners: boolean;
    manageSEO: boolean;
    manageArticles: boolean;
  };
  support: {
    viewTickets: boolean;
    replyTickets: boolean;
    escalateTickets: boolean;
  };
  auditLogs: {
    view: boolean;
  };
}

export interface IAdminRoleDocument extends Document<Types.ObjectId> {
  name: string;
  slug: string;
  description?: string;
  permissions: IAdminRolePermissions;
  isSystem: boolean;
  createdBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const adminRoleSchema = new Schema<IAdminRoleDocument>(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    description: { type: String, trim: true },
    permissions: {
      properties: {
        view: { type: Boolean, default: true },
        create: { type: Boolean, default: false },
        edit: { type: Boolean, default: false },
        delete: { type: Boolean, default: false },
        verify: { type: Boolean, default: false },
      },
      users: {
        view: { type: Boolean, default: true },
        edit: { type: Boolean, default: false },
        ban: { type: Boolean, default: false },
        verifyBadge: { type: Boolean, default: false },
      },
      kyc: {
        view: { type: Boolean, default: false },
        approve: { type: Boolean, default: false },
        reject: { type: Boolean, default: false },
      },
      finance: {
        viewRevenue: { type: Boolean, default: false },
        manageSubscriptions: { type: Boolean, default: false },
      },
      moderation: {
        reviewQueue: { type: Boolean, default: false },
        bulkApprove: { type: Boolean, default: false },
      },
      content: {
        manageBanners: { type: Boolean, default: false },
        manageSEO: { type: Boolean, default: false },
        manageArticles: { type: Boolean, default: false },
      },
      support: {
        viewTickets: { type: Boolean, default: false },
        replyTickets: { type: Boolean, default: false },
        escalateTickets: { type: Boolean, default: false },
      },
      auditLogs: {
        view: { type: Boolean, default: false },
      },
    },
    isSystem: { type: Boolean, default: false },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

export const AdminRole = model<IAdminRoleDocument>('AdminRole', adminRoleSchema);
