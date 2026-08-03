const mongoose = require('mongoose');
const slugify = require('slugify');

const magazineSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, unique: true },
    excerpt: { type: String, required: true, maxlength: 300 },
    content: { type: String, required: true },
    coverImage: { type: String, required: true },
    images: [{ url: String, caption: String }],
    category: {
      type: String,
      required: true,
      enum: ['news', 'market_reports', 'buyer_guides', 'investment_tips', 'area_insights'],
    },
    tags: [String],
    author: {
      name: { type: String, required: true },
      avatar: String,
      bio: String,
    },
    seoTitle: String,
    seoDescription: String,
    seoKeywords: [String],
    status: {
      type: String,
      enum: ['draft', 'scheduled', 'published', 'archived'],
      default: 'draft',
    },
    publishedAt: Date,
    scheduledAt: Date,
    isFeatured: { type: Boolean, default: false },
    isTrending: { type: Boolean, default: false },
    views: { type: Number, default: 0 },
    shares: { type: Number, default: 0 },
    readTime: Number,
    relatedArticles: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Magazine' }],
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

magazineSchema.index({ category: 1, status: 1 });
magazineSchema.index({ publishedAt: -1 });
magazineSchema.index({ tags: 1 });

magazineSchema.pre('save', function (next) {
  if (this.isModified('title')) {
    this.slug = slugify(this.title, { lower: true, strict: true });
  }
  if (this.isModified('content')) {
    this.readTime = Math.ceil(this.content.split(/\s+/).length / 200);
  }
  next();
});

module.exports = mongoose.model('Magazine', magazineSchema);
