import { ContentService } from '../../src/modules/content/content.service';
import { Article } from '../../src/modules/content/article.model';
import { MagazineCategory } from '../../src/modules/content/category.model';
import { Property } from '../../src/modules/property/property.model';
import { AppError } from '../../src/utils';
import { Types } from 'mongoose';

jest.mock('../../src/modules/content/article.model');
jest.mock('../../src/modules/content/category.model');
jest.mock('../../src/modules/property/property.model');

describe('Unit: ContentService', () => {
  const validAuthorId = '507f1f77bcf86cd799439011';
  const validArticleId = new Types.ObjectId().toString();
  const validUserId = new Types.ObjectId().toString();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('createArticle', () => {
    it('should create article with generated slug and default cover image', async () => {
      const fakeArticle = {
        _id: 'art123',
        title: 'Top Real Estate Trends 2026',
        slug: 'top-real-estate-trends-2026-abcd',
        category: 'market_trends',
      };
      (Article.create as jest.Mock).mockResolvedValue(fakeArticle);

      const result = await ContentService.createArticle(validAuthorId, {
        title: 'Top Real Estate Trends 2026',
        summary: 'Overview of market predictions.',
        content: 'Detailed analysis content goes here...',
        category: 'market_trends',
        status: 'published',
      });

      expect(Article.create).toHaveBeenCalled();
      expect(result).toMatchObject({
        _id: 'art123',
        title: 'Top Real Estate Trends 2026',
        slug: 'top-real-estate-trends-2026-abcd',
      });
      expect(result.coverImage).toBeDefined();
      expect(result.image).toBeDefined();
    });
  });

  describe('toggleLike', () => {
    it('should throw 400 for invalid articleId', async () => {
      await expect(ContentService.toggleLike('invalid-id', validUserId)).rejects.toThrow(AppError);
    });

    it('should throw 404 if article not found', async () => {
      (Article.findById as jest.Mock).mockResolvedValue(null);
      await expect(ContentService.toggleLike(validArticleId, validUserId)).rejects.toThrow(AppError);
    });

    it('should like an article when user has not liked yet', async () => {
      const mockArticle = {
        _id: validArticleId,
        likes: 0,
        likedBy: [] as any[],
      };
      (Article.findById as jest.Mock).mockResolvedValue(mockArticle);
      (Article.findByIdAndUpdate as jest.Mock).mockResolvedValue({
        _id: validArticleId,
        likes: 1,
        likedBy: [new Types.ObjectId(validUserId)],
      });

      const result = await ContentService.toggleLike(validArticleId, validUserId);

      expect(Article.findByIdAndUpdate).toHaveBeenCalledWith(
        validArticleId,
        {
          $addToSet: { likedBy: new Types.ObjectId(validUserId) },
          $inc: { likes: 1 },
        },
        { new: true }
      );
      expect(result).toEqual({ likes: 1, isLiked: true });
    });

    it('should unlike an article when user has already liked it', async () => {
      const userObjId = new Types.ObjectId(validUserId);
      const mockArticle = {
        _id: validArticleId,
        likes: 1,
        likedBy: [userObjId],
      };
      (Article.findById as jest.Mock).mockResolvedValue(mockArticle);
      (Article.findByIdAndUpdate as jest.Mock).mockResolvedValue({
        _id: validArticleId,
        likes: 0,
        likedBy: [],
      });

      const result = await ContentService.toggleLike(validArticleId, validUserId);

      expect(Article.findByIdAndUpdate).toHaveBeenCalledWith(
        validArticleId,
        {
          $pull: { likedBy: userObjId },
          $inc: { likes: -1 },
        },
        { new: true }
      );
      expect(result).toEqual({ likes: 0, isLiked: false });
    });
  });

  describe('getArticleBySlug with isLiked computation', () => {
    it('should return article with isLiked: true if userId is in likedBy', async () => {
      const userObjId = new Types.ObjectId(validUserId);
      const mockArticle = {
        _id: validArticleId,
        title: 'Modern Villas in Jubilee Hills',
        slug: 'modern-villas-jubilee-hills',
        category: 'area_insights',
        likes: 5,
        likedBy: [userObjId],
      };
      (Article.findOne as jest.Mock).mockReturnValue({
        populate: jest.fn().mockResolvedValue(mockArticle),
      });
      (Article.updateOne as jest.Mock).mockReturnValue({ catch: jest.fn() });

      const result = await ContentService.getArticleBySlug('modern-villas-jubilee-hills', validUserId);
      expect(result.isLiked).toBe(true);
      expect(result.likes).toBe(5);
    });

    it('should return article with isLiked: false if userId is not in likedBy', async () => {
      const mockArticle = {
        _id: validArticleId,
        title: 'Modern Villas in Jubilee Hills',
        slug: 'modern-villas-jubilee-hills',
        category: 'area_insights',
        likes: 5,
        likedBy: [],
      };
      (Article.findOne as jest.Mock).mockReturnValue({
        populate: jest.fn().mockResolvedValue(mockArticle),
      });
      (Article.updateOne as jest.Mock).mockReturnValue({ catch: jest.fn() });

      const result = await ContentService.getArticleBySlug('modern-villas-jubilee-hills', validUserId);
      expect(result.isLiked).toBe(false);
      expect(result.likes).toBe(5);
    });
  });

  describe('Category Management', () => {
    it('should create new category with sanitized slug', async () => {
      (MagazineCategory.findOne as jest.Mock).mockResolvedValue(null);
      (MagazineCategory.create as jest.Mock).mockResolvedValue({
        _id: 'cat123',
        name: 'Smart Infrastructure',
        slug: 'smart_infrastructure',
        isActive: true,
      });

      const result = await ContentService.createCategory({
        name: 'Smart Infrastructure',
      });

      expect(MagazineCategory.create).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Smart Infrastructure',
          slug: 'smart_infrastructure',
        })
      );
      expect(result.slug).toBe('smart_infrastructure');
    });

    it('should throw 400 if category slug already exists', async () => {
      (MagazineCategory.findOne as jest.Mock).mockResolvedValue({ _id: 'cat123', slug: 'news' });

      await expect(
        ContentService.createCategory({
          name: 'News',
        })
      ).rejects.toThrow(AppError);
    });
  });

  describe('deleteArticle', () => {
    it('should throw 404 if article not found', async () => {
      (Article.findById as jest.Mock).mockResolvedValue(null);

      await expect(
        ContentService.deleteArticle('art123', validAuthorId, 'admin')
      ).rejects.toThrow(AppError);
    });

    it('should throw 403 if user is not author or admin', async () => {
      (Article.findById as jest.Mock).mockResolvedValue({
        _id: 'art123',
        author: 'otherAuthor',
      });

      await expect(
        ContentService.deleteArticle('art123', validAuthorId, 'buyer')
      ).rejects.toThrow(AppError);
    });

    it('should delete article when author or admin', async () => {
      (Article.findById as jest.Mock).mockResolvedValue({
        _id: 'art123',
        author: validAuthorId,
      });
      (Article.deleteOne as jest.Mock).mockResolvedValue({ deletedCount: 1 });

      const result = await ContentService.deleteArticle('art123', validAuthorId, 'admin');
      expect(result.message).toContain('deleted successfully');
      expect(Article.deleteOne).toHaveBeenCalledWith({ _id: 'art123' });
    });
  });

  describe('suggestLocations', () => {
    it('should return empty array for empty search query', async () => {
      const results = await ContentService.suggestLocations('');
      expect(results).toEqual([]);
    });

    it('should aggregate matching localities from property database', async () => {
      (Property.aggregate as jest.Mock).mockResolvedValue([
        { _id: { locality: 'Gachibowli', city: 'Hyderabad' }, count: 5 },
      ]);

      const results = await ContentService.suggestLocations('Gachi');
      expect(results).toHaveLength(1);
      expect(results[0].locality).toBe('Gachibowli');
    });
  });

  describe('formatArticle & getArticles enhancements', () => {
    it('should expose aliases: featured, excerpt, desc, and tags', () => {
      const doc = {
        _id: 'art1',
        title: 'Luxury Villas',
        summary: 'A look into luxury villas.',
        isFeatured: true,
        tags: ['villas', 'luxury'],
        locationTags: ['Kokapet'],
      };

      const formatted = ContentService.formatArticle(doc);
      expect(formatted.featured).toBe(true);
      expect(formatted.isFeatured).toBe(true);
      expect(formatted.excerpt).toBe('A look into luxury villas.');
      expect(formatted.desc).toBe('A look into luxury villas.');
      expect(formatted.tags).toEqual(['villas', 'luxury']);
      expect(formatted.locationTags).toEqual(['Kokapet']);
    });

    it('should filter articles by status (draft vs all vs default published)', async () => {
      const mockQueryChain = {
        populate: jest.fn().mockReturnThis(),
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValue([]),
      };
      (Article.find as jest.Mock).mockReturnValue(mockQueryChain);
      (Article.countDocuments as jest.Mock).mockResolvedValue(0);

      // 1. Default -> status: 'published'
      await ContentService.getArticles({ page: 1, limit: 10 });
      expect(Article.find).toHaveBeenCalledWith(expect.objectContaining({ status: 'published' }));

      // 2. status: 'draft' -> status: 'draft'
      await ContentService.getArticles({ status: 'draft', page: 1, limit: 10 });
      expect(Article.find).toHaveBeenCalledWith(expect.objectContaining({ status: 'draft' }));

      // 3. status: 'all' -> no status filter
      await ContentService.getArticles({ status: 'all', page: 1, limit: 10 });
      expect(Article.find).toHaveBeenCalledWith({});
    });

    it('should support dynamic sort option in getArticles', async () => {
      const mockQueryChain = {
        populate: jest.fn().mockReturnThis(),
        sort: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        limit: jest.fn().mockResolvedValue([]),
      };
      (Article.find as jest.Mock).mockReturnValue(mockQueryChain);
      (Article.countDocuments as jest.Mock).mockResolvedValue(0);

      await ContentService.getArticles({ sort: '-createdAt', page: 1, limit: 10 });
      expect(mockQueryChain.sort).toHaveBeenCalledWith({ createdAt: -1 });

      await ContentService.getArticles({ sort: '-views', page: 1, limit: 10 });
      expect(mockQueryChain.sort).toHaveBeenCalledWith({ views: -1, createdAt: -1 });
    });
  });
});
