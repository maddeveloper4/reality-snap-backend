import { ContentService } from '../../src/modules/content/content.service';
import { Article } from '../../src/modules/content/article.model';
import { Property } from '../../src/modules/property/property.model';
import { AppError } from '../../src/utils';

jest.mock('../../src/modules/content/article.model');
jest.mock('../../src/modules/property/property.model');

describe('Unit: ContentService', () => {
  const validAuthorId = '507f1f77bcf86cd799439011';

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
});
