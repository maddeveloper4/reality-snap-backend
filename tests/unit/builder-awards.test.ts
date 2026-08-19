import { addBuilderAwardSchema } from '../../src/modules/builder/builder.validator';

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
});
