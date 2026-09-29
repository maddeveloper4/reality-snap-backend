import { Schema, model, Document, Types } from 'mongoose';

export type ArticleCategory =
  | 'news'
  | 'buying_guide'
  | 'market_trends'
  | 'magazine_edition'
  | 'market_reports'
  | 'investment_tips'
  | 'area_insights'
  | string;
export type ArticleStatus = 'draft' | 'published';

export interface IArticleDocument extends Document<Types.ObjectId> {
  title: string;
  slug: string;
  content: string;
  summary?: string;
  coverImage?: string;
  category: string;
  author: Types.ObjectId;
  status: ArticleStatus;
  isFeatured: boolean;
  views: number;
  likes: number;
  likedBy: Types.ObjectId[];
  tags?: string[];
  locationTags?: string[];
  pdfUrl?: string;
  digitalEditionUrl?: string;
  totalPages?: number;
  edition?: string;
  publishedAt?: Date;
  version: number;
  createdAt: Date;
  updatedAt: Date;
}

const articleSchema = new Schema<IArticleDocument>(
  {
    title: { type: String, required: true, trim: true, minlength: 5, maxlength: 200 },
    slug: { type: String, required: true, unique: true, lowercase: true, index: true },
    content: { type: String, required: true, trim: true },
    summary: { type: String, trim: true, maxlength: 1000 },
    coverImage: { type: String, trim: true },
    category: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      default: 'news',
      index: true,
    },
    author: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    status: {
      type: String,
      enum: ['draft', 'published'],
      default: 'draft',
      index: true,
    },
    isFeatured: { type: Boolean, default: false, index: true },
    views: { type: Number, default: 0, min: 0 },
    likes: { type: Number, default: 0, min: 0 },
    likedBy: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    tags: [{ type: String, trim: true }],
    locationTags: [{ type: String, trim: true }],
    pdfUrl: { type: String, trim: true },
    digitalEditionUrl: { type: String, trim: true },
    totalPages: { type: Number, min: 1 },
    edition: { type: String, trim: true },
    publishedAt: { type: Date },
    version: { type: Number, default: 1.0 },
  },
  { timestamps: true }
);

articleSchema.index({ title: 'text', summary: 'text', content: 'text' });

export const Article = model<IArticleDocument>('Article', articleSchema);

