import { Schema, model, Document, Types } from 'mongoose';

export interface IBackup extends Document {
  filename: string;
  s3Key: string;
  s3Bucket: string;
  storageDriver: 's3' | 'local';
  env: string;
  sizeBytes: number;
  sizeFormatted: string;
  status: 'success' | 'failed' | 'in_progress';
  triggeredBy: 'cron' | 'manual';
  initiatedBy?: Types.ObjectId;
  durationMs?: number;
  collectionsCount?: number;
  error?: string;
  metadata?: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

const backupSchema = new Schema<IBackup>(
  {
    filename: {
      type: String,
      required: true,
      index: true,
    },
    s3Key: {
      type: String,
      required: true,
      index: true,
    },
    s3Bucket: {
      type: String,
      required: true,
      default: 'reality-snap-db-backups',
    },
    storageDriver: {
      type: String,
      enum: ['s3', 'local'],
      default: 'local',
    },
    env: {
      type: String,
      required: true,
      enum: ['production', 'staging', 'development', 'test'],
      default: 'development',
      index: true,
    },
    sizeBytes: {
      type: Number,
      default: 0,
    },
    sizeFormatted: {
      type: String,
      default: '0 B',
    },
    status: {
      type: String,
      enum: ['success', 'failed', 'in_progress'],
      default: 'in_progress',
      index: true,
    },
    triggeredBy: {
      type: String,
      enum: ['cron', 'manual'],
      default: 'cron',
    },
    initiatedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
    durationMs: {
      type: Number,
      default: 0,
    },
    collectionsCount: {
      type: Number,
      default: 0,
    },
    error: {
      type: String,
    },
    metadata: {
      type: Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
  }
);

// Fast history listings & aggregate query indexes
backupSchema.index({ createdAt: -1 });
backupSchema.index({ env: 1, status: 1, createdAt: -1 });

export const Backup = model<IBackup>('Backup', backupSchema);
