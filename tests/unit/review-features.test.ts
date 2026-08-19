import {
  createReviewSchema,
  replyReviewSchema,
  updateReviewSchema,
} from '../../src/modules/review/review.validator';

describe('Unit: Review Validator with Project & Verified Buyer Support', () => {
  it('should validate review creation payload for project entity with verified buyer tag', () => {
    const payload = {
      targetType: 'project',
      targetId: '650000000000000000000010',
      rating: 5,
      comment: 'Excellent project construction quality and on-time milestone delivery.',
      photos: ['https://cdn.example.com/project-photo.jpg'],
      isVerifiedBuyer: true,
    };

    const parsed = createReviewSchema.parse(payload);
    expect(parsed.targetType).toBe('project');
    expect(parsed.isVerifiedBuyer).toBe(true);
    expect(parsed.photos).toHaveLength(1);
  });

  it('should validate official reply schema', () => {
    const parsed = replyReviewSchema.parse({
      message: 'Thank you for your feedback! We are thrilled you love the project amenities.',
    });
    expect(parsed.message).toContain('amenities');
  });

  it('should reject invalid targetType', () => {
    expect(() =>
      createReviewSchema.parse({
        targetType: 'automobile',
        targetId: '650000000000000000000010',
        rating: 4,
      })
    ).toThrow();
  });
});
