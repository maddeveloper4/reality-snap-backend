import { Article } from './article.model';
import { MagazineCategory, DEFAULT_MAGAZINE_CATEGORIES } from './category.model';
import { Property } from '../property/property.model';
import {
  CreateArticleInput,
  UpdateArticleInput,
  ArticleQueryInput,
  CreateCategoryInput,
  UpdateCategoryInput,
} from './content.validator';
import { AppError, createSafeSearchRegExp } from '../../utils';
import { Types } from 'mongoose';
import pdf from 'pdf-parse';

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
  private static sanitizeSlug(slugOrTitle: string): string {
    return slugOrTitle
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)+/g, '');
  }

  private static generateSlug(title: string): string {
    const cleanTitle = this.sanitizeSlug(title);
    const randomSuffix = Math.random().toString(36).substring(2, 6);
    return `${cleanTitle}-${randomSuffix}`;
  }

  static formatArticle(doc: any, userId?: string): any {
    const article = typeof doc?.toObject === 'function' ? doc.toObject() : { ...doc };
    const cover =
      article.coverImage ||
      article.image ||
      DEFAULT_CATEGORY_COVERS[article.category] ||
      DEFAULT_COVER;
    article.coverImage = cover;
    article.image = cover;
    article.thumbnail = cover;

    // Field aliases for seamless frontend compatibility
    const isFeatured = !!article.isFeatured;
    article.isFeatured = isFeatured;
    article.featured = isFeatured;

    const summary = article.summary || '';
    article.summary = summary;
    article.excerpt = summary;
    article.desc = summary;
    article.description = article.description || summary;

    article.tags = Array.isArray(article.tags) ? article.tags : [];
    article.locationTags = Array.isArray(article.locationTags) ? article.locationTags : [];

    let isLiked = false;
    if (userId && article.likedBy && Array.isArray(article.likedBy)) {
      isLiked = article.likedBy.some((id: any) => id?.toString() === userId.toString());
    }
    article.isLiked = isLiked;
    article.likes = typeof article.likes === 'number' ? article.likes : (article.likedBy ? article.likedBy.length : 0);
    article.version = typeof article.version === 'number' ? article.version : 1.0;

    return article;
  }

  static async createArticle(authorId: string, input: CreateArticleInput & { image?: string }) {
    let slug: string;
    if (input.slug && input.slug.trim()) {
      const sanitized = this.sanitizeSlug(input.slug);
      const existing = await Article.findOne({ slug: sanitized });
      if (existing) {
        slug = `${sanitized}-${Math.random().toString(36).substring(2, 6)}`;
      } else {
        slug = sanitized;
      }
    } else {
      slug = this.generateSlug(input.title);
    }

    const coverImage =
      input.coverImage ||
      input.image ||
      DEFAULT_CATEGORY_COVERS[input.category] ||
      DEFAULT_COVER;

    const isFeatured = input.isFeatured !== undefined
      ? input.isFeatured
      : input.featured !== undefined
      ? input.featured
      : false;

    const article = await Article.create({
      ...input,
      isFeatured,
      coverImage,
      slug,
      tags: input.tags || [],
      locationTags: input.locationTags || [],
      author: new Types.ObjectId(authorId),
      publishedAt: input.status === 'published' ? new Date() : undefined,
    });

    return this.formatArticle(article);
  }

  static async getArticles(query: ArticleQueryInput) {
    const filter: Record<string, any> = {};

    if (query.status && query.status !== 'all') {
      filter.status = query.status;
    } else if (!query.status) {
      // Default to published articles for public consumption
      filter.status = 'published';
    }

    if (query.category) {
      filter.category = query.category;
    }

    if (query.search) {
      const safeRegex = createSafeSearchRegExp(query.search);
      filter.$or = [{ title: safeRegex }, { summary: safeRegex }, { content: safeRegex }];
    }

    // Dynamic sort handling
    let sortOption: Record<string, 1 | -1> = { publishedAt: -1, createdAt: -1 };
    if (query.sort === '-createdAt' || query.sort === 'newest') {
      sortOption = { createdAt: -1 };
    } else if (query.sort === 'createdAt' || query.sort === 'oldest') {
      sortOption = { createdAt: 1 };
    } else if (query.sort === '-views' || query.sort === 'trending') {
      sortOption = { views: -1, createdAt: -1 };
    } else if (query.sort === '-likes') {
      sortOption = { likes: -1, createdAt: -1 };
    }

    const skip = (query.page - 1) * query.limit;

    const [articles, total] = await Promise.all([
      Article.find(filter)
        .populate('author', 'name avatar')
        .sort(sortOption)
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
    let categories: any[] = [];
    try {
      categories = await MagazineCategory.find({ isActive: true }).sort({ displayOrder: 1, name: 1 }).lean();
    } catch {
      // Ignore if collection not ready
    }

    if (!categories || categories.length === 0) {
      try {
        await MagazineCategory.insertMany(DEFAULT_MAGAZINE_CATEGORIES, { ordered: false });
        categories = await MagazineCategory.find({ isActive: true }).sort({ displayOrder: 1, name: 1 }).lean();
      } catch {
        categories = DEFAULT_MAGAZINE_CATEGORIES.map((c) => ({ ...c, _id: new Types.ObjectId() }));
      }
    }

    const counts = await Article.aggregate([
      { $match: { status: 'published' } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
    ]);

    const countMap = new Map(counts.map((c) => [c._id, c.count]));

    return categories.map((cat: any) => ({
      _id: cat._id,
      id: cat.slug,
      key: cat.slug,
      slug: cat.slug,
      name: cat.name,
      label: cat.name,
      description: cat.description || '',
      icon: cat.icon || null,
      displayOrder: cat.displayOrder || 0,
      articleCount: countMap.get(cat.slug) || 0,
    }));
  }

  static async createCategory(input: CreateCategoryInput) {
    const rawSlug = input.slug || input.name;
    const slug = rawSlug
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/(^_|_$)+/g, '');

    const existing = await MagazineCategory.findOne({ slug });
    if (existing) {
      throw new AppError('A magazine category with this slug already exists', 400);
    }

    const category = await MagazineCategory.create({
      ...input,
      slug,
    });

    return category;
  }

  static async updateCategory(id: string, input: UpdateCategoryInput) {
    const isObjectId = Types.ObjectId.isValid(id);
    const filter = isObjectId ? { _id: id } : { slug: id };

    if (input.slug) {
      input.slug = input.slug.toLowerCase().trim().replace(/[^a-z0-9]+/g, '_').replace(/(^_|_$)+/g, '');
    }

    const category = await MagazineCategory.findOneAndUpdate(filter, input, { new: true });
    if (!category) {
      throw new AppError('Magazine category not found', 404);
    }
    return category;
  }

  static async deleteCategory(id: string) {
    const isObjectId = Types.ObjectId.isValid(id);
    const filter = isObjectId ? { _id: id } : { slug: id };

    const category = await MagazineCategory.findOne(filter);
    if (!category) {
      throw new AppError('Magazine category not found', 404);
    }

    const articleCount = await Article.countDocuments({ category: category.slug });
    if (articleCount > 0) {
      category.isActive = false;
      await category.save();
      return { message: `Category deactivated because it contains ${articleCount} articles` };
    }

    await MagazineCategory.deleteOne({ _id: category._id });
    return { message: 'Magazine category deleted successfully' };
  }

  static async toggleLike(articleId: string, userId: string) {
    if (!Types.ObjectId.isValid(articleId)) {
      throw new AppError('Invalid article ID', 400);
    }

    const article = await Article.findById(articleId);
    if (!article) {
      throw new AppError('Article not found', 404);
    }

    const userObjId = new Types.ObjectId(userId);
    const hasLiked = article.likedBy?.some((id) => id.toString() === userId.toString());

    let updatedArticle;
    if (hasLiked) {
      updatedArticle = await Article.findByIdAndUpdate(
        articleId,
        {
          $pull: { likedBy: userObjId },
          $inc: { likes: -1 },
        },
        { new: true }
      );
    } else {
      updatedArticle = await Article.findByIdAndUpdate(
        articleId,
        {
          $addToSet: { likedBy: userObjId },
          $inc: { likes: 1 },
        },
        { new: true }
      );
    }

    const finalLikes = Math.max(0, updatedArticle?.likes ?? 0);
    if (updatedArticle && updatedArticle.likes < 0) {
      updatedArticle.likes = 0;
      await updatedArticle.save();
    }

    return {
      likes: finalLikes,
      isLiked: !hasLiked,
    };
  }

  static async getArticleBySlug(slug: string, userId?: string) {
    const isObjectId = Types.ObjectId.isValid(slug);
    const query = isObjectId ? { _id: slug } : { slug: slug.toLowerCase() };
    const article = await Article.findOne(query).populate('author', 'name avatar');
    if (!article) {
      throw new AppError('Article not found', 404);
    }

    // Increment view count asynchronously
    Article.updateOne({ _id: article._id }, { $inc: { views: 1 } }).catch(() => {});

    return this.formatArticle(article, userId);
  }

  static async getArticleById(id: string, userId?: string) {
    return this.getArticleBySlug(id, userId);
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

  static async getAllCities() {
    const distinctCities = await Property.distinct('address.city');
    return distinctCities.filter(city => city);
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

    if (input.featured !== undefined && input.isFeatured === undefined) {
      input.isFeatured = input.featured;
    }

    if (input.slug && input.slug.trim()) {
      const sanitized = this.sanitizeSlug(input.slug);
      if (sanitized !== article.slug) {
        const existing = await Article.findOne({ slug: sanitized, _id: { $ne: article._id } });
        if (existing) {
          throw new AppError('An article with this slug already exists', 400);
        }
        article.slug = sanitized;
      }
    }

    Object.assign(article, input);
    article.version = Math.round(((article.version || 1.0) + 0.1) * 10) / 10;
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

  private static escapeHtml(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  static convertExtractedTextToHtml(rawText: string): string {
    if (!rawText || !rawText.trim()) {
      return '<p>No content available.</p>';
    }

    // Normalize newlines and fix hyphenated line wraps (e.g. "infra-\nstructure" -> "infrastructure")
    let cleaned = rawText
      .replace(/\r\n/g, '\n')
      .replace(/\r/g, '\n')
      .replace(/(\w+)-\n(\w+)/g, '$1$2');

    // Remove standalone page numbers or "Page X of Y" or "-- X of Y --" lines
    cleaned = cleaned.replace(/^(--\s*\d+\s+of\s+\d+\s*--|Page\s+\d+(\s+of\s+\d+)?|\d+)\s*$/gim, '');

    // Split into blocks by double (or more) newlines
    const rawBlocks = cleaned.split(/\n\s*\n+/);
    const htmlBlocks: string[] = [];

    for (let block of rawBlocks) {
      block = block.trim();
      if (!block) continue;

      const lines = block
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean);
      if (lines.length === 0) continue;

      // Check if this block is a bullet list
      const isBulletList = lines.every((line) => /^([•*\-]|–)\s+/.test(line));
      if (isBulletList) {
        const listItems = lines
          .map((line) => `<li>${this.escapeHtml(line.replace(/^([•*\-]|–)\s+/, ''))}</li>`)
          .join('');
        htmlBlocks.push(`<ul>${listItems}</ul>`);
        continue;
      }

      // Check if this block is a numbered list
      const isNumberedList = lines.every((line) => /^\d+[\.\)]\s+/.test(line));
      if (isNumberedList) {
        const listItems = lines
          .map((line) => `<li>${this.escapeHtml(line.replace(/^\d+[\.\)]\s+/, ''))}</li>`)
          .join('');
        htmlBlocks.push(`<ol>${listItems}</ol>`);
        continue;
      }

      // Join single line breaks within standard paragraphs
      const joinedContent = lines.join(' ').replace(/\s+/g, ' ');

      // Check if this block is a logical header
      const isHeader =
        lines.length === 1 &&
        joinedContent.length <= 85 &&
        !/[.,;:]$/.test(joinedContent) &&
        !joinedContent.includes('http') &&
        (joinedContent === joinedContent.toUpperCase() || /^[A-Z0-9]/.test(joinedContent));

      if (isHeader) {
        const tag = joinedContent === joinedContent.toUpperCase() || joinedContent.length <= 45 ? 'h2' : 'h3';
        htmlBlocks.push(`<${tag}>${this.escapeHtml(joinedContent)}</${tag}>`);
      } else {
        htmlBlocks.push(`<p>${this.escapeHtml(joinedContent)}</p>`);
      }
    }

    return htmlBlocks.length > 0 ? htmlBlocks.join('') : '<p>No content available.</p>';
  }

  static async parsePdfToHtml(fileBuffer: Buffer): Promise<string> {
    if (!fileBuffer || fileBuffer.length === 0) {
      throw new AppError('Empty PDF file buffer provided', 400);
    }

    let rawText = '';
    try {
      const pdfFn = typeof pdf === 'function' ? pdf : (pdf as any).default || pdf;
      const pdfData = await pdfFn(fileBuffer);
      rawText = pdfData?.text || '';
    } catch (err: any) {
      throw new AppError(`Failed to parse PDF document: ${err.message || 'Invalid or corrupted PDF'}`, 400);
    }

    return this.convertExtractedTextToHtml(rawText);
  }
}

