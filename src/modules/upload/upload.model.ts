import { Schema, model, Document, Types } from 'mongoose';

export interface IUpload extends Document {
  key: string;
  originalName: string;
  mimeType: string;
  size: number;
  sha256?: string;
  storageDriver: 'local' | 's3';
  url: string;
  uploadedBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const uploadSchema = new Schema<IUpload>(
  {
    key: { type: String, required: true, unique: true, index: true },
    originalName: { type: String, required: true },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true },
    sha256: { type: String },
    storageDriver: { type: String, enum: ['local', 's3'], default: 'local' },
    url: { type: String, required: true },
    uploadedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  },
  { timestamps: true }
);

export const Upload = model<IUpload>('Upload', uploadSchema);
