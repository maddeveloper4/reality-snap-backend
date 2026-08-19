import {
  createArticleSchema,
  articleQuerySchema,
} from '../../src/modules/content/content.validator';

describe('Unit: Magazine & Content Validator', () => {
  it('should validate valid article creation payload with isFeatured flag', () => {
    const payload = {
      title: 'Hyderabad Real Estate Market Outlook 2026',
      content:
        'The Hyderabad residential real estate landscape continues to demonstrate robust capital appreciation and buyer demand across Western corridors.',
      summary: 'Comprehensive analysis of residential real estate trends in Hyderabad.',
      category: 'market_trends',
      isFeatured: true,
      status: 'published',
    };

    const parsed = createArticleSchema.parse(payload);
    expect(parsed.title).toBe('Hyderabad Real Estate Market Outlook 2026');
    expect(parsed.category).toBe('market_trends');
    expect(parsed.isFeatured).toBe(true);
  });

  it('should validate query parameters with limit and category filters', () => {
    const query = {
      category: 'news',
      page: '1',
      limit: '10',
    };

    const parsed = articleQuerySchema.parse(query);
    expect(parsed.category).toBe('news');
    expect(parsed.page).toBe(1);
    expect(parsed.limit).toBe(10);
  });

  it('should reject invalid article category', () => {
    expect(() =>
      createArticleSchema.parse({
        title: 'Invalid Category Article Title',
        content: 'Content that is long enough for validation purposes.',
        category: 'gossip_column',
      })
    ).toThrow();
  });
});
