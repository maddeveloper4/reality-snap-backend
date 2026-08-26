import { addBuilderAwardSchema, addBuilderAccreditationSchema } from '../../src/modules/builder/builder.validator';

describe('Unit: Builder Awards & Accreditations Validator', () => {
  it('should validate valid award input', () => {
    const input = {
      title: 'CREDAI Real Estate Excellence Award 2025',
      issuedBy: 'CREDAI National Conclave',
      year: 2025,
      category: 'architecture',
      certificateUrl: 'https://example.com/certificates/credai-2025.pdf',
    };

    const parsed = addBuilderAwardSchema.parse(input);
    expect(parsed.title).toBe(input.title);
    expect(parsed.year).toBe(2025);
    expect(parsed.category).toBe('architecture');
  });

  it('should reject award input with invalid year', () => {
    const invalidYear = {
      title: 'Ancient Award',
      issuedBy: 'Old Guild',
      year: 1800, // < 1950
    };

    expect(() => addBuilderAwardSchema.parse(invalidYear)).toThrow();
  });

  it('should reject award input with invalid category', () => {
    const invalidCat = {
      title: 'Mystery Award',
      issuedBy: 'Some Body',
      year: 2024,
      category: 'not_a_valid_category',
    };

    expect(() => addBuilderAwardSchema.parse(invalidCat)).toThrow();
  });

  it('should validate valid accreditation input', () => {
    const input = {
      name: 'RERA Registered Builder',
      body: 'TS RERA Authority',
      certificateUrl: 'https://example.com/rera.pdf',
    };

    const parsed = addBuilderAccreditationSchema.parse(input);
    expect(parsed.name).toBe(input.name);
    expect(parsed.body).toBe(input.body);
  });

  it('should reject accreditation input with missing required name or body', () => {
    expect(() => addBuilderAccreditationSchema.parse({ name: 'A' })).toThrow();
    expect(() => addBuilderAccreditationSchema.parse({ body: 'B' })).toThrow();
  });
});

