import {
  createArticleSchema,
  articleQuerySchema,
  createCategorySchema,
} from '../../src/modules/content/content.validator';

describe('Unit: Magazine & Content Validator', () => {
  it('should validate valid article creation payload with dynamic category and isFeatured flag', () => {
    const payload = {
      title: 'Hyderabad Real Estate Market Outlook 2026',
      content:
        'The Hyderabad residential real estate landscape continues to demonstrate robust capital appreciation and buyer demand across Western corridors.',
      summary: 'Comprehensive analysis of residential real estate trends in Hyderabad.',
      category: 'market_trends',
      isFeatured: true,
      status: 'published' as const,
    };

    const parsed = createArticleSchema.parse(payload);
    expect(parsed.title).toBe('Hyderabad Real Estate Market Outlook 2026');
    expect(parsed.category).toBe('market_trends');
    expect(parsed.isFeatured).toBe(true);
  });

  it('should accept dynamic custom category in article creation payload', () => {
    const payload = {
      title: 'Smart Cities and Sustainable Architecture in 2026',
      content: 'Detailed article content discussing modern sustainable architectural frameworks.',
      category: 'smart_cities_and_architecture',
      status: 'published' as const,
    };

    const parsed = createArticleSchema.parse(payload);
    expect(parsed.category).toBe('smart_cities_and_architecture');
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

  it('should reject invalid article category that is too short or empty', () => {
    expect(() =>
      createArticleSchema.parse({
        title: 'Invalid Category Article Title',
        content: 'Content that is long enough for validation purposes.',
        category: 'a',
      })
    ).toThrow();

    expect(() =>
      createArticleSchema.parse({
        title: 'Invalid Category Article Title',
        content: 'Content that is long enough for validation purposes.',
        category: ' ',
      })
    ).toThrow();
  });

  it('should validate category creation schema', () => {
    const catPayload = {
      name: 'Smart Infrastructure',
      slug: 'smart_infrastructure',
      description: 'Coverage of smart infrastructure advancements in Telangana',
    };

    const parsed = createCategorySchema.parse(catPayload);
    expect(parsed.name).toBe('Smart Infrastructure');
    expect(parsed.slug).toBe('smart_infrastructure');
  });

  it('should validate custom slug, tags, locationTags, and featured alias in createArticleSchema', () => {
    const payload = {
      title: 'Commercial Real Estate Trends in Hitec City',
      slug: 'commercial-real-estate-trends-hitec-city',
      content: 'Comprehensive analysis of grade-A commercial office supply and absorption.',
      summary: 'Hitec City commercial office market overview.',
      category: 'market_reports',
      featured: true,
      tags: ['commercial', 'office-space', 'hitec-city'],
      locationTags: ['Hitec City', 'Madhapur'],
      coverImage: '',
      status: 'draft' as const,
    };

    const parsed = createArticleSchema.parse(payload);
    expect(parsed.slug).toBe('commercial-real-estate-trends-hitec-city');
    expect(parsed.featured).toBe(true);
    expect(parsed.tags).toEqual(['commercial', 'office-space', 'hitec-city']);
    expect(parsed.locationTags).toEqual(['Hitec City', 'Madhapur']);
    expect(parsed.status).toBe('draft');
  });

  it('should validate status filter and sort in articleQuerySchema', () => {
    const query = {
      status: 'all',
      sort: '-createdAt',
      category: 'buying_guide',
    };

    const parsed = articleQuerySchema.parse(query);
    expect(parsed.status).toBe('all');
    expect(parsed.sort).toBe('-createdAt');
    expect(parsed.category).toBe('buying_guide');

    const draftQuery = articleQuerySchema.parse({ status: 'draft' });
    expect(draftQuery.status).toBe('draft');
  });
});
