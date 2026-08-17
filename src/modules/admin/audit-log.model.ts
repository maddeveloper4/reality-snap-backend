import { Schema, model, Document, Types } from 'mongoose';

export interface IAuditLogDocument extends Document<Types.ObjectId> {
  user?: Types.ObjectId;
  action: string;
  ipAddress?: string;
  userAgent?: string;
  details?: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

const auditLogSchema = new Schema<IAuditLogDocument>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', sparse: true, index: true },
    action: { type: String, required: true, trim: true, index: true },
    ipAddress: { type: String },
    userAgent: { type: String },
    details: { type: Object },
  },
  { timestamps: true }
);

auditLogSchema.index({ createdAt: -1 });

export const AuditLog = model<IAuditLogDocument>('AuditLog', auditLogSchema);
