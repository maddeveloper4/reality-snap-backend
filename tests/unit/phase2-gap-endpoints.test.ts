import {
  createReviewSchema,
  updateReviewSchema,
} from '../../src/modules/review/review.validator';
import { Review } from '../../src/modules/review/review.model';
import {
  ARTICLE_CATEGORIES,
  createArticleSchema,
  updateArticleSchema,
  articleQuerySchema,
} from '../../src/modules/content/content.validator';
import { Article } from '../../src/modules/content/article.model';
import { ContentService } from '../../src/modules/content/content.service';

describe('Unit: Phase 2 Figma Gap Endpoints & Schema Extensions', () => {
  describe('Review Title & Guest Reviewer Support (Gap 4)', () => {
    it('should validate authenticated review with title', () => {
      const input = {
        targetType: 'project',
        targetId: '650000000000000000000006',
        rating: 5,
        title: 'Outstanding Quality & Delivery',
        comment: 'Great progress on site and responsive customer support.',
      };

      const parsed = createReviewSchema.parse(input);
      expect(parsed.title).toBe('Outstanding Quality & Delivery');
      expect(parsed.rating).toBe(5);
      expect(parsed.targetType).toBe('project');
    });

    it('should validate guest review with reviewerName and reviewerEmail', () => {
      const input = {
        targetType: 'agent',
        targetId: '650000000000000000000008',
        rating: 4,
        title: 'Helpful property tour',
        comment: 'Neha showed multiple apartments in Jubilee Hills.',
        reviewerName: 'Rahul Sharma',
        reviewerEmail: 'rahul.sharma@example.com',
      };

      const parsed = createReviewSchema.parse(input);
      expect(parsed.reviewerName).toBe('Rahul Sharma');
      expect(parsed.reviewerEmail).toBe('rahul.sharma@example.com');
      expect(parsed.title).toBe('Helpful property tour');
    });

    it('should reject invalid rating numbers', () => {
      const invalidLow = {
        targetType: 'builder',
        targetId: '650000000000000000000003',
        rating: 0,
      };
      expect(() => createReviewSchema.parse(invalidLow)).toThrow();

      const invalidHigh = {
        targetType: 'builder',
        targetId: '650000000000000000000003',
        rating: 6,
      };
      expect(() => createReviewSchema.parse(invalidHigh)).toThrow();
    });

    it('should reject invalid guest reviewer email', () => {
      const input = {
        targetType: 'agent',
        targetId: '650000000000000000000008',
        rating: 5,
        reviewerName: 'John Doe',
        reviewerEmail: 'not-an-email',
      };
      expect(() => createReviewSchema.parse(input)).toThrow();
    });

    it('should allow updating review title via updateReviewSchema', () => {
      const input = {
        title: 'Updated Headline Review',
        rating: 5,
      };
      const parsed = updateReviewSchema.parse(input);
      expect(parsed.title).toBe('Updated Headline Review');
      expect(parsed.rating).toBe(5);
    });

    it('should have sparse unique index and optional user in Review schema', () => {
      const userPath = Review.schema.path('user');
      expect((userPath as any).isRequired).toBeFalsy();

      const indexes = Review.schema.indexes();
      const uniqueCompound = indexes.find(
        ([fields, options]: any) =>
          fields.user === 1 && fields.targetType === 1 && fields.targetId === 1 && options?.sparse === true
      );
      expect(uniqueCompound).toBeDefined();
    });
  });

  describe('Magazine PDF Digital Reader & Categories (Gap 5)', () => {
    it('should include new Figma magazine categories in ARTICLE_CATEGORIES', () => {
      expect(ARTICLE_CATEGORIES).toContain('market_reports');
      expect(ARTICLE_CATEGORIES).toContain('investment_tips');
      expect(ARTICLE_CATEGORIES).toContain('area_insights');
      expect(ARTICLE_CATEGORIES).toContain('magazine_edition');
      expect(ARTICLE_CATEGORIES).toHaveLength(7);
    });

    it('should parse createArticleSchema with new categories', () => {
      const input = {
        title: 'Hyderabad Infrastructure & Metro Line Expansion 2026',
        content: 'Comprehensive analysis on new metro connectivity in Kokapet and Financial District.',
        category: 'area_insights',
        status: 'published',
      };
      const parsed = createArticleSchema.parse(input);
      expect(parsed.category).toBe('area_insights');
    });

    it('should parse digital edition flipbook PDF fields', () => {
      const input = {
        title: 'Reality Snap Monthly Print Edition Q3 2026',
        content: 'Full digital replica of the Q3 real estate buyer guide and luxury spotlight.',
        category: 'magazine_edition',
        pdfUrl: 'https://cdn.realitysnap.com/magazines/issue-42.pdf',
        digitalEditionUrl: 'https://cdn.realitysnap.com/flipbook/issue-42',
        totalPages: 48,
        edition: 'Issue #42 — Q3 2026',
      };
      const parsed = createArticleSchema.parse(input);
      expect(parsed.pdfUrl).toBe('https://cdn.realitysnap.com/magazines/issue-42.pdf');
      expect(parsed.digitalEditionUrl).toBe('https://cdn.realitysnap.com/flipbook/issue-42');
      expect(parsed.totalPages).toBe(48);
      expect(parsed.edition).toBe('Issue #42 — Q3 2026');
    });

    it('should reject invalid URL in pdfUrl or digitalEditionUrl', () => {
      const invalid = {
        title: 'Invalid PDF Article Test',
        content: 'Long content that passes validation requirements easily.',
        category: 'news',
        pdfUrl: 'invalid-url-string',
      };
      expect(() => createArticleSchema.parse(invalid)).toThrow();
    });

    it('should accept new categories in articleQuerySchema', () => {
      const query1 = articleQuerySchema.parse({ category: 'market_reports' });
      expect(query1.category).toBe('market_reports');

      const query2 = articleQuerySchema.parse({ category: 'investment_tips' });
      expect(query2.category).toBe('investment_tips');

      const query3 = articleQuerySchema.parse({ category: 'area_insights' });
      expect(query3.category).toBe('area_insights');
    });

    it('should have digital reader fields on Article mongoose schema', () => {
      const schemaPaths = Article.schema.paths;
      expect(schemaPaths['pdfUrl']).toBeDefined();
      expect(schemaPaths['digitalEditionUrl']).toBeDefined();
      expect(schemaPaths['totalPages']).toBeDefined();
      expect(schemaPaths['edition']).toBeDefined();
    });

    it('should return all 7 magazine categories with metadata from ContentService.getMagazineCategories', async () => {
      jest.spyOn(Article, 'aggregate').mockResolvedValueOnce([
        { _id: 'news', count: 5 },
        { _id: 'market_reports', count: 2 },
      ] as any);

      const categories = await ContentService.getMagazineCategories();
      expect(categories).toHaveLength(7);
      const keys = categories.map((c) => c.key);
      expect(keys).toContain('news');
      expect(keys).toContain('buying_guide');
      expect(keys).toContain('market_trends');
      expect(keys).toContain('magazine_edition');
      expect(keys).toContain('market_reports');
      expect(keys).toContain('investment_tips');
      expect(keys).toContain('area_insights');

      for (const cat of categories) {
        expect(cat).toHaveProperty('label');
        expect(cat).toHaveProperty('description');
        expect(cat).toHaveProperty('articleCount');
      }

      const newsCat = categories.find((c) => c.key === 'news');
      expect(newsCat?.articleCount).toBe(5);

      const reportsCat = categories.find((c) => c.key === 'market_reports');
      expect(reportsCat?.articleCount).toBe(2);
    });
  });
});
