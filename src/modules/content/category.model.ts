import { Schema, model, Document, Types } from 'mongoose';

export interface IMagazineCategoryDocument extends Document<Types.ObjectId> {
  name: string;
  slug: string;
  description?: string;
  icon?: string;
  displayOrder: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const magazineCategorySchema = new Schema<IMagazineCategoryDocument>(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    description: { type: String, trim: true, maxlength: 500 },
    icon: { type: String, trim: true },
    displayOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

export const MagazineCategory = model<IMagazineCategoryDocument>('MagazineCategory', magazineCategorySchema);

export const DEFAULT_MAGAZINE_CATEGORIES = [
  { slug: 'news', name: 'Real Estate News', description: 'Latest property market updates and regulatory news', displayOrder: 1 },
  { slug: 'buying_guide', name: 'Home Buying Guides', description: 'Comprehensive guides for first-time buyers and investors', displayOrder: 2 },
  { slug: 'market_trends', name: 'Market Trends & Analytics', description: 'Price trends, rental yield data, and locality insights', displayOrder: 3 },
  { slug: 'magazine_edition', name: 'Magazine Editions', description: 'Monthly digital print editions and exclusive features', displayOrder: 4 },
  { slug: 'market_reports', name: 'Market Reports', description: 'In-depth market research and quarterly price movements', displayOrder: 5 },
  { slug: 'investment_tips', name: 'Investment Tips', description: 'Smart property investment strategies and high-yield opportunities', displayOrder: 6 },
  { slug: 'area_insights', name: 'Area Insights', description: 'Neighborhood spotlights, infrastructure, and livability scores', displayOrder: 7 },
];
