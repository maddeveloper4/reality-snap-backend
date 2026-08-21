import { TestMongoContainer } from '../helpers/mongoContainer';
import { Review } from '../../src/modules/review/review.model';
import { User } from '../../src/modules/user/user.model';
import { Property } from '../../src/modules/property/property.model';
import mongoose from 'mongoose';

describe('Integration: Review Model with Real MongoDB Container', () => {
  let reviewerId: mongoose.Types.ObjectId;
  let sellerId: mongoose.Types.ObjectId;
  let propertyId: mongoose.Types.ObjectId;

  beforeAll(async () => {
    await TestMongoContainer.connect();
  }, 120000);

  beforeEach(async () => {
    await TestMongoContainer.clearDatabase();
    const reviewer = await User.create({
      name: 'Reviewer Buyer',
      email: 'reviewer@example.com',
      password: 'Password123!',
      role: 'buyer',
    });
    reviewerId = reviewer._id;

    const seller = await User.create({
      name: 'Property Seller',
      email: 'seller@example.com',
      password: 'Password123!',
      role: 'builder',
    });
    sellerId = seller._id;

    const property = await Property.create({
      title: 'Review Target Property',
      slug: 'review-target-property',
      description: 'Property to test buyer reviews.',
      price: 15000000,
      listingType: 'sale',
      propertyType: 'apartment',
      address: { locality: 'Madhapur', city: 'Hyderabad', state: 'Telangana' },
      features: { areaSqFt: 1800 },
      media: [{ url: 'https://images.example.com/p.jpg', order: 0 }],
      owner: sellerId,
    });
    propertyId = property._id;
  });

  afterAll(async () => {
    await TestMongoContainer.disconnect();
  });

  it('should create review with polymorphic target and handle seller reply', async () => {
    const review = await Review.create({
      user: reviewerId,
      targetType: 'property',
      targetId: propertyId,
      rating: 5,
      comment: 'Exceptional construction quality and on-time possession delivery.',
      isVerifiedBuyer: true,
      photos: ['https://images.example.com/actual1.jpg'],
    });

    expect(review._id).toBeDefined();
    expect(review.rating).toBe(5);
    expect(review.isVerifiedBuyer).toBe(true);

    // Add seller reply
    review.reply = {
      message: 'Thank you for your valuable feedback! We appreciate your trust.',
      repliedAt: new Date(),
      repliedBy: sellerId,
    };
    await review.save();

    const saved = await Review.findById(review._id)
      .populate('user', 'name')
      .populate('reply.repliedBy', 'name');

    expect((saved?.user as any).name).toBe('Reviewer Buyer');
    expect((saved?.reply?.repliedBy as any).name).toBe('Property Seller');
  });

  it('should enforce unique index constraint on (user, targetType, targetId)', async () => {
    await Review.create({
      user: reviewerId,
      targetType: 'property',
      targetId: propertyId,
      rating: 4,
      comment: 'Initial review',
    });

    await Review.syncIndexes();

    await expect(
      Review.create({
        user: reviewerId,
        targetType: 'property',
        targetId: propertyId,
        rating: 2,
        comment: 'Attempted duplicate review from same user',
      })
    ).rejects.toThrow();
  });
});
