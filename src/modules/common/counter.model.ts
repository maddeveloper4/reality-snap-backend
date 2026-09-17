import { Schema, model, Document } from 'mongoose';

export interface ICounterDocument extends Document<string> {
  _id: string; // The role or sequence identifier (e.g., 'vendor', 'agent', 'builder', 'owner', 'buyer', 'admin')
  seq: number; // The latest allocated integer sequence
  prefix: string; // e.g., 'VND', 'AGT', 'BLD', 'OWN', 'BYR', 'ADM'
  padding: number; // e.g., 4 or 5
  createdAt: Date;
  updatedAt: Date;
}

const counterSchema = new Schema<ICounterDocument>(
  {
    _id: { type: String, required: true },
    seq: { type: Number, required: true, default: 1000 },
    prefix: { type: String, required: true },
    padding: { type: Number, default: 4 },
  },
  {
    timestamps: true,
    collection: 'counters',
  }
);

export const Counter = model<ICounterDocument>('Counter', counterSchema);
