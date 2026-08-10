import mongoose, { Schema, model, Document } from 'mongoose';

export interface ISavedSearch extends Document {
  user: mongoose.Types.ObjectId;
  title: string;
  filters: Record<string, any>;
  notifyEmail: boolean;
  frequency: 'daily' | 'weekly' | 'instant';
  createdAt: Date;
  updatedAt: Date;
}

const savedSearchSchema = new Schema<ISavedSearch>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true },
    filters: { type: Schema.Types.Mixed, default: {} },
    notifyEmail: { type: Boolean, default: true },
    frequency: { type: String, enum: ['daily', 'weekly', 'instant'], default: 'daily' },
  },
  { timestamps: true }
);

export const SavedSearch = model<ISavedSearch>('SavedSearch', savedSearchSchema);
