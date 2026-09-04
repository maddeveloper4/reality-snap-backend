import { Article } from './article.model';
import { Property } from '../property/property.model';
import { CreateArticleInput, UpdateArticleInput, ArticleQueryInput } from './content.validator';
import { AppError, createSafeSearchRegExp } from '../../utils';
import { Types } from 'mongoose';

const DEFAULT_CATEGORY_COVERS: Record<string, string> = {
  news: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1600&q=80',
  buying_guide: 'https://images.unsplash.com/photo-1450133064473-71024230f91b?auto=format&fit=crop&w=1600&q=80',
  market_trends: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=1600&q=80',
  magazine_edition: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1600&q=80',
  market_reports: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1600&q=80',
  investment_tips: 'https://images.unsplash.com/photo-1559526324-4b87b5e36e44?auto=format&fit=crop&w=1600&q=80',
  area_insights: 'https://images.unsplash.com/photo-1477959858617-67f30bc75b82?auto=format&fit=crop&w=1600&q=80',
};

const DEFAULT_COVER = 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1600&q=80';

export class ContentService {
  private static generateSlug(title: string): string {
    const cleanTitle = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)+/g, '');
    const randomSuffix = Math.random().toString(36).substring(2, 6);
    return `${cleanTitle}-${randomSuffix}`;
  }

  static formatArticle(doc: any): any {
    const article = typeof doc?.toObject === 'function' ? doc.toObject() : { ...doc };
    const cover =
      article.coverImage ||
      article.image ||
      DEFAULT_CATEGORY_COVERS[article.category] ||
      DEFAULT_COVER;
    article.coverImage = cover;
    article.image = cover;
    return article;
  }

  static async createArticle(authorId: string, input: CreateArticleInput & { image?: string }) {
    const slug = this.generateSlug(input.title);
    const coverImage =
      input.coverImage ||
      input.image ||
      DEFAULT_CATEGORY_COVERS[input.category] ||
      DEFAULT_COVER;

    const article = await Article.create({
      ...input,
      coverImage,
      slug,
      author: new Types.ObjectId(authorId),
      publishedAt: input.status === 'published' ? new Date() : undefined,
    });

    return this.formatArticle(article);
  }

  static async getArticles(query: ArticleQueryInput) {
    const filter: Record<string, any> = { status: 'published' };

    if (query.category) {
      filter.category = query.category;
    }

    if (query.search) {
      const safeRegex = createSafeSearchRegExp(query.search);
      filter.$or = [{ title: safeRegex }, { summary: safeRegex }, { content: safeRegex }];
    }

    const skip = (query.page - 1) * query.limit;

    const [articles, total] = await Promise.all([
      Article.find(filter)
        .populate('author', 'name avatar')
        .sort({ publishedAt: -1, createdAt: -1 })
        .skip(skip)
        .limit(query.limit),
      Article.countDocuments(filter),
    ]);

    const totalPages = Math.ceil(total / query.limit);

    return {
      articles: articles.map((a) => this.formatArticle(a)),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages,
      },
    };
  }

  static async getFeaturedArticles(limit = 5) {
    let articles = await Article.find({ status: 'published', isFeatured: true })
      .populate('author', 'name avatar')
      .sort({ publishedAt: -1, createdAt: -1 })
      .limit(limit);

    // Graceful fallback to latest published if no articles are explicitly marked as featured
    if (articles.length === 0) {
      articles = await Article.find({ status: 'published' })
        .populate('author', 'name avatar')
        .sort({ publishedAt: -1, createdAt: -1 })
        .limit(limit);
    }

    return articles.map((a) => this.formatArticle(a));
  }

  static async getTrendingArticles(limit = 5) {
    const articles = await Article.find({ status: 'published' })
      .populate('author', 'name avatar')
      .sort({ views: -1, publishedAt: -1, createdAt: -1 })
      .limit(limit);

    return articles.map((a) => this.formatArticle(a));
  }

  static async getMagazineCategories() {
    const categories = [
      { key: 'news', label: 'Real Estate News', description: 'Latest property market updates and regulatory news' },
      { key: 'buying_guide', label: 'Home Buying Guides', description: 'Comprehensive guides for first-time buyers and investors' },
      { key: 'market_trends', label: 'Market Trends & Analytics', description: 'Price trends, rental yield data, and locality insights' },
      { key: 'magazine_edition', label: 'Magazine Editions', description: 'Monthly digital print editions and exclusive features' },
      { key: 'market_reports', label: 'Market Reports', description: 'In-depth market research and quarterly price movements' },
      { key: 'investment_tips', label: 'Investment Tips', description: 'Smart property investment strategies and high-yield opportunities' },
      { key: 'area_insights', label: 'Area Insights', description: 'Neighborhood spotlights, infrastructure, and livability scores' },
    ];

    const counts = await Article.aggregate([
      { $match: { status: 'published' } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
    ]);

    const countMap = new Map(counts.map((c) => [c._id, c.count]));

    return categories.map((cat) => ({
      ...cat,
      articleCount: countMap.get(cat.key) || 0,
    }));
  }

  static async getArticleBySlug(slug: string) {
    const isObjectId = Types.ObjectId.isValid(slug);
    const query = isObjectId ? { _id: slug } : { slug: slug.toLowerCase() };
    const article = await Article.findOne(query).populate('author', 'name avatar');
    if (!article) {
      throw new AppError('Article not found', 404);
    }

    // Increment view count asynchronously
    Article.updateOne({ _id: article._id }, { $inc: { views: 1 } }).catch(() => {});

    return this.formatArticle(article);
  }

  static async publishArticle(id: string, authorId: string, userRole: string) {
    const article = await Article.findById(id);
    if (!article) throw new AppError('Article not found', 404);

    if (article.author.toString() !== authorId && userRole !== 'admin') {
      throw new AppError('Unauthorized to publish this article', 403);
    }

    article.status = 'published';
    article.publishedAt = new Date();
    await article.save();

    return this.formatArticle(article);
  }

  static async suggestLocations(queryText?: string) {
    if (!queryText || queryText.trim().length === 0) return [];

    const safeRegex = createSafeSearchRegExp(queryText);
    const results = await Property.aggregate([
      {
        $match: {
          $or: [{ 'address.locality': safeRegex }, { 'address.city': safeRegex }],
        },
      },
      {
        $group: {
          _id: { locality: '$address.locality', city: '$address.city' },
          count: { $sum: 1 },
        },
      },
      { $limit: 10 },
    ]);

    return results.map((item) => ({
      locality: item._id.locality,
      city: item._id.city,
      count: item.count,
    }));
  }

  static async getPopularLocalities(city = 'Hyderabad') {
    const safeRegex = createSafeSearchRegExp(city);
    const localities = await Property.aggregate([
      { $match: { 'address.city': safeRegex } },
      {
        $group: {
          _id: '$address.locality',
          city: { $first: '$address.city' },
          count: { $sum: 1 },
          avgPrice: { $avg: '$price' },
        },
      },
      { $sort: { count: -1 } },
      { $limit: 12 },
    ]);

    return localities;
  }

  static async updateArticle(id: string, authorId: string, userRole: string, input: UpdateArticleInput & { image?: string }) {
    const article = await Article.findById(id);
    if (!article) {
      throw new AppError('Article not found', 404);
    }

    if (article.author.toString() !== authorId && userRole !== 'admin') {
      throw new AppError('Unauthorized to update this article', 403);
    }

    if (input.status === 'published' && article.status !== 'published') {
      article.publishedAt = new Date();
    }

    if (input.image && !input.coverImage) {
      input.coverImage = input.image;
    }

    Object.assign(article, input);
    await article.save();

    return this.formatArticle(article);
  }

  static async deleteArticle(id: string, authorId: string, userRole: string) {
    const article = await Article.findById(id);
    if (!article) {
      throw new AppError('Article not found', 404);
    }

    if (article.author.toString() !== authorId && userRole !== 'admin') {
      throw new AppError('Unauthorized to delete this article', 403);
    }

    await Article.deleteOne({ _id: id });
    return { message: 'Article deleted successfully' };
  }
}
