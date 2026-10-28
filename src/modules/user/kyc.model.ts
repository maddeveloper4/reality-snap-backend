import { Schema, model, Document, Types } from 'mongoose';

export type KYCDocType = 'aadhaar' | 'pan' | 'passport' | 'business_registration' | 'rera_license' | 'gst_certificate' | 'voter_id';
export type KYCStatus = 'pending' | 'approved' | 'rejected';

export interface IKYCSubmissionDocument extends Document<Types.ObjectId> {
  user: Types.ObjectId;
  docType: KYCDocType;
  docNumberMasked: string;
  frontImageUrl: string;
  backImageUrl?: string;
  status: KYCStatus;
  rejectionReason?: string;
  verifiedBy?: Types.ObjectId;
  verifiedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const kycSubmissionSchema = new Schema<IKYCSubmissionDocument>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    docType: {
      type: String,
      enum: ['aadhaar', 'pan', 'passport', 'business_registration', 'rera_license', 'gst_certificate', 'voter_id'],
      required: true,
    },
    docNumberMasked: { type: String, required: true, trim: true },
    frontImageUrl: { type: String, required: true, trim: true },
    backImageUrl: { type: String, trim: true },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
      index: true,
    },
    rejectionReason: { type: String, trim: true },
    verifiedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    verifiedAt: { type: Date },
  },
  { timestamps: true }
);

kycSubmissionSchema.index({ user: 1, createdAt: -1 });

export const KYCSubmission = model<IKYCSubmissionDocument>('KYCSubmission', kycSubmissionSchema);
